import { projectRoute } from "../../utils/gps";

/* v95 — Story, Quadrado (1:1), Cartão e Sem fundo desenhados NA MEDIDA de cada um.
   Antes o app desenhava o story e encolhia: no quadrado sobrava metade da largura e a letra sumia.
   Aqui cada desenho recebe a altura (H) e distribui o conteúdo: título e números crescem até a margem,
   a lista ocupa o espaço que sobra e o que falta de conteúdo vira respiro entre o topo e o título.
   `k` traz as ferramentas do ShareStudio (fonte, pastilha, prata, faixa do treino junto...). */

const W = 1080, P = 64, L = P, R = W - P, HEAD = 156;
const INK = "#05060A", TEXT = "#F2F5FA", MUTED = "#8E97A8", SOFT = "#C6D2E4", LINE = "#262B35";
const clamp = (a, v, b) => Math.max(a, Math.min(b, v));

function background(ctx, H, ball, k, { mark }) {
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    if (!mark) return;
    const S = Math.round(clamp(640, H * 0.62, 1000));
    ctx.globalAlpha = 0.09; k.safeDraw(ctx, k.hq(ball.big, S), W - S * 0.58, -S * 0.47, S, S); ctx.globalAlpha = 1;
}
function head(ctx, ball, right, k) {
    k.safeDraw(ctx, k.hq(ball.small, 60), L, 52, 60, 60);
    ctx.fillStyle = TEXT; k.font(ctx, 900, 32, "expanded"); k.spaced(ctx, "CANCIO CLUB", L + 78, 94, 5);
    ctx.fillStyle = MUTED; k.font(ctx, 600, 30); k.spaced(ctx, right, R, 94, 2, "right");
}
function kicker(ctx, t, y, k) { ctx.fillStyle = SOFT; k.fitSize(ctx, t, 700, 32, (R - L) * 0.8, 24); k.spaced(ctx, t, L, y, 5); }
// título em 1 linha se couber num tamanho bom; senão em 2 linhas (diminui até caber inteiro, sem cortar)
function titleBlock(ctx, text, max, k) {
    const one = k.fitSize(ctx, text, 900, max, R - L, 40, "expanded");
    if (one >= 84 || !text.includes(" ")) return { px: one, lines: [text], h: one };
    const wrap = (px) => { k.font(ctx, 900, px, "expanded"); const out = []; let ln = ""; text.split(" ").forEach((w) => { const t = ln ? ln + " " + w : w; if (ln && ctx.measureText(t).width > R - L) { out.push(ln); ln = w; } else ln = t; }); out.push(ln); return out; };
    let px = Math.min(max, 100), lines = wrap(px);
    while (px > 40 && (lines.length > 2 || lines.some((l) => ctx.measureText(l).width > R - L))) { px -= 2; lines = wrap(px); }
    return px > one ? { px, lines, h: px * (1 + (lines.length - 1) * 1.02) } : { px: one, lines: [text], h: one };
}
function drawTitle(ctx, t, y, k) { ctx.fillStyle = TEXT; k.font(ctx, 900, t.px, "expanded"); ctx.textAlign = "left"; t.lines.forEach((l, i) => ctx.fillText(l, L - t.px * 0.03, y + t.px * 0.8 + i * t.px * 1.02)); }
// fileira de números: valor grande e rótulo legível, entre duas linhas
const STATS = 176, TIGHT = 116; // TIGHT: lista longa no quadrado — fileira baixa, pra sobrar espaço pros exercícios
function statRow(ctx, cells, y, k, h = STATS) {
    const low = h < STATS;
    if (!cells.length) return;
    ctx.fillStyle = LINE; ctx.fillRect(L, y, R - L, 3); ctx.fillRect(L, y + h, R - L, 3);
    const cw = (R - L) / cells.length, px = Math.min(...cells.map(([v]) => k.fitSize(ctx, v, 900, low ? 60 : 88, cw - 56, 40, "condensed")));
    cells.forEach(([v, l], i) => {
        const x = L + i * cw + (i ? 32 : 0);
        if (i) { ctx.fillStyle = LINE; ctx.fillRect(L + i * cw, y + 22, 3, h - 44); }
        ctx.textAlign = "left"; ctx.fillStyle = TEXT; k.font(ctx, 900, px, "condensed"); ctx.fillText(v, x, y + (low ? 60 : 98));
        ctx.fillStyle = MUTED; k.font(ctx, 500, low ? 28 : 32); ctx.fillText(l, x, y + (low ? 95 : 142));
    });
}
function band(ctx, t, y, k) { if (!t) return y; k.drawTogetherBand(ctx, t, y + 62, L, R); return y + 156; }

