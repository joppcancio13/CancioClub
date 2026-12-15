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

// atividades: as de rua usam GPS; as de academia só cronômetro e o km do painel no fim
const ACTIVITIES = [
    { key: "corrida", label: "Corrida", gps: true, maxSpeed: 9, unit: "pace" },
    { key: "caminhada", label: "Caminhada", gps: true, maxSpeed: 4.5, unit: "pace" },
    { key: "bike", label: "Bike", gps: true, maxSpeed: 25, unit: "speed" },
    { key: "esteira", label: "Esteira", gps: false, unit: "pace" },
    { key: "ergometrica", label: "Bike ergométrica", gps: false, unit: "speed" },
    { key: "eliptico", label: "Elíptico", gps: false, unit: "pace" },
];
const activityOf = (key) => ACTIVITIES.find((a) => a.key === key) || ACTIVITIES[0];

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
// "5:12 /km" (corrida, caminhada) ou "24,3 km/h" (bike) pra um registro salvo
function rateOf(entry) {
    const a = activityOf(entry.type), m = (Number(entry.km) || 0) * 1000, sec = Number(entry.durationSec) || (Number(entry.minutes) || 0) * 60;
    if (!m || !sec) return { v: "—", u: a.unit === "speed" ? "km/h" : "/km", label: a.unit === "speed" ? "velocidade" : "ritmo" };
    return a.unit === "speed" ? { v: fmtSpeed(m, sec), u: "km/h", label: "velocidade" } : { v: fmtPace((sec / m) * 1000), u: "/km", label: "ritmo" };
}

export { ACTIVITIES, activityOf, haversine, newTrack, addPoint, breakSegment, currentPace, simplify, packRoute, projectRoute, fmtKm, fmtClock, fmtPace, fmtSpeed, rateOf };
