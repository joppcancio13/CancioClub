import React, { useMemo, useState } from "react";
import { C, F } from "../../styles/tokens";
import { LAB, ACT, H1, NUMF, BODY, chipA2, btnPrimary, btnOutline, btnText, field } from "../../styles/a2";
import { haptic, uidShort } from "../../utils/misc";
import { ccConfirm } from "../../utils/confirm";
import { cycleStep } from "../../utils/period";
import { MOVES, FOCUS, bestLoad, formOf, loadFor, moveOf, newWeeks, reload } from "../../utils/cycles";

// Periodizar o exercício (v105): informa o máximo, o app monta 8 semanas (técnica, volume, força, teste)
// e o professor troca o que quiser. Cada semana usa uma forma do leque; a carga sai do máximo.

const br = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
const toNum = (t) => { const v = parseFloat(String(t).replace(",", ".")); return Number.isFinite(v) && v >= 0 ? v : null; };
const loadTxt = (mv, w) => (mv === "barra" ? (w.load ? "+" + br(w.load) + " kg" : "peso do corpo") : br(w.load) + " kg");

function Num({ label, value, onChange, width = 96 }) {
    const [t, setT] = useState(value ? br(value) : "");
    return <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={LAB}>{label}</span><input value={t} inputMode="decimal" onChange={(e) => { const s = e.target.value.replace(/[^\d.,]/g, "").slice(0, 5); setT(s); onChange(toNum(s) || 0); }} placeholder="0" aria-label={label} style={{ ...field, width, ...NUMF, fontSize: 24, textAlign: "center", padding: 0 }} /></label>;
}
function Step({ label, value, onMinus, onPlus }) {
    const b = { width: 44, height: 44, border: "none", background: "none", color: C.text, fontSize: 20, cursor: "pointer" };
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ ...LAB, flex: 1 }}>{label}</span>
            <div style={{ display: "flex", alignItems: "center", borderRadius: 10, background: C.raised }}>
                <button type="button" aria-label={"Diminuir " + label.toLowerCase()} onClick={() => { haptic("tick"); onMinus(); }} style={b}>−</button>
                <span style={{ minWidth: 64, textAlign: "center", ...NUMF, fontSize: 18 }}>{value}</span>
                <button type="button" aria-label={"Aumentar " + label.toLowerCase()} onClick={() => { haptic("tick"); onPlus(); }} style={b}>+</button>
            </div>
        </div>
    );
}

