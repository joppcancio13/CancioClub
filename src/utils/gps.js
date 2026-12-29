// Cardio com GPS (15/dez): distância, ritmo e parciais calculados no próprio aparelho a partir dos
// pontos do navigator.geolocation. Tudo aqui é função pura sobre um "estado" serializável, pra poder
// guardar no aparelho a cada poucos segundos e retomar se o iPhone recarregar a página no meio da corrida.

const R = 6371000; // raio da Terra, metros
const rad = (d) => (d * Math.PI) / 180;
function haversine(a, b) {
    const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// atividades: as de rua usam GPS; as outras, só cronômetro. v103: `dist` é o que o aluno anota no fim
// ("km", "floors" = andares, "m" = metros, guardados em km; sem dist = só o tempo) e `unit`, como o ritmo aparece
const ACTIVITIES = [
    { key: "corrida", label: "Corrida", gps: true, maxSpeed: 9, unit: "pace", dist: "km" },
    { key: "caminhada", label: "Caminhada", gps: true, maxSpeed: 4.5, unit: "pace", dist: "km" },
    { key: "bike", label: "Bike", gps: true, maxSpeed: 25, unit: "speed", dist: "km" },
    { key: "esteira", label: "Esteira", gym: true, unit: "pace", dist: "km" },
    { key: "escada", label: "Escada", gym: true, unit: "floors", dist: "floors" },
    { key: "ergometrica", label: "Bike ergométrica", gym: true, unit: "speed", dist: "km" },
    { key: "eliptico", label: "Elíptico", gym: true, unit: "pace", dist: "km" },
    { key: "remo", label: "Remo", gym: true, unit: "p500", dist: "m" },
    { key: "corda", label: "Pular corda", gym: true, unit: "pace", dist: null },
    { key: "natacao", label: "Natação", unit: "p100", dist: "m" },
    { key: "volei", label: "Vôlei", unit: "pace", dist: null },
    { key: "futebol", label: "Futebol", unit: "pace", dist: null },
    { key: "luta", label: "Luta", unit: "pace", dist: null },
    { key: "danca", label: "Dança", unit: "pace", dist: null },
    { key: "outro", label: "Outro", unit: "pace", dist: null },
];
const activityOf = (key) => (key ? ACTIVITIES.find((a) => a.key === key) || ACTIVITIES[ACTIVITIES.length - 1] : ACTIVITIES[0]);
// registros sem `type` (antigos, ou do cardio da ficha): o tipo sai do nome escrito
const guessType = (txt) => {
    const s = String(txt || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return ([[/esteira/, "esteira"], [/escad|stair/, "escada"], [/elipt/, "eliptico"], [/ergom|spinning|bike indoor/, "ergometrica"], [/bike|bicic|pedal/, "bike"], [/\bremo\b|remoergo/, "remo"], [/\bcorda\b/, "corda"],
        [/natacao|\bnad(o|ar|ei)\b|piscina/, "natacao"], [/volei/, "volei"], [/futebol|futsal|society/, "futebol"], [/\bluta|boxe|muay|jiu|\bjudo|karate/, "luta"], [/danca|zumba|\bfit ?dance/, "danca"], [/camin/, "caminhada"], [/corr/, "corrida"]].find(([re]) => re.test(s)) || [0, "outro"])[1];
};
const activityFor = (e) => activityOf((e && e.type) || guessType(e && e.activity));

const MAX_ACC = 35; // m — ponto com precisão pior que isso é descartado
const MIN_STEP = 4; // m — abaixo disso é tremido do GPS parado; acumula até passar

function newTrack() { return { dist: 0, segs: [], last: null, splits: [], recent: [], acc: null, newSeg: true }; }

// pos: { coords: { latitude, longitude, accuracy }, timestamp }; moving: segundos em movimento até agora
function addPoint(s, pos, moving, activity) {
    const c = pos && pos.coords; if (!c) return s;
    s.acc = Math.round(c.accuracy || 0);
    if (!(c.accuracy <= MAX_ACC)) return s;
    const p = [Math.round(c.latitude * 1e6) / 1e6, Math.round(c.longitude * 1e6) / 1e6];
    const t = pos.timestamp || Date.now();
    if (!s.last || s.newSeg) { s.segs.push([p]); s.last = { p, t, moving }; s.newSeg = false; return s; }
    const d = haversine(s.last.p, p);
    if (d < MIN_STEP) return s;
    const dt = Math.max(1, (t - s.last.t) / 1000);
    // salto impossível pra atividade (GPS "pulou"): ignora o ponto. Depois de um buraco longo (tela
    // bloqueada no iPhone), o trecho entra em linha reta, desde que a velocidade média faça sentido.
    if (d / dt > (activityOf(activity).maxSpeed || 25)) return s;
    const before = s.dist;
    s.dist += d;
    // parcial: cada km fechado guarda o tempo em movimento daquele km (interpolado no ponto exato)
    const kmBefore = Math.floor(before / 1000), kmAfter = Math.floor(s.dist / 1000);
    for (let k = kmBefore + 1; k <= kmAfter; k++) {
        const f = (k * 1000 - before) / d;
        const at = s.last.moving + (moving - s.last.moving) * f;
        const prev = s.splits.reduce((n, x) => n + x, 0);
        s.splits.push(Math.round(at - prev));
    }
    s.segs[s.segs.length - 1].push(p);
    s.recent.push({ t: moving, d: s.dist });
    while (s.recent.length > 2 && s.recent[0].t < moving - 45) s.recent.shift();
    s.last = { p, t, moving };
    return s;
}
// pausa: o próximo ponto começa um trecho novo, sem contar a distância andada parado
function breakSegment(s) { s.newSeg = true; s.recent = []; return s; }

// ritmo atual: últimos ~45 s em movimento (segundos por km)
function currentPace(s) {
    const r = s.recent; if (r.length < 2) return null;
    const dd = r[r.length - 1].d - r[0].d, dt = r[r.length - 1].t - r[0].t;
    if (dd < 25 || dt < 8) return null;
    return (dt / dd) * 1000;
}

// Douglas-Peucker em metros (projeção plana local) — o percurso guardado fica leve
function simplify(pts, tol = 6) {
    if (pts.length < 3) return pts;
    const lat0 = rad(pts[0][0]);
    const xy = pts.map((p) => [rad(p[1]) * Math.cos(lat0) * R, rad(p[0]) * R]);
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
        const [a, b] = stack.pop();
        const [x1, y1] = xy[a], [x2, y2] = xy[b];
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
        let max = 0, idx = -1;
        for (let i = a + 1; i < b; i++) { const dist = Math.abs(dy * xy[i][0] - dx * xy[i][1] + x2 * y1 - y2 * x1) / len; if (dist > max) { max = dist; idx = i; } }
        if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
    }
    return pts.filter((_, i) => keep[i]);
}
// percurso pra guardar: trechos simplificados, 5 casas (~1 m), no máximo ~600 pontos no total
function packRoute(segs) {
    let tol = 6, out;
    do { out = segs.filter((g) => g.length > 1).map((g) => simplify(g, tol).map((p) => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5])); tol *= 1.6; }
    while (out.reduce((n, g) => n + g.length, 0) > 600 && tol < 200);
    return out;
}

