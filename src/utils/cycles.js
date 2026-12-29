import { uid, uidShort } from "./misc";
import { exerciseCatalog } from "../data/exerciseCatalog";
import { resolveCatalog } from "./catalogMatch";
import { daySummary } from "./workout";
import { DAY_KEYS, inPhase, phaseAt, phasesOf, flatOf, viewWeek, viewNames, viewCardio, isoAt } from "./period";

// Periodização (v105): o leque de variações de cada movimento, o ciclo de 8 semanas e as operações que o
// professor faz na ficha. As contas de data e semana ficam em period.js.

// k: quanto a variação costuma render em relação ao movimento normal
const MOVES = {
    terra: {
        name: "Levantamento terra", first: "pausa", second: "deficit",
        forms: {
            main: { name: "Normal", k: 1, cue: "Barra colada na perna. Empurre o chão.", why: "É o movimento que você quer melhorar." },
            pausa: { name: "Com pausa", suf: "com pausa", k: 0.91, cue: "Tire a barra do chão e pare 2 segundos logo abaixo do joelho.", why: "Corrige o ponto em que a barra costuma fugir do corpo." },
            deficit: { name: "Em déficit", suf: "em déficit", k: 0.92, cue: "Em pé numa anilha ou degrau de 3 a 5 cm.", why: "Mais força pra tirar a barra do chão." },
            lenta: { name: "Descida lenta", suf: "com descida lenta", k: 0.85, cue: "Desça em 3 segundos, com a barra colada na perna.", why: "Mais controle e costas firmes." },
            blocos: { name: "Nos blocos", suf: "nos blocos", k: 1.05, cue: "Barra apoiada em blocos, logo abaixo do joelho.", why: "Força pra terminar o movimento, com mais carga." },
            veloc: { name: "Velocidade", suf: "de velocidade", k: 0.85, cue: "Suba o mais rápido que der sem perder a posição.", why: "Ensina a fazer força desde o primeiro instante." },
            sumo: { name: "Sumô", suf: "sumô", k: 0.92, cue: "Pés bem afastados e mãos por dentro das pernas.", why: "Alivia a lombar e exige mais do quadril." },
            romeno: { name: "Romeno", suf: "romeno", k: 0.72, cat: "glut_rdl", cue: "Comece em pé. Desça até o meio da canela, com o joelho quase parado.", why: "Reforça posterior de coxa e glúteo." },
        },
    },
    agachamento: {
        name: "Agachamento", first: "pausa", second: "lenta",
        forms: {
            main: { name: "Normal", k: 1, cue: "Pé inteiro no chão e tronco firme.", why: "É o movimento que você quer melhorar." },
            pausa: { name: "Com pausa", suf: "com pausa", k: 0.9, cue: "Pare 2 segundos embaixo, sem relaxar.", why: "Dá força e firmeza no fundo do movimento." },
            lenta: { name: "Descida lenta", suf: "com descida lenta", k: 0.87, cue: "Desça em 3 segundos e suba normal.", why: "Mais controle do joelho e do tronco." },
            caixa: { name: "Na caixa", suf: "na caixa", k: 0.9, cue: "Sente com controle na caixa e suba sem balançar.", why: "Ensina a usar o quadril e padroniza a profundidade." },
            frontal: { name: "Frontal", suf: "frontal", k: 0.78, cue: "Barra na frente dos ombros, cotovelos altos.", why: "Mais quadríceps e tronco mais em pé." },
            veloc: { name: "Velocidade", suf: "de velocidade", k: 0.85, cue: "Suba o mais rápido que der sem perder a posição.", why: "Ajuda a passar do ponto em que trava." },
        },
    },
    supino: {
        name: "Supino", first: "pausa", second: "fechado",
        forms: {
            main: { name: "Normal", k: 1, cue: "Escápulas presas no banco e pés firmes.", why: "É o movimento que você quer melhorar." },
            pausa: { name: "Com pausa", suf: "com pausa", k: 0.91, cue: "Pare 2 segundos com a barra no peito, sem relaxar.", why: "Dá força pra sair do peito, sem impulso." },
            fechado: { name: "Pegada fechada", suf: "com pegada fechada", k: 0.9, cue: "Mãos na largura dos ombros e cotovelos perto do corpo.", why: "Reforça o tríceps e o final do movimento." },
            lenta: { name: "Descida lenta", suf: "com descida lenta", k: 0.87, cue: "Desça em 3 segundos até o peito.", why: "Deixa a barra descer sempre no mesmo lugar." },
            inclinado: { name: "Inclinado", suf: "inclinado", k: 0.8, cat: "peit_supino_inclinado", cue: "Banco a 30 graus.", why: "Mais ombro e parte de cima do peito." },
            veloc: { name: "Velocidade", suf: "de velocidade", k: 0.85, cue: "Suba o mais rápido que der, com controle na descida.", why: "Ensina a fazer força desde o peito." },
        },
    },
    barra: {
        name: "Barra fixa", first: "pausa", second: "lenta",
        forms: {
            main: { name: "Normal", k: 1, cue: "Comece com o braço esticado e passe o queixo da barra.", why: "É o movimento que você quer melhorar." },
            pausa: { name: "Com pausa", suf: "com pausa", k: 0.93, cue: "Pare 2 segundos com o queixo acima da barra.", why: "Dá força no final da subida." },
            lenta: { name: "Descida lenta", suf: "com descida lenta", k: 0.92, cue: "Desça em 4 segundos até esticar o braço.", why: "É o que mais ajuda a ganhar repetições." },
            supinada: { name: "Supinada", suf: "supinada", k: 1, cat: "cost_barra_supinada", cue: "Palmas das mãos viradas pra você.", why: "Mais bíceps." },
            neutra: { name: "Neutra", suf: "neutra", k: 1, cat: "cost_barra_neutra", cue: "Palmas das mãos viradas uma pra outra.", why: "Mais leve pro ombro e pro cotovelo." },
        },
    },
};
const formOf = (mv, f) => (MOVES[mv] && MOVES[mv].forms[f]) || (MOVES[mv] && MOVES[mv].forms.main) || { name: "Normal", k: 1 };

