import React, { useEffect, useRef, useState } from "react";
import { C, F } from "../../styles/tokens";
import { IconCheck, VideoPreview } from "./WorkoutV3";
import { CycleNote } from "./CycleNote";

// Modo tela cheia do treino (21/dez): um exercício e uma série por vez, números grandes, descanso
// ocupando a tela e deslizar pra trocar de exercício. Não grava nada sozinho: usa as mesmas funções
// do WorkoutInline (check, skipSet, setDraft, setRest), então os dados ficam iguais aos da lista.

const LAB = { fontFamily: F.display, fontSize: 13, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase", color: C.text3 };
const ACT = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase" };
const NUMF = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums" };
const br = (v) => (v == null || v === "" ? "–" : String(Math.round(Number(v) * 10) / 10).replace(".", ","));
const mmss = (sec) => { const s = Math.max(0, Math.ceil(sec)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const toNum = (t) => { const v = parseFloat(String(t).replace(",", ".")); return isNaN(v) ? null : v; };
const KIND = { warmup: "Aquecimento", recon: "Reconhecimento" };

const ghost = { height: 48, padding: "0 16px", borderRadius: 12, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, cursor: "pointer", ...ACT, fontSize: 15 };
const mainBtn = { height: 68, borderRadius: 16, border: "none", background: C.text, color: C.bg, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, ...ACT, fontSize: 24 };
const textBtn = { minHeight: 44, padding: "0 4px", border: "none", background: "none", color: C.text3, cursor: "pointer", ...ACT, fontSize: 15 };

// v97: kg e reps lado a lado — número grande em cima (tocar deixa digitar), − e + embaixo dele
function Stepper({ label, value, decimal, step, onChange, short }) {
    const [txt, setTxt] = useState(br(value));
    const [editing, setEditing] = useState(false);
    useEffect(() => { if (!editing) setTxt(br(value)); }, [value, editing]);
    const bump = (d) => { const v = Math.max(0, Math.round(((Number(value) || 0) + d) * 10) / 10); onChange(v); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } };
    const half = { flex: 1, height: short ? 46 : 52, border: "none", background: "none", color: C.text, cursor: "pointer", fontFamily: F.display, fontSize: 28, fontWeight: 700, lineHeight: 1 };
    return (
        <div style={{ flex: 1, minWidth: 0, borderRadius: 14, background: C.panel, display: "flex", flexDirection: "column" }}>
            <span style={{ ...LAB, textAlign: "center", paddingTop: short ? 8 : 10 }}>{label}</span>
            <input aria-label={label} inputMode={decimal ? "decimal" : "numeric"} value={txt}
                onFocus={(e) => { setEditing(true); e.target.select(); }}
                onChange={(e) => { const t = e.target.value.replace(/[^0-9.,]/g, ""); setTxt(t); const v = toNum(t); if (v != null) onChange(decimal ? v : Math.round(v)); }}
                onBlur={() => { setEditing(false); if (toNum(txt) == null) setTxt(br(value)); }}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                style={{ width: "100%", boxSizing: "border-box", background: "none", border: "none", outline: "none", textAlign: "center", color: C.text, padding: short ? "0 6px 4px" : "2px 6px 6px", ...NUMF, fontSize: short ? 48 : 60, lineHeight: 1 }} />
            <div style={{ display: "flex", borderTop: "1px solid " + C.line }}>
                <button type="button" aria-label={"Menos " + label} onClick={() => bump(-step)} style={{ ...half, borderRight: "1px solid " + C.line }}>−</button>
                <button type="button" aria-label={"Mais " + label} onClick={() => bump(step)} style={half}>+</button>
            </div>
        </div>
    );
}

function FocusMode({ rows, openId, setOpenId, skipped, pendingOf, valueOf, setDraft, check, fix, skipSet, rest, setRest, now, clock, doneSets, allSets, pct, anyLeft, canFinalize, dayDone, onFinalize, onRecado, restrictionOf, title, onClose, offlineNote }) {
    const [vid, setVid] = useState(null);
    const [edit, setEdit] = useState(null); // corrigindo uma série já feita: { exId, setId, load, reps }
    // exercício na tela: o aberto, ou o primeiro com série por fazer
    const idx = Math.max(0, rows.findIndex((r) => r.ex.id === openId));
    const firstOpen = rows.findIndex((r) => pendingOf(r));
    const i = openId ? idx : Math.max(0, firstOpen);
    const r = rows[i];
    const cur = r ? pendingOf(r) : null;
    const v = r && cur ? valueOf(r, cur) : null;
    const restr = r ? restrictionOf(r.ex.name) : null;
    const editing = r && edit && edit.exId === r.ex.id ? r.sets.find((x) => x.id === edit.setId && x.done) : null;
    const nextEx = r && rows.slice(i + 1).concat(rows.slice(0, i)).find((x) => pendingOf(x));
    const go = (d) => { const n = rows[i + d]; if (n) { setEdit(null); setOpenId(n.ex.id); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } } };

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
    const short = window.innerHeight < 720; // celular baixo: aperta um pouco pra caber sem rolar
    const inner = { width: "100%", maxWidth: 560, margin: "0 auto", boxSizing: "border-box", padding: "calc(12px + env(safe-area-inset-top, 0px)) 20px calc(" + (short ? 8 : 20) + "px + env(safe-area-inset-bottom, 0px))", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 };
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
    // v97, de cima pra baixo: qual exercício (com as setas do lado), as séries dele, os números, Feito e as
    // ações da série. Antes as setas e as ações dividiam uma linha só e não dava pra ver o que já foi feito.
    const isSkipped = r && skipped.has(r.ex.id);
    const act = editing || cur; // a série que está nos números
    const val = editing ? edit : v;
    const alvo = (t) => String(t).trim().replace(/\s*[-–]\s*/, " a ");
    const setName = (x) => KIND[x.kind] || "Série " + x.n + " de " + r.sets.filter((y) => y.working).length;
    const change = (patch) => (editing ? setEdit((e) => ({ ...e, ...patch })) : setDraft(r, cur, patch));
    const arrow = (d, off) => <button type="button" disabled={off} aria-label={d < 0 ? "Exercício anterior" : "Próximo exercício"} onClick={() => go(d)} style={{ width: 44, height: 44, flex: "none", borderRadius: 12, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, cursor: off ? "default" : "pointer", opacity: off ? 0.3 : 1, fontFamily: F.display, fontSize: 24, lineHeight: 1 }}>{d < 0 ? "‹" : "›"}</button>;
    const small = { flex: 1, minHeight: 44, padding: "0 4px", border: "none", background: "none", color: C.text2, cursor: "pointer", ...ACT, fontSize: 15 };
    const longName = String(r.ex.name).length;
    return (
        <div role="dialog" aria-modal="true" aria-label="Treino em tela cheia" style={shell} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div style={inner}>
                {top}
                <div key={r.ex.id} style={{ flex: 1, minHeight: 0, overflowY: "auto", scrollbarWidth: "none", display: "flex", flexDirection: "column", paddingTop: short ? 8 : 12, animation: "cc-fade .22s ease-out" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {arrow(-1, i === 0)}
                        <span style={{ ...LAB, flex: 1, textAlign: "center" }}>Exercício {i + 1} de {rows.length}</span>
                        {arrow(1, i === rows.length - 1)}
                    </div>
                    <h1 style={{ margin: (short ? 10 : 14) + "px 0 0", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: (longName > 34 ? 30 : longName > 18 ? 36 : 44) - (short ? 6 : 0), lineHeight: 0.95, textTransform: "uppercase", overflowWrap: "anywhere", color: r.allDone || isSkipped ? C.text3 : C.text }}>{r.ex.name}</h1>
                    {r.ex.wk && <div style={{ marginTop: 10 }}><CycleNote wk={r.ex.wk} big /></div>}
                    {r.ex.note && <div style={{ marginTop: 10, padding: "2px 0 2px 12px", boxShadow: `inset 2px 0 0 ${C.text2}`, fontSize: 15, lineHeight: 1.35, color: C.text2 }}>Prof.: {r.ex.note}</div>}
                    {restr && <div style={{ marginTop: 8, fontSize: 15, color: C.accent }}>● {restr.text}</div>}
                    {r.ex.url && vid === r.ex.id && <div style={{ marginTop: 12 }}><VideoPreview url={r.ex.url} /></div>}

                    {/* as séries do exercício: o que já foi, a de agora e o que falta; tocar numa feita corrige */}
                    <div style={{ marginTop: short ? 12 : 16, display: "grid", gridTemplateColumns: `repeat(${Math.min(5, Math.max(3, r.sets.length))}, minmax(0, 1fr))`, gap: 6 }}>
                        {r.sets.map((x) => {
                            const on = act && act.id === x.id, w = valueOf(r, x);
                            const canFix = x.done && fix;
                            return (
                                <button key={x.id} type="button" disabled={!canFix && !(editing && cur && cur.id === x.id)} aria-label={setName(x) + (x.done ? ", feita, " + br(w.load) + " kg por " + w.reps + ". Tocar pra corrigir" : on ? ", agora" : x.skip ? ", pulada" : ", falta")}
                                    onClick={() => setEdit(x.done && !on ? { exId: r.ex.id, setId: x.id, load: w.load, reps: w.reps } : null)}
                                    style={{ minWidth: 0, height: 48, padding: 0, borderRadius: 10, border: "none", cursor: canFix ? "pointer" : "default", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, background: x.done ? C.raised : "transparent", boxShadow: on ? `inset 0 0 0 2px ${C.text}` : x.done ? "none" : `inset 0 0 0 1px ${C.line2}`, opacity: x.skip ? 0.5 : 1 }}>
                                    <span style={{ ...LAB, fontSize: 12, lineHeight: 1, color: on || x.done ? C.text2 : C.text4 }}>{x.kind === "warmup" ? "Aquec." : x.kind === "recon" ? "Recon." : x.n + "ª"}</span>
                                    <span style={{ ...NUMF, fontSize: 16, lineHeight: 1, color: x.done ? C.text : on ? C.text : C.text4, whiteSpace: "nowrap" }}>{x.done ? br(w.load) + "×" + w.reps : x.skip ? "pulada" : on ? "agora" : "–"}</span>
                                </button>
                            );
                        })}
                    </div>

                    {act ? (
                        <div style={{ marginTop: "auto", paddingTop: short ? 12 : 16 }}>
                            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
                                <span style={{ ...ACT, fontSize: 20 }}>{editing ? "Corrigir " + setName(act).replace(/ de \d+$/, "").toLowerCase() : setName(act)}</span>
                                {act.target && <span style={{ ...LAB, fontSize: 15, color: C.text2, textAlign: "right" }}>Alvo {alvo(act.target)} reps</span>}
                            </div>
                            <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
                                <Stepper short={short} key={"kg" + act.id} label="kg" value={val.load} decimal step={1} onChange={(x) => change({ load: x })} />
                                <Stepper short={short} key={"rp" + act.id} label="Reps" value={val.reps} step={1} onChange={(x) => change({ reps: x })} />
                            </div>
                            <span style={{ display: "block", marginTop: 8, textAlign: "center", fontSize: 14, color: C.text3 }}>{editing ? "Mude o que precisar e salve." : KIND[act.kind] ? "Não conta no volume." : r.ultima !== "—" ? "Último treino: " + r.ultima.replace(" × ", " kg × ") + "." : "Primeira vez aqui. Ajuste a carga."}</span>
                        </div>
                    ) : (
                        <div style={{ marginTop: "auto", paddingTop: 22, display: "flex", flexDirection: "column", gap: 6 }}>
                            <span style={{ ...ACT, fontSize: 20 }}>{isSkipped ? "Exercício pulado" : "Exercício feito"}</span>
                            {nextEx && <span style={{ fontSize: 16, color: C.text3 }}>Falta: {nextEx.ex.name}.</span>}
                        </div>
                    )}
                </div>

                <div style={{ paddingTop: short ? 8 : 12, display: "flex", flexDirection: "column", gap: 4 }}>
                    {editing ? <button type="button" onClick={() => { fix(r, editing, { load: edit.load, reps: edit.reps }); setEdit(null); }} style={{ ...mainBtn, height: short ? 60 : 68 }}>Salvar correção</button>
                        : cur ? <button type="button" onClick={() => check(r, cur)} style={{ ...mainBtn, height: short ? 60 : 68 }}><IconCheck size={22} />Feito</button>
                        : nextEx ? <button type="button" onClick={() => setOpenId(nextEx.ex.id)} style={{ ...mainBtn, height: short ? 60 : 68 }}>Próximo exercício</button> : null}
                    <div style={{ display: "flex", alignItems: "center" }}>
                        {editing ? <button type="button" onClick={() => setEdit(null)} style={small}>Cancelar</button> : <>
                            {cur && skipSet && <button type="button" onClick={() => skipSet(r)} style={small}>Pular série</button>}
                            {r.ex.url && <button type="button" onClick={() => setVid(vid === r.ex.id ? null : r.ex.id)} style={small}>{vid === r.ex.id ? "Fechar vídeo" : "Ver vídeo"}</button>}
                            <button type="button" onClick={() => onRecado(r, cur)} style={small}>Recado</button>
                        </>}
                    </div>
                </div>
            </div>
        </div>
    );
}

export { FocusMode };
