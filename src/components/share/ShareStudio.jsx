import React, { useState, useEffect, useRef } from "react";
import { C, F, SIL_URL, SIL_SMALL_URL, SELO_URL, NON_COUNTING_KINDS, SHARE_PHRASES } from "../../styles/tokens";
import { computeDayRecords } from "../../utils/records";
import { activityOf, projectRoute, fmtClock, fmtPace, fmtSpeed, rateOf } from "../../utils/gps";

/* Rodada 13 — card de compartilhamento do treino do dia (story 1080×1920):
   "card" = Pastilhas em fundo preto · "numeros" e "pastilhas" = figurinhas PNG transparentes
   (estilo Strava) que podem ir sobre a foto do próprio aluno. Exporta sempre PNG em tamanho cheio. */

const W = 1080, H = 1920;
const INK = "#05060A", TEXT = "#F2F5FA", MUTED = "#7D8698", LINE = "#1E222A";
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
    return { rows: shown, missing, sets, volume, records: recs.length, kcal: Number(data.kcal) || 0, title: (data.workoutName || "Treino").toUpperCase(), duration: data.durationLabel && data.durationLabel !== "—" ? data.durationLabel : null, date: dateTag(data.targetDate) };
}
// áreas que o Instagram cobre nos stories (nome/progresso no topo, campo de resposta embaixo)
const SAFE_T = 250, SAFE_B = 1640;
const pl = (n, one, many) => (Number(n) === 1 ? one : many);
function fitText(ctx, t, maxW) { if (ctx.measureText(t).width <= maxW) return t; let x = t; while (x.length > 1 && ctx.measureText(x + "…").width > maxW) x = x.slice(0, -1); return x.trimEnd() + "…"; }
function fitSize(ctx, t, w, px, maxW, min, st) { let f = px; font(ctx, w, f, st); while (f > min && ctx.measureText(t).width > maxW) { f -= 2; font(ctx, w, f, st); } return f; }
// valor que aparece ao lado do exercício: maior carga, ou séries×reps quando não tem carga
const rowValue = (r) => (r.load != null ? { v: kg(r.load), u: "kg" } : { v: `${r.planned}×${r.reps || "—"}`, u: "" });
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

