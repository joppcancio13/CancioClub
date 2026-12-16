import React, { useState, useEffect, useRef } from "react";
import { C, F, SIL_URL } from "../../styles/tokens";
import { fmtMemberNo, fmtSince, memberKind } from "../../utils/members";
import { sealCanvas } from "../share/LogoCard";

// Carteirinha do membro, só pra mostrar (não é acesso à academia).
// v87: só o cartão prateado. Inclina com o celular (ou com o mouse), vira frente/verso com um toque
// e compartilha o lado que está aparecendo como Story (1080×1920) ou Figurinha (PNG transparente).
const MONTHS = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
const SILVER = "linear-gradient(125deg,#E9EEF6 0%,#B8C3D4 38%,#F2F5FA 52%,#8D97A9 100%)";
const SILVER_STOPS = [[0, "#E9EEF6"], [0.38, "#B8C3D4"], [0.52, "#F2F5FA"], [1, "#8D97A9"]];
const INK = "#05060A";
const GRID = "linear-gradient(90deg,rgba(5,6,10,.06) 1px,transparent 1px) 0 0/12px 12px,linear-gradient(180deg,rgba(5,6,10,.06) 1px,transparent 1px) 0 0/12px 12px";
const CW = 456, CH = 288; // medida de desenho do cartão (proporção de cartão de crédito)
let sealSeq = 0;

// selo em SVG (mesma geometria do selo de baixar): CANCIO CLUB em cima, TREINOS · PROGRESSÃO embaixo,
// as duas linhas na mesma faixa do anel e os pontinhos no meio dela
function Seal({ size, color, dark }) {
    const [id] = useState(() => "cc-seal-" + (++sealSeq));
    const k = size / 200;
    return React.createElement("div", { style: { position: "relative", width: size, height: size, flexShrink: 0 } },
        React.createElement("img", { src: SIL_URL, alt: "", style: { position: "absolute", left: 52 * k, top: 52 * k, width: 96 * k, height: 96 * k, filter: dark ? "brightness(0.07)" : "none" } }),
        React.createElement("svg", { viewBox: "0 0 200 200", width: size, height: size, style: { position: "absolute", inset: 0, overflow: "visible" }, "aria-hidden": "true" },
            React.createElement("defs", null,
                React.createElement("path", { id: id + "t", d: "M 100 100 m -74.5 0 a 74.5 74.5 0 1 1 149 0" }),
                React.createElement("path", { id: id + "b", d: "M 100 100 m -86.6 0 a 86.6 86.6 0 0 0 173.2 0" })),
            React.createElement("circle", { cx: 100, cy: 100, r: 97, fill: "none", stroke: color, strokeWidth: size < 120 ? 2.5 : 1.5 }),
            React.createElement("circle", { cx: 18, cy: 100, r: 2.4, fill: color }),
            React.createElement("circle", { cx: 182, cy: 100, r: 2.4, fill: color }),
            React.createElement("text", { fontFamily: "Archivo", fontWeight: 900, fontSize: 21, letterSpacing: 3.2, fill: color },
                React.createElement("textPath", { href: "#" + id + "t", startOffset: "50%", textAnchor: "middle" }, "CANCIO CLUB")),
            React.createElement("text", { fontFamily: "Archivo", fontWeight: 800, fontSize: 13, letterSpacing: 2.2, fill: color },
                React.createElement("textPath", { href: "#" + id + "b", startOffset: "50%", textAnchor: "middle" }, "TREINOS · PROGRESSÃO"))));
}

// ---------- dados que os dois lados usam ----------
function cardData(student, trainedDays) {
    const now = new Date();
    const on = trainedDays || new Set();
    return {
        name: String(student.name || "").toUpperCase(),
        kind: memberKind(student).toUpperCase(),
        no: fmtMemberNo(student.memberNo),
        since: fmtSince(student.memberSince || student.startDate).toUpperCase(),
        month: MONTHS[now.getMonth()],
        dim: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
        on, count: on.size,
    };
}

