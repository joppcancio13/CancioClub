// Cancio Club — Edge Function: acesso do aluno à própria ficha
//
// Por que existe: o aluno nunca autentica de verdade (só digita um código de 4 dígitos), então
// o Postgres não tem como saber, via RLS, "esse pedido anônimo é desse aluno específico" — toda
// visita ao app usa a mesma anon key pública. Por isso o app não fala direto com a tabela
// `cancio` no fluxo do aluno: esta função roda com a service role key (auto-injetada pela
// Supabase, nunca exposta ao navegador), confere o código e só lê/grava a ÚNICA linha dele.
//
// v51 (13/nov):
// - `sync` MESCLA o que o aluno enviou com a linha da nuvem (ver merge.js) em vez de gravar por
//   cima. Antes, cada série registrada apagava o alerta clínico, desfazia mudanças do professor
//   na ficha e sumia com recados do professor que o celular do aluno ainda não tinha.
// - `login` não devolve mais o `clinicalAlert` (dado só do professor) pro celular do aluno.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { mergeStudentRow, publicStudentView } from "./merge.js";
import { studentBill } from "./bill.js";
import { cleanPlan, isoDate, PIN_TTL_MS, randomPin, normPin, activePin, makePair, withEntry, joinedSince, verifiedEntries } from "./together.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", ...extraHeaders },
  });
}

// Rate limiting do código de 4 dígitos (inalterado): 5 tentativas com código NÃO ENCONTRADO do
// mesmo IP em 15 minutos -> 429 até a janela expirar. Acerto limpa o histórico daquele IP.
const RATE_LIMIT_MAX_FAILURES = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "unknown";
}

async function checkRateLimit(admin: ReturnType<typeof createClient>, ip: string): Promise<{ blocked: boolean; retryAfterSeconds: number }> {
  try {
    const { data: row } = await admin
      .from("student_login_rate_limits")
      .select("fail_count, window_start")
      .eq("ip", ip)
      .maybeSingle();
    if (!row) return { blocked: false, retryAfterSeconds: 0 };
    const windowStart = new Date(row.window_start).getTime();
    const windowExpired = Date.now() - windowStart > RATE_LIMIT_WINDOW_MS;
    if (windowExpired || row.fail_count < RATE_LIMIT_MAX_FAILURES) return { blocked: false, retryAfterSeconds: 0 };
    const retryAfterSeconds = Math.max(1, Math.ceil((windowStart + RATE_LIMIT_WINDOW_MS - Date.now()) / 1000));
    return { blocked: true, retryAfterSeconds };
  } catch {
    return { blocked: false, retryAfterSeconds: 0 };
  }
}

async function recordLoginFailure(admin: ReturnType<typeof createClient>, ip: string) {
  try {
    await admin.rpc("cancio_record_login_failure", { p_ip: ip, p_window_ms: RATE_LIMIT_WINDOW_MS });
  } catch {
    // não deixa uma falha ao registrar a tentativa quebrar a resposta
  }
}

async function recordLoginSuccess(admin: ReturnType<typeof createClient>, ip: string) {
  try {
    await admin.from("student_login_rate_limits").delete().eq("ip", ip);
  } catch {
    // limpeza só
  }
}