// percurso → coordenadas de tela dentro de uma caixa w×h (mantém a proporção, centraliza)
function projectRoute(segs, w, h, pad = 0) {
    const all = (segs || []).flat(); if (all.length < 2) return [];
    const lat0 = rad(all.reduce((n, p) => n + p[0], 0) / all.length);
    const px = (p) => [rad(p[1]) * Math.cos(lat0), -rad(p[0])];
    const xy = all.map(px);
    const minX = Math.min(...xy.map((p) => p[0])), maxX = Math.max(...xy.map((p) => p[0]));
    const minY = Math.min(...xy.map((p) => p[1])), maxY = Math.max(...xy.map((p) => p[1]));
    const sw = maxX - minX || 1e-9, sh = maxY - minY || 1e-9;
    const k = Math.min((w - 2 * pad) / sw, (h - 2 * pad) / sh);
    const ox = (w - sw * k) / 2, oy = (h - sh * k) / 2;
    return segs.filter((g) => g.length > 1).map((g) => g.map((p) => { const [x, y] = px(p); return [ox + (x - minX) * k, oy + (y - minY) * k]; }));
}

// formatos
const fmtKm = (m) => String((Math.floor(m / 10) / 100).toFixed(2)).replace(".", ",");
const fmtClock = (sec) => { const s = Math.max(0, Math.round(sec)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(r).padStart(2, "0"); };
const fmtPace = (secPerKm) => (secPerKm && Number.isFinite(secPerKm) && secPerKm < 3600 ? fmtClock(secPerKm) : "—");
const fmtSpeed = (m, sec) => (m > 0 && sec > 0 ? String(Math.round((m / sec) * 3.6 * 10) / 10).replace(".", ",") : "—");
// ritmo por extenso. s = segundos por km (ou por andar, na escada)
const br = (v, d = 1) => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",");
function rateTxt(unit, s) {
    if (unit === "speed") return fmtSpeed(1000, s) + " km/h";
    if (unit === "floors") return (s > 0 ? br(60 / s) : "—") + " andares/min";
    if (unit === "p500") return fmtPace(s / 2) + " /500 m";
    if (unit === "p100") return fmtPace(s / 10) + " /100 m";
    return fmtPace(s) + " /km";
}
// quanto fez: { n, v: "45", u: "andares" }; null quando só tem o tempo
function amountOf(e) {
    const a = activityFor(e), fl = Number(e.floors) || 0, km = Number(e.km) || 0;
    if (a.dist === "floors" && fl) return { n: fl, v: String(fl), u: fl === 1 ? "andar" : "andares" };
    if (a.dist === "m" && km) return { n: km, v: Math.round(km * 1000).toLocaleString("pt-BR"), u: "m" };
    return km ? { n: km, v: km.toFixed(2).replace(".", ","), u: "km" } : null;
}
// "45 andares" ou "5,2 km", pros textos curtos (diário, lista de alunos)
function amountTxt(e, dec = 2) { const a = amountOf(e); return !a ? null : a.u === "km" ? br(a.n, dec) + " km" : a.v + " " + a.u; }
// "5:12 /km" (corrida, caminhada), "24,3 km/h" (bike), "7,5 andares/min" (escada) pra um registro salvo
function rateOf(entry) {
    const a = activityFor(entry), n = a.dist === "floors" ? Number(entry.floors) || 0 : Number(entry.km) || 0, sec = Number(entry.durationSec) || (Number(entry.minutes) || 0) * 60;
    const t = rateTxt(a.unit, n && sec ? sec / n : 0), i = t.indexOf(" ");
    return { v: t.slice(0, i), u: t.slice(i + 1), label: a.unit === "speed" ? "velocidade" : "ritmo" };
}

export { ACTIVITIES, activityOf, activityFor, guessType, amountOf, amountTxt, rateTxt, haversine, newTrack, addPoint, breakSegment, currentPace, simplify, packRoute, projectRoute, fmtKm, fmtClock, fmtPace, fmtSpeed, rateOf };