// ---------- os dois lados em HTML (k = escala sobre 456×288) ----------
function Front({ d, k }) {
    const label = { fontFamily: F.body, fontSize: 11 * k, letterSpacing: "0.16em", color: "#3A404C" };
    const val = { fontFamily: F.body, fontWeight: 800, fontSize: 15 * k, color: INK };
    return React.createElement(React.Fragment, null,
        React.createElement("div", { style: { position: "absolute", left: 28 * k, top: 26 * k, display: "flex", flexDirection: "column", fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 15 * k, lineHeight: 0.92, color: INK } },
            React.createElement("span", null, "CANCIO"), React.createElement("span", null, "CLUB"),
            React.createElement("span", { style: { marginTop: 10 * k, fontFamily: F.body, fontWeight: 700, fontStretch: "100%", fontSize: 10 * k, letterSpacing: "0.18em", color: "#3A404C" } }, d.kind)),
        React.createElement("div", { style: { position: "absolute", right: 24 * k, top: 22 * k } }, React.createElement(Seal, { size: 96 * k, color: INK, dark: true })),
        React.createElement("div", { style: { position: "absolute", left: 28 * k, right: 28 * k, bottom: 26 * k, display: "flex", flexDirection: "column", gap: 14 * k } },
            React.createElement("div", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 28 * k, lineHeight: 1, color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, d.name),
            React.createElement("div", { style: { display: "flex", gap: 32 * k } },
                [["Nº", d.no], ["DESDE", d.since], ["PROFESSOR", "CANCIO"]].map(([l, v]) => React.createElement("div", { key: l, style: { display: "flex", flexDirection: "column", gap: 3 * k } },
                    React.createElement("span", { style: label }, l), React.createElement("span", { style: val }, v))))));
}

function Back({ d, k }) {
    const cols = 16;
    return React.createElement(React.Fragment, null,
        React.createElement("div", { style: { position: "absolute", left: 0, right: 0, top: 30 * k, height: 44 * k, background: "#14171D" } }),
        React.createElement("div", { style: { position: "absolute", left: 28 * k, right: 28 * k, top: 96 * k, display: "flex", justifyContent: "space-between", alignItems: "baseline", color: INK } },
            React.createElement("span", { style: { fontFamily: F.body, fontWeight: 700, fontSize: 11 * k, letterSpacing: "0.16em", color: "#3A404C" } }, d.month),
            React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 15 * k } }, d.count + (d.count === 1 ? " TREINO" : " TREINOS"))),
        React.createElement("div", { style: { position: "absolute", left: 28 * k, right: 28 * k, top: 120 * k, display: "grid", gridTemplateColumns: `repeat(${cols},1fr)`, gap: 5 * k } },
            Array.from({ length: d.dim }, (_, i) => React.createElement("span", { key: i, style: { height: 14 * k, borderRadius: 3 * k, background: d.on.has(i + 1) ? INK : "rgba(5,6,10,.10)" } }))),
        React.createElement("div", { style: { position: "absolute", left: 28 * k, right: 28 * k, bottom: 24 * k, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 * k } },
            React.createElement("span", { style: { fontFamily: F.body, fontSize: 10 * k, lineHeight: 1.35, color: "#3A404C" } }, "Só pra mostrar.", React.createElement("br"), "Não serve de acesso à academia."),
            React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 13 * k, lineHeight: 0.92, color: INK, textAlign: "right" } }, "Nº ", d.no)));
}

// ---------- os dois lados em canvas (pra compartilhar) ----------
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function font(ctx, weight, size, stretch) { try { ctx.fontStretch = stretch || "normal"; } catch (e) { } ctx.font = `${weight} ${size}px 'Archivo', system-ui, sans-serif`; }
function spaced(ctx, text, x, y, em) { // texto com espaçamento entre letras, alinhado à esquerda
    try { ctx.letterSpacing = em + "px"; ctx.fillText(text, x, y); ctx.letterSpacing = "0px"; return; } catch (e) { }
    let cx = x; [...text].forEach((c) => { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + em; });
}
function fit(ctx, text, weight, size, maxW, stretch) { let s = size; font(ctx, weight, s, stretch); while (s > 10 && ctx.measureText(text).width > maxW) { s -= 1; font(ctx, weight, s, stretch); } }