// qual dos 4 movimentos é este exercício (null = não dá pra periodizar)
function moveOf(ex) {
    if (!ex) return null; if (ex.wk) return ex.wk.mv;
    const n = String(ex.name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), c = ex.catalogId || "";
    if (/bulgaro|hack|smith|goblet|maquina|halter|unilateral|afundo|step|gravitron|assistid/.test(n)) return null;
    if (/romeno|stiff|bom dia|inclinad|declinad/.test(n)) return null;
    if (/\bterra\b/.test(n) || c === "glut_levantamento_terra") return "terra";
    if (/agachamento/.test(n) || c === "quad_agachamento_livre") return "agachamento";
    if (/supino/.test(n) || c === "peit_supino_reto") return "supino";
    if (/\bbarra fixa\b/.test(n) || /^cost_barra_/.test(c)) return "barra";
    return null;
}

const r25 = (v) => Math.max(0, Math.round(v / 2.5) * 2.5);
// carga da semana. Na barra fixa a conta é sobre peso do corpo + carga extra, e o resultado é só a extra.
const loadFor = (mv, max, kg, pct, form) => { const k = formOf(mv, form).k; return mv === "barra" ? r25(((Number(kg) || 0) + (Number(max) || 0)) * pct * k - (Number(kg) || 0)) : r25((Number(max) || 0) * pct * k); };
const BASE = [["Técnica", "first", 4, "4", 0.72], ["Volume", "main", 5, "5", 0.7], ["Técnica", "second", 4, "4", 0.76], ["Leve", "main", 3, "3", 0.6], ["Força", "main", 4, "4", 0.775], ["Força", "main", 5, "3", 0.825], ["Pesado", "main", 4, "2", 0.875], ["Teste", "main", 1, "1", 1.03]];
const FOCUS = ["Técnica", "Volume", "Leve", "Força", "Pesado", "Teste"];
const newWeeks = (mv, max, kg) => BASE.map(([focus, f, sets, reps, pct]) => { const form = f === "main" ? "main" : MOVES[mv][f]; return { id: uidShort(), focus, form, sets, reps, pct, load: loadFor(mv, max, kg, pct, form) }; });
// novo máximo: recalcula as semanas a partir de `from`; carga escrita à mão (pct vazio) fica como está
const reload = (c, from = 0) => ({ ...c, weeks: c.weeks.map((w, i) => (i < from || !w.pct ? w : { ...w, load: loadFor(c.mv, c.max, c.kg, w.pct, w.form) })) });
// maior carga de trabalho já registrada
const bestLoad = (ex) => Math.max(0, ...[...(ex.history || []), ...(ex.past || [])].map((h) => daySummary(h).load || 0));