function font(ctx, weight, size, stretch) { try { ctx.fontStretch = stretch || "normal"; } catch (e) { } ctx.font = `${weight} ${size}px 'Archivo', system-ui, sans-serif`; }
function spaced(ctx, text, x, y, sp, align) { try { ctx.letterSpacing = sp + "px"; } catch (e) { } const w = ctx.measureText(text).width; const sx = align === "center" ? x - w / 2 : align === "right" ? x - w : x; ctx.textAlign = "left"; ctx.fillText(text, sx, y); try { ctx.letterSpacing = "0px"; } catch (e) { } return w; }
function tile(ctx, x, y, w, h, r) { const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#AEB9CB"); g.addColorStop(1, "#6E7889"); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }

function drawCard(ctx, s, ball, phrase) {
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const L = 72, R = W - 72;
    ctx.globalAlpha = 0.09; safeDraw(ctx, hq(ball.big, 1100), W - 640, -520, 1100, 1100); ctx.globalAlpha = 1;
    safeDraw(ctx, hq(ball.small, 64), L, SAFE_T - 40, 64, 64);
    ctx.fillStyle = TEXT; font(ctx, 900, 30, "expanded"); spaced(ctx, "CANCIO CLUB", L + 84, SAFE_T + 4, 5);
    ctx.fillStyle = MUTED; font(ctx, 500, 26); spaced(ctx, s.date, R, SAFE_T + 4, 2, "right");
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 24); spaced(ctx, "TREINO CONCLUÍDO", L, 540, 6);
    ctx.fillStyle = TEXT; font(ctx, 900, s.title.length > 14 ? 84 : 100, "expanded");
    const words = s.title.split(" "); let line = "", y = 640; const lines = [];
    words.forEach((w) => { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > R - L && line) { lines.push(line); line = w; } else line = t; }); lines.push(line);
    lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, L, y + i * 96)); y += (Math.min(lines.length, 2) - 1) * 96 + 60;
    ctx.fillStyle = LINE; ctx.fillRect(L, y, R - L, 2); ctx.fillRect(L, y + 150, R - L, 2);
    const cells = [[s.duration || String(s.rows.length), s.duration ? "tempo" : pl(s.rows.length, "exercício", "exercícios")], [String(s.sets), pl(s.sets, "série", "séries")], [s.records ? `${s.records} ★` : thousands(s.volume), s.records ? pl(s.records, "recorde", "recordes") : "kg levantados"]];
    const cw = (R - L) / 3;
    cells.forEach(([v, l], i) => { const cx = L + i * cw + (i ? 28 : 0); if (i) { ctx.fillStyle = LINE; ctx.fillRect(L + i * cw, y + 2, 2, 148); } ctx.fillStyle = TEXT; font(ctx, 900, 66, "condensed"); ctx.textAlign = "left"; ctx.fillText(v, cx, y + 90); ctx.fillStyle = MUTED; font(ctx, 400, 24); ctx.fillText(l, cx, y + 128); });
    y += 230;
    const bottom = SAFE_B - 60, n = s.rows.length;
    const two = n > 0 && (bottom - y) / n < 78, cols = two ? 2 : 1, perCol = Math.max(1, Math.ceil(n / cols));
    const rowH = Math.min(112, (bottom - y) / perCol), colW = (R - L - (two ? 40 : 0)) / cols;
    const fs = two ? Math.min(28, Math.max(22, rowH * 0.32)) : Math.min(34, Math.max(26, rowH * 0.3)), vs = fs * 1.18, th = Math.max(12, Math.min(20, rowH * 0.18));
    s.rows.forEach((r, idx) => {
        const col = Math.floor(idx / perCol), ry = y + (idx % perCol) * rowH, x0 = L + col * (colW + 40), right = x0 + colW;
        const { v, u } = rowValue(r);
        font(ctx, 600, fs * 0.7); const uw = u ? ctx.measureText(" " + u).width : 0;
        font(ctx, 800, vs, "condensed"); const vw = ctx.measureText(v).width;
        if (u) { ctx.fillStyle = MUTED; font(ctx, 600, fs * 0.7); ctx.textAlign = "right"; ctx.fillText(" " + u, right, ry); }
        ctx.fillStyle = TEXT; font(ctx, 800, vs, "condensed"); ctx.textAlign = "right"; ctx.fillText(v, right - uw, ry); ctx.textAlign = "left";
        font(ctx, 600, fs); ctx.fillText(fitText(ctx, r.name + (r.pr ? " ★" : ""), colW - vw - uw - fs), x0, ry);
        const tw = Math.min(46, (colW * 0.6) / r.planned - 6);
        tilesRow(ctx, r, x0, ry + fs * 0.6, tw, th, 6, 4);
    });
    ctx.fillStyle = "#5A6273"; font(ctx, 400, 26); ctx.textAlign = "center"; ctx.fillText(phrase, W / 2, SAFE_B); ctx.textAlign = "left";
}

// 14c — card de descanso: "Pista fechada" + frase de recuperação + sequência
function drawRest(ctx, data, ball) {
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const L = 72, R = W - 72;
    ctx.globalAlpha = 0.09; safeDraw(ctx, hq(ball.big, 1100), W - 640, -520, 1100, 1100); ctx.globalAlpha = 1;
    safeDraw(ctx, hq(ball.small, 64), L, 110, 64, 64);
    ctx.fillStyle = TEXT; font(ctx, 900, 30, "expanded"); spaced(ctx, "CANCIO CLUB", L + 84, 154, 5);
    ctx.fillStyle = MUTED; font(ctx, 500, 26); spaced(ctx, dateTag(data.targetDate), R, 154, 2, "right");
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 24); spaced(ctx, "DIA DE RECUPERAÇÃO", L, 620, 6);
    ctx.fillStyle = TEXT; font(ctx, 900, 124, "expanded"); ctx.textAlign = "left"; ctx.fillText("PISTA", L, 760); ctx.fillText("FECHADA", L, 880);
    ctx.fillStyle = "#AEB7C6"; font(ctx, 400, 34); ctx.fillText("O corpo cresce na recuperação.", L, 980); ctx.fillText("Amanhã a pista continua aqui.", L, 1030);
    const st = Number(data.streak) || 0;
    ctx.fillStyle = LINE; ctx.fillRect(L, 1480, R - L, 2);
    ctx.fillStyle = TEXT; font(ctx, 900, 120, "condensed"); ctx.fillText(String(st), L, 1640);
    const w = ctx.measureText(String(st)).width; ctx.fillStyle = MUTED; font(ctx, 400, 30); ctx.fillText(st === 1 ? "dia seguido" : "dias seguidos", L + w + 24, 1636);
    for (let k = 0; k < Math.min(st, 14); k++) tile(ctx, L + k * 62, 1700, 54, 24, 4);
}