function drawSide(ctx, side, d, seal, x, y, w) {
    const k = w / CW, h = CH * k;
    ctx.save();
    rrect(ctx, x, y, w, h, 24 * k); ctx.clip();
    const g = ctx.createLinearGradient(x, y, x + w, y + h); SILVER_STOPS.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(5,6,10,.06)";
    for (let i = 0; i <= w; i += 12 * k) ctx.fillRect(x + i, y, Math.max(1, k), h);
    for (let j = 0; j <= h; j += 12 * k) ctx.fillRect(x, y + j, w, Math.max(1, k));
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    const L = x + 28 * k, R = x + w - 28 * k;
    if (side === "front") {
        ctx.fillStyle = INK; font(ctx, 900, 15 * k, "expanded");
        ctx.fillText("CANCIO", L, y + 26 * k + 13 * k); ctx.fillText("CLUB", L, y + 26 * k + 27 * k);
        ctx.fillStyle = "#3A404C"; font(ctx, 700, 10 * k); spaced(ctx, d.kind, L, y + 26 * k + 27 * k + 20 * k, 1.8 * k);
        if (seal) ctx.drawImage(seal, x + w - 24 * k - 96 * k, y + 22 * k, 96 * k, 96 * k);
        ctx.fillStyle = INK; fit(ctx, d.name, 900, 28 * k, w - 56 * k, "expanded");
        ctx.fillText(d.name, L, y + h - 26 * k - 33 * k - 14 * k - 4 * k);
        let cx = L;
        [["Nº", d.no], ["DESDE", d.since], ["PROFESSOR", "CANCIO"]].forEach(([l, v]) => {
            ctx.fillStyle = "#3A404C"; font(ctx, 400, 11 * k); spaced(ctx, l, cx, y + h - 26 * k - 20 * k, 1.76 * k);
            ctx.fillStyle = INK; font(ctx, 800, 15 * k); ctx.fillText(v, cx, y + h - 26 * k);
            font(ctx, 800, 15 * k); const vw = ctx.measureText(v).width; font(ctx, 400, 11 * k); const lw = ctx.measureText(l).width + l.length * 1.76 * k;
            cx += Math.max(vw, lw) + 32 * k;
        });
    } else {
        ctx.fillStyle = "#14171D"; ctx.fillRect(x, y + 30 * k, w, 44 * k);
        ctx.fillStyle = "#3A404C"; font(ctx, 700, 11 * k); spaced(ctx, d.month, L, y + 108 * k, 1.76 * k);
        ctx.fillStyle = INK; font(ctx, 900, 15 * k, "expanded"); ctx.textAlign = "right"; ctx.fillText(d.count + (d.count === 1 ? " TREINO" : " TREINOS"), R, y + 108 * k); ctx.textAlign = "left";
        const cols = 16, gap = 5 * k, tw = (R - L - gap * (cols - 1)) / cols;
        for (let i = 0; i < d.dim; i++) {
            const c = i % cols, r = Math.floor(i / cols);
            ctx.fillStyle = d.on.has(i + 1) ? INK : "rgba(5,6,10,.10)"; rrect(ctx, L + c * (tw + gap), y + 120 * k + r * (14 * k + gap), tw, 14 * k, 3 * k); ctx.fill();
        }
        ctx.fillStyle = "#3A404C"; font(ctx, 400, 10 * k); ctx.fillText("Só pra mostrar.", L, y + h - 24 * k - 13.5 * k); ctx.fillText("Não serve de acesso à academia.", L, y + h - 24 * k);
        ctx.fillStyle = INK; font(ctx, 900, 13 * k, "expanded"); ctx.textAlign = "right"; ctx.fillText("Nº " + d.no, R, y + h - 24 * k); ctx.textAlign = "left";
    }
    // brilho de luz em diagonal, como no cartão da tela
    const sh = ctx.createLinearGradient(x, y, x + w, y + h); sh.addColorStop(0.3, "rgba(255,255,255,0)"); sh.addColorStop(0.45, "rgba(255,255,255,.35)"); sh.addColorStop(0.6, "rgba(255,255,255,0)");
    ctx.fillStyle = sh; ctx.fillRect(x, y, w, h);
    ctx.restore();
}