/* ---------- treino ---------- */
function workoutH(s) { return clamp(760, HEAD + (s.together ? 156 : 0) + 150 + STATS + 60 + s.rows.length * 112 + P, 1680); }
function workout(ctx, s, ball, H, k) {
    head(ctx, ball, s.date, k);
    let y = band(ctx, s.together, HEAD, k);
    const n = s.rows.length, tight = H - y - 450 < n * 62, st = tight ? TIGHT : STATS, gap = tight ? 24 : 36, title = titleBlock(ctx, s.title, H > 1200 ? 150 : tight ? 96 : 124, k);
    const fixed = title.h + 2 * gap + st, avail = H - P + 6 - y - fixed;
    const rowH = Math.min(n <= 3 ? 178 : 146, avail / Math.max(1, n));
    const shown = rowH < 50 ? Math.max(1, Math.floor(avail / 50) - 1) : n, rh = rowH < 50 ? avail / (shown + 1) : rowH;
    y += Math.max(0, avail - rh * (shown < n ? shown + 1 : n)); // sobra: o conteúdo desce e o topo respira
    drawTitle(ctx, title, y, k); y += title.h + gap;
    statRow(ctx, [s.duration ? [s.duration, "tempo"] : [String(n), k.pl(n, "exercício", "exercícios")], [String(s.sets), k.pl(s.sets, "série", "séries")], s.volume > 0 ? [k.thousands(s.volume) + " kg", "levantados"] : null, !(s.volume > 0) && s.records ? [s.records + " ★", k.pl(s.records, "recorde", "recordes")] : null].filter(Boolean), y, k, st);
    y += st + gap;
    const stack = rh >= 92, maxP = Math.max(1, ...s.rows.map((r) => r.planned));
    const fs = stack ? clamp(34, rh * 0.32, 48) : clamp(32, rh * 0.58, 42), vs = fs * 1.28;
    const tw = stack ? clamp(44, 420 / maxP, 84) : clamp(16, 190 / maxP - 6, 40), th = stack ? clamp(18, rh * 0.19, 32) : fs * 0.62;
    const vals = s.rows.map((r) => { const { v, u } = k.rowValue(r); k.font(ctx, 800, vs, "condensed"); const vw = ctx.measureText(v).width; k.font(ctx, 600, fs * 0.72); return { v, u, vw, uw: u ? ctx.measureText(" " + u).width : 0 }; });
    const valW = Math.max(...vals.map((v) => v.vw + v.uw), 0), tx = R - valW - 30 - maxP * (tw + 6);
    s.rows.slice(0, shown).forEach((r, i) => {
        const y0 = y + i * rh, by = stack ? y0 + fs * 0.9 : y0 + rh / 2 + fs * 0.35, { v, u, vw, uw } = vals[i];
        ctx.textAlign = "left";
        if (u) { ctx.fillStyle = MUTED; k.font(ctx, 600, fs * 0.72); ctx.fillText(" " + u, R - uw, by); }
        ctx.fillStyle = TEXT; k.font(ctx, 800, vs, "condensed"); ctx.fillText(v, R - uw - vw, by);
        k.font(ctx, 600, fs); ctx.fillText(k.fitText(ctx, r.name + (r.pr ? " ★" : ""), stack ? R - L - vw - uw - 40 : tx - L - 24), L, by);
        if (stack) k.tilesRow(ctx, r, L, by + fs * 0.42, tw, th, 8, 6); else k.tilesRow(ctx, r, tx, by - th * 1.08, tw, th, 6, 4);
    });
    if (shown < n) { ctx.fillStyle = MUTED; k.font(ctx, 600, fs); ctx.textAlign = "left"; ctx.fillText("+ " + (n - shown) + " exercícios", L, y + shown * rh + rh / 2 + fs * 0.35); }
}

