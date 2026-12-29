import React, { useState, useEffect, useRef } from "react";
import { C, F, SIL_URL, SIL_SMALL_URL, SELO_URL, NON_COUNTING_KINDS, SHARE_PHRASES } from "../../styles/tokens";
import { computeDayRecords } from "../../utils/records";
import { activityFor, amountOf, projectRoute, fmtClock, fmtPace, fmtSpeed, rateOf } from "../../utils/gps";
import { drawFormat } from "./cardFormats";

/* Rodada 13 — card de compartilhamento do treino do dia (story 1080×1920):
   "card" = Pastilhas em fundo preto · "numeros" e "pastilhas" = figurinhas PNG transparentes
   (estilo Strava) que podem ir sobre a foto do próprio aluno. Exporta sempre PNG em tamanho cheio. */

const W = 1080, H = 1920;
const INK = "#05060A", TEXT = "#F2F5FA", MUTED = "#7D8698";
const num = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
const kg = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10).replace(".", ","));
const thousands = (v) => Math.round(v).toLocaleString("pt-BR");
const WD = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"], MO = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const dateTag = (iso) => { if (!iso) return ""; const [y, m, d] = iso.split("-").map(Number); return `${WD[new Date(y, m - 1, d).getDay()]} · ${d} ${MO[m - 1]}`; };

function summarize(data, showMissing = true) {
    const date = data.targetDate;
    const recs = data.records || computeDayRecords(data.exercises || [], date);
    const recIds = new Set(recs.map((r) => r.id));
    let sets = 0, volume = 0;
    const rows = [];
    (data.exercises || []).forEach((ex) => {
        // o registro do dia COM séries; dois registros na mesma data (um antigo, achatado) pegavam o errado
        const dayItems = (ex.history || []).filter((x) => x.date === date);
        const h = dayItems.find((x) => Array.isArray(x.entries) && x.entries.length) || dayItems[0];
        const es = h && h.entries ? h.entries.filter((e) => !NON_COUNTING_KINDS.has(e.kind)) : [];
        const planPlan = Array.isArray(ex.setPlan) ? ex.setPlan.filter((x) => !NON_COUNTING_KINDS.has(x.kind)).length : 0;
        const planned = Math.max(es.length, planPlan || Number(ex.sets) || 0, 1);
        let best = null;
        es.forEach((e) => { const l = num(e.load), r = num(e.reps) || 0; if (l != null) { volume += l * r; if (best == null || l > best) best = l; } });
        sets += es.length;
        rows.push({ id: ex.id, name: ex.name, load: best, sets: es.length, planned, reps: ex.reps, pr: recIds.has(ex.id) });
    });
    // design v3 (24c): o que não foi feito fica FORA do card por padrão — exercício sem série some e as
    // pastilhas apagadas das séries que faltaram também. A chave "Mostrar o que ficou de fora" devolve tudo.
    const missing = { exercises: rows.filter((r) => r.sets === 0).length, sets: rows.reduce((n, r) => n + Math.max(0, r.planned - r.sets), 0) };
    const shown = showMissing ? rows : rows.filter((r) => r.sets > 0).map((r) => ({ ...r, planned: r.sets }));
    return { together: data.together || null, rows: shown, missing, sets, volume, records: recs.length, kcal: Number(data.kcal) || 0, title: (data.workoutName || "Treino").toUpperCase(), duration: data.durationLabel && data.durationLabel !== "—" ? data.durationLabel : null, date: dateTag(data.targetDate) };
}
// áreas que o Instagram cobre nos stories (nome/progresso no topo, campo de resposta embaixo)
const SAFE_T = 250, SAFE_B = 1640;
const pl = (n, one, many) => (Number(n) === 1 ? one : many);
function fitText(ctx, t, maxW) { if (ctx.measureText(t).width <= maxW) return t; let x = t; while (x.length > 1 && ctx.measureText(x + "…").width > maxW) x = x.slice(0, -1); return x.trimEnd() + "…"; }
function fitSize(ctx, t, w, px, maxW, min, st) { let f = px; font(ctx, w, f, st); while (f > min && ctx.measureText(t).width > maxW) { f -= 2; font(ctx, w, f, st); } return f; }
// valor que aparece ao lado do exercício: maior carga, ou séries×reps quando não tem carga
const rowValue = (r) => (r.load > 0 ? { v: kg(r.load), u: "kg" } : { v: `${r.planned}×${r.reps || "—"}`, u: "" });
function tileOff(ctx, x, y, w, h, r) { ctx.fillStyle = "#1A1D24"; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.strokeStyle = "#2A2E37"; ctx.lineWidth = 2; ctx.stroke(); }
function tilesRow(ctx, r, x, y, w, h, gap, rad) { for (let k = 0; k < r.planned; k++) (k < r.sets ? tile : tileOff)(ctx, x + k * (w + gap), y, w, h, rad); }

// reduz em etapas (metade por vez) — evita o serrilhado de desenhar o PNG grande direto pequeno
function safeDraw(ctx, img, ...a) { if (img) { try { ctx.drawImage(img, ...a); } catch (e) { } } }
function hq(img, size) {
    if (!img) return null;
    let src = img, w = img.naturalWidth || img.width;
    while (w / 2 >= size) { const c = document.createElement("canvas"); c.width = c.height = Math.round(w / 2); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, c.width, c.height); src = c; w = c.width; }
    return src;
}
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

