// Cancio Club — "Treinar junto" (v93): dois alunos que treinaram lado a lado registram isso no perfil.
//
// Como funciona: um aluno pede um código (4 letras, vale 10 minutos) e mostra a tela; o outro digita
// o código no celular dele. O SERVIDOR grava o registro nas duas fichas — o celular nunca escreve isso
// sozinho. Cada registro sai daqui assinado (HMAC com a service role key, que só o servidor tem); na
// sincronização o servidor só aceita de volta registros com assinatura válida. Assim um registro que
// se perder numa corrida de gravação volta pela cópia do celular, e ninguém inventa treino junto.
//
// Do parceiro, cada aluno guarda só o primeiro nome, a foto e o nome do treino do dia.
// JS puro (sem tipos) pra rodar igual no Deno da Edge Function e num teste em Node.

const PIN_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // sem I e O (confundem com 1 e 0)
const PIN_TTL_MS = 10 * 60 * 1000;

const firstName = (n) => String(n || "").trim().split(/\s+/)[0].slice(0, 24) || "Aluno";
const isoDate = (s) => (typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : new Date().toISOString().slice(0, 10));
const cleanText = (s, n = 40) => (typeof s === "string" ? s.trim().slice(0, n) : "");
const cleanPhoto = (p) => (typeof p === "string" && p.length < 200000 && (p.startsWith("data:image/") || p.startsWith("https://")) ? p : null);
const normPin = (s) => String(s || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);

function randomPin() {
    const b = crypto.getRandomValues(new Uint8Array(4));
    return Array.from(b).map((x) => PIN_ABC[x % PIN_ABC.length]).join("");
}

// assinatura: cobre tudo o que aparece na tela (dono, id, data, parceiro e os nomes dos treinos)
const sigBase = (ownerId, e) => JSON.stringify([ownerId, e.id, e.date, e.at, e.withId, e.withName, e.workout, e.withWorkout]);
async function hmac(secret, text) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const buf = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
    let s = ""; buf.forEach((x) => { s += String.fromCharCode(x); });
    return btoa(s).replace(/=+$/, "");
}
async function signEntry(secret, ownerId, e) { return { ...e, sig: await hmac(secret, sigBase(ownerId, e)) }; }
// só os registros que este servidor assinou, pra este aluno
async function verifiedEntries(secret, ownerId, list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const e of list) {
        if (!e || typeof e !== "object" || typeof e.sig !== "string") continue;
        if (e.sig === (await hmac(secret, sigBase(ownerId, e)))) out.push(e);
    }
    return out;
}

// v94: o treino que os dois vão fazer (quem mostra o código escolhe). Só nome, séries e repetições.
function cleanPlan(pl) {
    if (!pl || typeof pl !== "object" || !Array.isArray(pl.items)) return null;
    const items = pl.items.slice(0, 20).filter((it) => it && typeof it.name === "string" && it.name.trim()).map((it) => ({
        name: it.name.trim().slice(0, 60), sets: Math.max(1, Math.min(10, Math.round(Number(it.sets) || 3))), reps: String(it.reps == null ? "10" : it.reps).slice(0, 12),
        ...(Number(it.rest) > 0 ? { rest: Math.min(600, Math.round(Number(it.rest))) } : {}), ...(typeof it.catalogId === "string" ? { catalogId: it.catalogId.slice(0, 60) } : {}),
    }));
    return items.length ? { name: String(pl.name || "Treino").trim().slice(0, 40) || "Treino", items } : null;
}

// o código de quem mostrou, se ainda vale
function activePin(data, now) { const j = data && data.juntoCode; return j && typeof j.pin === "string" && j.exp > now ? j : null; }

// monta os dois registros (um pra cada ficha) de um treino junto
// v97: quem digita o código vai fazer o treino do código (o nome dele é o do plano). Se a dupla já treinou
// junto nesse dia (`prior`, o registro de quem digitou), é o MESMO registro, com os nomes dos dois treinos.
const joinNames = (a, b) => (!a ? b : !b || a.split(" + ").includes(b) ? a : cleanText(a + " + " + b, 80));
async function makePair(secret, joiner, shower, { date, workout, now, prior }) {
    const d = isoDate(date);
    const id = "tj_" + d + "_" + [joiner.id, shower.id].sort().join("_");
    const code = shower.juntoCode || {}, planName = cleanText((code.plan || {}).name);
    const showerWorkout = joinNames(prior ? prior.withWorkout : "", planName || cleanText(code.workout));
    const joinerWorkout = joinNames(prior ? prior.workout : "", planName || cleanText(workout));
    const at = (prior && prior.at) || now;
    const forJoiner = await signEntry(secret, joiner.id, { id, date: d, at, withId: shower.id, withName: firstName(shower.name), workout: joinerWorkout, withWorkout: showerWorkout });
    const forShower = await signEntry(secret, shower.id, { id, date: d, at, withId: joiner.id, withName: firstName(joiner.name), workout: showerWorkout, withWorkout: joinerWorkout });
    return { forJoiner, forShower, personOfShower: { name: firstName(shower.name), photo: cleanPhoto(shower.photo) }, personOfJoiner: { name: firstName(joiner.name), photo: cleanPhoto(joiner.photo) } };
}

// grava um registro numa ficha (sem duplicar: mesmo par no mesmo dia = o mesmo treino junto, atualizado).
// `markPin`: na ficha de quem mostrou o código, anota quem entrou NESTE código — é por aí que o celular dele
// fica sabendo (antes ia pela hora do registro, e o segundo treino do dia com o mesmo parceiro nunca aparecia)
function withEntry(data, entry, personId, person, { markPin } = {}) {
    const list = Array.isArray(data.together) ? data.together : [];
    const has = list.some((e) => e && e.id === entry.id);
    const out = { ...data, together: has ? list.map((e) => (e && e.id === entry.id ? entry : e)) : [...list, entry], togetherPeople: { ...(data.togetherPeople || {}), [personId]: person } };
    if (markPin && data.juntoCode) out.juntoCode = { ...data.juntoCode, joined: [...new Set([...(data.juntoCode.joined || []), entry.id])] };
    return out;
}

// quem já entrou desde `since` (a criação do código): registros novos + os marcados neste código
function joinedSince(data, since) {
    const j = data.juntoCode || {}, ids = new Set((j.since || 0) >= since - 1000 ? j.joined || [] : []);
    return (Array.isArray(data.together) ? data.together : []).filter((e) => e && (e.at >= since || ids.has(e.id)));
}

export { cleanPlan, isoDate, PIN_TTL_MS, randomPin, normPin, activePin, makePair, withEntry, joinedSince, verifiedEntries, signEntry, firstName, cleanPhoto };