// 14d — resumo semanal: "N DE M" + três números + cada dia com as pastilhas das séries
function drawWeekly(ctx, data, ball) {
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const L = 72, R = W - 72;
    safeDraw(ctx, hq(ball.small, 64), L, 110, 64, 64);
    ctx.fillStyle = TEXT; font(ctx, 900, 30, "expanded"); spaced(ctx, "CANCIO CLUB", L + 84, 154, 5);
    ctx.fillStyle = MUTED; font(ctx, 500, 26); spaced(ctx, "ÚLTIMOS 7 DIAS", R, 154, 2, "right");
    const done = Number(data.freqWeek) || 0, tgt = Number(data.weeklyTarget) || 0;
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 24); spaced(ctx, tgt && done >= tgt ? "SEMANA FECHADA" : "SUA SEMANA", L, 330, 6);
    ctx.fillStyle = TEXT; font(ctx, 900, 128, "expanded"); ctx.textAlign = "left"; ctx.fillText(tgt ? `${done} DE ${tgt}` : `${done} TREINO${done === 1 ? "" : "S"}`, L, 460);
    let y = 530; ctx.fillStyle = LINE; ctx.fillRect(L, y, R - L, 2); ctx.fillRect(L, y + 150, R - L, 2);
    const sets = (data.weekDays || []).reduce((n, d) => n + d.sets, 0);
    const cells = [[String(sets), "séries"], [data.weeklyTime || "—", "de treino"], [String(data.streak || 0), "dias seguidos"]];
    const cw = (R - L) / 3;
    cells.forEach(([v, l], i) => { const cx = L + i * cw + (i ? 28 : 0); if (i) { ctx.fillStyle = LINE; ctx.fillRect(L + i * cw, y + 2, 2, 148); } ctx.fillStyle = TEXT; font(ctx, 900, 62, "condensed"); ctx.textAlign = "left"; ctx.fillText(v, cx, y + 90); ctx.fillStyle = MUTED; font(ctx, 400, 24); ctx.fillText(l, cx, y + 128); });
    y += 250;
    (data.weekDays || []).forEach((d) => {
        ctx.globalAlpha = d.name ? 1 : 0.35;
        ctx.fillStyle = MUTED; font(ctx, 700, 22); spaced(ctx, d.short, L, y + 4, 3);
        ctx.fillStyle = TEXT; font(ctx, 600, 32); ctx.textAlign = "left"; ctx.fillText(d.name || "descanso", L + 110, y + 4);
        for (let k = 0; k < Math.min(d.sets, 24); k++) tile(ctx, L + 110 + k * 30, y + 22, 26, 14, 3);
        ctx.globalAlpha = 1; y += d.sets ? 118 : 84;
    });
    ctx.fillStyle = "#5A6273"; font(ctx, 400, 26); ctx.textAlign = "center"; ctx.fillText("A constância é o único atalho.", W / 2, H - 110);
}