// v95: a largura (condensed/expanded) nunca valia: trocar ctx.font a zera, e só "pegava" quando a mesma fonte era
// pedida duas vezes — aí a medida não batia com o desenho. Fica sempre a largura normal, a aparência de sempre.
function font(ctx, weight, size) { ctx.font = `${weight} ${size}px 'Archivo', system-ui, sans-serif`; try { ctx.fontStretch = "normal"; } catch (e) { } }
function spaced(ctx, text, x, y, sp, align) { try { ctx.letterSpacing = sp + "px"; } catch (e) { } const w = ctx.measureText(text).width; const sx = align === "center" ? x - w / 2 : align === "right" ? x - w : x; ctx.textAlign = "left"; ctx.fillText(text, sx, y); try { ctx.letterSpacing = "0px"; } catch (e) { } return w; }
function tile(ctx, x, y, w, h, r) { const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#AEB9CB"); g.addColorStop(1, "#6E7889"); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }


// 14c — card de descanso: "Pista fechada" + frase de recuperação + sequência

// 14d — resumo semanal: "N DE M" + três números + cada dia com as pastilhas das séries

// frente 4 (18/nov): card de recorde — o número grande em prata, o quanto subiu e os outros do dia
function silverFill(ctx, x0, y0, x1, y1) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#AEB9CB"); g.addColorStop(1, "#6E7889"); return g; }
const fmtKgS = (v) => { const n = Number(v); return Number.isFinite(n) ? kg(n) : String(v ?? "—"); };

// frente 4: card de entrada no Club — o selo grande, o número de membro e o nome

// v93: treino junto — as fotos em círculos, os nomes e o treino de cada um
function circlePhoto(ctx, img, cx, cy, r, name) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r + (r > 80 ? 12 : 6), 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    if (img) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.max((2 * r) / iw, (2 * r) / ih); safeDraw(ctx, img, cx - (iw * k) / 2, cy - (ih * k) / 2, iw * k, ih * k); }
    else { ctx.fillStyle = "#1A1D24"; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); ctx.fillStyle = "#C6D2E4"; font(ctx, 900, r * 0.8, "expanded"); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(name || "?").charAt(0).toUpperCase(), cx, cy + 4); ctx.textBaseline = "alphabetic"; }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.strokeStyle = silverFill(ctx, cx - r, cy - r, cx + r, cy + r); ctx.lineWidth = r > 80 ? 5 : 3; ctx.stroke();
}
// v94: faixa "treino junto" no card do treino e do cardio do dia — as fotos (em cor) e os nomes.
// SLOTS guarda onde cada foto foi desenhada, pra repintar em cor depois do "sem fundo" (que deixa tudo branco).
let BAND_PICS = null; const SLOTS = [];
function drawTogetherBand(ctx, t, cy, L, R) {
    const people = [t.me || {}, ...(t.partners || [])].slice(0, 4), r = 58, step = 92;
    people.forEach((pp, i) => { const cx = L + r + i * step, img = (BAND_PICS || [])[i]; circlePhoto(ctx, img, cx, cy, r, pp.name); SLOTS.push({ img, cx, cy, r }); });
    const tx = L + 2 * r + (people.length - 1) * step + 30;
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 24); spaced(ctx, "TREINO JUNTO", tx, cy - 14, 6);
    const line = "COM " + (t.partners || []).map((pp) => String(pp.name || "").toUpperCase()).join(" E ");
    ctx.fillStyle = TEXT; fitSize(ctx, line, 900, 54, R - tx, 28, "expanded"); ctx.textAlign = "left"; ctx.fillText(fitText(ctx, line, R - tx), tx, cy + 42);
}
function repaintPhotos(cv, off) {
    const c = cv.getContext("2d");
    SLOTS.forEach((sl) => {
        if (!sl.img) return;
        const cx = sl.cx - off.x0, cy = sl.cy - off.y0, iw = sl.img.naturalWidth || sl.img.width, ih = sl.img.naturalHeight || sl.img.height, k = Math.max((2 * sl.r) / iw, (2 * sl.r) / ih);
        c.save(); c.beginPath(); c.arc(cx, cy, sl.r - 2, 0, Math.PI * 2); c.clip(); c.clearRect(cx - sl.r, cy - sl.r, 2 * sl.r, 2 * sl.r);
        safeDraw(c, sl.img, cx - (iw * k) / 2, cy - (ih * k) / 2, iw * k, ih * k); c.restore();
    });
}