/* ---------- cardio ---------- */
const hasRoute = (c) => c.route && projectRoute(c.route, 100, 100, 0).length > 0;
function cardioH(c) { return (hasRoute(c) ? 1350 : 960) + (c.together ? 130 : 0); }
function cardio(ctx, c, ball, H, k) {
    head(ctx, ball, c.date, k);
    let y = band(ctx, c.together, HEAD, k);
    const main = (c.amt && c.amt.v) || c.time || "—", unit = c.amt ? c.amt.u : "", kick = c.title + (c.records.length ? "  ·  ★ " + c.records[0].toUpperCase() : "");
    const cells = [c.amt && c.time ? [c.time, "tempo"] : null, c.amt && c.rate.v !== "—" ? [c.rate.v, c.rate.u[0] === "/" ? "ritmo " + c.rate.u : c.rate.u] : null, c.best ? [c.best.split(" ")[0], "melhor km"] : null].filter(Boolean);
    const route = hasRoute(c), bottom = H - P;
    // quadrado: compara o tamanho que o percurso teria ao lado dos números (percurso alto) ou embaixo (percurso largo)
    const small = route && H - y < 1000, size = (w, h) => { const pts = projectRoute(c.route, w, h, 0).flat(), xs = pts.map((p) => p[0]); return Math.max(...xs) - Math.min(...xs); };
    if (small && size(536, bottom - y - 60) >= size(R - L, bottom - STATS - y - 260)) {
        const cw = 380, x2 = L + cw + 40;
        kicker(ctx, kick, y + 40, k);
        ctx.fillStyle = TEXT; const px = k.fitSize(ctx, main, 900, 230, cw, 90, "condensed"); ctx.textAlign = "left"; ctx.fillText(main, L - 6, y + 70 + px * 0.78);
        ctx.fillStyle = MUTED; k.font(ctx, 700, 46); const top = y + 70 + px * 0.78 + 56; ctx.fillText(unit, L, top);
        const ch = (bottom - top - 26) / Math.max(1, cells.length);
        cells.forEach(([v, l], i) => { const cy = top + 26 + i * ch; ctx.fillStyle = LINE; ctx.fillRect(L, cy, cw - 40, 3); ctx.fillStyle = TEXT; const vp = clamp(56, ch * 0.5, 84); k.font(ctx, 900, vp, "condensed"); ctx.fillText(v, L, cy + 18 + vp * 0.8); const vw = ctx.measureText(v).width; ctx.fillStyle = MUTED; k.fitSize(ctx, l, 500, 32, Math.max(120, cw - 60 - vw), 24); ctx.fillText(l, L + vw + 18, cy + 18 + vp * 0.8); });
        k.drawRoute(ctx, c.route, x2, y + 60, R - x2, bottom - y - 60, 14);
        return;
    }
    const statY = bottom - STATS;
    if (route) {
        kicker(ctx, kick, y + 40, k);
        const px = k.fitSize(ctx, main, 900, small ? 190 : 270, R - L - 150, 120, "condensed"); ctx.fillStyle = TEXT; ctx.textAlign = "left"; const by = y + 66 + px * 0.78; ctx.fillText(main, L - 8, by);
        const w = ctx.measureText(main).width; ctx.fillStyle = MUTED; k.font(ctx, 700, small ? 60 : 76); ctx.fillText(unit, L + w + 12, by);
        const rt = by + (small ? 20 : 44); k.drawRoute(ctx, c.route, L, rt, R - L, statY - (small ? 16 : 40) - rt, small ? 13 : 15);
        statRow(ctx, cells, statY, k); return;
    }
    // sem percurso (esteira, bike): o número manda e as parciais entram embaixo, se couberem
    const splits = (c.splits || []).slice(0, 12), bars = splits.length > 1 && H - y > 1000 ? 250 : 0, sy = statY - bars;
    const room = sy - y - 110, uw = !unit ? 0 : unit === "km" ? 130 : (k.font(ctx, 700, 84), ctx.measureText(unit).width + 30), px = Math.min(room / 0.8, k.fitSize(ctx, main, 900, 480, R - L - uw, 120, "condensed"));
    const by = sy - 56; ctx.fillStyle = TEXT; k.font(ctx, 900, px, "condensed"); ctx.textAlign = "left"; ctx.fillText(main, L - px * 0.03, by);
    const w = ctx.measureText(main).width; ctx.fillStyle = MUTED; k.font(ctx, 700, 84); ctx.fillText(unit, L + w + 10, by);
    kicker(ctx, kick, by - px * 0.78 - 36, k);
    statRow(ctx, cells, sy, k);
    if (bars) {
        const top = sy + STATS + 40, mh = bottom - top - 44, best = Math.min(...splits), bw = Math.min(220, (R - L - (splits.length - 1) * 12) / splits.length);
        splits.forEach((v, i) => { const h = Math.max(20, mh * Math.pow(best / v, 3)); ctx.globalAlpha = v === best ? 1 : 0.55; k.tile(ctx, L + i * (bw + 12), top + mh - h, bw, h, 8); ctx.globalAlpha = 1; });
        ctx.fillStyle = MUTED; k.font(ctx, 500, 30); ctx.textAlign = "left"; ctx.fillText("ritmo de cada km", L, bottom);
    }
}

