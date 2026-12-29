import { DAYS, NON_COUNTING_KINDS } from "../styles/tokens";
import { uidShort } from "./misc";
import { amountTxt } from "./gps";
import { bodyOf, diaryKcal } from "./calories";
import { flatOf, pastOf, viewNames } from "./period";

const sortedHistory = (h) => [...h].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
function defaultSetPlan(n, reps) { const c = Math.max(1, parseInt(n) || 1); return Array.from({ length: c }).map(() => ({ id: uidShort(), kind: "working", reps: reps || "10" })); }
function planSummary(ex) {
    if (!ex.setPlan || !ex.setPlan.length)
        return `${ex.sets}×${ex.reps}`;
    // aquecimento e reconhecimento saem da conta das séries de trabalho (as mesmas regras das
    // pastilhas do card) — antes o reconhecimento entrava como série de trabalho no "3×(...)"
    const warm = ex.setPlan.filter((s) => s.kind === "warmup").length;
    const recon = ex.setPlan.filter((s) => s.kind === "recon").length;
    const work = ex.setPlan.filter((s) => s.kind !== "warmup" && s.kind !== "recon");
    const seq = work.map((s) => s.reps).join("·");
    const parts = [warm ? `${warm} aquec.` : "", recon ? `${recon} reconh.` : "", work.length ? `${work.length}×(${seq})` : ""].filter(Boolean);
    return parts.join(" + ");
}
// interpreta a meta de reps de uma série: "8-12" (zona) -> teto 12; "10" (fixo) -> 10
function repsCeiling(targetReps) {
    if (targetReps == null)
        return null;
    const s = String(targetReps).trim();
    const range = s.match(/(\d+)\s*-\s*(\d+)/);
    if (range)
        return parseInt(range[2], 10);
    const n = parseInt(s, 10);
    return isNaN(n) ? null : n;
}
// interpreta reps que podem vir como número puro OU como string de técnica avançada ("12+4+3", "4/4/4") -> soma as parcelas
function parseReps(val) {
    if (typeof val === "number")
        return val;
    if (val == null)
        return null;
    const parts = String(val).split(/[+/]/).map((p) => parseInt(p.trim(), 10)).filter((n) => !isNaN(n));
    return parts.length ? parts.reduce((a, b) => a + b, 0) : null;
}
// Um "entry" de histórico pode ser antigo (achatado: {date,load,reps}) ou novo ({date, entries:[{setId,kind,load,reps}]}).
// daySummary deriva um par {load,reps} representativo do dia = a série de TRABALHO mais pesada (ignora aquecimento).
function daySummary(h) {
    if (Array.isArray(h.entries) && h.entries.length) {
        const working = h.entries.filter((e) => !NON_COUNTING_KINDS.has(e.kind) && typeof e.load === "number");
        // sem série de trabalho registrada nesse dia (só aquecimento) -> não vira referência de
        // recorde nem de tonelagem; cair pro aquecimento aqui contaminaria maxLoad em addLoad
        if (!working.length)
            return { load: 0, reps: null, volume: 0 };
        const top = working.reduce((a, b) => (b.load > a.load ? b : a));
        const volume = working.reduce((sum, e) => { const r = parseReps(e.reps); return sum + (r != null ? e.load * r : 0); }, 0);
        return { load: top.load, reps: parseReps(top.reps), volume };
    }
    const flatReps = parseReps(h.reps);
    const flatVolume = (h.load || 0) * (flatReps || 0);
    return { load: h.load || 0, reps: flatReps, volume: flatVolume };
}
// melhor carga já registrada por exercício (agrupado por nome, já que o mesmo exercício pode
// aparecer em mais de um dia da semana como registros separados) — só olha a semana atual do
// aluno, não os arquivos antigos, pra manter simples e sempre em dia com o plano vigente
function computeRecords(week) {
    const groups = {};
    DAYS.forEach((d) => {
        (week[d.key] || []).forEach((ex) => {
            const key = ex.name.trim().toLowerCase();
            if (!groups[key])
                groups[key] = { name: ex.name, best: null, date: null };
            sortedHistory(ex.history).forEach((h) => {
                const { load } = daySummary(h);
                if (typeof load === "number" && load > 0 && (groups[key].best == null || load > groups[key].best)) {
                    groups[key].best = load;
                    groups[key].date = h.date;
                }
            });
        });
    });
    return Object.values(groups).filter((g) => g.best != null).sort((a, b) => (a.date < b.date ? 1 : -1));
}
// diário de treino: um "feed" por data, montado em cima do que já existe espalhado (sessions marca
// os dias finalizados; workouts/cardioLog/recoveryLog dão o detalhe de cada um). isRecord olha se
// aquela carga bateu tudo que veio ANTES daquela data — é o mesmo espírito do checkPR do addLoad,
// só que revisitando o passado em vez de checar na hora.
function buildDiary(data, studentId) {
    const sessions = (data && data.sessions && data.sessions[studentId]) || [];
    const workouts = (data && data.workouts && data.workouts[studentId]) || emptyWeek();
    const stu = ((data && data.students) || []).find((x) => x.id === studentId);
    const goneC = new Set(Object.entries((stu && stu.removedCardio) || {}).filter(([, t]) => t > 0).map(([id]) => id));
    const cardioLog = ((data && data.cardioLog && data.cardioLog[studentId]) || []).filter((c) => c && !goneC.has(c.id));
    const recoveryLog = (data && data.recoveryLog && data.recoveryLog[studentId]) || {};
    const dayNames = (data && data.dayNames && data.dayNames[studentId]) || {};
    const per = stu && stu.per, all = per ? flatOf(workouts) : null; // v105: ciclo e fases
    // 15/dez: dia só de cardio (corrida pelo GPS, esteira…) sem treino finalizado também vira um dia do diário
    const sessDates = new Set(sessions.map((s) => s.date));
    const cardioDays = [...new Set(cardioLog.filter((c) => !sessDates.has(c.date)).map((c) => c.date))].map((date) => {
        const cs = cardioLog.filter((c) => c.date === date);
        const recovery = recoveryLog[date];
        const label = cs.map((c) => c.activity + (amountTxt(c, 1) ? " " + amountTxt(c, 1) : "")).join(" + ");
        return { id: "cardio-" + date, date, day: null, cardioOnly: true, dayLabel: label || "Cardio", exercises: [], cardio: cs, durationSec: cs.reduce((n, c) => n + (Number(c.durationSec) || (Number(c.minutes) || 0) * 60), 0), recovery: recovery && (recovery.hydration || recovery.sleep || recovery.mobility) ? recovery : null, hasRecord: false };
    });
    const out = [...sessions.map((s) => ({ s })), ...cardioDays.map((c) => ({ c }))].sort((a, b) => ((a.s || a.c).date < (b.s || b.c).date ? 1 : -1)).map(({ s, c }) => {
        if (c) return c;
        const dayInfo = DAYS.find((d) => d.key === s.day);
        // sem nome próprio: "Treino de segunda" (antes ficava só "Segunda", e um treino de segunda feito na
        // quinta parecia ter sido feito na segunda)
        const dayLabel = (per ? viewNames(per, dayNames, s.date) : dayNames)[s.day] || (s.effort === "descanso" ? "Descanso" : dayInfo ? "Treino de " + dayInfo.full.toLowerCase() : s.day);
        const exercises = (workouts[s.day] || []).map((ex) => {
            const h = dayEntry(ex.history, s.date);
            if (!h)
                return null;
            const { load, reps } = daySummary(h);
            if (!load)
                return null;
            const priorBest = [...(ex.history || []), ...(all ? pastOf(all, ex) : [])]
                .filter((hh) => hh.date < s.date)
                .map((hh) => daySummary(hh).load)
                .filter((v) => typeof v === "number")
                .reduce((m, v) => (m == null || v > m ? v : m), null);
            const sets = (h.entries || []).filter((en) => en.kind !== "warmup" && en.kind !== "recon").length;
            // mesmo critério da celebração (utils/records): salto > 12 kg é tratado como erro, não recorde
            return { name: ex.name, load, reps, sets, isRecord: priorBest != null && load > priorBest && load - priorBest <= 12 };
        }).filter(Boolean);
        const cardio = cardioLog.filter((c) => c.date === s.date);
        const recovery = recoveryLog[s.date];
        const hasRecovery = !!(recovery && (recovery.hydration || recovery.sleep || recovery.mobility));
        return { ...s, dayLabel, exercises, cardio, recovery: hasRecovery ? recovery : null, hasRecord: exercises.some((e) => e.isRecord) };
    });
    // 16/dez: calorias estimadas do dia (treino guardado ou estimado + cardio)
    const kg = (bodyOf(stu) || {}).kg;
    return out.map((e) => ({ ...e, kcal: diaryKcal(e, kg), kcalTreino: e.cardioOnly ? null : diaryKcal({ ...e, cardio: [] }, kg) })); // kcalTreino: só a musculação (card do treino)
}
const currentLoad = (ex) => { const h = sortedHistory(ex.history); return h.length ? daySummary(h[h.length - 1]).load : 0; };
const lastReps = (ex) => { const h = sortedHistory(ex.history); for (let i = h.length - 1; i >= 0; i--) {
    const r = daySummary(h[i]).reps;
    if (r != null)
        return r;
} return null; };
function emptyWeek() { const w = {}; DAYS.forEach((d) => (w[d.key] = [])); return w; }
// séries de TRABALHO previstas x feitas no dia (aquecimento/reconhecimento não contam)
function workingProgress(list, dayDate) {
    let total = 0, done = 0;
    (list || []).forEach((ex) => {
        const planned = Array.isArray(ex.setPlan) && ex.setPlan.length ? ex.setPlan.filter((p) => !NON_COUNTING_KINDS.has(p.kind)).length : (parseInt(ex.sets) || 0);
        const h = dayEntry(ex.history, dayDate);
        const d = h ? (Array.isArray(h.entries) && h.entries.length ? h.entries.filter((e) => !NON_COUNTING_KINDS.has(e.kind) && typeof e.load === "number").length : (typeof h.load === "number" ? 1 : 0)) : 0;
        total += Math.max(planned, d); done += d;
    });
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}
export { sortedHistory, defaultSetPlan, planSummary, repsCeiling, parseReps, daySummary, computeRecords, buildDiary, currentLoad, lastReps, emptyWeek, workingProgress };
// registro de UM dia no histórico de um exercício: o que tem séries (entries) ganha do formato antigo
// achatado — podem existir os dois na mesma data, e `find(date)` pegava o antigo (sem séries)
function dayEntry(history, date) {
    const items = (history || []).filter((h) => h && h.date === date);
    return items.find((h) => Array.isArray(h.entries) && h.entries.length) || items[0];
}
export { dayEntry };