function shadowOn(ctx) { ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 3; }
function shadowOff(ctx) { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

function drawNumbers(ctx, s, ball) {
    const cx = W / 2;
    const items = [s.duration && [s.duration, "TEMPO"], s.showKcal && s.kcal > 0 && ["~" + thousands(s.kcal) + " kcal", "CALORIAS"], [String(s.sets), pl(s.sets, "SÉRIE", "SÉRIES")], s.volume > 0 && [`${thousands(s.volume)} kg`, "LEVANTADOS"], s.records > 0 && [`${s.records} ★`, pl(s.records, "RECORDE", "RECORDES")]].filter(Boolean);
    const blockH = 170 + 80 + 40 + items.length * 170 + 60;
    let y = SAFE_T + Math.max(0, (SAFE_B - SAFE_T - blockH) / 2);
    shadowOn(ctx); safeDraw(ctx, hq(ball.big, 170), cx - 85, y, 170, 170); y += 250;
    ctx.fillStyle = "#FFFFFF"; fitSize(ctx, s.title, 900, s.title.length > 14 ? 60 : 72, W - 140, 40, "expanded"); ctx.textAlign = "center"; ctx.fillText(s.title, cx, y); y += 110;
    items.forEach(([v, l]) => { font(ctx, 700, 24); spaced(ctx, l, cx, y, 6, "center"); font(ctx, 900, 92, "condensed"); ctx.textAlign = "center"; ctx.fillText(v, cx, y + 92); y += 170; });
    font(ctx, 900, 26, "expanded"); spaced(ctx, "CANCIO CLUB", cx, y + 20, 8, "center");
    shadowOff(ctx); ctx.textAlign = "left";
}

function drawTiles(ctx, s, ball) {
    const L = 80, R = W - 80, rows = s.rows, n = rows.length;
    const RH = n > 9 ? 46 : 60, TH = n > 9 ? 28 : 36, TW = n > 9 ? 46 : 58, TG = 8;
    const statY = SAFE_B - 34, divY = statY - 70, listTop = divY - 24 - n * RH;
    const titleY = listTop - 46, dateY = titleY - 74;
    shadowOn(ctx); ctx.fillStyle = "#FFFFFF";
    font(ctx, 700, 26); spaced(ctx, s.date, L, dateY, 6);
    fitSize(ctx, s.title, 900, 64, R - L - 150, 36, "expanded"); ctx.textAlign = "left"; ctx.fillText(fitText(ctx, s.title, R - L - 150), L, titleY);
    safeDraw(ctx, hq(ball.big, 120), R - 120, dateY - 30, 120, 120);
    const maxP = Math.max(1, ...rows.map((r) => r.planned)); rows.forEach((r, i) => { const y = listTop + i * RH; tilesRow(ctx, r, L, y, TW, TH, TG, 5); ctx.fillStyle = "#FFFFFF"; font(ctx, 600, n > 9 ? 32 : 38); ctx.textAlign = "left"; const nx = L + maxP * (TW + TG) + 14; ctx.fillText(fitText(ctx, r.name + (r.pr ? " ★" : ""), R - nx), nx, y + TH * 0.82); });
    ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(L, divY, R - L, 2);
    const items = [s.duration && [s.duration, "tempo"], [String(s.sets), pl(s.sets, "série", "séries")], s.records > 0 && [`${s.records} ★`, pl(s.records, "recorde", "recordes")]].filter(Boolean);
    let x = L; ctx.fillStyle = "#FFFFFF";
    items.forEach(([v, l]) => { font(ctx, 900, 60, "condensed"); ctx.textAlign = "left"; ctx.fillText(v, x, statY); const w = ctx.measureText(v).width; font(ctx, 600, 28); ctx.fillText(l, x, statY + 36); x += Math.max(w, 120) + 56; });
    font(ctx, 900, 26, "expanded"); spaced(ctx, "CANCIO CLUB", R, statY + 36, 5, "right");
    shadowOff(ctx);
}

function drawPhoto(ctx, img) {
    const k = Math.max(W / img.width, H / img.height); const w = img.width * k, h = img.height * k;
    safeDraw(ctx, img, (W - w) / 2, (H - h) / 2, w, h);
    const g = ctx.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.35)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

const STICKERS = [["faixa", "Faixa"], ["gigante", "Gigante"], ["selo", "Selo"]];
const MODES = [["card", "Card"], ["numeros", "Números"], ["pastilhas", "Pastilhas"], ...STICKERS];

/* ---------- v90: figurinhas novas (transparentes) — Faixa, Número gigante, Selo do treino ----------
   Cada uma recebe "fatos" (título, data, número principal, números de apoio) do treino ou do cardio. */
function factsWorkout(s) {
    const vol = s.volume > 0;
    return {
        title: s.title, date: s.date,
        main: vol ? { v: thousands(s.volume), u: "kg", cap: "KG LEVANTADOS", gcap: "LEVANTADOS NO TREINO" } : { v: String(s.sets), u: "", cap: pl(s.sets, "SÉRIE", "SÉRIES"), gcap: pl(s.sets, "SÉRIE", "SÉRIES") },
        stats: [s.duration && [s.duration, "tempo"], [String(s.sets), pl(s.sets, "série", "séries")], s.records > 0 ? [s.records + " ★", pl(s.records, "recorde", "recordes")] : vol && [thousands(s.volume) + " kg", "levantados"]].filter(Boolean),
        sub: [s.duration, vol && s.sets + " " + pl(s.sets, "série", "séries"), s.records > 0 && s.records + " " + pl(s.records, "recorde", "recordes") + " ★"].filter(Boolean).join("  ·  "),
    };
}
function factsCardio(c) {
    const items = cardioItems({ ...c, showKcal: false });
    return {
        title: c.title, date: c.date,
        main: c.amt ? { v: c.amt.v, u: c.amt.u, cap: c.amt.u.toUpperCase() } : { v: c.time || "—", u: "", cap: "TEMPO" },
        stats: items.map(([v, l]) => [v, l.toLowerCase()]),
        sub: [c.amt && c.time, c.amt && c.rate && c.rate.v + " " + c.rate.u].filter(Boolean).join("  ·  "),
    };
}
// Faixa: uma linha com a marca em cima e 3 números — vai em cima ou embaixo da foto
function drawStrip(ctx, f, ball) {
    const L = 60, R = W - 60, cy = H / 2;
    shadowOn(ctx); ctx.fillStyle = "#FFFFFF";
    safeDraw(ctx, hq(ball.small, 44), L, cy - 160, 44, 44);
    font(ctx, 900, 26, "expanded"); spaced(ctx, "CANCIO CLUB", L + 58, cy - 128, 5);
    font(ctx, 600, 26); const right = f.title + "  ·  " + f.date; spaced(ctx, fitText(ctx, right, R - L - 360), R, cy - 128, 2, "right");
    ctx.fillRect(L, cy - 96, R - L, 3);
    const n = Math.max(1, f.stats.length), cw = (R - L) / n;
    const fz = Math.min(...f.stats.map(([v]) => fitSize(ctx, v, 900, 112, cw - 50, 50, "condensed")));
    f.stats.forEach(([v, l], i) => {
        const x = L + cw * i + (i ? 34 : 0);
        if (i) ctx.fillRect(L + cw * i, cy - 66, 3, 150);
        font(ctx, 900, fz, "condensed"); ctx.textAlign = "left"; ctx.fillText(v, x, cy + 38);
        font(ctx, 600, 30); ctx.fillText(l, x, cy + 86);
    });
    ctx.fillRect(L, cy + 116, R - L, 3);
    shadowOff(ctx); ctx.textAlign = "left";
}
// Número gigante: o número principal enorme, com o resto pequeno
function drawGiant(ctx, f, ball) {
    const cx = W / 2, base = H / 2 + 120;
    shadowOn(ctx); ctx.fillStyle = "#FFFFFF";
    font(ctx, 800, 36, "expanded"); spaced(ctx, fitText(ctx, f.title, W - 160), cx, H / 2 - 230, 10, "center");
    font(ctx, 900, 110, "condensed"); const uw = f.main.u ? ctx.measureText(f.main.u).width + 18 : 0;
    fitSize(ctx, f.main.v, 900, 420, W - 100 - uw, 160, "condensed"); const vw = ctx.measureText(f.main.v).width;
    const x0 = cx - (vw + uw) / 2; ctx.textAlign = "left"; ctx.fillText(f.main.v, x0, base);
    if (f.main.u) { font(ctx, 900, 110, "condensed"); ctx.fillText(f.main.u, x0 + vw + 18, base); }
    let y = base + 80;
    if (f.main.gcap) { font(ctx, 800, 30); spaced(ctx, f.main.gcap, cx, y, 8, "center"); y += 64; }
    if (f.sub) { font(ctx, 600, 38); ctx.textAlign = "center"; ctx.fillText(fitText(ctx, f.sub, W - 140), cx, y + (f.main.gcap ? 0 : 10)); y += 74; }
    font(ctx, 900, 26, "expanded"); const brand = "CANCIO CLUB  ·  " + f.date; ctx.textAlign = "left"; try { ctx.letterSpacing = "6px"; } catch (e) { }
    const bw = ctx.measureText(brand).width + 56, bx = cx - bw / 2; try { ctx.letterSpacing = "0px"; } catch (e) { }
    safeDraw(ctx, hq(ball.small, 40), bx, y - 2, 40, 40); spaced(ctx, brand, bx + 56, y + 28, 6);
    shadowOff(ctx); ctx.textAlign = "left";
}
// texto em arco (como o selo do Cancio Club): top = lido por cima, de fora; senão por baixo
function arcText(ctx, text, cx, cy, r, top, gap) {
    const ch = [...text], w = ch.map((c) => ctx.measureText(c).width);
    const total = w.reduce((a, b) => a + b, 0) + gap * (ch.length - 1);
    let a = top ? -Math.PI / 2 - total / r / 2 : Math.PI / 2 + total / r / 2;
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ch.forEach((c, i) => {
        const half = w[i] / 2 / r; a += top ? half : -half;
        ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(top ? a + Math.PI / 2 : a - Math.PI / 2); ctx.fillText(c, 0, 0); ctx.restore();
        a += (top ? 1 : -1) * (half + gap / r);
    });
}
function arcFit(ctx, text, r, px, min, gap, maxAng, st) {
    let f = px; const len = () => [...text].reduce((a, c) => a + ctx.measureText(c).width, 0) + gap * (text.length - 1);
    font(ctx, 900, f, st); while (f > min && len() / r > maxAng) { f -= 2; font(ctx, 900, f, st); }
}
// Selo do treino: no estilo do selo do Cancio Club — treino em cima, marca e data embaixo, número no meio
function drawStamp(ctx, f, ball) {
    const cx = W / 2, cy = H / 2, R0 = 430;
    shadowOn(ctx); ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R0 - 100, 0, Math.PI * 2); ctx.stroke();
    arcFit(ctx, f.title, 352, 54, 30, 6, 2.3, "expanded"); arcText(ctx, f.title, cx, cy, 352, true, 6);
    const bottom = "CANCIO CLUB · " + f.date; arcFit(ctx, bottom, 404, 34, 22, 5, 2.3); font(ctx, 800, Math.min(34, parseInt(ctx.font) || 34)); arcText(ctx, bottom, cx, cy, 404, false, 5);
    [-1, 1].forEach((k) => { ctx.beginPath(); ctx.arc(cx + k * (R0 - 50), cy, 8, 0, Math.PI * 2); ctx.fill(); });
    safeDraw(ctx, hq(ball.small, 96), cx - 48, cy - 230, 96, 96);
    fitSize(ctx, f.main.v, 900, 230, 520, 90, "condensed"); ctx.textAlign = "center"; ctx.fillText(f.main.v, cx, cy + 70);
    font(ctx, 800, 32); spaced(ctx, f.main.cap, cx, cy + 128, 7, "center");
    const st = f.stats.filter(([, l]) => !/^(km|levantados|distância)$/i.test(l)).slice(0, 2).map(([v, l]) => (/^\d+$/.test(v) ? v + " " + l : v)).join("  ·  ");
    if (st) { font(ctx, 600, 32); ctx.textAlign = "center"; ctx.fillText(st, cx, cy + 186); }
    shadowOff(ctx); ctx.textAlign = "left";
}
// pós-processo das figurinhas
function pxLum(d, i) { return d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; }
function knockout(cv) { // tira o fundo escuro do card: o que é escuro vira transparente, o claro fica
    const c = cv.getContext("2d"), im = c.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const t = Math.max(0, Math.min(1, (pxLum(d, i) - 40) / 200)); d[i + 3] = Math.round(d[i + 3] * (t > 0 ? Math.min(1, Math.pow(t, 0.55) * 1.08) : 0)); d[i] = d[i + 1] = d[i + 2] = 255; }
    c.putImageData(im, 0, 0);
    const tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = cv.height; tmp.getContext("2d").drawImage(cv, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height); c.shadowColor = "rgba(0,0,0,.4)"; c.shadowBlur = 20; c.shadowOffsetY = 3; c.drawImage(tmp, 0, 0); shadowOff(c);
}
function invertInk(cv) { // letras escuras: inverte as cores e mantém a transparência
    const c = cv.getContext("2d"), im = c.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
    c.putImageData(im, 0, 0);
}
function cropToContent(cv, pad = 48) {
    const c = cv.getContext("2d"), cw = cv.width, ch = cv.height, d = c.getImageData(0, 0, cw, ch).data;
    let t = ch, b = -1, l = cw, r = -1;
    for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) { const i = (y * cw + x) * 4; if (d[i + 3] >= 128 && pxLum(d, i) > 55) { if (y < t) t = y; if (y > b) b = y; if (x < l) l = x; if (x > r) r = x; } }
    if (b < 0) return { x0: 0, y0: 0 };
    const x0 = Math.max(0, l - pad), y0 = Math.max(0, t - pad), w = Math.min(cw, r + pad) - x0, h = Math.min(ch, b + pad) - y0;
    const tmp = document.createElement("canvas"); tmp.width = w; tmp.height = h; tmp.getContext("2d").drawImage(cv, x0, y0, w, h, 0, 0, w, h);
    cv.width = w; cv.height = h; cv.getContext("2d").drawImage(tmp, 0, 0);
    return { x0, y0 };
}
function underlayPhoto(cv, img) {
    const tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = cv.height; drawPhoto(tmp.getContext("2d"), img);
    const c = cv.getContext("2d"); c.globalCompositeOperation = "destination-over"; c.drawImage(tmp, 0, 0); c.globalCompositeOperation = "source-over";
}