// ---------- ficha ----------
const clean = (e) => { const { wk, past, ...x } = e; return x; };
const tagged = (e, pid) => { const { ph, ...x } = e; return pid && pid !== "base" ? { ...x, ph: pid } : x; };
// garante que toda variação usada no ciclo existe como exercício, ao lado do principal
function ensureForms(week, cyc) {
    const out = { ...week };
    DAY_KEYS.forEach((k) => {
        const mains = (out[k] || []).filter((e) => e.cyc === cyc.id && !e.hid && !e.of); if (!mains.length) return;
        let l = out[k];
        mains.forEach((m) => [...new Set(cyc.weeks.map((w) => w.form))].filter((f) => f !== "main").forEach((f) => {
            if (l.some((e) => e.of === m.id && e.form === f)) return;
            const fm = formOf(cyc.mv, f);
            const sib = { id: uid(), name: m.name + " " + fm.suf, of: m.id, form: f, catalogId: fm.cat || m.catalogId, sets: 1, reps: "1", setPlan: [], history: [], ...(m.ph ? { ph: m.ph } : {}) };
            const at = l.findIndex((e) => e.id === m.id); l = [...l.slice(0, at + 1), sib, ...l.slice(at + 1)];
        }));
        out[k] = l;
    });
    return out;
}
// ids do exercício com as variações dele (o que sai, muda de lugar ou é trocado junto)
const groupIds = (list, id) => { const e = (list || []).find((x) => x.id === id), m = e && e.of ? e.of : id; return new Set((list || []).filter((x) => x.id === m || x.of === m).map((x) => x.id)); };

// fase que está sendo editada: a escolhida, senão a de hoje
const editPhase = (per, date, pick) => { const ph = phasesOf(per); if (!ph) return null; return (pick && ph.some((p) => p.id === pick) && pick) || phaseAt(per, date).phase.id; };
// separa a lista de um dia no que é da fase editada e no que fica guardado
const splitList = (per, list, pid) => { const mine = [], rest = []; (list || []).forEach((e) => (!per || inPhase(e, per, pid) ? mine : rest).push(e)); return [mine, rest]; };

const SPLITS = {
    copia: { name: "Igual à de agora", sub: "Começa como cópia; você muda o que quiser" },
    supinf: { name: "Superior e inferior", sub: "Separa os exercícios em parte de cima e parte de baixo" },
    ppl: { name: "Empurrar, puxar, pernas", sub: "Peito, ombro e tríceps; costas e bíceps; pernas" },
    corpo: { name: "Corpo todo", sub: "3 dias, cada um com um pouco de tudo" },
    vazia: { name: "Em branco", sub: "Você monta do zero, dia a dia" },
};
const UP = ["Peitoral", "Costas", "Ombros", "Bíceps", "Tríceps"], PUSH = ["Peitoral", "Ombros", "Tríceps"], PULL = ["Costas", "Bíceps"];
const groupOfEx = (e) => (resolveCatalog(e, exerciseCatalog) || {}).grupo || "";
function splitDays(kind, nDays) {
    if (kind === "supinf") { const two = [["Superior", 0], ["Inferior", 1]]; const ks = nDays >= 6 ? ["seg", "ter", "qua", "qui", "sex", "sab"] : ["seg", "ter", "qui", "sex"]; return ks.map((k, i) => ({ k, name: two[i % 2][0] + " " + "ABC"[Math.floor(i / 2)], g: two[i % 2][1] })); }
    if (kind === "ppl") { const t = ["Empurrar", "Puxar", "Pernas"]; const ks = nDays >= 6 ? ["seg", "ter", "qua", "qui", "sex", "sab"] : ["seg", "qua", "sex"]; return ks.map((k, i) => ({ k, name: t[i % 3] + (nDays >= 6 ? " " + "AB"[Math.floor(i / 3)] : ""), g: i % 3 })); }
    return ["seg", "qua", "sex"].map((k, i) => ({ k, name: "Corpo todo " + "ABC"[i], g: 0 }));
}
const bucket = (kind, e) => { const g = groupOfEx(e); return kind === "supinf" ? (UP.includes(g) ? 0 : 1) : kind === "ppl" ? (PUSH.includes(g) ? 0 : PULL.includes(g) ? 1 : 2) : 0; };