/* ---------- número grande (meta e recorde) ---------- */
function bigNumber(ctx, v, u, y, px, k) {
    k.font(ctx, 800, 80, "expanded"); const uw = u ? ctx.measureText(u).width + 24 : 0;
    const p = k.fitSize(ctx, v, 900, px, R - L - uw, 120, "condensed"); ctx.textAlign = "left";
    ctx.fillStyle = k.silverFill(ctx, L, y - p * 0.8, L + 620, y); ctx.fillText(v, L - p * 0.03, y); const w = ctx.measureText(v).width;
    ctx.fillStyle = TEXT; k.font(ctx, 800, 80, "expanded"); if (u) ctx.fillText(u, L + w + 20, y);
}
function goal(ctx, data, ball, H, k) {
    const g = data.goal || {}, pct = clamp(0, g.pct || 0, 1);
    head(ctx, ball, k.dateTag(data.targetDate), k);
    const sp = String((g.done ? g.targetTxt : g.curTxt) || "").split(" "), title = titleBlock(ctx, String(g.title || "").toUpperCase(), 118, k);
    // de baixo pra cima: % e falta, barra, legenda, número
    let y = H - P; ctx.textAlign = "left"; ctx.fillStyle = TEXT; k.font(ctx, 900, 84, "condensed"); ctx.fillText(Math.round(pct * 100) + "%", L, y);
    if (!g.done) { ctx.fillStyle = SOFT; k.font(ctx, 600, 42); ctx.textAlign = "right"; ctx.fillText(String(g.missing || ""), R, y); ctx.textAlign = "left"; }
    y -= 136; ctx.fillStyle = "#343B49"; ctx.beginPath(); ctx.roundRect(L, y, R - L, 44, 22); ctx.fill();
    if (pct > 0) { ctx.fillStyle = k.silverFill(ctx, L, y, R, y + 44); ctx.beginPath(); ctx.roundRect(L, y, Math.max(44, (R - L) * pct), 44, 22); ctx.fill(); }
    y -= 52; const cap = g.done ? [g.startTxt && "começou em " + g.startTxt, g.doneDate && "batida em " + k.goalDateTag(g.doneDate)].filter(Boolean).join(" · ") : "meta: " + g.targetTxt;
    ctx.fillStyle = "#AEB7C6"; k.fitSize(ctx, cap, 500, 44, R - L, 28); ctx.fillText(cap, L, y);
    y -= 84; const top = HEAD + 40 + 36 + title.h + 50, px = clamp(200, (y - top) / 0.76, 470);
    bigNumber(ctx, sp[0], sp.slice(1).join(" "), y, px, k);
    const ty = Math.max(HEAD + 76, y - px * 0.76 - 60 - title.h);
    drawTitle(ctx, title, ty, k); kicker(ctx, g.done ? "★ META BATIDA" : g.monthly ? "META DO MÊS" : "RUMO À META", ty - 34, k);
}
function recordH(d) { return 900 + Math.max(0, Math.min(3, (d.records || []).length - 1)) * 84; }
function record(ctx, data, ball, H, k) {
    const recs = data.records || [], r = recs[0]; head(ctx, ball, k.dateTag(data.targetDate), k); if (!r) return;
    const others = recs.slice(1, 4), title = titleBlock(ctx, r.name.toUpperCase(), 118, k);
    let y = H - P; ctx.textAlign = "left";
    if (others.length) {
        y -= (others.length - 1) * 84;
        others.forEach((o, i) => { const oy = y + i * 84; ctx.fillStyle = TEXT; k.font(ctx, 900, 56, "condensed"); const v = o.kind === "load" ? k.fmtKgS(o.load) + " kg" : o.reps + " reps", w = ctx.measureText(v).width; ctx.fillText(v, R - w, oy); k.font(ctx, 600, 42); ctx.fillText(k.fitText(ctx, o.name, R - L - w - 40), L, oy); });
        y -= 84; ctx.fillStyle = LINE; ctx.fillRect(L, y, R - L, 3); y -= 44;
    }
    const sub = r.kind === "load" ? `+${k.fmtKgS(r.delta)} kg sobre ${k.fmtKgS(r.prevLoad)} kg` : `+${r.delta} ${r.delta === 1 ? "rep" : "reps"} com ${k.fmtKgS(r.load)} kg`;
    ctx.fillStyle = "#AEB7C6"; k.font(ctx, 500, 48); ctx.fillText(sub, L, y);
    y -= 90; const top = HEAD + 40 + 36 + title.h + 50, px = clamp(190, (y - top) / 0.76, 520);
    bigNumber(ctx, r.kind === "load" ? k.fmtKgS(r.load) : String(r.reps), r.kind === "load" ? "kg" : "reps", y, px, k);
    const ty = Math.max(HEAD + 76, y - px * 0.76 - 60 - title.h);
    drawTitle(ctx, title, ty, k); kicker(ctx, recs.length > 1 ? recs.length + " RECORDES NO DIA" : "NOVO RECORDE", ty - 34, k);
}

