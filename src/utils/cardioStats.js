// Cardio — etapa 2 (15/dez): histórico, totais, recordes e melhores marcas, tudo calculado em cima do
// cardioLog do aluno (já com as atividades apagadas fora). Registros antigos (antes do GPS) não têm
// `type`: o tipo sai do nome da atividade.
import { activityOf } from "./gps";

const removedSet = (m) => new Set(Object.entries(m || {}).filter(([, t]) => t > 0).map(([id]) => id));
const guessType = (txt) => { const s = String(txt || "").toLowerCase(); return /esteira/.test(s) ? "esteira" : /el[ií]pt/.test(s) ? "eliptico" : /ergom|spinning|bike indoor/.test(s) ? "ergometrica" : /bike|bicic|pedal/.test(s) ? "bike" : /camin/.test(s) ? "caminhada" : /corr/.test(s) ? "corrida" : "outro"; };
const typeOf = (e) => e.type || guessType(e.activity);
const secOf = (e) => Number(e.durationSec) || (Number(e.minutes) || 0) * 60;
const kmOf = (e) => Number(e.km) || 0;

// grupos que fazem sentido comparar entre si (recordes, gráfico): esteira conta como corrida
const GROUPS = [
    { key: "corrida", label: "Corrida", types: ["corrida", "esteira"], unit: "pace" },
    { key: "caminhada", label: "Caminhada", types: ["caminhada"], unit: "pace" },
    { key: "bike", label: "Bike", types: ["bike", "ergometrica"], unit: "speed" },
    { key: "outro", label: "Outros", types: ["eliptico", "outro"], unit: "pace" },
];
const groupOf = (e) => { const t = typeOf(e); return GROUPS.find((g) => g.types.includes(t)) || GROUPS[3]; };

// lista do aluno, mais recente primeiro, sem as apagadas
function cardioList(data, sid) {
    const st = ((data && data.students) || []).find((s) => s.id === sid);
    const gone = removedSet(st && st.removedCardio);
    const list = ((data && data.cardioLog && data.cardioLog[sid]) || []).filter((e) => e && !gone.has(e.id));
    return list.map((e, i) => ({ e, i })).sort((a, b) => (a.e.date === b.e.date ? b.i - a.i : a.e.date < b.e.date ? 1 : -1)).map((x) => x.e);
}

const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function mondayOf(dateIso) { const d = new Date(dateIso + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); }
function sum(list) { return { km: list.reduce((n, e) => n + kmOf(e), 0), sec: list.reduce((n, e) => n + secOf(e), 0), count: list.length }; }
function totals(list, today) {
    const mon = mondayOf(today), month = today.slice(0, 7), year = today.slice(0, 4);
    return { week: sum(list.filter((e) => e.date >= mon && e.date <= today)), month: sum(list.filter((e) => e.date.slice(0, 7) === month)), year: sum(list.filter((e) => e.date.slice(0, 4) === year)), all: sum(list) };
}
// km por semana nas últimas N semanas (a mais antiga primeiro)
function weeklyKm(list, today, weeks = 8) {
    const out = []; const d = new Date(mondayOf(today) + "T12:00:00");
    for (let k = weeks - 1; k >= 0; k--) { const s = new Date(d); s.setDate(d.getDate() - 7 * k); const a = iso(s); const e = new Date(s); e.setDate(s.getDate() + 6); const b = iso(e); out.push({ start: a, km: list.filter((x) => x.date >= a && x.date <= b).reduce((n, x) => n + kmOf(x), 0) }); }
    return out;
}

// melhores marcas de UMA atividade: menor tempo pra N km seguidos (pelas parciais do GPS). Sem
// parciais (esteira, registro manual), a atividade inteira conta pra distância que ela cobre "redonda".
const EFFORTS = [[1, "1 km"], [5, "5 km"], [10, "10 km"], [21, "21 km"]];
function effortsOf(e) {
    const out = {}, sp = Array.isArray(e.splits) ? e.splits : [];
    EFFORTS.forEach(([n]) => {
        if (sp.length >= n) { let best = Infinity, run = 0; for (let i = 0; i < sp.length; i++) { run += sp[i]; if (i >= n) run -= sp[i - n]; if (i >= n - 1) best = Math.min(best, run); } out[n] = best; }
        else if (!sp.length && kmOf(e) >= n && kmOf(e) < n * 1.1 && secOf(e)) out[n] = Math.round((secOf(e) * n) / kmOf(e));
    });
    return out;
}
const avgPace = (e) => (kmOf(e) >= 1 && secOf(e) ? secOf(e) / kmOf(e) : null); // s/km

