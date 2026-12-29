// Periodização (v105): ciclo de força por exercício e fases da divisão de treino.
// Arquivo sem dependências: a mesma cópia fica em supabase/functions/push/period.js.
//
// Tudo mora no cadastro da pessoa, em `per`:
//   { at, cycles: [{ id, mv, max, kg, at, start, adj, weeks: [{ focus, form, sets, reps, pct, load }] }],
//     phases: [{ id, name, weeks, names, cardio }], phaseStart: "segunda-feira ISO" }
// e em marcas nos exercícios da ficha:
//   ph   fase a que pertence (sem marca = a primeira fase)
//   cyc  ciclo que o exercício principal segue
//   of   é uma variação do exercício com esse id; form diz qual (pausa, déficit…)
//   hid  saiu da ficha, mas o histórico continua valendo
// Cada variação é um exercício de verdade, com o próprio histórico: recorde e evolução nunca misturam.
// Nada disso precisa ser gravado na virada da semana: a semana e a fase saem da data e do histórico.

const DAY_KEYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
const isoAt = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const mondayOf = (iso) => isoAt(iso, -((new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7));
const weeksBetween = (a, b) => Math.floor((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / (7 * 864e5) + 1e-6);
const lc = (s) => String(s || "").trim().toLowerCase();

// ---------- fases ----------
const phasesOf = (per) => (per && Array.isArray(per.phases) && per.phases.length ? per.phases : null);
// em que fase a data cai: { i, phase, week (1…), start, end }. Depois da última, fica na última.
function phaseAt(per, date) {
    const ph = phasesOf(per); if (!ph) return null;
    let start = per.phaseStart || mondayOf(date), left = Math.max(0, weeksBetween(start, mondayOf(date)));
    for (let i = 0; i < ph.length; i++) {
        const n = Math.max(1, Number(ph[i].weeks) || 1);
        if (left < n || i === ph.length - 1) return { i, phase: ph[i], week: Math.min(n, left + 1), weeks: n, start, end: isoAt(start, n * 7 - 1), over: left >= n };
        left -= n; start = isoAt(start, n * 7);
    }
    return null;
}
function phaseStartOf(per, i) { const ph = phasesOf(per) || []; let s = per.phaseStart; for (let k = 0; k < i; k++) s = isoAt(s, Math.max(1, Number(ph[k].weeks) || 1) * 7); return s; }
const phaseIdOf = (ex, per) => { const ph = phasesOf(per); if (!ph) return null; return ex.ph && ph.some((p) => p.id === ex.ph) ? ex.ph : ex.ph ? "?" : ph[0].id; };
const inPhase = (ex, per, pid) => !ex.hid && (!phasesOf(per) || phaseIdOf(ex, per) === pid);

// ---------- ciclo ----------
const worked = (h, cyc) => {
    if (!h || h.date < cyc.start) return false;
    if (Array.isArray(h.entries)) return h.entries.some((e) => e && e.kind !== "warmup" && e.kind !== "recon" && typeof e.load === "number" && !(typeof e.at === "number" && e.at < cyc.at));
    return typeof h.load === "number" && h.date > cyc.start;
};
const flatOf = (raw) => DAY_KEYS.flatMap((k) => (raw && raw[k]) || []);
// quantas semanas do ciclo já ficaram pra trás. Só conta semana em que treinou: faltou, o ciclo espera.
// A semana muda na segunda-feira, então repetir o exercício na mesma semana não pula nada.
function cycleStep(cyc, raw, date) {
    const all = flatOf(raw), mains = new Set(all.filter((e) => e.cyc === cyc.id).map((e) => e.id));
    const mons = new Set();
    all.forEach((e) => { if (mains.has(e.id) || mains.has(e.of)) (e.history || []).forEach((h) => { if (worked(h, cyc)) mons.add(mondayOf(h.date)); }); });
    const cur = mondayOf(date), past = [...mons].filter((m) => m < cur).length;
    const i = Math.max(0, past + (Number(cyc.adj) || 0));
    return { i, trained: mons.has(cur), over: i >= cyc.weeks.length };
}
const r25 = (v) => Math.max(0, Math.round(v / 2.5) * 2.5);
// aquecimento da ficha (ou um padrão, se ela não tiver) + as séries da semana, cada uma com a carga
function planFor(cyc, wk, base) {
    let warm = (base || []).filter((s) => s.kind === "warmup" || s.kind === "recon");
    if (!warm.length) warm = [{ id: "cw", kind: "warmup", reps: "5" }, { id: "cr1", kind: "recon", reps: "3" }, { id: "cr2", kind: "recon", reps: "1" }];
    const rec = warm.filter((s) => s.kind === "recon").length, kg = cyc.mv === "barra" ? Number(cyc.kg) || 0 : 0;
    const loads = {}; let r = 0;
    warm.forEach((s) => { const f = s.kind === "warmup" ? 0.5 : (r++, rec < 2 ? 0.85 : 0.7 + (0.18 * (r - 1)) / (rec - 1)); loads[s.id] = kg ? r25((wk.load || 0) * (s.kind === "warmup" ? 0 : f)) : r25((wk.load || 0) * f); });
    const work = Array.from({ length: Math.max(1, Number(wk.sets) || 1) }, (_, i) => { const id = "c" + (i + 1); loads[id] = Number(wk.load) || 0; return { id, kind: "working", reps: String(wk.reps) }; });
    return { setPlan: [...warm, ...work], loads };
}

// histórico do mesmo exercício guardado em outra fase (só existe pra quem tem fases)
const pastOf = (all, ex) => { const n = lc(ex.name); const o = []; all.forEach((e) => { if (e.id !== ex.id && (e.hid || (e.ph || "") !== (ex.ph || "")) && lc(e.name) === n) o.push(...(e.history || [])); }); return o; };

// a ficha que vale numa data (ou numa fase escolhida, pro professor editar): só os exercícios da fase, e
// cada exercício em ciclo na forma da semana. Sem periodização, devolve a própria ficha.
function viewWeek(per, raw, date, phaseId) {
    if (!per || !raw) return raw;
    const now = phaseAt(per, date), pid = phaseId || (now && now.phase.id), all = flatOf(raw), out = { ...raw };
    DAY_KEYS.forEach((k) => {
        if (!Array.isArray(raw[k])) return;
        const list = raw[k].filter((e) => inPhase(e, per, pid));
        out[k] = list.filter((e) => !e.of).map((ex) => {
            const wp = (e) => { const past = pastOf(all, e); return past.length ? { ...e, past } : e; };
            const cyc = ex.cyc && (per.cycles || []).find((c) => c.id === ex.cyc);
            if (!cyc || !cyc.weeks.length) return wp(ex);
            const st = cycleStep(cyc, raw, date), base = { cycId: cyc.id, mv: cyc.mv, mainId: ex.id, n: cyc.weeks.length };
            if (st.over) return { ...wp(ex), wk: { ...base, over: true } };
            const w = cyc.weeks[st.i], t = w.form === "main" ? ex : list.find((e) => e.of === ex.id && e.form === w.form) || ex;
            const p = planFor(cyc, w, ex.setPlan);
            return { ...wp(t), rest: t.rest || ex.rest, note: t.note || ex.note, setPlan: p.setPlan, sets: Math.max(1, Number(w.sets) || 1), reps: String(w.reps), wk: { ...base, i: st.i, focus: w.focus, form: w.form, load: Number(w.load) || 0, loads: p.loads, trained: st.trained } };
        });
    });
    return out;
}
const ownKeys = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => !DAY_KEYS.includes(k)));
// nomes dos dias e dias de cardio da fase
function viewNames(per, names, date, phaseId) { const ph = phasesOf(per); if (!ph) return names || {}; const p = phaseId ? ph.find((x) => x.id === phaseId) : phaseAt(per, date).phase; return p && p.names ? { ...ownKeys(names), ...p.names } : names || {}; }
function viewCardio(per, cardio, date, phaseId) { const ph = phasesOf(per); if (!ph) return cardio || {}; const p = phaseId ? ph.find((x) => x.id === phaseId) : phaseAt(per, date).phase; return p && p.cardio ? p.cardio : cardio || {}; }

export { DAY_KEYS, isoAt, mondayOf, phasesOf, phaseAt, phaseStartOf, phaseIdOf, inPhase, cycleStep, planFor, pastOf, flatOf, viewWeek, viewNames, viewCardio };