// monta a fase nova a partir da que está na ficha. Os exercícios entram com id novo e sem histórico (a
// última carga vem de `past`); quem está em ciclo continua no mesmo ciclo.
function addPhase({ per, week, names, cardio, date, from, kind, name, weeks }) {
    const src = viewWeek(per, week, date, from), id = "f" + uidShort();
    const raw = flatOf(week), rawOf = (e) => raw.find((x) => x.id === (e.wk ? e.wk.mainId : e.id)) || e;
    const copy = (e) => { const m = rawOf(e); const { of, form, hid, history, profNote, swap, ...x } = clean(m); return tagged({ ...x, id: uid(), setPlan: (m.setPlan || []).map((s) => ({ ...s, id: uidShort() })), history: [] }, id); };
    const add = {}; let nm = {};
    const srcNames = viewNames(per, names, date, from);
    if (kind === "copia") DAY_KEYS.forEach((k) => { add[k] = (src[k] || []).map(copy); if (srcNames[k]) nm[k] = srcNames[k]; });
    else if (kind !== "vazia") {
        const order = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"], days = splitDays(kind, order.filter((k) => (src[k] || []).length).length), seen = new Set(), turn = {};
        days.forEach((d) => { add[d.k] = []; nm[d.k] = d.name; });
        order.forEach((k) => (src[k] || []).forEach((e) => {
            const m = rawOf(e), n = String(m.name).trim().toLowerCase(); if (seen.has(n)) return; seen.add(n);
            const g = bucket(kind, m), ds = days.filter((d) => d.g === g), tk = kind === "corpo" ? "c" + groupOfEx(m) : "g" + g; if (!ds.length) return;
            const t = turn[tk] || 0; turn[tk] = t + 1; add[ds[t % ds.length].k].push(copy(e));
        }));
    }
    let wk = { ...week }; Object.keys(add).forEach((k) => { if (add[k].length) wk[k] = [...(wk[k] || []), ...add[k]]; });
    (per.cycles || []).forEach((c) => { wk = ensureForms(wk, c); });
    const ph = { id, name: String(name || "").trim() || SPLITS[kind].name, weeks: weeks || 4, names: nm, cardio: JSON.parse(JSON.stringify(viewCardio(per, cardio, date, from))) };
    return { id, week: wk, per: { ...per, phases: [...phasesOf(per), ph] } };
}
// exercício de uma fase que saiu: com registro, fica escondido (diário, recorde e evolução continuam); sem, some
// e a semana do ciclo segue contando: a variação leva junto a marca do ciclo do principal
const retire = (l) => l.filter((e) => (e.history || []).length).map((e) => { const { ph, ...x } = e, m = e.of && l.find((y) => y.id === e.of), cyc = e.cyc || (m && m.cyc); return { ...x, ...(cyc ? { cyc } : {}), hid: true }; });
const planOnly = (view) => { const o = {}; DAY_KEYS.forEach((k) => { const l = (view[k] || []).map((e) => { const { ph, cyc, of, form, ...x } = clean(e); return { ...x, history: [] }; }); if (l.length) o[k] = l; }); return o; };
const archiveOf = (label, view) => { const wk = planOnly(view); return Object.keys(wk).length ? { id: uid(), label, date: new Date().toISOString(), week: wk } : null; };

function removePhase({ per, week, date, id }) {
    const ph = phasesOf(per), i = ph.findIndex((p) => p.id === id), now = phaseAt(per, date);
    const arc = archiveOf(ph[i].name, viewWeek({ ...per, cycles: [] }, week, date, id)), wk = { ...week };
    DAY_KEYS.forEach((k) => { if (!wk[k]) return; const [mine, rest] = splitList(per, wk[k], id); wk[k] = [...rest, ...retire(mine)]; });
    const start = now.i > i ? isoAt(per.phaseStart, Math.max(1, Number(ph[i].weeks) || 1) * 7) : per.phaseStart;
    return { week: wk, arc, per: { ...per, phases: ph.filter((p) => p.id !== id), phaseStart: start } };
}
// acaba com as fases: fica a de hoje como a ficha normal
function endPhases({ per, week, names, cardio, date }) {
    const pid = phaseAt(per, date).phase.id, arcs = [], wk = { ...week };
    phasesOf(per).forEach((p) => { if (p.id !== pid) { const a = archiveOf(p.name, viewWeek({ ...per, cycles: [] }, week, date, p.id)); if (a) arcs.push(a); } });
    DAY_KEYS.forEach((k) => { if (!wk[k]) return; const [mine, rest] = splitList(per, wk[k], pid); wk[k] = [...mine.map((e) => tagged(e, null)), ...retire(rest.filter((e) => !e.hid)), ...rest.filter((e) => e.hid)]; });
    const { phases, phaseStart, ...p2 } = per;
    return { week: wk, arcs, per: p2, names: viewNames(per, names, date), cardio: viewCardio(per, cardio, date) };
}

export { MOVES, FOCUS, SPLITS, formOf, moveOf, loadFor, newWeeks, reload, bestLoad, clean, tagged, ensureForms, groupIds, editPhase, splitList, addPhase, removePhase, endPhases, planOnly };
