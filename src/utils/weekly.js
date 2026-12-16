// Cancio Club — check-in do dia e desafios da semana (16/dez).
//
// Check-in: recoveryLog[aluno][data].feel = { sono, energia, dor: 0|1|2, at } — mora junto da
// recuperação do dia, que já sincroniza por data (o aluno é o único que escreve).
// Desafios: 3 por semana (seg–dom), calculados do que o app já guarda; o alvo de cada um sai só do
// que veio ANTES da semana, então não muda no meio dela. Semana com os 3 batidos = 1 selo.
// Nada disso é guardado: os selos também são recalculados do histórico.

import { cardioList, secOf, mondayOf } from "./cardioStats";

const FEEL = {
    sono: { label: "Sono", opts: ["Ruim", "Ok", "Bom"] },
    energia: { label: "Energia", opts: ["Baixa", "Média", "Alta"] },
    dor: { label: "Dor", opts: ["Nenhuma", "Leve", "Forte"] },
};
const FEEL_KEYS = ["sono", "energia", "dor"];
const feelDone = (f) => !!f && FEEL_KEYS.every((k) => f[k] === 0 || f[k] === 1 || f[k] === 2);
function feelText(f) {
    if (!feelDone(f)) return "";
    const dor = f.dor === 0 ? "sem dor" : f.dor === 1 ? "dor leve" : "dor forte";
    return "sono " + FEEL.sono.opts[f.sono].toLowerCase() + " · energia " + FEEL.energia.opts[f.energia].toLowerCase() + " · " + dor;
}
const feelOf = (data, sid, date) => ((((data && data.recoveryLog) || {})[sid] || {})[date] || {}).feel || null;

const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const START = "2026-12-14"; // primeira semana com desafios

// os 3 desafios de uma semana (wk = segunda-feira, AAAA-MM-DD)
function challengesOf(data, sid, wk, weeklyTarget) {
    const end = addDays(wk, 6), inWeek = (d) => d >= wk && d <= end;
    const checkins = (((data && data.checkins) || {})[sid] || []);
    const cardio = cardioList(data, sid);
    const rl = (((data && data.recoveryLog) || {})[sid] || {});
    // treinos: a meta semanal da ficha (padrão 3)
    const tTarget = Math.max(1, Math.min(7, weeklyTarget || 3));
    const tCur = new Set(checkins.filter(inWeek)).size;
    // cardio: quem já faz cardio tem um alvo de minutos (média das 4 semanas anteriores + 10%, de 10 em 10);
    // quem não faz, só 1 atividade
    const prev = cardio.filter((e) => e.date >= addDays(wk, -28) && e.date < wk);
    const weekC = cardio.filter((e) => inWeek(e.date));
    let cardioC;
    if (prev.length >= 2) {
        const avg = prev.reduce((a, e) => a + secOf(e), 0) / 60 / 4;
        const target = Math.max(30, Math.min(300, Math.ceil((avg * 1.1) / 10) * 10));
        cardioC = { key: "cardio", title: "Somar " + target + " min de cardio", cur: Math.round(weekC.reduce((a, e) => a + secOf(e), 0) / 60), target, unit: "min" };
    } else cardioC = { key: "cardio", title: "Fazer 1 cardio", cur: weekC.length, target: 1, unit: "" };
    // check-in: 5 dias da semana
    const ckCur = Object.keys(rl).filter((d) => inWeek(d) && feelDone(rl[d].feel)).length;
    const list = [
        { key: "treinos", title: "Treinar " + tTarget + (tTarget === 1 ? " vez" : " vezes"), cur: tCur, target: tTarget, unit: "" },
        cardioC,
        { key: "checkin", title: "Fazer o check-in em 5 dias", cur: ckCur, target: 5, unit: "" },
    ].map((c) => ({ ...c, done: c.cur >= c.target, pct: Math.min(1, c.cur / c.target) }));
    return { week: wk, end, list, done: list.every((c) => c.done), count: list.filter((c) => c.done).length };
}

// selos: semanas fechadas (até a atual) com os 3 desafios batidos
function badgesOf(data, sid, today, weeklyTarget) {
    const out = [];
    for (let wk = START, cur = mondayOf(today); wk <= cur; wk = addDays(wk, 7)) {
        const c = challengesOf(data, sid, wk, weeklyTarget);
        if (c.done) out.push({ week: wk, end: c.end });
    }
    return out.reverse();
}

// texto curto da semana (ex.: "14–20 dez")
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function weekLabel(wk) { const a = new Date(wk + "T12:00:00"), b = new Date(addDays(wk, 6) + "T12:00:00"); return a.getMonth() === b.getMonth() ? a.getDate() + "–" + b.getDate() + " " + MO[b.getMonth()] : a.getDate() + " " + MO[a.getMonth()] + " – " + b.getDate() + " " + MO[b.getMonth()]; }

export { FEEL, FEEL_KEYS, feelDone, feelText, feelOf, challengesOf, badgesOf, weekLabel, mondayOf, addDays };
