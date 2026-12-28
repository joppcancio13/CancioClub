import React, { useEffect, useRef, useState } from "react";
import { C, F, PILL_V3 } from "../../styles/tokens";
import { IconCheck, VideoPreview } from "./WorkoutV3";

// Modo tela cheia do treino (21/dez): um exercício e uma série por vez, números grandes, descanso
// ocupando a tela e deslizar pra trocar de exercício. Não grava nada sozinho: usa as mesmas funções
// do WorkoutInline (check, skipSet, setDraft, setRest), então os dados ficam iguais aos da lista.

const LAB = { fontFamily: F.display, fontSize: 13, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase", color: C.text3 };
const ACT = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase" };
const NUMF = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums" };
const br = (v) => (v == null || v === "" ? "–" : String(Math.round(Number(v) * 10) / 10).replace(".", ","));
const mmss = (sec) => { const s = Math.max(0, Math.ceil(sec)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const toNum = (t) => { const v = parseFloat(String(t).replace(",", ".")); return isNaN(v) ? null : v; };
const pill = (kind, done) => (done ? (kind === "warmup" ? PILL_V3.warmup : kind === "recon" ? PILL_V3.recon : PILL_V3.working) : PILL_V3.off);
const KIND = { warmup: "Aquecimento", recon: "Reconhecimento" };

const ghost = { height: 48, padding: "0 16px", borderRadius: 12, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, cursor: "pointer", ...ACT, fontSize: 15 };
const textBtn = { minHeight: 44, padding: "0 4px", border: "none", background: "none", color: C.text3, cursor: "pointer", ...ACT, fontSize: 15 };

// número grande com − e +; tocar no número deixa digitar
function Stepper({ label, value, decimal, step, onChange }) {
    const [txt, setTxt] = useState(br(value));
    const [editing, setEditing] = useState(false);
    useEffect(() => { if (!editing) setTxt(br(value)); }, [value, editing]);
    const bump = (d) => { const v = Math.max(0, Math.round(((Number(value) || 0) + d) * 10) / 10); onChange(v); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } };
    const sq = { width: 56, height: 56, flex: "none", borderRadius: 14, border: "none", background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line2}`, color: C.text, cursor: "pointer", fontFamily: F.display, fontSize: 30, fontWeight: 700, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center" };
    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flex: 1, minWidth: 0 }}>
            <span style={LAB}>{label}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", justifyContent: "center" }}>
                <button type="button" aria-label={"Menos " + label} onClick={() => bump(-step)} style={sq}>−</button>
                <input aria-label={label} inputMode={decimal ? "decimal" : "numeric"} value={txt}
                    onFocus={(e) => { setEditing(true); e.target.select(); }}
                    onChange={(e) => setTxt(e.target.value.replace(/[^0-9.,]/g, ""))}
                    onBlur={() => { setEditing(false); const v = toNum(txt); if (v != null) onChange(decimal ? v : Math.round(v)); else setTxt(br(value)); }}
                    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                    style={{ width: "100%", minWidth: 0, flex: 1, background: "none", border: "none", outline: "none", textAlign: "center", color: C.text, padding: 0, ...NUMF, fontSize: 64, lineHeight: 1 }} />
                <button type="button" aria-label={"Mais " + label} onClick={() => bump(step)} style={sq}>+</button>
            </div>
        </div>
    );
}

function FocusMode({ rows, openId, setOpenId, skipped, pendingOf, valueOf, setDraft, check, skipSet, rest, setRest, now, clock, doneSets, allSets, pct, anyLeft, canFinalize, dayDone, onFinalize, onRecado, restrictionOf, title, onClose, offlineNote }) {
    const [vid, setVid] = useState(null);
    // exercício na tela: o aberto, ou o primeiro com série por fazer
    const idx = Math.max(0, rows.findIndex((r) => r.ex.id === openId));
    const firstOpen = rows.findIndex((r) => pendingOf(r));
    const i = openId ? idx : Math.max(0, firstOpen);
    const r = rows[i];
    const cur = r ? pendingOf(r) : null;
    const v = r && cur ? valueOf(r, cur) : null;
    const restr = r ? restrictionOf(r.ex.name) : null;
    const go = (d) => { const n = rows[i + d]; if (n) { setOpenId(n.ex.id); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } } };

    // deslizar pro lado troca de exercício
    const touch = useRef(null);
    const onTouchStart = (e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; };
    const onTouchEnd = (e) => {
        const s = touch.current; touch.current = null; if (!s || rest) return;
        const t = e.changedTouches[0]; const dx = t.clientX - s.x, dy = t.clientY - s.y;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
    };

    // tela sempre acesa enquanto o modo está aberto
    useEffect(() => {
        let lock = null, off = false;
        const ask = async () => { try { if (!off && "wakeLock" in navigator && document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen"); } catch (e) { } };
        ask(); document.addEventListener("visibilitychange", ask);
        return () => { off = true; document.removeEventListener("visibilitychange", ask); try { lock && lock.release(); } catch (e) { } };
    }, []);
    // sem rolar a página por trás
    useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = o; }; }, []);

    const shell = { position: "fixed", inset: 0, zIndex: 110, background: C.bg, color: C.text, display: "flex", flexDirection: "column", fontFamily: F.body, fontStretch: "87.5%", animation: "cc-fadein .2s ease-out", overflow: "hidden" };
    const inner = { width: "100%", maxWidth: 560, margin: "0 auto", boxSizing: "border-box", padding: "calc(12px + env(safe-area-inset-top, 0px)) 20px calc(20px + env(safe-area-inset-bottom, 0px))", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 };
    const top = (
        <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 44 }}>
                <button type="button" onClick={onClose} style={{ ...textBtn, color: C.text2 }}>‹ Lista</button>
                <span style={{ ...LAB, flex: 1, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
                <span style={{ ...NUMF, fontSize: 22, color: C.text3, minWidth: 56, textAlign: "right" }}>{clock}</span>
            </div>
            <div style={{ marginTop: 8, height: 4, borderRadius: 2, background: C.line, overflow: "hidden" }}><div style={{ width: pct + "%", height: "100%", background: C.text, transition: "width .3s" }} /></div>
            {offlineNote && <div role="status" style={{ marginTop: 8, fontSize: 13, color: C.text3, textAlign: "center" }}>{offlineNote}</div>}
        </>
    );

    // ---------- descanso: a tela inteira vira o relógio ----------
    if (rest && anyLeft) {
        const left = Math.max(0, (rest.end - now) / 1000);
        const frac = Math.max(0, Math.min(1, left / Math.max(1, rest.total)));
        return (
            <div role="dialog" aria-modal="true" aria-label="Descanso" style={shell}>
                <div style={inner}>
                    {top}
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
                        <span style={{ ...LAB, fontSize: 15 }}>Descanso</span>
                        <span role="timer" style={{ ...NUMF, fontSize: "min(34vw, 168px)", lineHeight: 0.9 }}>{mmss(left)}</span>
                        <div style={{ marginTop: 18, width: "100%", maxWidth: 360, height: 6, borderRadius: 3, background: C.line, overflow: "hidden" }}><div style={{ width: frac * 100 + "%", height: "100%", background: C.text2, transition: "width .25s linear" }} /></div>
                        {r && cur && (
                            <div style={{ marginTop: 34, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textAlign: "center" }}>
                                <span style={LAB}>A seguir</span>
                                <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 28, lineHeight: 1.05, textTransform: "uppercase" }}>{r.ex.name}</span>
                                <span style={{ fontSize: 17, fontWeight: 600, color: C.text2 }}>Série {cur.n}, {br(v.load)} kg × {v.reps}</span>
                            </div>
                        )}
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                        <button type="button" onClick={() => setRest((x) => x && { end: x.end + 15000, total: x.total + 15 })} style={{ ...ghost, flex: 1, height: 64, textTransform: "none", fontSize: 20 }}>+15 s</button>
                        <button type="button" onClick={() => setRest(null)} style={{ ...ghost, flex: 2, height: 64, boxShadow: "none", background: C.text, color: C.bg, fontSize: 20 }}>Pular descanso</button>
                    </div>
                </div>
            </div>
        );
    }

    // ---------- tudo feito ----------
    if (!anyLeft) {
        return (
            <div role="dialog" aria-modal="true" aria-label="Treino em tela cheia" style={shell}>
                <div style={inner}>
                    {top}
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 10 }}>
                        <span style={{ ...LAB, color: C.text2 }}>{dayDone ? "Treino de hoje feito" : "Todas as séries feitas"}</span>
                        <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 64, lineHeight: 0.92, textTransform: "uppercase" }}>{dayDone ? "Mandou bem" : "Acabou"}</span>
                        <span style={{ fontSize: 18, color: C.text3 }}>{doneSets} de {allSets} séries, em {clock}.</span>
                    </div>
                    <button type="button" disabled={!canFinalize} onClick={() => { onClose(); onFinalize(); }} style={{ ...ghost, height: 64, boxShadow: "none", background: C.text, color: C.bg, fontSize: 22, opacity: canFinalize ? 1 : 0.5 }}>{dayDone ? "Ver e compartilhar" : "Finalizar treino"}</button>
                    <button type="button" onClick={onClose} style={{ ...textBtn, marginTop: 8, alignSelf: "center" }}>Voltar pra lista</button>
                </div>
            </div>
        );
    }

    // ---------- uma série por vez ----------
    const isSkipped = r && skipped.has(r.ex.id);
    return (
        <div role="dialog" aria-modal="true" aria-label="Treino em tela cheia" style={shell} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div style={inner}>
                {top}
                <div key={r.ex.id} style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", paddingTop: 18, animation: "cc-fade .22s ease-out" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                        <span style={LAB}>Exercício {i + 1} de {rows.length}</span>
                        <span style={{ display: "flex", gap: 4 }}>{r.sets.map((s) => <span key={s.id} style={{ width: 14, height: 14, borderRadius: 4, ...pill(s.kind, s.done), boxShadow: cur && cur.id === s.id ? `0 0 0 2px ${C.bg}, 0 0 0 3.5px ${C.text}` : pill(s.kind, s.done).boxShadow }} />)}</span>
                    </div>
                    <h1 style={{ margin: "8px 0 0", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: String(r.ex.name).length > 26 ? 38 : 48, lineHeight: 0.95, textTransform: "uppercase", overflowWrap: "anywhere", color: r.allDone || isSkipped ? C.text3 : C.text }}>{r.ex.name}</h1>
                    {r.ex.note && <div style={{ marginTop: 10, padding: "2px 0 2px 12px", boxShadow: `inset 2px 0 0 ${C.text2}`, fontSize: 15, lineHeight: 1.4, color: C.text2 }}>Prof.: {r.ex.note}</div>}
                    {restr && <div style={{ marginTop: 8, fontSize: 15, color: C.accent }}>● {restr.text}</div>}
                    {r.ex.url && vid === r.ex.id && <div style={{ marginTop: 12 }}><VideoPreview url={r.ex.url} /></div>}

                    {cur ? (
                        <>
                            <div style={{ marginTop: "auto", paddingTop: 22, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                                <span style={{ ...LAB, fontSize: 15, color: C.text }}>{KIND[cur.kind] || "Série " + cur.n + " de " + r.sets.filter((x) => x.working).length}</span>
                                <span style={{ fontSize: 15, color: C.text3 }}>{KIND[cur.kind] ? "Não conta no volume" : "Válida"}</span>
                            </div>
                            <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
                                <Stepper label="kg" value={v.load} decimal step={1} onChange={(x) => setDraft(r, cur, { load: x })} />
                            </div>
                            <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
                                <Stepper label="Reps" value={v.reps} step={1} onChange={(x) => setDraft(r, cur, { reps: x })} />
                            </div>
                            {cur.target && <span style={{ marginTop: 6, textAlign: "center", ...LAB, fontSize: 16, color: C.text }}>Alvo {String(cur.target).trim().replace(/\s*[-–]\s*/, " a ")} reps</span>}
                            <span style={{ marginTop: 10, textAlign: "center", fontSize: 14, color: C.text4 }}>{r.ultima !== "—" ? "Já vem do seu último treino." : "Primeira vez aqui. Ajuste a carga."}</span>
                        </>
                    ) : (
                        <div style={{ marginTop: "auto", paddingTop: 22, display: "flex", flexDirection: "column", gap: 6 }}>
                            <span style={{ ...LAB, color: C.text2 }}>{isSkipped ? "Exercício pulado" : "Exercício feito"}</span>
                            <span style={{ fontSize: 16, color: C.text3 }}>Deslize ou toque em Próximo.</span>
                        </div>
                    )}
                </div>

                <div style={{ paddingTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                    {cur && <button type="button" onClick={() => check(r, cur)} style={{ height: 72, borderRadius: 16, border: "none", background: C.text, color: C.bg, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, ...ACT, fontSize: 24 }}><IconCheck size={22} />Feito</button>}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <button type="button" disabled={i === 0} onClick={() => go(-1)} style={{ ...textBtn, opacity: i === 0 ? 0.35 : 1 }}>‹ Anterior</button>
                        <span style={{ display: "flex", gap: 2 }}>
                            {cur && skipSet && <button type="button" onClick={() => skipSet(r)} style={textBtn}>Pular série</button>}
                            {r.ex.url && <button type="button" onClick={() => setVid(vid === r.ex.id ? null : r.ex.id)} style={{ ...textBtn, color: vid === r.ex.id ? C.text : C.text3 }}>Vídeo</button>}
                            <button type="button" onClick={() => onRecado(r, cur)} style={textBtn}>Recado</button>
                        </span>
                        <button type="button" disabled={i === rows.length - 1} onClick={() => go(1)} style={{ ...textBtn, color: C.text, opacity: i === rows.length - 1 ? 0.35 : 1 }}>Próximo ›</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export { FocusMode };