async function renderPng(kind, side, d) {
    try { if (document.fonts) { await document.fonts.load("900 40px Archivo"); await document.fonts.load("800 40px Archivo"); await document.fonts.load("400 40px Archivo"); } } catch (e) { }
    const seal = side === "front" ? await sealCanvas("preto").catch(() => null) : null;
    const cv = document.createElement("canvas");
    if (kind === "story") {
        cv.width = 1080; cv.height = 1920; const ctx = cv.getContext("2d");
        ctx.fillStyle = INK; ctx.fillRect(0, 0, 1080, 1920);
        const glow = ctx.createRadialGradient(540, 860, 60, 540, 860, 900); glow.addColorStop(0, "rgba(198,210,228,.18)"); glow.addColorStop(1, "rgba(198,210,228,0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, 1080, 1920);
        ctx.textAlign = "center"; ctx.fillStyle = "#C6D2E4"; font(ctx, 700, 30);
        const kick = side === "front" ? "MEU CARTÃO DE MEMBRO" : "MEU " + d.month + " NO CLUB";
        try { ctx.letterSpacing = "6px"; } catch (e) { } ctx.fillText(kick, 540, 420); try { ctx.letterSpacing = "0px"; } catch (e) { }
        const w = 940, h = CH * w / CW, x = 70, y = 860 - h / 2;
        ctx.save(); ctx.translate(540, 860); ctx.rotate(-4 * Math.PI / 180); ctx.translate(-540, -860);
        ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 80; ctx.shadowOffsetY = 40; ctx.fillStyle = "#8D97A9"; rrect(ctx, x, y, w, h, 24 * w / CW); ctx.fill();
        ctx.shadowColor = "transparent"; drawSide(ctx, side, d, seal, x, y, w); ctx.restore();
        ctx.textAlign = "center"; ctx.fillStyle = "#F2F5FA";
        if (side === "front") { font(ctx, 900, 64, "expanded"); ctx.fillText("CANCIO CLUB", 540, 1330); ctx.fillStyle = "#AEB7C6"; font(ctx, 500, 38); ctx.fillText("Membro desde " + d.since.toLowerCase() + " · Prof. Cancio", 540, 1400); }
        else { font(ctx, 900, 150, "expanded"); ctx.fillText(String(d.count), 540, 1400); ctx.fillStyle = "#AEB7C6"; font(ctx, 500, 40); ctx.fillText((d.count === 1 ? "treino" : "treinos") + " em " + d.month.toLowerCase(), 540, 1470); }
        ctx.fillStyle = "#5A6273"; font(ctx, 400, 28); ctx.fillText("cancioclub.netlify.app", 540, 1740);
    } else {
        const w = 1200, h = CH * w / CW, pad = 60; cv.width = w + pad * 2; cv.height = Math.round(h + pad * 2); const ctx = cv.getContext("2d");
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; ctx.fillStyle = "#8D97A9"; rrect(ctx, pad, pad, w, h, 24 * w / CW); ctx.fill(); ctx.restore();
        drawSide(ctx, side, d, seal, pad, pad, w);
    }
    return new Promise((ok) => cv.toBlob(ok, "image/png"));
}

// ---------- inclinação: giroscópio no celular, mouse no computador ----------
function useTilt(ref) {
    const target = useRef({ x: 0, y: 0 }), cur = useRef({ x: 0, y: 0 }), base = useRef(null);
    const [tilt, setTilt] = useState({ x: 0, y: 0 });
    useEffect(() => {
        let raf = 0, alive = true;
        const clamp = (v) => Math.max(-1, Math.min(1, v));
        const onOri = (e) => {
            if (e.gamma == null || e.beta == null) return;
            if (base.current == null) base.current = e.beta;
            base.current += (e.beta - base.current) * 0.01; // a postura de segurar vai virando o "zero" aos poucos
            target.current = { x: clamp(e.gamma / 25), y: clamp((e.beta - base.current) / 25) };
        };
        const loop = () => {
            if (!alive) return;
            const c = cur.current, t = target.current;
            const nx = c.x + (t.x - c.x) * 0.12, ny = c.y + (t.y - c.y) * 0.12;
            if (Math.abs(nx - c.x) > 0.001 || Math.abs(ny - c.y) > 0.001) { cur.current = { x: nx, y: ny }; setTilt(cur.current); }
            raf = requestAnimationFrame(loop);
        };
        window.addEventListener("deviceorientation", onOri);
        raf = requestAnimationFrame(loop);
        return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("deviceorientation", onOri); };
    }, []);
    const onPointerMove = (e) => {
        if (e.pointerType === "touch") return;
        const r = ref.current && ref.current.getBoundingClientRect(); if (!r) return;
        target.current = { x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2 };
    };
    const onPointerLeave = () => { target.current = { x: 0, y: 0 }; };
    // iPhone pede permissão pro giroscópio; o pedido precisa sair de um toque
    const askMotion = () => { try { const D = window.DeviceOrientationEvent; if (D && typeof D.requestPermission === "function") D.requestPermission().catch(() => {}); } catch (e) { } };
    return { tilt, onPointerMove, onPointerLeave, askMotion };
}

