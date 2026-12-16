// Cancio Club — metas do aluno (16/dez).
//
// Uma meta: { id, type, target, exercise?, group?, dist?, field?, start?, deadline?, why?, createdAt, seen? }
//   type: carga | reps | cardio_dist | cardio_tempo | cardio_mes | treinos_mes | peso | medida
//   start: o valor no dia em que a meta foi criada (peso, medida e tempo medem o caminho a partir dele)
//   seen: { [periodo]: maior marco já comemorado (25/50/75/100) } — "all" ou "AAAA-MM" nas metas do mês
// Metas antigas ({ id, exercise, target }) viram "carga".
//
// Tudo é calculado do que o app já guarda (séries, cardio, sessões, reavaliações): nada de valor
// digitado à mão. As datas dos marcos saem do histórico — o primeiro dia em que o valor passou de cada %.

import { cardioList, groupOf, kmOf, secOf, effortsOf } from "./cardioStats";

const num = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const br = (v, d = 1) => { const r = Math.round(v * 10 ** d) / 10 ** d; return String(r).replace(".", ","); };
const clock = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
const plural = (n, a, b) => (n === 1 ? a : b);
const lc = (s) => String(s || "").trim().toLowerCase();

const MEDIDAS = [["cintura", "Cintura"], ["quadril", "Quadril"], ["braco", "Braço"], ["coxa", "Coxa"]];
const CARDIO_GROUPS = [["corrida", "Corrida"], ["caminhada", "Caminhada"], ["bike", "Bike"]];
const DISTS = [1, 5, 10, 21];

const TYPES = [
    { key: "carga", label: "Carga num exercício", hint: "Ex.: 200 kg no terra" },
    { key: "reps", label: "Repetições num exercício", hint: "Ex.: 10 barras fixas seguidas" },
    { key: "cardio_dist", label: "Distância numa atividade", hint: "Ex.: correr 10 km de uma vez" },
    { key: "cardio_tempo", label: "Tempo numa distância", hint: "Ex.: 5 km abaixo de 25 min" },
    { key: "cardio_mes", label: "Km no mês", hint: "Ex.: 50 km de corrida no mês" },
    { key: "treinos_mes", label: "Treinos no mês", hint: "Ex.: 14 treinos no mês" },
    { key: "peso", label: "Peso corporal", hint: "Ex.: chegar a 75 kg" },
    { key: "medida", label: "Medida do corpo", hint: "Ex.: cintura 85 cm" },
];
const typeOfGoal = (g) => g.type || "carga";
const isMonthly = (g) => typeOfGoal(g) === "cardio_mes" || typeOfGoal(g) === "treinos_mes";

// ---------- séries (data → valor) ----------
function exerciseSeries(week, name, what) {
    const k = lc(name), pts = {};
    Object.values(week || {}).forEach((list) => (Array.isArray(list) ? list : []).forEach((ex) => {
        if (lc(ex.name) !== k) return;
        (ex.history || []).forEach((h) => {
            if (!h || !h.date) return;
            const es = Array.isArray(h.entries) ? h.entries.filter((e) => e && e.kind !== "warmup" && e.kind !== "recon") : [{ load: h.load, reps: h.reps }];
            const v = Math.max(0, ...es.map((e) => num(what === "reps" ? e.reps : e.load) || 0));
            if (v > 0) pts[h.date] = Math.max(pts[h.date] || 0, v);
        });
    }));
    return Object.entries(pts).sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, v]) => ({ date, v }));
}
function bodySeries(student, field) {
    const a = (student && student.assessment) || {};
    const pts = [];
    if (field === "peso" && num(a.peso) && student.assessmentAt) pts.push({ date: String(student.assessmentAt).slice(0, 10), v: num(a.peso) });
    ((student && student.reassessments) || []).forEach((r) => { const v = num(r && r[field]); if (v && r.date) pts.push({ date: String(r.date).slice(0, 10), v }); });
    return pts.sort((x, y) => (x.date < y.date ? -1 : 1));
}
const ymOf = (iso) => String(iso).slice(0, 7);