// recordes de um grupo; cada um aponta pra atividade que o fez
function recordsOf(list, group) {
    const g = GROUPS.find((x) => x.key === group) || GROUPS[0];
    const mine = list.filter((e) => groupOf(e).key === g.key);
    const rec = { efforts: {}, longest: null, bestAvg: null, longestTime: null };
    mine.forEach((e) => {
        if (g.unit === "pace") { const ef = effortsOf(e); Object.entries(ef).forEach(([n, s]) => { if (!rec.efforts[n] || s < rec.efforts[n].sec) rec.efforts[n] = { sec: s, id: e.id, date: e.date }; }); }
        if (kmOf(e) && (!rec.longest || kmOf(e) > rec.longest.km)) rec.longest = { km: kmOf(e), id: e.id, date: e.date };
        const p = avgPace(e); if (p && (!rec.bestAvg || p < rec.bestAvg.pace)) rec.bestAvg = { pace: p, id: e.id, date: e.date };
        if (secOf(e) && (!rec.longestTime || secOf(e) > rec.longestTime.sec)) rec.longestTime = { sec: secOf(e), id: e.id, date: e.date };
    });
    return rec;
}

// que recordes uma atividade nova bateu, comparando com as anteriores do mesmo grupo (precisa de
// histórico: a primeira atividade de um grupo não vira "recorde" de tudo)
function newRecords(entry, before) {
    const g = groupOf(entry);
    const prev = before.filter((e) => e.id !== entry.id && groupOf(e).key === g.key);
    if (!prev.length) return [];
    const r = recordsOf(prev, g.key), out = [];
    if (g.unit === "pace") { const ef = effortsOf(entry); EFFORTS.forEach(([n, l]) => { if (ef[n] && r.efforts[n] && ef[n] < r.efforts[n].sec) out.push("Melhor " + l); else if (ef[n] && !r.efforts[n] && n > 1) out.push("Primeiros " + l); }); }
    if (kmOf(entry) && r.longest && kmOf(entry) > r.longest.km) out.push("Maior distância");
    const p = avgPace(entry); if (p && r.bestAvg && p < r.bestAvg.pace) out.push(g.unit === "speed" ? "Maior velocidade média" : "Melhor ritmo médio");
    // o mais importante primeiro (é o que vai no card): distância longa > maior distância > ritmo > 1 km
    const rank = (l) => (/21 km/.test(l) ? 0 : /10 km/.test(l) ? 1 : / 5 km/.test(l) ? 2 : /distância/.test(l) ? 3 : /ritmo|velocidade/.test(l) ? 4 : 5);
    return out.sort((x, y) => rank(x) - rank(y));
}

// pontos do gráfico de evolução: ritmo médio (ou velocidade, na bike) das últimas atividades com km
function trendOf(list, group, n = 12) {
    const g = GROUPS.find((x) => x.key === group) || GROUPS[0];
    return list.filter((e) => groupOf(e).key === g.key && avgPace(e)).slice(0, n).reverse()
        .map((e) => ({ date: e.date, id: e.id, v: g.unit === "speed" ? 3600 / avgPace(e) : avgPace(e) }));
}

export { GROUPS, EFFORTS, typeOf, groupOf, secOf, kmOf, cardioList, totals, weeklyKm, effortsOf, avgPace, recordsOf, newRecords, trendOf, mondayOf, activityOf };

// ---------- foto do painel (16/dez) ----------
// comprovante opcional do registro manual (esteira, bike...): só a foto, nada é lido dela.
// Comprimida aqui (720 px, JPEG 0,72 — uns 60–100 KB) e enviada pro Storage do Supabase pela função
// do aluno; a atividade guarda só o link (o cadastro e o armazenamento do aparelho não incham).
export const readPanelPhoto = (file) => new Promise((res, rej) => {
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const S = 720, c = document.createElement("canvas"); const k = Math.min(1, S / Math.max(img.width, img.height)); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.72)); }; img.src = r.result; };
    r.readAsDataURL(file);
});