function MemberCard({ student, trainedDays, onClose }) {
    const [flipped, setFlipped] = useState(false);
    const [busy, setBusy] = useState(null);
    const [toast, setToast] = useState(null);
    const [vw, setVw] = useState(() => (typeof window !== "undefined" ? window.innerWidth : 400));
    const wrap = useRef(null), asked = useRef(false);
    const { tilt, onPointerMove, onPointerLeave, askMotion } = useTilt(wrap);
    useEffect(() => { const r = () => setVw(window.innerWidth); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
    const d = cardData(student, trainedDays);
    const W = Math.min(vw - 40, 420), k = W / CW, H = CH * k;
    const side = flipped ? "back" : "front";
    const [shown, setShown] = useState("front");
    useEffect(() => { const t = setTimeout(() => setShown(flipped ? "back" : "front"), 300); return () => clearTimeout(t); }, [flipped]);
    const tap = () => { if (!asked.current) { asked.current = true; askMotion(); } setFlipped((f) => !f); };
    const flash = (t) => { setToast(t); setTimeout(() => setToast(null), 2200); };
    const share = async (kind) => {
        setBusy(kind);
        try {
            const blob = await renderPng(kind, side, d);
            const name = `cancio-carteirinha-${kind === "story" ? "story" : "figurinha"}.png`;
            const file = new File([blob], name, { type: "image/png" });
            if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e && e.name !== "AbortError") throw e; } }
            else { const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500); flash("PNG salvo"); }
        } catch (e) { console.error("Cancio: carteirinha", e); flash("Não deu pra compartilhar agora"); }
        setBusy(null);
    };
    const rx = -tilt.y * 12, ry = tilt.x * 16;
    const lx = 50 + tilt.x * 40, ly = 50 + tilt.y * 40;
    const face = (s, Comp) => React.createElement("div", { style: { position: "absolute", inset: 0, borderRadius: 24 * k, overflow: "hidden", background: SILVER, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", visibility: shown === s ? "visible" : "hidden", transform: s === "back" ? "rotateY(180deg) translateZ(1px)" : "translateZ(1px)", boxShadow: "0 24px 60px rgba(0,0,0,.55)" } },
        React.createElement("div", { style: { position: "absolute", inset: 0, background: GRID } }),
        React.createElement(Comp, { d, k }),
        // brilho que acompanha a inclinação
        React.createElement("div", { style: { position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "soft-light", background: `radial-gradient(circle at ${s === "back" ? 100 - lx : lx}% ${ly}%, rgba(255,255,255,.95), rgba(255,255,255,0) 55%)` } }),
        React.createElement("div", { style: { position: "absolute", inset: 0, pointerEvents: "none", background: `linear-gradient(${115 + tilt.x * 25}deg, rgba(255,255,255,0) 35%, rgba(255,255,255,.28) 48%, rgba(255,255,255,0) 60%)` } }));
    const btn = (kind, label, primary) => React.createElement("button", { className: "cc-tap", onClick: () => share(kind), disabled: !!busy, style: { flex: primary ? 2 : 1, height: 52, borderRadius: 16, border: "none", cursor: "pointer", fontFamily: F.body, fontWeight: 800, fontSize: 15, background: primary ? C.text : "transparent", color: primary ? C.ink : C.text, boxShadow: primary ? "none" : "inset 0 0 0 1px #2E333D", opacity: busy && busy !== kind ? 0.5 : 1 } }, busy === kind ? "Gerando…" : label);
    return React.createElement("div", { role: "dialog", "aria-modal": "true", "aria-label": "Carteirinha", style: { position: "fixed", inset: 0, zIndex: 100, background: C.ink, display: "flex", flexDirection: "column", alignItems: "center", padding: "calc(env(safe-area-inset-top) + 20px) 20px calc(env(safe-area-inset-bottom) + 20px)", boxSizing: "border-box", color: C.text } },
        React.createElement("div", { style: { alignSelf: "stretch", maxWidth: 560, margin: "0 auto", width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" } },
            React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 18 } }, "CARTEIRINHA"),
            React.createElement("button", { className: "cc-tap", onClick: onClose, style: { minHeight: 44, padding: "0 4px 0 12px", border: "none", background: "transparent", color: C.muted, fontFamily: F.body, fontSize: 15, cursor: "pointer" } }, "Fechar")),
        React.createElement("div", { ref: wrap, onPointerMove, onPointerLeave, style: { flex: 1, minHeight: 0, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", perspective: 1100 } },
            React.createElement("div", { role: "button", tabIndex: 0, onClick: tap, onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); } }, "aria-label": flipped ? "Ver a frente da carteirinha" : "Ver o verso da carteirinha", style: { position: "relative", width: W, height: H, padding: 0, border: "none", background: "none", cursor: "pointer", textAlign: "left", color: INK, transformStyle: "preserve-3d", WebkitTransformStyle: "preserve-3d", transform: `rotateX(${rx}deg) rotateY(${flipped ? -ry : ry}deg)`, touchAction: "manipulation", WebkitTapHighlightColor: "transparent", userSelect: "none", WebkitUserSelect: "none", outline: "none" } },
                React.createElement("div", { style: { position: "absolute", inset: 0, transformStyle: "preserve-3d", WebkitTransformStyle: "preserve-3d", transition: "transform .6s cubic-bezier(.45,0,.55,1)", transform: `rotateY(${flipped ? 180 : 0}deg)` } },
                    face("front", Front), face("back", Back)))),
        React.createElement("span", { style: { fontFamily: F.body, fontSize: 13, color: "#7D8698", textAlign: "center", marginBottom: 14 } }, "Toque no cartão pra virar · incline o celular"),
        React.createElement("div", { style: { width: "100%", maxWidth: 460, display: "flex", flexDirection: "column", gap: 8 } },
            React.createElement("span", { style: { fontFamily: F.body, fontWeight: 700, fontSize: 11, letterSpacing: "0.16em", color: C.muted, textAlign: "center" } }, "COMPARTILHAR " + (flipped ? "O VERSO" : "A FRENTE")),
            React.createElement("div", { style: { display: "flex", gap: 8 } }, btn("sticker", "Figurinha"), btn("story", "Story", true))),
        toast && React.createElement("div", { role: "status", style: { position: "fixed", left: "50%", bottom: "calc(env(safe-area-inset-bottom) + 96px)", transform: "translateX(-50%)", padding: "10px 16px", borderRadius: 999, background: C.text, color: C.ink, fontFamily: F.body, fontWeight: 700, fontSize: 13 } }, toast));
}
export { MemberCard, Seal };