// valores ao longo do tempo pra cada tipo. Nas metas do mês, o acumulado do mês corrente.
function seriesOf(g, ctx) {
    const t = typeOfGoal(g);
    if (t === "carga" || t === "reps") return exerciseSeries(ctx.week, g.exercise, t === "reps" ? "reps" : "load");
    if (t === "peso") return bodySeries(ctx.student, "peso");
    if (t === "medida") return bodySeries(ctx.student, g.field || "cintura");
    const list = (ctx.cardio || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    if (t === "cardio_dist") {
        let best = 0; const out = [];
        list.filter((e) => groupOf(e).key === (g.group || "corrida")).forEach((e) => { const k = kmOf(e); if (k > best) { best = k; out.push({ date: e.date, v: k }); } });
        return out;
    }
    if (t === "cardio_tempo") {
        let best = Infinity; const out = [];
        list.filter((e) => groupOf(e).key === "corrida").forEach((e) => { const s = (effortsOf(e) || {})[g.dist || 5]; if (s && s < best) { best = s; out.push({ date: e.date, v: s }); } });
        return out;
    }
    const ym = ymOf(ctx.today);
    if (t === "cardio_mes") {
        let acc = 0; const out = [];
        list.filter((e) => ymOf(e.date) === ym && groupOf(e).key === (g.group || "corrida")).forEach((e) => { acc += kmOf(e); out.push({ date: e.date, v: Math.round(acc * 100) / 100 }); });
        return out;
    }
    if (t === "treinos_mes") {
        const days = [...new Set((ctx.sessions || []).filter((s) => s && s.effort !== "descanso" && ymOf(s.date) === ym).map((s) => s.date))].sort();
        return days.map((d, i) => ({ date: d, v: i + 1 }));
    }
    return [];
}

// "down": menor é melhor (tempo; peso/medida quando o alvo está abaixo do ponto de partida)
function dirOf(g, start) {
    const t = typeOfGoal(g);
    if (t === "cardio_tempo") return "down";
    if (t === "peso" || t === "medida") return start != null && g.target < start ? "down" : "up";
    return "up";
}
// progresso 0–1. Carga, reps, km e treinos: atual ÷ alvo. Peso, medida e tempo: o caminho feito desde o começo.
function pctOf(g, cur, start, dir) {
    if (cur == null) return 0;
    const t = typeOfGoal(g);
    if (t === "peso" || t === "medida" || t === "cardio_tempo") {
        if (start == null || start === g.target) return dir === "down" ? (cur <= g.target ? 1 : 0) : (cur >= g.target ? 1 : 0);
        const p = dir === "down" ? (start - cur) / (start - g.target) : (cur - start) / (g.target - start);
        return Math.max(0, Math.min(1, p));
    }
    return Math.max(0, Math.min(1, cur / g.target));
}

function fmtVal(g, v) {
    if (v == null) return "—";
    const t = typeOfGoal(g);
    if (t === "carga" || t === "peso") return br(v) + " kg";
    if (t === "reps") return Math.round(v) + " " + plural(Math.round(v), "rep", "reps");
    if (t === "cardio_dist" || t === "cardio_mes") return br(v, 2) + " km";
    if (t === "cardio_tempo") return clock(v);
    if (t === "treinos_mes") return Math.round(v) + " " + plural(Math.round(v), "treino", "treinos");
    if (t === "medida") return br(v) + " cm";
    return String(v);
}
function titleOf(g) {
    const t = typeOfGoal(g);
    const grp = (CARDIO_GROUPS.find(([k]) => k === (g.group || "corrida")) || [])[1] || "Corrida";
    if (t === "carga") return br(g.target) + " kg no " + String(g.exercise || "exercício").toLowerCase();
    if (t === "reps") return Math.round(g.target) + " reps no " + String(g.exercise || "exercício").toLowerCase();
    if (t === "cardio_dist") return br(g.target, 2) + " km de " + grp.toLowerCase();
    if (t === "cardio_tempo") return (g.dist || 5) + " km em " + clock(g.target);
    if (t === "cardio_mes") return br(g.target, 2) + " km de " + grp.toLowerCase() + " no mês";
    if (t === "treinos_mes") return Math.round(g.target) + " treinos no mês";
    if (t === "peso") return "Chegar a " + br(g.target) + " kg";
    if (t === "medida") return ((MEDIDAS.find(([k]) => k === g.field) || [, "Medida"])[1]) + " " + br(g.target) + " cm";
    return "Meta";
}
function missingText(g, cur, dir, done) {
    if (done) return "Meta batida!";
    const t = typeOfGoal(g);
    if (cur == null) return t === "cardio_tempo" ? "Ainda sem um " + (g.dist || 5) + " km de corrida registrado" : t === "carga" || t === "reps" ? "Ainda sem série registrada nesse exercício" : "Ainda sem registro";
    const d = Math.abs(g.target - cur);
    if (t === "cardio_tempo") return "faltam " + clock(d) + " pra baixar";
    if (t === "peso") return "faltam " + br(d) + " kg pra " + (dir === "down" ? "perder" : "ganhar");
    if (t === "medida") return "faltam " + br(d) + " cm";
    if (t === "cardio_mes") return "faltam " + br(d, 2) + " km este mês";
    if (t === "treinos_mes") return "faltam " + Math.round(d) + " " + plural(Math.round(d), "treino", "treinos") + " este mês";
    if (t === "reps") return "faltam " + Math.round(d) + " " + plural(Math.round(d), "rep", "reps");
    if (t === "cardio_dist") return "faltam " + br(d, 2) + " km";
    return "faltam " + br(d) + " kg";
}

const dayMs = 864e5;
const toDay = (iso) => Math.round(new Date(String(iso) + "T12:00:00").getTime() / dayMs);
const fromDay = (n) => new Date(n * dayMs).toISOString().slice(0, 10);

// previsão: reta pelos pontos dos últimos 90 dias. Metas do mês: o ritmo até hoje projetado pro fim do mês.
function projectionOf(g, series, cur, dir, today) {
    const t = typeOfGoal(g);
    if (isMonthly(g)) {
        const d = new Date(String(today) + "T12:00:00"), dom = d.getDate(), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        const end = (cur || 0) / dom * dim;
        return { kind: "month", end, ok: end >= g.target, text: "No seu ritmo, você fecha o mês com ~" + fmtVal(g, end) + (end >= g.target ? ". Dá pra bater!" : ".") };
    }
    const lim = toDay(today) - 90;
    const pts = series.filter((p) => toDay(p.date) >= lim);
    if (pts.length < 3 || cur == null) return null;
    const xs = pts.map((p) => toDay(p.date)), ys = pts.map((p) => p.v);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    if (!den) return null;
    const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den; // por dia
    const toward = dir === "down" ? -slope : slope;
    if (!(toward > 0)) return { kind: "flat", text: "Nos últimos registros você ainda não andou em direção à meta. Bora virar esse jogo." };
    const days = Math.abs(g.target - cur) / toward;
    if (days > 730) return { kind: "slow", text: "No ritmo atual, ainda falta bastante. Pequenos ganhos toda semana fazem a diferença." };
    const eta = fromDay(toDay(today) + Math.ceil(days));
    const weeks = Math.max(1, Math.round(days / 7));
    const perWeek = Math.abs(slope) * 7;
    const unit = t === "cardio_tempo" ? clock(perWeek) : fmtVal(g, perWeek);
    let text = "No seu ritmo (" + (dir === "down" ? "−" : "+") + unit + " por semana), você chega lá em ~" + weeks + " " + plural(weeks, "semana", "semanas") + ".";
    if (g.deadline) text += eta <= g.deadline ? " Antes do prazo!" : " Depois do prazo — dá pra acelerar um pouco.";
    return { kind: "eta", eta, weeks, text };
}

// marcos: primeiro dia em que o valor passou de 25/50/75/100%
const LEVELS = [25, 50, 75, 100];
function milestonesOf(g, series, start, dir) {
    const out = {};
    series.forEach((p) => {
        if (!isMonthly(g) && g.createdAt && (typeOfGoal(g) === "peso" || typeOfGoal(g) === "medida" || typeOfGoal(g) === "cardio_tempo") && p.date < String(g.createdAt).slice(0, 10)) return;
        const pc = pctOf(g, p.v, start, dir) * 100;
        const c0 = g.createdAt && !isMonthly(g) ? String(g.createdAt).slice(0, 10) : "";
        LEVELS.forEach((l) => { if (pc >= l - 1e-9 && !out[l]) out[l] = p.date < c0 ? c0 : p.date; }); // já batido ao criar: conta a data da meta
    });
    return out;
}

// tudo que a tela precisa de uma meta
function evalGoal(g0, ctx) {
    const g = { ...g0, type: typeOfGoal(g0), target: num(g0.target) || 0 };
    const series = seriesOf(g, ctx);
    const t = g.type;
    let cur = series.length ? series[series.length - 1].v : null;
    if (t === "carga" || t === "reps" || t === "cardio_dist") cur = series.length ? Math.max(...series.map((p) => p.v)) : null;
    if (t === "cardio_tempo") cur = series.length ? Math.min(...series.map((p) => p.v)) : null;
    if ((t === "cardio_mes" || t === "treinos_mes") && cur == null) cur = 0;
    // ponto de partida: o guardado ao criar; senão o melhor valor até o dia da criação (ou o primeiro registro)
    const c0 = g.createdAt ? String(g.createdAt).slice(0, 10) : null;
    const before = c0 ? series.filter((p) => p.date <= c0) : [];
    const start = g.start != null ? num(g.start) : before.length ? (t === "cardio_tempo" ? Math.min(...before.map((p) => p.v)) : t === "peso" || t === "medida" ? before[before.length - 1].v : Math.max(...before.map((p) => p.v))) : (series.length ? series[0].v : null);
    const dir = dirOf(g, start);
    const pct = pctOf(g, cur, start, dir);
    const done = pct >= 1;
    const ms = milestonesOf(g, series, start, dir);
    const level = LEVELS.filter((l) => pct * 100 >= l - 1e-9).pop() || 0;
    const period = isMonthly(g) ? ymOf(ctx.today) : "all";
    const daysLeft = g.deadline ? Math.ceil((toDay(g.deadline) - toDay(ctx.today))) : null;
    return {
        goal: g, id: g.id, type: t, title: titleOf(g), series, cur, start, dir, pct, done, level, period, milestones: ms,
        curTxt: fmtVal(g, cur), targetTxt: fmtVal(g, g.target), startTxt: start != null ? fmtVal(g, start) : null,
        missing: missingText(g, cur, dir, done),
        projection: done ? null : projectionOf(g, series, cur, dir, ctx.today),
        doneDate: done ? ms[100] || ctx.today : null,
        daysLeft, monthly: isMonthly(g),
    };
}

// valor de partida ao criar a meta (peso, medida, tempo): o mais recente que existe hoje
function startValueFor(g, ctx) {
    const s = seriesOf({ ...g, type: typeOfGoal(g) }, ctx);
    if (!s.length) return null;
    if (typeOfGoal(g) === "cardio_tempo") return Math.min(...s.map((p) => p.v));
    return s[s.length - 1].v;
}

// contexto de cálculo a partir do estado do app
function goalCtx(data, sid, today) {
    const student = ((data && data.students) || []).find((s) => s.id === sid) || null;
    return {
        student, today,
        week: (data && data.workouts && data.workouts[sid]) || {},
        sessions: (data && data.sessions && data.sessions[sid]) || [],
        cardio: cardioList(data, sid),
    };
}

// dados do card de compartilhar de uma meta
function goalShareData(ev, name, today) {
    return { isGoal: true, name, targetDate: ev.done ? ev.doneDate : today, goal: { title: ev.title, curTxt: ev.curTxt, targetTxt: ev.targetTxt, startTxt: ev.startTxt, pct: ev.pct, missing: ev.missing, done: ev.done, monthly: ev.monthly, doneDate: ev.doneDate, createdAt: ev.goal.createdAt } };
}

const MS_TEXT = { 25: "Um quarto do caminho!", 50: "Metade do caminho!", 75: "Falta só um quarto!", 100: "META BATIDA!" };

export { goalShareData, TYPES, MEDIDAS, CARDIO_GROUPS, DISTS, LEVELS, MS_TEXT, typeOfGoal, isMonthly, evalGoal, startValueFor, goalCtx, titleOf, fmtVal, clock as fmtClockGoal, num as parseNum, secOf };