// v97: grava a ficha só se ninguém gravou nela no meio tempo (compara o updatedAt); se gravaram, lê de novo e
// refaz. Antes duas gravações quase juntas (sincronizar uma série e entrar num treino junto) se apagavam.
async function mutateRow(admin: any, id: string, fn: (data: any) => any) {
  for (let t = 0; t < 8; t++) {
    const { data: cur, error } = await admin.from("cancio").select("data").eq("id", id).maybeSingle();
    if (error || !cur) throw new Error("erro ao buscar");
    const prev = cur.data?.updatedAt;
    const next = { ...fn(cur.data), updatedAt: Math.max(Date.now(), (Number(prev) || 0) + 1) };
    const q = admin.from("cancio").update({ data: next }).eq("id", id);
    const { data: done, error: upErr } = await (prev == null ? q.is("data->>updatedAt", null) : q.eq("data->>updatedAt", String(prev))).select("id");
    if (upErr) throw new Error("erro ao gravar");
    if (done && done.length) return next;
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
  }
  throw new Error("erro ao gravar");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json({ error: "function mal configurada" }, 500);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const ip = clientIp(req);

  const limitState = await checkRateLimit(admin, ip);
  if (limitState.blocked) {
    return json(
      { error: "Muitas tentativas com código inválido. Tente novamente em alguns minutos.", retryAfterSeconds: limitState.retryAfterSeconds },
      429,
      { "Retry-After": String(limitState.retryAfterSeconds) }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }

  const action = body?.action;
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!/^\d{4}$/.test(code)) return json({ error: "código inválido" }, 400);

  // acha a linha do aluno pelo código — nunca mais de uma, nunca outra ficha
  const { data: rows, error: findErr } = await admin
    .from("cancio")
    .select("*")
    .like("id", "student_%")
    .eq("data->>code", code)
    .limit(1);

  if (findErr) return json({ error: "erro ao buscar" }, 500);
  if (!rows || rows.length === 0) {
    await recordLoginFailure(admin, ip);
    return json({ error: "código não encontrado" }, 404);
  }
  const row = rows[0];
  await recordLoginSuccess(admin, ip);

  if (action === "login") {
    // 18/nov: a foto do professor (linha global) vai junto, pro aluno ver nos recados
    let prof: { photo: string | null } | undefined;
    try {
      const { data: g } = await admin.from("cancio").select("photo:data->>profPhoto").eq("id", "global").maybeSingle();
      prof = { photo: (g && typeof g.photo === "string" && g.photo) ? g.photo : null };
    } catch (_) { /* sem a foto, o login segue normal */ }
    return json({ data: publicStudentView(row.data), prof });
  }

  // v99: lembrete de pagamento. Só leitura: valor, data e Pix do próprio aluno, e só se for pagante
  if (action === "bill") {
    const { data: c, error } = await admin.from("cancio").select("data").eq("id", "billing").maybeSingle();
    if (error) return json({ error: "erro ao buscar" }, 500);
    return json({ bill: studentBill(row.data, c && c.data) });
  }

  if (action === "sync") {
    const incoming = body?.data;
    if (!incoming || typeof incoming !== "object") return json({ error: "payload inválido" }, 400);
    // trava: o aluno só grava NA MESMA linha que ele achou com o próprio código — nunca em outra
    if (incoming.id !== row.data.id || incoming.code !== code) {
      return json({ error: "não autorizado a gravar nesse registro" }, 403);
    }
    // v93: treino junto — só volta pra ficha o registro que este servidor assinou (ver together.js)
    incoming.together = await verifiedEntries(SERVICE_ROLE_KEY, row.data.id, incoming.together);
    try { await mutateRow(admin, row.id, (d) => mergeStudentRow(d, incoming)); } catch (_) { return json({ error: "erro ao gravar" }, 500); }
    return json({ ok: true });
  }

  // 16/dez: foto do painel da esteira/bike (comprovante opcional do cardio manual). O app comprime
  // (JPEG ~720 px) e manda em base64; aqui confere o tamanho, grava no bucket público "cardio-photos"
  // numa pasta do aluno, com nome aleatório, e devolve o link. A atividade guarda só esse link.
  if (action === "cardioPhoto") {
    const img = typeof body?.image === "string" ? body.image : "";
    const PREFIX = "data:image/jpeg;base64,";
    if (!img.startsWith(PREFIX)) return json({ error: "foto inválida" }, 400);
    let bytes: Uint8Array;
    try {
      const bin = atob(img.slice(PREFIX.length));
      bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    } catch {
      return json({ error: "foto inválida" }, 400);
    }
    if (bytes.length > 400 * 1024) return json({ error: "foto grande demais" }, 413);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return json({ error: "foto inválida" }, 400);
    const path = String(row.data.id) + "/" + crypto.randomUUID() + ".jpg";
    const { error: stErr } = await admin.storage.from("cardio-photos").upload(path, bytes, { contentType: "image/jpeg", upsert: false });
    if (stErr) return json({ error: "erro ao guardar a foto" }, 500);
    const { data: pub } = admin.storage.from("cardio-photos").getPublicUrl(path);
    return json({ url: pub.publicUrl });
  }

  // v93: treinar junto. "juntoStart": quem mostra pede um código de 4 letras (vale 10 min).
  // "juntoJoin": o parceiro digita o código; o servidor grava o registro nas DUAS fichas.
  // "juntoStatus": quem mostrou o código pergunta se o parceiro já entrou.
  // v94: o código leva o treino que os dois vão fazer (plan); quem digita recebe uma cópia. Conta no perfil
  // quando cada um termina o treino (isso o app confere, pelas sessões do dia)
  if (action === "juntoStart") {
    const day = isoDate(body?.date);
    let pin = randomPin();
    for (let t = 0; t < 6; t++) {
      const { data: clash } = await admin.from("cancio").select("id").like("id", "student_%").eq("data->juntoCode->>pin", pin).neq("id", row.id).limit(1);
      if (!clash || !clash.length) break;
      pin = randomPin();
    }
    const juntoCode = { pin, date: day, exp: Date.now() + PIN_TTL_MS, workout: typeof body?.workout === "string" ? body.workout.slice(0, 40) : "", since: Date.now(), plan: cleanPlan(body?.plan) };
    try { await mutateRow(admin, row.id, (d) => ({ ...d, juntoCode })); } catch (_) { return json({ error: "erro ao gravar" }, 500); }
    return json({ pin, exp: juntoCode.exp });
  }

  if (action === "juntoJoin") {
    const pin = normPin(body?.pin);
    if (pin.length !== 4) return json({ error: "O código tem 4 letras." }, 400);
    const now = Date.now();
    const { data: cands } = await admin.from("cancio").select("*").like("id", "student_%").eq("data->juntoCode->>pin", pin).limit(5);
    const other = (cands || []).find((r) => r.id !== row.id && activePin(r.data, now));
    if (!other) {
      if ((cands || []).some((r) => r.id === row.id)) return json({ error: "Esse é o seu próprio código. Peça o código do seu parceiro." }, 400);
      await recordLoginFailure(admin, ip);
      return json({ error: "Código não encontrado ou vencido. Peça um novo." }, 404);
    }
    const day = isoDate(body?.date);
    const prior = (Array.isArray(row.data.together) ? row.data.together : []).find((e) => e && e.date === day && e.withId === other.data.id);
    const pair = await makePair(SERVICE_ROLE_KEY, row.data, other.data, { date: day, workout: body?.workout, now, prior });
    try {
      // o código segue valendo: grupo de 3+ também conta
      await Promise.all([
        mutateRow(admin, row.id, (d) => withEntry(d, pair.forJoiner, other.data.id, pair.personOfShower)),
        mutateRow(admin, other.id, (d) => withEntry(d, pair.forShower, row.data.id, pair.personOfJoiner, { markPin: true })),
      ]);
    } catch (_) { return json({ error: "erro ao gravar" }, 500); }
    return json({ entry: pair.forJoiner, personId: other.data.id, person: pair.personOfShower, plan: (activePin(other.data, now) || {}).plan || null });
  }

  if (action === "juntoStatus") {
    // since vem do próprio servidor (exp do código − 10 min): sem depender do relógio do celular
    const since = Number(body?.since) || 0;
    const ppl = row.data.togetherPeople || {};
    const list = joinedSince(row.data, since);
    const j = activePin(row.data, Date.now());
    return json({ entries: list.map((e) => ({ entry: e, personId: e.withId, person: ppl[e.withId] || { name: e.withName, photo: null } })), waiting: !!j, exp: j ? j.exp : 0 });
  }

  return json({ error: "ação desconhecida" }, 400);
});