/* ---------- membro, descanso e semana ---------- */
function member(ctx, data, ball, H, k) {
    const cx = W / 2, no = data.memberNo != null ? "Nº " + String(data.memberNo).padStart(4, "0") : "", kind = data.kind && data.kind !== "Membro" ? data.kind.toUpperCase() : "";
    ctx.fillStyle = SOFT; k.font(ctx, 700, 36); k.spaced(ctx, kind ? kind + (no ? " · " + no : "") : no ? "MEMBRO " + no : "NOVO MEMBRO", cx, 108, 9, "center");
    const S = H - 540; k.safeDraw(ctx, ball.selo || k.hq(ball.big, S), cx - Math.min(S, 800) / 2, 140 + Math.max(0, (S - 800) / 2), Math.min(S, 800), Math.min(S, 800));
    const nm = String(data.name || "").toUpperCase(); ctx.fillStyle = TEXT; k.fitSize(ctx, nm, 900, 150, R - L, 64, "expanded"); ctx.textAlign = "center"; ctx.fillText(nm, cx, H - 236);
    ctx.fillStyle = "#AEB7C6"; k.font(ctx, 500, 44); ctx.fillText(data.sinceLabel ? "Membro desde " + data.sinceLabel : "Entrei para o Club", cx, H - 164);
    ctx.fillStyle = TEXT; k.font(ctx, 700, 40); ctx.fillText("Treino com o Prof. Cancio.", cx, H - P - 6); ctx.textAlign = "left";
}
function rest(ctx, data, ball, H, k) {
    head(ctx, ball, k.dateTag(data.targetDate), k);
    const st = Number(data.streak) || 0; let y = H - P;
    if (st > 0) {
        const n = Math.min(st, 14), tw = Math.min(110, (R - L) / n - 8); for (let i = 0; i < n; i++) k.tile(ctx, L + i * (tw + 8), y - 34, tw, 34, 7);
        y -= 70; ctx.textAlign = "left"; ctx.fillStyle = TEXT; k.font(ctx, 900, 130, "condensed"); ctx.fillText(String(st), L, y); const w = ctx.measureText(String(st)).width; ctx.fillStyle = MUTED; k.font(ctx, 500, 44); ctx.fillText(st === 1 ? "dia seguido" : "dias seguidos", L + w + 24, y);
        y -= 160; ctx.fillStyle = LINE; ctx.fillRect(L, y, R - L, 3); y -= 60;
    }
    ctx.fillStyle = "#AEB7C6"; k.font(ctx, 400, 46); ctx.textAlign = "left"; ctx.fillText("Amanhã a pista continua aqui.", L, y); ctx.fillText("O corpo cresce na recuperação.", L, y - 62); y -= 150;
    const px = Math.min(k.fitSize(ctx, "FECHADA", 900, 210, R - L, 90, "expanded"), (y - HEAD - 80) / 1.8); k.font(ctx, 900, px, "expanded"); ctx.fillStyle = TEXT; ctx.fillText("FECHADA", L - px * 0.03, y); ctx.fillText("PISTA", L - px * 0.03, y - px * 0.98);
    kicker(ctx, "DIA DE RECUPERAÇÃO", y - px * 1.76 - 40, k);
}
function weekly(ctx, data, ball, H, k) {
    head(ctx, ball, "ÚLTIMOS 7 DIAS", k);
    const done = Number(data.freqWeek) || 0, tgt = Number(data.weeklyTarget) || 0, days = data.weekDays || [], sets = days.reduce((n, d) => n + d.sets, 0);
    let y = HEAD + 40; kicker(ctx, tgt && done >= tgt ? "SEMANA FECHADA" : "SUA SEMANA", y, k);
    const t = titleBlock(ctx, tgt ? `${done} DE ${tgt}` : `${done} TREINO${done === 1 ? "" : "S"}`, H > 1200 ? 210 : 140, k); y += 34; drawTitle(ctx, t, y, k); y += t.h + 26;
    statRow(ctx, [[String(sets), k.pl(sets, "série", "séries")], [data.weeklyTime || "—", "de treino"], [String(data.streak || 0), k.pl(data.streak || 0, "dia seguido", "dias seguidos")]], y, k); y += STATS + 24;
    const rh = Math.min(110, (H - P + 14 - y) / Math.max(1, days.length)), fs = clamp(30, rh * 0.42, 42), max = Math.max(1, ...days.map((d) => Math.min(d.sets, 30))), x1 = 600, tw = Math.min(26, (R - x1) / max - 4);
    days.forEach((d, i) => {
        const by = y + i * rh + rh / 2 + fs * 0.35; ctx.globalAlpha = d.name ? 1 : 0.45; ctx.textAlign = "left";
        ctx.fillStyle = MUTED; k.font(ctx, 700, fs * 0.8); k.spaced(ctx, d.short, L, by, 3);
        ctx.fillStyle = TEXT; k.font(ctx, 600, fs); ctx.fillText(k.fitText(ctx, d.name || "descanso", x1 - L - 140), L + 120, by);
        for (let j = 0; j < Math.min(d.sets, 30); j++) k.tile(ctx, x1 + j * (tw + 4), by - fs * 0.72, tw, fs * 0.8, 4);
        ctx.globalAlpha = 1;
    });
}