/* ---------- cardio (15/dez): card com o percurso + figurinhas transparentes (números / rota) ---------- */
function summarizeCardio(data) {
    const e = data.cardio || {}, a = activityFor(e);
    const km = Number(e.km) || 0, sec = Number(e.durationSec) || (Number(e.minutes) || 0) * 60;
    const splits = Array.isArray(e.splits) ? e.splits : [];
    const best = splits.length ? Math.min(...splits) : null;
    return {
        together: data.together || null,
        kcal: Number(e.kcal) || 0, title: String(e.activity || a.label || "Cardio").toUpperCase(), amt: amountOf(e),
        time: sec ? fmtClock(sec) : null, rate: rateOf({ ...e, km, durationSec: sec }), route: Array.isArray(e.route) ? e.route : [],
        best: best ? (a.unit === "speed" ? fmtSpeed(1000, best) + " km/h" : fmtPace(best) + " /km") : null, splits, date: dateTag(data.targetDate),
        records: Array.isArray(data.records) ? data.records.filter((r) => typeof r === "string") : [],
    };
}
function drawRoute(ctx, route, x, y, w, h, lw) {
    const lines = projectRoute(route, w, h, lw * 2); if (!lines.length) return false;
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#AEB9CB"); g.addColorStop(1, "#6E7889");
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(198,210,228,.35)"; ctx.shadowBlur = lw * 2.5;
    ctx.strokeStyle = g; ctx.lineWidth = lw;
    lines.forEach((ln) => { ctx.beginPath(); ln.forEach(([px, py], i) => (i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py))); ctx.stroke(); });
    ctx.shadowBlur = 0;
    const s = lines[0][0], last = lines[lines.length - 1], f = last[last.length - 1];
    ctx.fillStyle = INK; ctx.strokeStyle = "#AEB9CB"; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.arc(x + s[0], y + s[1], lw * 1.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(x + f[0], y + f[1], lw * 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); return true;
}
// ---------- meta (16/dez): "rumo à meta" (barra + quanto falta) ou "meta batida" ----------
function goalDateTag(iso) { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); return d.getDate() + " " + MO[d.getMonth()]; }
function drawGoalNumbers(ctx, data, ball) {
    const g = data.goal || {}, cx = W / 2, pct = Math.max(0, Math.min(1, g.pct || 0));
    let y = SAFE_T + 60;
    shadowOn(ctx); safeDraw(ctx, hq(ball.big, 150), cx - 75, y, 150, 150); y += 230;
    ctx.fillStyle = "#FFFFFF"; font(ctx, 800, 28); spaced(ctx, g.done ? "★ META BATIDA" : "RUMO À META", cx, y, 6, "center"); y += 90;
    const title = String(g.title || "").toUpperCase(); fitSize(ctx, title, 900, 72, W - 140, 40, "expanded"); ctx.textAlign = "center"; ctx.fillText(title, cx, y); y += 70;
    // anel
    const r = 230, cy = y + r + 20;
    ctx.lineWidth = 34; ctx.lineCap = "round"; ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    if (pct > 0) { ctx.strokeStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.01, pct)); ctx.stroke(); }
    ctx.fillStyle = "#FFFFFF"; font(ctx, 900, 150, "condensed"); ctx.textAlign = "center"; ctx.fillText(Math.round(pct * 100) + "%", cx, cy + 50);
    y = cy + r + 120;
    font(ctx, 900, 80, "condensed"); ctx.fillText(g.done ? g.targetTxt : g.curTxt + " / " + g.targetTxt, cx, y); y += 80;
    if (!g.done) { font(ctx, 600, 36); ctx.fillText(String(g.missing || ""), cx, y); y += 60; }
    font(ctx, 900, 26, "expanded"); spaced(ctx, "CANCIO CLUB", cx, y + 30, 8, "center");
    shadowOff(ctx); ctx.textAlign = "left";
}
function cardioItems(c) { return [c.amt && (/^andar/.test(c.amt.u) ? [c.amt.v, c.amt.u.toUpperCase()] : [c.amt.v + " " + c.amt.u, "DISTÂNCIA"]), c.time && [c.time, "TEMPO"], c.showKcal && c.kcal > 0 && ["~" + thousands(c.kcal) + " kcal", "CALORIAS"], c.amt && c.rate.v !== "—" && (c.rate.u === "andares/min" ? [c.rate.v, "ANDARES POR MIN"] : [c.rate.v + " " + c.rate.u, c.rate.label.toUpperCase()])].filter(Boolean); }
function drawCardioNumbers(ctx, c, ball) {
    const cx = W / 2, items = cardioItems(c);
    const blockH = 170 + 80 + 40 + items.length * 170 + 60;
    let y = SAFE_T + Math.max(0, (SAFE_B - SAFE_T - blockH) / 2);
    shadowOn(ctx); safeDraw(ctx, hq(ball.big, 170), cx - 85, y, 170, 170); y += 250;
    ctx.fillStyle = "#FFFFFF"; fitSize(ctx, c.title, 900, 72, W - 140, 40, "expanded"); ctx.textAlign = "center"; ctx.fillText(c.title, cx, y); y += 110;
    if (c.records.length) { font(ctx, 800, 28); spaced(ctx, "★ " + c.records[0].toUpperCase(), cx, y - 40, 5, "center"); y += 30; }
    items.forEach(([v, l]) => { font(ctx, 700, 24); spaced(ctx, l, cx, y, 6, "center"); font(ctx, 900, 92, "condensed"); ctx.textAlign = "center"; ctx.fillText(v, cx, y + 92); y += 170; });
    font(ctx, 900, 26, "expanded"); spaced(ctx, "CANCIO CLUB", cx, y + 20, 8, "center");
    shadowOff(ctx); ctx.textAlign = "left";
}
// "Rota": o traçado grande com os números embaixo — a figurinha que vai por cima da foto
function drawCardioRoute(ctx, c, ball) {
    const L = 110, R = W - 110, items = cardioItems(c);
    const statsY = SAFE_B - 120, boxB = statsY - 150, boxT = SAFE_T + 120;
    shadowOn(ctx); ctx.fillStyle = "#FFFFFF"; font(ctx, 700, 26); spaced(ctx, c.title + " · " + c.date, W / 2, SAFE_T + 40, 6, "center"); shadowOff(ctx);
    drawRoute(ctx, c.route, L, boxT, R - L, boxB - boxT, 14);
    shadowOn(ctx); ctx.fillStyle = "#FFFFFF";
    const cw = (R - L) / Math.max(1, items.length);
    items.forEach(([v, l], i) => { const x = L + cw * i + cw / 2; font(ctx, 700, 22); spaced(ctx, l, x, statsY - 70, 5, "center"); fitSize(ctx, v, 900, 72, cw - 28, 40, "condensed"); ctx.textAlign = "center"; ctx.fillText(v, x, statsY + 10); });
    font(ctx, 900, 24, "expanded"); spaced(ctx, "CANCIO CLUB", W / 2, statsY + 90, 8, "center");
    shadowOff(ctx); ctx.textAlign = "left";
}