function PeriodizarV3({ ex, cycle, weekRaw, today, bodyKg, onSave, onEnd, onClose }) {
    const mv = cycle ? cycle.mv : moveOf(ex), move = MOVES[mv];
    const st = cycle ? cycleStep(cycle, weekRaw, today) : null;
    const done = !!(st && st.over); // terminou: a tela abre pronta pra montar o próximo
    const live = !!cycle && !done;
    const mainEx = useMemo(() => { const all = Object.values(weekRaw || {}).flat(); const id = ex.wk ? ex.wk.mainId : ex.id; return all.find((e) => e && e.id === id) || ex; }, [weekRaw, ex]);
    const [c, setC] = useState(() => {
        if (live) return cycle;
        const max = Math.max(bestLoad(mainEx), bestLoad(ex.wk && ex.wk.over ? ex : {})), kg = mv === "barra" ? Number(bodyKg) || 0 : 0;
        return { id: "c" + uidShort(), mv, name: mainEx.name, max, kg, adj: 0, weeks: newWeeks(mv, max, kg) };
    });
    const [open, setOpen] = useState(null);
    const from = live ? st.i : 0;
    const change = (p) => setC((x) => reload({ ...x, ...p }, live ? from + (st.trained ? 1 : 0) : 0));
    const setW = (i, p) => setC((x) => ({ ...x, weeks: x.weeks.map((w, k) => { if (k !== i) return w; const n = { ...w, ...p }; if (p.form && n.pct) n.load = loadFor(x.mv, x.max, x.kg, n.pct, p.form); return n; }) }));
    const ready = c.weeks.length > 0 && (mv === "barra" ? c.kg > 0 : c.max > 0);
    const save = () => { if (!ready) return; haptic("confirm"); onSave(live ? c : { ...c, at: Date.now(), start: today }, !live); onClose(); };
    const move1 = (d) => { haptic("tick"); onSave({ ...c, adj: (Number(c.adj) || 0) + d }, false); onClose(); };

    return (
        <div role="dialog" aria-modal="true" aria-label="Periodizar" style={{ position: "fixed", inset: 0, zIndex: 125, background: C.bg, color: C.text, ...BODY, overflowY: "auto" }}>
            <div style={{ maxWidth: 620, margin: "0 auto", boxSizing: "border-box", padding: "calc(12px + env(safe-area-inset-top, 0px)) 20px 130px", display: "flex", flexDirection: "column", gap: 12 }}>
                <button type="button" onClick={onClose} style={{ ...btnText, alignSelf: "flex-start" }}>‹ Voltar</button>
                <span style={LAB}>{live ? "Ciclo, semana " + (st.i + 1) + " de " + cycle.weeks.length : done ? "Ciclo terminado. Monte o próximo" : "Periodizar"}</span>
                <h1 style={H1}>{c.name || move.name}</h1>
                <span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>{live ? "A semana só avança quando o exercício é treinado. Se faltar, o ciclo espera." : "Informe o máximo de hoje, em 1 repetição. As cargas de cada semana saem dele. Toque numa semana pra mudar."}</span>
                <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
                    <Num key={"m" + c.id} label={mv === "barra" ? "Máximo, carga extra (kg)" : "Máximo (kg)"} value={c.max} onChange={(v) => change({ max: v })} />
                    {mv === "barra" && <Num key={"k" + c.id} label="Peso do corpo (kg)" value={c.kg} onChange={(v) => change({ kg: v })} />}
                </div>
                {mv === "barra" && <span style={{ fontSize: 13, color: C.text3 }}>Sem carga extra, deixe o máximo em 0. Nas semanas de peso do corpo, use elástico se precisar.</span>}

                <div style={{ marginTop: 6, display: "flex", flexDirection: "column", borderTop: "1px solid " + C.line }}>
                    {c.weeks.map((w, i) => {
                        const f = formOf(mv, w.form), past = live && i < from, now = live && i === from, isOpen = open === i;
                        return (
                            <div key={w.id || i} style={{ borderBottom: "1px solid " + C.line, opacity: past ? 0.5 : 1 }}>
                                <button type="button" disabled={past} aria-expanded={isOpen} onClick={() => { haptic("tick"); setOpen(isOpen ? null : i); }} style={{ width: "100%", minHeight: 64, padding: "10px 0", display: "flex", alignItems: "center", gap: 12, border: "none", background: "none", color: C.text, textAlign: "left", cursor: past ? "default" : "pointer", ...BODY }}>
                                    <span style={{ width: 26, flex: "none", ...NUMF, fontSize: 22, color: now ? C.text : C.text4 }}>{past ? "✓" : i + 1}</span>
                                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                                        <span style={{ fontSize: 17, fontWeight: 700 }}>{w.focus}{now ? ", agora" : ""}</span>
                                        <span style={{ fontSize: 14, color: C.text3 }}>{f.name}</span>
                                    </span>
                                    <span style={{ flex: "none", textAlign: "right", display: "flex", flexDirection: "column", gap: 2 }}>
                                        <span style={{ ...NUMF, fontSize: 18 }}>{loadTxt(mv, w)}</span>
                                        <span style={{ fontSize: 14, color: C.text3 }}>{w.sets + " × " + w.reps}</span>
                                    </span>
                                </button>
                                {isOpen && (
                                    <div style={{ padding: "4px 0 18px", display: "flex", flexDirection: "column", gap: 12 }}>
                                        <span style={LAB}>Forma</span>
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{Object.entries(move.forms).map(([k, x]) => <button key={k} type="button" aria-pressed={w.form === k} onClick={() => { haptic("tick"); setW(i, { form: k }); }} style={chipA2(w.form === k)}>{x.name}</button>)}</div>
                                        <span style={{ fontSize: 14, lineHeight: 1.45, color: C.text2 }}>{f.cue + " " + f.why}</span>
                                        <span style={LAB}>Foco</span>
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{FOCUS.map((k) => <button key={k} type="button" aria-pressed={w.focus === k} onClick={() => { haptic("tick"); setW(i, { focus: k }); }} style={chipA2(w.focus === k)}>{k}</button>)}</div>
                                        <Step label="Séries" value={w.sets} onMinus={() => setW(i, { sets: Math.max(1, w.sets - 1) })} onPlus={() => setW(i, { sets: Math.min(12, w.sets + 1) })} />
                                        <Step label="Repetições" value={w.reps} onMinus={() => setW(i, { reps: String(Math.max(1, (parseInt(w.reps) || 1) - 1)) })} onPlus={() => setW(i, { reps: String(Math.min(30, (parseInt(w.reps) || 1) + 1)) })} />
                                        <Step label="Carga" value={mv === "barra" && !w.load ? "corpo" : br(w.load)} onMinus={() => setW(i, { load: Math.max(0, w.load - 2.5), pct: null })} onPlus={() => setW(i, { load: w.load + 2.5, pct: null })} />
                                        <div style={{ display: "flex", gap: 16 }}>
                                            <button type="button" onClick={() => { setC((x) => ({ ...x, weeks: [...x.weeks.slice(0, i + 1), { ...w, id: uidShort() }, ...x.weeks.slice(i + 1)] })); setOpen(i + 1); }} style={btnText}>Repetir a semana</button>
                                            {c.weeks.length > 1 && !(now && i === c.weeks.length - 1) && <button type="button" onClick={() => { setC((x) => ({ ...x, weeks: x.weeks.filter((_, k) => k !== i) })); setOpen(null); }} style={{ ...btnText, color: C.accent }}>Tirar a semana</button>}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                <span style={{ fontSize: 14, lineHeight: 1.45, color: C.text3 }}>As cargas são ponto de partida. Se a técnica quebrar, baixe de 5 a 10%. Cada forma guarda o próprio histórico, e o recorde do exercício normal não se mistura com as variações.</span>
                {live && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button type="button" disabled={st.i === 0} onClick={() => move1(-1)} style={{ ...btnOutline, flex: 1, opacity: st.i === 0 ? 0.4 : 1 }}>Voltar 1 semana</button>
                            <button type="button" onClick={() => move1(1)} style={{ ...btnOutline, flex: 1 }}>Pular 1 semana</button>
                        </div>
                        <button type="button" onClick={async () => { if (await ccConfirm("O exercício volta à prescrição normal da ficha. O que já foi registrado fica no histórico.", { title: "Encerrar o ciclo?", ok: "Encerrar", danger: true })) { onEnd(); onClose(); } }} style={{ ...btnText, color: C.accent }}>Encerrar o ciclo</button>
                    </div>
                )}
            </div>
            <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, padding: "12px 20px calc(16px + env(safe-area-inset-bottom, 0px))", background: C.bg, borderTop: "1px solid " + C.line, display: "flex", justifyContent: "center" }}>
                <button type="button" disabled={!ready} onClick={save} style={{ ...btnPrimary, width: "100%", maxWidth: 580, height: 56, ...(ready ? {} : { background: C.raised, color: C.text4 }) }}>{live ? "Salvar" : "Começar o ciclo"}</button>
            </div>
        </div>
    );
}

export { PeriodizarV3 };
