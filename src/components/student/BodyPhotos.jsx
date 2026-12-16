import React, { useState } from "react";
import { createPortal } from "react-dom";
import { C, F, KICKER } from "../../styles/tokens";
import { Icon } from "../shared/Icon";
import { haptic } from "../../utils/misc";

// Corpo com corpo (18/nov): fotos de corpo do aluno — as da reavaliação e as que ele tira aqui.
// 30/nov (pedido do professor: "só consigo colocar uma de cada vez, e são pelo menos 3 posições"):
// cada sessão de fotos tem FRENTE, LADO e COSTAS. Dá pra escolher as três de uma vez na galeria (vão
// na ordem) ou tocar em cada espaço. O "antes e agora" compara a mesma posição.

const POSES = [["frente", "Frente"], ["lado", "Lado"], ["costas", "Costas"]];
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dShort = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return d + " " + MO[m - 1] + (y !== new Date().getFullYear() ? " " + y : ""); };
// 640 px, JPEG: cada foto fica com ~40–60 KB e vai junto com a ficha do aluno
const readPhoto = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const S = 640, c = document.createElement("canvas"); const k = Math.min(1, S / Math.max(img.width, img.height)); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.74)); }; img.src = r.result; }; r.readAsDataURL(file); });
const poseOf = (p) => (POSES.some(([k]) => k === p.pose) ? p.pose : "frente"); // fotos antigas (sem posição) contam como frente
const poseLabel = (k) => (POSES.find(([x]) => x === k) || POSES[0])[1];