// Tela de compartilhar — design v3 (README · "Compartilhar", 22b + 24c): abas em texto e deslizar entre
// os 3 cards; o que não foi feito fica fora por padrão ("Mostrar o que ficou de fora"); foto só nos
// cards transparentes; baixar como ícone + "Compartilhar" como botão principal. Desenho do PNG inalterado.
// Formatos do modo Card: Story (1080×1920), Quadrado 1:1, Cartão (cantos
// arredondados, fundo transparente) e Sem fundo têm o conteúdo desenhado na medida de cada um (cardFormats.js, v95).
const FORMATS = [["story", "Story"], ["quadrado", "Quadrado"], ["cartao", "Cartão"], ["semfundo", "Sem fundo"]];
const FORMAT_HINT = { story: "Tela cheia, pronto pro story.", quadrado: "1:1, pro feed ou pro WhatsApp.", cartao: "Cartão com cantos arredondados: cole sobre a sua foto e estique na largura ou na altura.", semfundo: "Só as letras, sem o fundo: cole sobre a sua foto." };
const KIT = { font, spaced, fitText, fitSize, hq, safeDraw, tile, tilesRow, silverFill, drawTogetherBand, drawRoute, rowValue, thousands, pl, dateTag, goalDateTag, fmtKgS };

function ShareStudio({ data, onClose }) {
    const canvasRef = useRef(null), ballRef = useRef(null), swipe = useRef(null);
    const [mode, setMode] = useState("card");
    const [fmt, setFmt] = useState("story");
    const [ink, setInk] = useState("light"); // v90: letras brancas ou escuras nas figurinhas
    const [photo, setPhoto] = useState(null);
    const [ready, setReady] = useState(false);
    const [pics, setPics] = useState(null); // v93: fotos do card "treino junto"
    useEffect(() => { const t = data && data.together; if (!t) return; let off = false; Promise.all([t.me, ...(t.partners || [])].slice(0, 4).map((pp) => (pp && pp.photo ? loadImg(pp.photo) : Promise.resolve(null)))).then((a) => { if (!off) setPics(a); }); return () => { off = true; }; }, [data]);
    // cardio com foto do painel (16/dez): abre em Números já sobre a foto
    useEffect(() => { const ph = data && data.isCardio && data.cardio && data.cardio.photo; if (!ph) return; let off = false; (String(ph).startsWith("data:") ? Promise.resolve(ph) : fetch(ph).then((r) => r.blob()).then((b) => URL.createObjectURL(b))).then(loadImg).catch(() => null).then((img) => { if (!off && img) { setPhoto(img); setMode("numeros"); } }); return () => { off = true; }; }, []);
    const [busy, setBusy] = useState(false);
    const [toast, setToast] = useState(null);
    const [showMissing, setShowMissing] = useState(false);
    const [showKcal, setShowKcal] = useState(false); // 16/dez: calorias estimadas, opcional, só em Números
    const [phrase] = useState(() => SHARE_PHRASES[Math.floor(Math.random() * SHARE_PHRASES.length)]);
    const s0 = React.useMemo(() => summarize(data, showMissing), [data, showMissing]);
    const s = React.useMemo(() => (s0 ? { ...s0, showKcal } : s0), [s0, showKcal]);
    const cardio = !!data.isCardio;
    const cs0 = React.useMemo(() => (cardio ? summarizeCardio(data) : null), [data, cardio]);
    const cs = React.useMemo(() => (cs0 ? { ...cs0, showKcal } : cs0), [cs0, showKcal]);
    const goal = !!data.isGoal;
    const modes = goal ? [["card", "Card"], ["numeros", "Números"]] : cardio ? [["card", "Card"], ["numeros", "Números"], ...(cs && cs.route.length ? [["rota", "Rota"]] : []), ...STICKERS] : MODES;
    useEffect(() => { let off = false; (async () => { try { if (document.fonts) { await document.fonts.load("900 40px Archivo"); await document.fonts.ready; } } catch (e) { } const [big, small, selo] = await Promise.all([loadImg(SIL_URL), loadImg(SIL_SMALL_URL), data.isMember ? loadImg(SELO_URL) : null]); ballRef.current = { big: big || small || null, small: small || big || null, selo }; if (!off) setReady(true); })(); return () => { off = true; }; }, []);
    useEffect(() => {
        if (!ready || !canvasRef.current) return;
        const cv = canvasRef.current; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        const ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.clearRect(0, 0, W, H);
        BAND_PICS = pics; SLOTS.length = 0;
        const b = ballRef.current, sticker = (f) => {
            const [draw, dy, k] = mode === "faixa" ? [drawStrip, 520, 1] : mode === "gigante" ? [drawGiant, 400, 1] : [drawStamp, 360, 0.72];
            ctx.save(); if (photo) { ctx.translate(W / 2, H / 2 + dy); ctx.scale(k, k); ctx.translate(-W / 2, -H / 2); } draw(ctx, f, b); ctx.restore();
        };
        const isNew = STICKERS.some(([k]) => k === mode);
        // sobre a foto, "Números" vira uma coluna menor no canto de baixo, pra não cobrir o rosto
        const lower = (x, y, k, fn) => { ctx.save(); if (photo) { ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-W / 2, -(SAFE_T + SAFE_B) / 2); } fn(); ctx.restore(); };
        const numbers = (fn, v) => lower(330, 1210, 0.66, () => fn(ctx, v, b));
        const kind = goal ? "goal" : cardio ? "cardio" : data.isWeeklySummary ? "weekly" : data.isRecord ? "record" : data.isMember ? "member" : data.isRestDay ? "rest" : "workout";
        const foot = { weekly: "A constância é o único atalho.", record: data.firstName ? data.firstName + " · treino no Cancio Club" : "Treino no Cancio Club", member: "cancioclub.netlify.app", rest: "" }[kind];
        if (mode === "card") drawFormat(cv, fmt, kind, kind === "cardio" ? cs : kind === "workout" ? s : data, b, KIT, foot != null ? foot : phrase);
        else if (goal) numbers(drawGoalNumbers, data);
        else if (cardio) { if (isNew) sticker(factsCardio(cs)); else if (mode === "rota") lower(W / 2, 1260, 0.6, () => drawCardioRoute(ctx, cs, b)); else numbers(drawCardioNumbers, cs); }
        else if (isNew) sticker(factsWorkout(s));
        else if (mode === "numeros") numbers(drawNumbers, s); else drawTiles(ctx, s, b);
        try {
            if (mode === "card") { if (fmt === "semfundo") { knockout(cv); const off = cropToContent(cv); if (ink === "dark") invertInk(cv); repaintPhotos(cv, off); } }
            else { if (!photo) cropToContent(cv); if (ink === "dark") invertInk(cv); if (photo) underlayPhoto(cv, photo); }
        } catch (e) { console.error("Cancio: figurinha", e); }
    }, [ready, mode, photo, s, cs, phrase, fmt, ink, pics]);
    const blob = () => new Promise((r) => canvasRef.current.toBlob(r, "image/png"));
    const fname = () => { let n = mode === "card" && fmt !== "story" ? fname0().replace(".png", "-" + fmt + ".png") : fname0(); if (stickerOut && ink === "dark") n = n.replace(".png", "-escura.png"); return n; };
    const fname0 = () => goal ? `cancio-meta-${mode}${photo && mode !== "card" ? "-foto" : ""}.png` : cardio ? `cancio-cardio-${mode}${photo && mode !== "card" ? "-foto" : ""}.png` : data.isRecord ? "cancio-recorde.png" : data.isMember ? "cancio-membro.png" : `cancio-${mode}${photo && mode !== "card" ? "-foto" : ""}.png`;
    const flash = (t) => { setToast(t); setTimeout(() => setToast(null), 2200); };
    const download = async () => { setBusy(true); try { const b = await blob(); const url = URL.createObjectURL(b); const a = document.createElement("a"); a.href = url; a.download = fname(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); flash("PNG salvo"); } finally { setBusy(false); } };
    const share = async () => { setBusy(true); try { const b = await blob(); const file = new File([b], fname(), { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e && e.name !== "AbortError") throw e; } } else { await download(); } } catch (e) { flash("Não deu pra compartilhar. Tente baixar."); } finally { setBusy(false); } };
    const pickPhoto = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f); loadImg(url).then((img) => { setPhoto(img); if (mode === "card") setMode("numeros"); }); e.target.value = ""; };

    const workout = !goal && !cardio && !data.isRestDay && !data.isWeeklySummary && !data.isRecord && !data.isMember;
    const tabs = workout || cardio || goal;
    const idx = modes.findIndex(([k]) => k === mode);
    const go = (d) => { const n = idx + d; if (n >= 0 && n < modes.length) setMode(modes[n][0]); };
    const onTouchStart = (e) => { swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
    const onTouchEnd = (e) => {
        if (!swipe.current || !tabs) return;
        const dx = e.changedTouches[0].clientX - swipe.current.x, dy = e.changedTouches[0].clientY - swipe.current.y;
        swipe.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
    };
    const stickerOut = mode !== "card" || fmt === "semfundo";
    const transparent = (mode !== "card" && !photo) || (mode === "card" && (fmt === "cartao" || fmt === "semfundo"));
    const checker = ink === "dark" && stickerOut ? "repeating-conic-gradient(#D9DDE3 0 25%, #F2F4F7 0 50%) 0 0 / 16px 16px" : "repeating-conic-gradient(#2A2E37 0 25%, #1A1D24 0 50%) 0 0 / 16px 16px";
    const m = s.missing;
    const missingText = !m.exercises && !m.sets ? "Você fez tudo o que estava na ficha."
        : [m.exercises ? m.exercises + (m.exercises === 1 ? " exercício" : " exercícios") : "", m.sets ? m.sets + (m.sets === 1 ? " série" : " séries") : ""].filter(Boolean).join(" e ") + (m.exercises + m.sets === 1 ? " ficou de fora." : " ficaram de fora.");
    const hint = toast || (mode === "card" ? FORMAT_HINT[fmt] : photo ? "Aplicado sobre a sua foto." : "PNG transparente: cole como figurinha sobre a sua foto.");

    return (
        <div role="dialog" aria-modal="true" aria-label="Compartilhar" style={{ position: "fixed", inset: 0, zIndex: 100, background: INK, display: "flex", flexDirection: "column", animation: "cc-fade .25s ease" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 16px) 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 18, color: TEXT }}>COMPARTILHAR</span>
                <button type="button" onClick={onClose} style={{ minHeight: 44, padding: "0 4px 0 12px", border: "none", background: "transparent", color: MUTED, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Fechar</button>
            </div>
            {tabs && (
                <div style={{ marginTop: 6, overflowX: "auto", scrollbarWidth: "none", padding: "0 20px" }}><div role="tablist" style={{ display: "flex", gap: 18, width: "max-content", margin: "0 auto" }}>
                    {modes.map(([k, l]) => (
                        <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
                            style={{ background: "none", border: "none", padding: "6px 0", minHeight: 36, fontFamily: F.body, fontSize: 13, fontWeight: mode === k ? 700 : 400, color: mode === k ? TEXT : MUTED, boxShadow: mode === k ? `inset 0 -2px 0 ${TEXT}` : "none", cursor: "pointer" }}>{l}</button>
                    ))}
                </div></div>
            )}
            <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "12px 20px" }}>
                <canvas ref={canvasRef} width={W} height={H} aria-label={"Prévia do card " + (modes[idx] ? modes[idx][1] : "")}
                    style={{ width: "auto", height: "auto", maxHeight: "100%", maxWidth: "100%", borderRadius: fmt === "cartao" && mode === "card" ? 0 : 16, background: transparent ? checker : INK, boxShadow: "inset 0 0 0 1px #2A2E37" }} />
            </div>
            <div style={{ padding: "4px 20px calc(env(safe-area-inset-bottom) + 18px)", display: "flex", flexDirection: "column", gap: 8 }}>
                {mode === "card" && (
                    <div style={{ overflowX: "auto", scrollbarWidth: "none", margin: "0 -20px", padding: "0 20px" }}><div role="radiogroup" aria-label="Formato" style={{ width: "max-content", margin: "0 auto", display: "flex", gap: 0, padding: 4, borderRadius: 999, background: "#0E1015" }}>
                        {FORMATS.map(([k, l]) => (
                            <button key={k} type="button" role="radio" aria-checked={fmt === k} onClick={() => setFmt(k)}
                                style={{ minHeight: 40, padding: "0 10px", borderRadius: 999, border: "none", cursor: "pointer", fontFamily: F.body, fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", background: fmt === k ? TEXT : "transparent", color: fmt === k ? INK : MUTED }}>{l}</button>
                        ))}
                    </div></div>
                )}
                {stickerOut && (
                    <div role="radiogroup" aria-label="Cor das letras" style={{ alignSelf: "center", display: "flex", alignItems: "center", gap: 2, padding: 4, borderRadius: 999, background: "#0E1015" }}>
                        <span style={{ fontFamily: F.body, fontSize: 12, color: MUTED, padding: "0 8px 0 10px" }}>Letras</span>
                        {[["light", "Brancas"], ["dark", "Escuras"]].map(([k, l]) => (
                            <button key={k} type="button" role="radio" aria-checked={ink === k} onClick={() => setInk(k)}
                                style={{ minHeight: 36, padding: "0 12px", borderRadius: 999, border: "none", cursor: "pointer", fontFamily: F.body, fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", gap: 6, background: ink === k ? TEXT : "transparent", color: ink === k ? INK : MUTED }}>
                                <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: "50%", background: k === "light" ? "#FFFFFF" : "#05060A", boxShadow: "0 0 0 1px #7D8698" }} />{l}</button>
                        ))}
                    </div>
                )}
                {workout && (
                    <button type="button" role="switch" aria-checked={showMissing} onClick={() => setShowMissing((v) => !v)}
                        style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 16, border: "none", background: C.panel, textAlign: "left", cursor: "pointer", color: TEXT }}>
                        <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                            <span style={{ fontFamily: F.body, fontSize: 15 }}>Mostrar o que ficou de fora</span>
                            <span style={{ fontFamily: F.body, fontSize: 13, color: MUTED }}>{missingText}</span>
                        </span>
                        <span aria-hidden="true" style={{ width: 44, height: 26, flex: "none", borderRadius: 999, background: showMissing ? TEXT : C.raised, position: "relative", transition: "background .15s" }}>
                            <span style={{ position: "absolute", top: 3, left: showMissing ? 21 : 3, width: 20, height: 20, borderRadius: "50%", background: showMissing ? INK : MUTED, transition: "left .15s" }} />
                        </span>
                    </button>
                )}
                {mode === "numeros" && ((workout && s && s.kcal > 0) || (cardio && cs && cs.kcal > 0)) && (
                    <button type="button" role="switch" aria-checked={showKcal} onClick={() => setShowKcal((v) => !v)}
                        style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 16, border: "none", background: C.panel, textAlign: "left", cursor: "pointer", color: TEXT }}>
                        <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                            <span style={{ fontFamily: F.body, fontSize: 15 }}>Mostrar calorias</span>
                            <span style={{ fontFamily: F.body, fontSize: 13, color: MUTED }}>{"~" + Math.round((workout ? s.kcal : cs.kcal)).toLocaleString("pt-BR") + " kcal · estimativa"}</span>
                        </span>
                        <span aria-hidden="true" style={{ width: 44, height: 26, flex: "none", borderRadius: 999, background: showKcal ? TEXT : C.raised, position: "relative", transition: "background .15s" }}>
                            <span style={{ position: "absolute", top: 3, left: showKcal ? 21 : 3, width: 20, height: 20, borderRadius: "50%", background: showKcal ? INK : MUTED, transition: "left .15s" }} />
                        </span>
                    </button>
                )}
                {tabs && mode !== "card" && (

                    <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 16, background: C.panel, cursor: "pointer" }}>
                        <span style={{ flex: 1, fontFamily: F.body, fontSize: 13, color: C.text3 }}>{photo ? "Aplicado sobre a sua foto" : goal ? "O modo Números vai sobre a sua foto" : "As figurinhas vão sobre a sua foto"}</span>
                        {photo && <button type="button" onClick={(e) => { e.preventDefault(); setPhoto(null); }} style={{ minHeight: 36, padding: "0 6px", border: "none", background: "none", fontFamily: F.body, fontSize: 13, color: MUTED, cursor: "pointer" }}>Tirar foto</button>}
                        <span style={{ fontFamily: F.body, fontSize: 13, fontWeight: 700, color: TEXT }}>{photo ? "Trocar foto" : "Escolher foto"}</span>
                        <input type="file" accept="image/*" onChange={pickPhoto} style={{ display: "none" }} />
                    </label>
                )}
                <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" aria-label="Baixar PNG" disabled={busy || !ready} onClick={download}
                        style={{ width: 52, height: 52, flex: "none", borderRadius: 16, border: "none", background: "transparent", boxShadow: "inset 0 0 0 1px #2E333D", color: "#C6D2E4", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <svg width="22" height="22" viewBox="0 0 256 256" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" d="M128 40v128M80 120l48 48 48-48M40 208h176" /></svg>
                    </button>
                    <button type="button" disabled={busy || !ready} onClick={share} style={{ flex: 1, height: 52, borderRadius: 16, border: "none", background: TEXT, color: INK, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: "pointer", opacity: busy ? 0.7 : 1 }}>{busy ? "Gerando…" : "Compartilhar"}</button>
                </div>
                <span style={{ fontFamily: F.body, fontSize: 11, color: MUTED, textAlign: "center" }}>{hint}</span>
            </div>
        </div>
    );
}
export { ShareStudio };