// desenha o card no formato pedido; devolve nada, o canvas fica no tamanho certo
const FIXED = { quadrado: 1080 };
// story: o conteúdo ocupa a área livre do Instagram (de 180 a 1580) e a frase vai embaixo
const STORY = { h: 1920, y: 180, area: 1400, foot: 1650 };
function drawFormat(cv, fmt, kind, d, ball, k, foot) {
    const auto = { workout: () => workoutH(d), cardio: () => cardioH(d), goal: () => 1000, record: () => recordH(d), member: () => 1180, rest: () => 1080, weekly: () => 1180 };
    const story = fmt === "story", H = Math.round(story ? STORY.area : FIXED[fmt] || auto[kind]()), card = fmt === "cartao", full = story ? STORY.h : H;
    cv.width = W; cv.height = full; const ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.save(); if (card) { ctx.beginPath(); ctx.roundRect(0, 0, W, H, 56); ctx.clip(); }
    background(ctx, full, ball, k, { mark: fmt !== "semfundo" });
    if (story) {
        if (foot) { ctx.fillStyle = MUTED; k.fitSize(ctx, foot, 500, 34, R - L, 24); ctx.textAlign = "center"; ctx.fillText(foot, W / 2, STORY.foot); ctx.textAlign = "left"; }
        ctx.translate(0, STORY.y);
    }
    ({ workout, cardio, goal, record, member, rest, weekly })[kind](ctx, d, ball, H, k);
    ctx.restore(); ctx.textAlign = "left";
    if (card) { ctx.strokeStyle = "#2A2E37"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(1.5, 1.5, W - 3, H - 3, 55); ctx.stroke(); }
}
export { drawFormat };