// frente 4 (18/nov): card de recorde — o número grande em prata, o quanto subiu e os outros do dia
function silverFill(ctx, x0, y0, x1, y1) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#AEB9CB"); g.addColorStop(1, "#6E7889"); return g; }
function drawRecord(ctx, data, ball) {
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const L = 72, R = W - 72, recs = data.records || [], r = recs[0];
    const glow = ctx.createRadialGradient(W / 2, 640, 40, W / 2, 640, 760); glow.addColorStop(0, "rgba(198,210,228,.18)"); glow.addColorStop(1, "rgba(198,210,228,0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    safeDraw(ctx, hq(ball.small, 64), L, SAFE_T - 140, 64, 64);
    ctx.fillStyle = TEXT; font(ctx, 900, 30, "expanded"); spaced(ctx, "CANCIO CLUB", L + 84, SAFE_T - 96, 5);
    ctx.fillStyle = MUTED; font(ctx, 500, 26); spaced(ctx, dateTag(data.targetDate), R, SAFE_T - 96, 2, "right");
    if (!r) return;
    let y = 560;
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 28); spaced(ctx, recs.length > 1 ? recs.length + " RECORDES NO DIA" : "NOVO RECORDE", L, y, 8);
    y += 120; ctx.fillStyle = TEXT; const name = r.name.toUpperCase(); fitSize(ctx, name, 900, 92, R - L, 52, "expanded"); ctx.textAlign = "left"; ctx.fillText(fitText(ctx, name, R - L), L, y);
    y += 300; const big = r.kind === "load" ? fmtKgS(r.load) : String(r.reps), unit = r.kind === "load" ? "kg" : "reps";
    font(ctx, 900, 330, "condensed"); ctx.fillStyle = silverFill(ctx, L, y - 300, L + 600, y); ctx.fillText(big, L - 8, y);
    const bw = ctx.measureText(big).width; ctx.fillStyle = TEXT; font(ctx, 800, 72, "expanded"); ctx.fillText(unit, L + bw + 18, y);
    y += 96; ctx.fillStyle = "#AEB7C6"; font(ctx, 500, 40);
    ctx.fillText(r.kind === "load" ? `+${fmtKgS(r.delta)} kg sobre ${fmtKgS(r.prevLoad)} kg` : `+${r.delta} ${r.delta === 1 ? "rep" : "reps"} com ${fmtKgS(r.load)} kg`, L, y);
    if (recs.length > 1) {
        y += 110; ctx.fillStyle = LINE; ctx.fillRect(L, y, R - L, 2); y += 76;
        recs.slice(1, 4).forEach((o) => {
            ctx.fillStyle = TEXT; font(ctx, 600, 38); ctx.textAlign = "left"; ctx.fillText(fitText(ctx, o.name, R - L - 260), L, y);
            font(ctx, 900, 48, "condensed"); ctx.textAlign = "right"; ctx.fillText(o.kind === "load" ? fmtKgS(o.load) + " kg" : o.reps + " reps", R, y); ctx.textAlign = "left"; y += 82;
        });
    }
    ctx.fillStyle = "#5A6273"; font(ctx, 400, 28); ctx.textAlign = "center"; ctx.fillText(data.firstName ? `${data.firstName} · treino no Cancio Club` : "Treino no Cancio Club", W / 2, SAFE_B + 40); ctx.textAlign = "left";
}
const fmtKgS = (v) => { const n = Number(v); return Number.isFinite(n) ? kg(n) : String(v ?? "—"); };