// gaveta "Fotos de hoje": três espaços, um por posição
function TodaySheet({ onSave, onClose }) {
    const [shots, setShots] = useState({}); // pose -> dataURL
    const [busy, setBusy] = useState(false);
    const fill = async (files, startPose) => {
        const list = Array.from(files || []).slice(0, 3); if (!list.length) return;
        setBusy(true);
        try {
            const imgs = await Promise.all(list.map(readPhoto));
            setShots((cur) => {
                const next = { ...cur };
                if (startPose) { next[startPose] = imgs[0]; return next; }
                // várias de uma vez: preenche os espaços vazios na ordem Frente, Lado, Costas
                let i = 0; POSES.forEach(([k]) => { if (!next[k] && i < imgs.length) next[k] = imgs[i++]; });
                return next;
            });
            haptic("tick");
        } catch (e) { }
        setBusy(false);
    };
    const n = Object.keys(shots).length;
    return createPortal(
        <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 140, background: "rgba(5,6,10,.6)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
            <div role="dialog" aria-label="Fotos de hoje" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 560, background: C.panel, borderRadius: "24px 24px 0 0", padding: "18px 16px calc(env(safe-area-inset-bottom, 0px) + 18px)", display: "flex", flexDirection: "column", gap: 14, fontFamily: F.body, color: C.text }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontFamily: F.display, fontSize: 18, fontWeight: 900, fontStretch: "125%" }}>FOTOS DE HOJE</span>
                    <button type="button" onClick={onClose} style={{ minHeight: 44, padding: "0 4px", border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Cancelar</button>
                </div>
                <span style={{ fontSize: 13, color: C.text3, lineHeight: 1.45 }}>Mesma luz, mesmo lugar, corpo inteiro. Toque em cada posição ou escolha as três de uma vez.</span>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                    {POSES.map(([k, l]) => (
                        <label key={k} style={{ position: "relative", aspectRatio: "3 / 4", borderRadius: 14, overflow: "hidden", cursor: "pointer", background: C.bg, boxShadow: shots[k] ? "none" : `inset 0 0 0 1.5px ${C.outline}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
                            {shots[k]
                                ? <img src={shots[k]} alt={l} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                                : <><Icon name="plus" size={20} color={C.text3} /><span style={{ fontSize: 13, fontWeight: 700, color: C.text2 }}>{l}</span></>}
                            {shots[k] && <span style={{ position: "absolute", left: 6, bottom: 6, padding: "3px 8px", borderRadius: 999, background: "rgba(5,6,10,.72)", fontSize: 11, fontWeight: 700 }}>{l}</span>}
                            <input type="file" accept="image/*" aria-label={"Foto de " + l.toLowerCase()} onChange={(e) => { fill(e.target.files, k); e.target.value = ""; }} style={{ display: "none" }} />
                        </label>
                    ))}
                </div>
                <label style={{ minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: busy ? 0.6 : 1 }}>
                    <Icon name="plus" size={16} color={C.text} />{busy ? "Preparando…" : "Escolher as 3 da galeria"}
                    <input type="file" accept="image/*" multiple onChange={(e) => { fill(e.target.files, null); e.target.value = ""; }} disabled={busy} style={{ display: "none" }} />
                </label>
                <button type="button" disabled={!n || busy} onClick={() => { haptic("confirm"); onSave(POSES.filter(([k]) => shots[k]).map(([k]) => ({ pose: k, img: shots[k] }))); }}
                    style={{ height: 54, borderRadius: 16, border: "none", background: n ? C.text : C.raised, color: n ? C.bg : C.text4, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: n ? "pointer" : "default" }}>
                    {n === 0 ? "Escolha as fotos" : n === 3 ? "Salvar as 3 fotos" : "Salvar " + n + (n === 1 ? " foto" : " fotos")}
                </button>
            </div>
        </div>,
        document.body
    );
}

// medida mais perto (no dia ou antes) de uma data
const MKEYS = [["peso", "peso", "kg"], ["cintura", "cintura", "cm"], ["quadril", "quadril", "cm"], ["braco", "braço", "cm"], ["coxa", "coxa", "cm"]];
const nOf = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : null; };
function measureAt(measures, iso, k) { let out = null; (measures || []).forEach((m) => { const d = String(m.date || "").slice(0, 10); if (d && d <= iso && nOf(m[k]) != null) out = nOf(m[k]); }); if (out == null) { const f = (measures || []).find((m) => nOf(m[k]) != null); out = f ? nOf(f[k]) : null; } return out; }
const br1 = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
function diffLine(measures, a, b) {
    const parts = MKEYS.map(([k, l, u]) => { const x = measureAt(measures, a, k), y = measureAt(measures, b, k); if (x == null || y == null || x === y) return null; const d = y - x; return l + " " + (d > 0 ? "+" : "−") + br1(Math.abs(d)) + " " + u; }).filter(Boolean);
    const days = Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
    const span = days >= 60 ? Math.round(days / 30) + " meses" : days >= 14 ? Math.round(days / 7) + " semanas" : days + (days === 1 ? " dia" : " dias");
    return { parts, span };
}

// comparar deslizando: a foto de "agora" embaixo, a de "antes" por cima cortada pelo divisor
function Slider({ a, b }) {
    const [x, setX] = useState(50);
    const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); setX(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))); };
    return (
        <div onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType !== "mouse") move(e); }}
            style={{ position: "relative", alignSelf: "center", width: "min(100%, 52vh)", aspectRatio: "3 / 4", borderRadius: 16, overflow: "hidden", background: C.panel, touchAction: "none", cursor: "ew-resize", userSelect: "none" }}>
            <img src={b.img} alt={"Agora · " + dShort(b.date)} draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
            <img src={a.img} alt={"Antes · " + dShort(a.date)} draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", clipPath: "inset(0 " + (100 - x) + "% 0 0)" }} />
            <span aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: x + "%", width: 2, marginLeft: -1, background: "#F2F5FA", boxShadow: "0 0 8px rgba(0,0,0,.5)" }} />
            <span aria-hidden="true" style={{ position: "absolute", top: "50%", left: x + "%", width: 40, height: 40, margin: "-20px 0 0 -20px", borderRadius: "50%", background: "#F2F5FA", color: "#11141A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 14 }}>‹ ›</span>
            <span style={{ position: "absolute", left: 8, top: 8, padding: "4px 8px", borderRadius: 999, background: "rgba(5,6,10,.72)", color: C.text, fontFamily: F.body, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em" }}>ANTES · {dShort(a.date)}</span>
            <span style={{ position: "absolute", right: 8, top: 8, padding: "4px 8px", borderRadius: 999, background: "rgba(5,6,10,.72)", color: C.text, fontFamily: F.body, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em" }}>AGORA · {dShort(b.date)}</span>
        </div>
    );
}

function BodyPhotos({ photos, onAdd, onRemove, measures }) {
    const [view, setView] = useState(null);
    const [adding, setAdding] = useState(false);
    const all = [...photos].sort((a, b) => (a.date < b.date ? -1 : 1));
    // a posição que aparece no "antes e agora": a primeira que tiver foto, a não ser que o aluno escolha outra
    const posesWith = POSES.filter(([k]) => all.some((p) => poseOf(p) === k)).map(([k]) => k);
    const [pose, setPose] = useState(null);
    const curPose = pose && posesWith.includes(pose) ? pose : posesWith[0] || "frente";
    const list = all.filter((p) => poseOf(p) === curPose);
    // antes e agora (17/dez): o aluno escolhe as duas datas; padrão = a primeira e a última
    const [pickA, setPickA] = useState(null), [pickB, setPickB] = useState(null);
    const [mode, setMode] = useState("slide");
    const dates = list.map((p) => String(p.date).slice(0, 10));
    const first = list.find((p) => p.id === pickA) || list[0];
    const last = list.find((p) => p.id === pickB) || list[list.length - 1];
    const chips = (cur, set, other) => (
        <div style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "none" }}>
            {list.map((p) => { const on = p.id === cur.id, dis = p.id === other.id; return <button key={p.id} type="button" disabled={dis} onClick={() => set(p.id)} style={{ flex: "none", minHeight: 36, padding: "0 12px", borderRadius: 999, border: "none", cursor: dis ? "default" : "pointer", fontFamily: F.body, fontSize: 13, fontWeight: on ? 800 : 500, background: on ? C.text : "transparent", color: on ? C.bg : dis ? C.text4 : C.text2, boxShadow: on ? "none" : `inset 0 0 0 1px ${C.line}` }}>{dShort(p.date)}</button>; })}
        </div>
    );
    const diff = list.length >= 2 ? diffLine(measures, String(first.date).slice(0, 10), String(last.date).slice(0, 10)) : null;
    const days = [...new Set(all.map((p) => String(p.date).slice(0, 10)))].sort().reverse();
    const frame = (p, label) => (
        <button type="button" onClick={() => setView(p)} style={{ position: "relative", flex: 1, minWidth: 0, aspectRatio: "3 / 4", borderRadius: 14, overflow: "hidden", border: "none", padding: 0, background: C.panel, cursor: "zoom-in" }}>
            <img src={p.img} alt={label + " · " + dShort(p.date)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            <span style={{ position: "absolute", left: 8, bottom: 8, padding: "4px 8px", borderRadius: 999, background: "rgba(5,6,10,.72)", color: C.text, fontFamily: F.body, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em" }}>{label} · {dShort(p.date)}</span>
        </button>
    );
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {posesWith.length > 1 && (
                <div role="tablist" aria-label="Posição" style={{ alignSelf: "flex-start", display: "inline-flex", gap: 4, padding: 4, borderRadius: 999, background: C.panel }}>
                    {POSES.filter(([k]) => posesWith.includes(k)).map(([k, l]) => (
                        <button key={k} type="button" role="tab" aria-selected={curPose === k} onClick={() => setPose(k)} style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, border: "none", background: curPose === k ? C.text : "transparent", color: curPose === k ? C.bg : C.text3, fontFamily: F.body, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{l}</button>
                    ))}
                </div>
            )}
            {list.length >= 2 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div role="tablist" aria-label="Como comparar" style={{ alignSelf: "flex-start", display: "inline-flex", gap: 4, padding: 4, borderRadius: 999, boxShadow: `inset 0 0 0 1px ${C.line}` }}>
                        {[["slide", "Deslizar"], ["side", "Lado a lado"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)} style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, border: "none", background: mode === k ? C.text : "transparent", color: mode === k ? C.bg : C.text3, fontFamily: F.body, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{l}</button>)}
                    </div>
                    {mode === "slide" ? <Slider a={first} b={last} /> : <div style={{ display: "flex", gap: 8 }}>{frame(first, "ANTES")}{frame(last, "AGORA")}</div>}
                    {diff && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            <span style={{ fontFamily: F.display, fontSize: 20, fontWeight: 900, fontStretch: "110%" }}>{diff.span + " de diferença"}</span>
                            <span style={{ fontSize: 14, color: C.text2 }}>{diff.parts.length ? diff.parts.join(" · ") : "Sem medidas registradas entre essas datas"}</span>
                        </div>
                    )}
                    {list.length > 2 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <span style={KICKER}>ANTES</span>{chips(first, setPickA, last)}
                            <span style={KICKER}>AGORA</span>{chips(last, setPickB, first)}
                        </div>
                    )}
                </div>
            ) : list.length === 1 ? (
                <div style={{ display: "flex", gap: 8 }}>
                    {frame(first, "INÍCIO")}
                    <div style={{ flex: 1, aspectRatio: "3 / 4", borderRadius: 14, boxShadow: `inset 0 0 0 1px ${C.outline}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, padding: 14, textAlign: "center", color: C.text3, fontFamily: F.body, fontSize: 13, lineHeight: 1.4 }}>
                        <Icon name="calendar" size={22} color={C.text3} />Tire de novo daqui a umas semanas pra comparar
                    </div>
                </div>
            ) : (
                <div style={{ padding: "18px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center", fontFamily: F.body }}>
                    <Icon name="user" size={28} color={C.text3} />
                    <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Suas primeiras fotos de corpo</span>
                    <span style={{ fontSize: 13, color: C.text3, lineHeight: 1.45, maxWidth: 300 }}>Frente, lado e costas. Mesma luz e mesma pose de tempos em tempos: daqui a um mês você compara lado a lado. Só você e seu professor veem.</span>
                </div>
            )}
            {/* sessões de fotos, da mais nova pra mais velha */}
            {days.length > 1 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {days.map((d) => (
                        <div key={d} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ width: 58, flex: "none", fontSize: 13, color: C.text3 }}>{dShort(d)}</span>
                            <div style={{ display: "flex", gap: 6 }}>
                                {all.filter((p) => String(p.date).slice(0, 10) === d).sort((a, b) => POSES.findIndex(([k]) => k === poseOf(a)) - POSES.findIndex(([k]) => k === poseOf(b))).map((p) => (
                                    <button key={p.id} type="button" onClick={() => setView(p)} aria-label={poseLabel(poseOf(p)) + " · " + dShort(p.date)} style={{ width: 48, height: 64, borderRadius: 10, overflow: "hidden", border: "none", padding: 0, cursor: "pointer", background: C.panel }}>
                                        <img src={p.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <button type="button" onClick={() => setAdding(true)} style={{ minHeight: 52, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, border: "none", background: all.length ? "transparent" : C.text, boxShadow: all.length ? `inset 0 0 0 1px ${C.outline}` : "none", color: all.length ? C.text : C.bg, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
                <Icon name="plus" size={16} color={all.length ? C.text : C.bg} />{all.length ? "Fotos de hoje" : "Tirar as primeiras fotos"}
            </button>
            {adding && <TodaySheet onClose={() => setAdding(false)} onSave={(items) => { onAdd(items); setAdding(false); setPose(items[0] && items[0].pose); }} />}
            {view && createPortal(
                <div role="dialog" aria-modal="true" aria-label={"Foto de " + dShort(view.date)} onClick={() => setView(null)} style={{ position: "fixed", inset: 0, zIndex: 140, background: "rgba(5,6,10,.94)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: "calc(env(safe-area-inset-top) + 20px) 20px calc(env(safe-area-inset-bottom) + 20px)" }}>
                    <img src={view.img} alt="" style={{ maxWidth: "100%", maxHeight: "74vh", borderRadius: 16, objectFit: "contain" }} />
                    <span style={{ ...KICKER, color: C.text2 }}>{poseLabel(poseOf(view))} · {dShort(view.date)}{view.source === "reav" ? " · reavaliação" : ""}</span>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button type="button" onClick={() => setView(null)} style={{ minHeight: 44, padding: "0 18px", borderRadius: 999, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 13, cursor: "pointer" }}>Fechar</button>
                        {view.source === "own" && onRemove && <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(view.id); setView(null); }} style={{ minHeight: 44, padding: "0 18px", borderRadius: 999, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.accentLine}`, color: C.accent, fontFamily: F.body, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Apagar foto</button>}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

export { BodyPhotos };
