// v94 — "Meus treinos": os treinos que o aluno monta ficam na ficha como dias extras. A chave é
// "o_<id>" (o antigo "livre", da v92, continua valendo como um deles). O nome vai em dayNames[chave];
// o resto (quando mexeu, apagado, sugerido como modelo, cópia de treino junto) fica em student.ownWk.
const isOwnKey = (k) => k === "livre" || String(k || "").indexOf("o_") === 0;

// a lista pra mostrar: mais novo primeiro; sem os apagados e (se pedido) sem as cópias de treino junto
function ownItems(week, names, meta, { withTmp = false } = {}) {
    const w = week || {}, nm = names || {}, mt = meta || {};
    return Object.keys(w).filter((k) => isOwnKey(k) && Array.isArray(w[k]) && w[k].length && !(mt[k] && mt[k].del) && (withTmp || !(mt[k] && mt[k].tmp)))
        .map((k) => {
            const last = w[k].reduce((m, e) => (e.history || []).reduce((mm, h) => (h && h.date > mm ? h.date : mm), m), "");
            const at = (mt[k] && mt[k].at) || w[k].reduce((m, e) => Math.max(m, e.planAt || 0), 0);
            return { key: k, name: String(nm[k] || "Meu treino"), n: w[k].length, last, at, sug: (mt[k] && mt[k].sug) || 0, tmp: !!(mt[k] && mt[k].tmp), from: (mt[k] && mt[k].from) || "" };
        })
        .sort((a, b) => b.at - a.at);
}

// soma das marcas dos dois lados: por treino, vale a mais nova
function mergeOwnMeta(a, b) {
    if (!a) return b; if (!b) return a;
    const out = { ...a };
    Object.entries(b).forEach(([k, v]) => { if (v && (!out[k] || (v.at || 0) > (out[k].at || 0))) out[k] = v; });
    return out;
}

// v94 — treino junto só conta no dia em que o aluno terminou um treino (ou registrou um cardio)
function togetherDone(list, sessions, cardio) {
    const ok = new Set([...(sessions || []).filter((x) => x && x.effort !== "descanso").map((x) => x.date), ...(cardio || []).map((x) => x && x.date)]);
    return (list || []).filter((e) => e && ok.has(e.date));
}

export { isOwnKey, ownItems, mergeOwnMeta, togetherDone };