// frente 4: card de entrada no Club — o selo grande, o número de membro e o nome
function drawMember(ctx, data, ball) {
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, 760, 60, W / 2, 760, 820); glow.addColorStop(0, "rgba(198,210,228,.16)"); glow.addColorStop(1, "rgba(198,210,228,0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 28); spaced(ctx, (data.kind && data.kind !== "Membro" ? data.kind.toUpperCase() + (data.memberNo != null ? " · " : "") : data.memberNo != null ? "MEMBRO " : "NOVO MEMBRO") + (data.memberNo != null ? "Nº " + String(data.memberNo).padStart(4, "0") : ""), W / 2, 420, 10, "center");
    const S = 560; safeDraw(ctx, ball.selo || hq(ball.big, S), W / 2 - S / 2, 500, S, S);
    const nm = String(data.name || "").toUpperCase();
    ctx.fillStyle = TEXT; fitSize(ctx, nm, 900, 104, W - 160, 56, "expanded"); ctx.textAlign = "center"; ctx.fillText(nm, W / 2, 1200);
    ctx.fillStyle = "#AEB7C6"; font(ctx, 500, 38); ctx.fillText(data.sinceLabel ? "Membro desde " + data.sinceLabel : "Entrei para o Club", W / 2, 1272);
    ctx.fillStyle = LINE; ctx.fillRect(W / 2 - 60, 1360, 120, 2);
    ctx.fillStyle = TEXT; font(ctx, 700, 40); ctx.fillText("Treino com o Prof. Cancio.", W / 2, 1450);
    ctx.fillStyle = "#5A6273"; font(ctx, 400, 28); ctx.fillText("cancioclub.netlify.app", W / 2, SAFE_B + 40); ctx.textAlign = "left";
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
    const RH = n > 9 ? 40 : 46, TH = n > 9 ? 26 : 30, TW = n > 9 ? 46 : 54, TG = 8;
    const statY = SAFE_B - 34, divY = statY - 70, listTop = divY - 24 - n * RH;
    const titleY = listTop - 46, dateY = titleY - 74;
    shadowOn(ctx); ctx.fillStyle = "#FFFFFF";
    font(ctx, 700, 26); spaced(ctx, s.date, L, dateY, 6);
    fitSize(ctx, s.title, 900, 64, R - L - 150, 36, "expanded"); ctx.textAlign = "left"; ctx.fillText(fitText(ctx, s.title, R - L - 150), L, titleY);
    safeDraw(ctx, hq(ball.big, 120), R - 120, dateY - 30, 120, 120);
    rows.forEach((r, i) => { const y = listTop + i * RH; tilesRow(ctx, r, L, y, TW, TH, TG, 5); ctx.fillStyle = "#FFFFFF"; font(ctx, 600, 26); ctx.textAlign = "left"; const nx = L + r.planned * (TW + TG) + 6; ctx.fillText(fitText(ctx, r.name + (r.pr ? " ★" : ""), R - nx), nx, y + TH * 0.82); });
    ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(L, divY, R - L, 2);
    const items = [s.duration && [s.duration, "tempo"], [String(s.sets), pl(s.sets, "série", "séries")], s.records > 0 && [`${s.records} ★`, pl(s.records, "recorde", "recordes")]].filter(Boolean);
    let x = L; ctx.fillStyle = "#FFFFFF";
    items.forEach(([v, l]) => { font(ctx, 900, 60, "condensed"); ctx.textAlign = "left"; ctx.fillText(v, x, statY); const w = ctx.measureText(v).width; font(ctx, 500, 22); ctx.fillText(l, x, statY + 34); x += Math.max(w, 120) + 56; });
    font(ctx, 900, 22, "expanded"); spaced(ctx, "CANCIO CLUB", R, statY + 34, 6, "right");
    shadowOff(ctx);
}

function drawPhoto(ctx, img) {
    const k = Math.max(W / img.width, H / img.height); const w = img.width * k, h = img.height * k;
    safeDraw(ctx, img, (W - w) / 2, (H - h) / 2, w, h);
    const g = ctx.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.35)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

const MODES = [["card", "Card"], ["numeros", "Números"], ["pastilhas", "Pastilhas"]];

/* ---------- cardio (15/dez): card com o percurso + figurinhas transparentes (números / rota) ---------- */
function summarizeCardio(data) {
    const e = data.cardio || {}, a = activityOf(e.type);
    const km = Number(e.km) || 0, sec = Number(e.durationSec) || (Number(e.minutes) || 0) * 60;
    const splits = Array.isArray(e.splits) ? e.splits : [];
    const best = splits.length ? Math.min(...splits) : null;
    return {
        kcal: Number(e.kcal) || 0, title: String(e.activity || a.label || "Cardio").toUpperCase(), km: km ? km.toFixed(2).replace(".", ",") : null,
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
function drawCardioCard(ctx, c, ball, phrase) {
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const L = 72, R = W - 72;
    ctx.globalAlpha = 0.09; safeDraw(ctx, hq(ball.big, 1100), W - 640, -520, 1100, 1100); ctx.globalAlpha = 1;
    safeDraw(ctx, hq(ball.small, 64), L, SAFE_T - 40, 64, 64);
    ctx.fillStyle = TEXT; font(ctx, 900, 30, "expanded"); spaced(ctx, "CANCIO CLUB", L + 84, SAFE_T + 4, 5);
    ctx.fillStyle = MUTED; font(ctx, 500, 26); spaced(ctx, c.date, R, SAFE_T + 4, 2, "right");
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 24); spaced(ctx, c.title + (c.records.length ? "  ·  ★ " + c.records[0].toUpperCase() : ""), L, 470, 6);
    // número principal: a distância (ou o tempo, quando não tem km)
    const main = c.km || c.time || "—", unit = c.km ? "km" : "";
    ctx.fillStyle = TEXT; font(ctx, 900, 230, "condensed"); ctx.textAlign = "left"; ctx.fillText(main, L - 8, 690);
    if (unit) { const w = ctx.measureText(main).width; ctx.fillStyle = MUTED; font(ctx, 700, 64); ctx.fillText(unit, L + w + 10, 690); }
    let y = 760;
    if (c.route.length && drawRoute(ctx, c.route, L, y, R - L, 560, 12)) y += 600;
    else y += 40;
    ctx.fillStyle = LINE; ctx.fillRect(L, y, R - L, 2); ctx.fillRect(L, y + 150, R - L, 2);
    const cells = [c.km && c.time ? [c.time, "tempo"] : null, c.km ? [c.rate.v, c.rate.u === "/km" ? "ritmo /km" : "km/h"] : null, c.best ? [c.best.split(" ")[0], "melhor km"] : null].filter(Boolean);
    const cw = (R - L) / 3;
    cells.forEach(([v, l], i) => { const cx = L + i * cw + (i ? 28 : 0); if (i) { ctx.fillStyle = LINE; ctx.fillRect(L + i * cw, y + 2, 2, 148); } ctx.fillStyle = TEXT; font(ctx, 900, 66, "condensed"); ctx.textAlign = "left"; ctx.fillText(v, cx, y + 92); ctx.fillStyle = MUTED; font(ctx, 500, 24); ctx.fillText(l, cx, y + 130); });
    // parciais em barras, se couber
    y += 220;
    if (c.splits.length > 1 && y + 60 < SAFE_B - 80) {
        const n = Math.min(c.splits.length, 12), sp = c.splits.slice(0, n), best = Math.min(...sp), maxH = Math.min(150, SAFE_B - 100 - y), bw = Math.min(60, (R - L - (n - 1) * 10) / n);
        sp.forEach((s, i) => { const h = Math.max(16, maxH * (best / s)); const bx = L + i * (bw + 10); ctx.globalAlpha = s === best ? 1 : 0.55; tile(ctx, bx, y + maxH - h, bw, h, 6); ctx.globalAlpha = 1; });
        ctx.fillStyle = MUTED; font(ctx, 500, 22); ctx.textAlign = "left"; ctx.fillText(n === c.splits.length ? "parciais por km" : "primeiros " + n + " km", L, y + maxH + 40);
    }
    ctx.fillStyle = "#5A6273"; font(ctx, 400, 26); ctx.textAlign = "center"; ctx.fillText(phrase, W / 2, SAFE_B); ctx.textAlign = "left";
}
// ---------- meta (16/dez): "rumo à meta" (barra + quanto falta) ou "meta batida" ----------
function goalDateTag(iso) { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); return d.getDate() + " " + MO[d.getMonth()]; }
function drawGoalCard(ctx, data, ball, phrase) {
    const g = data.goal || {};
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const L = 72, R = W - 72;
    const glow = ctx.createRadialGradient(W / 2, 760, 40, W / 2, 760, 760); glow.addColorStop(0, "rgba(198,210,228," + (g.done ? ".20" : ".10") + ")"); glow.addColorStop(1, "rgba(198,210,228,0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    safeDraw(ctx, hq(ball.small, 64), L, SAFE_T - 40, 64, 64);
    ctx.fillStyle = TEXT; font(ctx, 900, 30, "expanded"); spaced(ctx, "CANCIO CLUB", L + 84, SAFE_T + 4, 5);
    ctx.fillStyle = MUTED; font(ctx, 500, 26); spaced(ctx, dateTag(data.targetDate), R, SAFE_T + 4, 2, "right");
    let y = 500;
    ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 28); spaced(ctx, g.done ? "★ META BATIDA" : g.monthly ? "META DO MÊS" : "RUMO À META", L, y, 8);
    y += 110; ctx.fillStyle = TEXT; const title = String(g.title || "").toUpperCase(); fitSize(ctx, title, 900, 84, R - L, 44, "expanded"); ctx.textAlign = "left"; ctx.fillText(fitText(ctx, title, R - L), L, y);
    // número grande: o valor de agora (ou o alvo, quando batida)
    y += 330; const big = g.done ? g.targetTxt : g.curTxt; const sp = String(big || "").split(" "); const n0 = sp[0], u0 = sp.slice(1).join(" ");
    font(ctx, 900, 300, "condensed"); ctx.fillStyle = silverFill(ctx, L, y - 280, L + 600, y); ctx.fillText(n0, L - 8, y);
    const bw = ctx.measureText(n0).width; ctx.fillStyle = TEXT; font(ctx, 800, 64, "expanded"); ctx.fillText(u0, L + bw + 18, y);
    y += 90; ctx.fillStyle = "#AEB7C6"; font(ctx, 500, 40);
    ctx.fillText(g.done ? (g.startTxt ? "começou em " + g.startTxt : "") + (g.doneDate ? (g.startTxt ? " · " : "") + "batida em " + goalDateTag(g.doneDate) : "") : "meta: " + g.targetTxt, L, y);
    // barra de progresso
    y += 110; const pct = Math.max(0, Math.min(1, g.pct || 0));
    ctx.fillStyle = "#1A1D24"; ctx.beginPath(); ctx.roundRect(L, y, R - L, 34, 17); ctx.fill();
    if (pct > 0) { ctx.fillStyle = silverFill(ctx, L, y, R, y + 34); ctx.beginPath(); ctx.roundRect(L, y, Math.max(34, (R - L) * pct), 34, 17); ctx.fill(); }
    y += 96; ctx.fillStyle = TEXT; font(ctx, 900, 60, "condensed"); ctx.textAlign = "left"; ctx.fillText(Math.round(pct * 100) + "%", L, y);
    if (!g.done) { ctx.fillStyle = "#C6D2E4"; font(ctx, 600, 36); ctx.textAlign = "right"; ctx.fillText(String(g.missing || ""), R, y); ctx.textAlign = "left"; }
    ctx.fillStyle = "#5A6273"; font(ctx, 400, 26); ctx.textAlign = "center"; ctx.fillText(phrase, W / 2, SAFE_B); ctx.textAlign = "left";
}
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
function cardioItems(c) { return [c.km && [c.km + " km", "DISTÂNCIA"], c.time && [c.time, "TEMPO"], c.showKcal && c.kcal > 0 && ["~" + thousands(c.kcal) + " kcal", "CALORIAS"], c.km && [c.rate.v + (c.rate.u === "/km" ? " /km" : " km/h"), c.rate.u === "/km" ? "RITMO" : "VELOCIDADE"]].filter(Boolean); }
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
function ShareStudio({ data, onClose }) {
    const canvasRef = useRef(null), ballRef = useRef(null), swipe = useRef(null);
    const [mode, setMode] = useState("card");
    const [photo, setPhoto] = useState(null);
    const [ready, setReady] = useState(false);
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
    const modes = goal ? [["card", "Card"], ["numeros", "Números"]] : cardio ? [["card", "Card"], ["numeros", "Números"], ...(cs && cs.route.length ? [["rota", "Rota"]] : [])] : MODES;
    useEffect(() => { let off = false; (async () => { try { if (document.fonts) { await document.fonts.load("900 40px Archivo"); await document.fonts.ready; } } catch (e) { } const [big, small, selo] = await Promise.all([loadImg(SIL_URL), loadImg(SIL_SMALL_URL), data.isMember ? loadImg(SELO_URL) : null]); ballRef.current = { big: big || small || null, small: small || big || null, selo }; if (!off) setReady(true); })(); return () => { off = true; }; }, []);
    useEffect(() => {
        if (!ready || !canvasRef.current) return;
        const ctx = canvasRef.current.getContext("2d"); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.clearRect(0, 0, W, H);
        if (goal) { if (mode === "card") drawGoalCard(ctx, data, ballRef.current, phrase); else { if (photo) drawPhoto(ctx, photo); drawGoalNumbers(ctx, data, ballRef.current); } }
        else if (cardio) { if (mode === "card") drawCardioCard(ctx, cs, ballRef.current, phrase); else { if (photo) drawPhoto(ctx, photo); if (mode === "rota") drawCardioRoute(ctx, cs, ballRef.current); else drawCardioNumbers(ctx, cs, ballRef.current); } }
        else if (data.isWeeklySummary) drawWeekly(ctx, data, ballRef.current);
        else if (data.isRecord) drawRecord(ctx, data, ballRef.current);
        else if (data.isMember) drawMember(ctx, data, ballRef.current);
        else if (data.isRestDay) drawRest(ctx, data, ballRef.current);
        else if (mode === "card") drawCard(ctx, s, ballRef.current, phrase);
        else { if (photo) drawPhoto(ctx, photo); if (mode === "numeros") drawNumbers(ctx, s, ballRef.current); else drawTiles(ctx, s, ballRef.current); }
    }, [ready, mode, photo, s, cs, phrase]);
    const blob = () => new Promise((r) => canvasRef.current.toBlob(r, "image/png"));
    const fname = () => goal ? `cancio-meta-${mode}${photo && mode !== "card" ? "-foto" : ""}.png` : cardio ? `cancio-cardio-${mode}${photo && mode !== "card" ? "-foto" : ""}.png` : data.isRecord ? "cancio-recorde.png" : data.isMember ? "cancio-membro.png" : `cancio-${mode}${photo && mode !== "card" ? "-foto" : ""}.png`;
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
    const transparent = mode !== "card" && !photo;
    const checker = "repeating-conic-gradient(#2A2E37 0 25%, #1A1D24 0 50%) 0 0 / 16px 16px";
    const m = s.missing;
    const missingText = !m.exercises && !m.sets ? "Você fez tudo o que estava na ficha."
        : [m.exercises ? m.exercises + (m.exercises === 1 ? " exercício" : " exercícios") : "", m.sets ? m.sets + (m.sets === 1 ? " série" : " séries") : ""].filter(Boolean).join(" e ") + (m.exercises + m.sets === 1 ? " ficou de fora." : " ficaram de fora.");
    const hint = toast || (mode === "card" ? "Card em fundo preto, pronto pro story." : photo ? "Aplicado sobre a sua foto." : "PNG transparente: cole como figurinha sobre a sua foto.");

    return (
        <div role="dialog" aria-modal="true" aria-label="Compartilhar" style={{ position: "fixed", inset: 0, zIndex: 100, background: INK, display: "flex", flexDirection: "column", animation: "cc-fade .25s ease" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 16px) 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 18, color: TEXT }}>COMPARTILHAR</span>
                <button type="button" onClick={onClose} style={{ minHeight: 44, padding: "0 4px 0 12px", border: "none", background: "transparent", color: MUTED, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Fechar</button>
            </div>
            {tabs && (
                <div role="tablist" style={{ marginTop: 6, display: "flex", justifyContent: "center", gap: 20 }}>
                    {modes.map(([k, l]) => (
                        <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
                            style={{ background: "none", border: "none", padding: "6px 0", minHeight: 36, fontFamily: F.body, fontSize: 13, fontWeight: mode === k ? 700 : 400, color: mode === k ? TEXT : MUTED, boxShadow: mode === k ? `inset 0 -2px 0 ${TEXT}` : "none", cursor: "pointer" }}>{l}</button>
                    ))}
                </div>
            )}
            <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "12px 20px" }}>
                <canvas ref={canvasRef} width={W} height={H} aria-label={"Prévia do card " + (modes[idx] ? modes[idx][1] : "")}
                    style={{ height: "100%", maxHeight: "100%", maxWidth: "100%", aspectRatio: "9 / 16", borderRadius: 16, background: transparent ? checker : INK, boxShadow: "inset 0 0 0 1px #2A2E37" }} />
            </div>
            <div style={{ padding: "4px 20px calc(env(safe-area-inset-bottom) + 18px)", display: "flex", flexDirection: "column", gap: 8 }}>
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
                        <span style={{ flex: 1, fontFamily: F.body, fontSize: 13, color: C.text3 }}>{photo ? "Aplicado sobre a sua foto" : goal ? "O modo Números vai sobre a sua foto" : cardio ? "Números e Rota vão sobre a sua foto" : "Números e Pastilhas vão sobre a sua foto"}</span>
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
