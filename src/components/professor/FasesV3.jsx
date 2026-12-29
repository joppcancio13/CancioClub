import React, { useState } from "react";
import { C } from "../../styles/tokens";
import { LAB, H2, NUMF, BODY, chipA2, btnPrimary, btnOutline, btnText, field } from "../../styles/a2";
import { haptic } from "../../utils/misc";
import { ccConfirm } from "../../utils/confirm";
import { isoAt, mondayOf, phaseAt, phasesOf, phaseStartOf } from "../../utils/period";
import { SPLITS } from "../../utils/cycles";

// Fases da divisão (v105): a ficha troca sozinha na segunda-feira em que a fase seguinte começa. As abas
// no topo do Editar ficha escolhem qual fase está sendo montada; a outra não muda.

const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dTxt = (iso) => Number(iso.slice(8)) + " " + MO[Number(iso.slice(5, 7)) - 1];
const wTxt = (n) => n + (n === 1 ? " semana" : " semanas");

function Sheet({ title, onClose, children }) {
    return (
        <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", inset: 0, zIndex: 120, color: C.text, ...BODY }}>
            <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(5,6,10,.72)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "88vh", maxWidth: 620, margin: "0 auto", boxSizing: "border-box", borderRadius: "20px 20px 0 0", background: C.panel, padding: "16px 20px calc(20px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}><h2 style={H2}>{title}</h2><button type="button" onClick={onClose} style={btnText}>Fechar</button></div>
                {children}
            </div>
        </div>
    );
}
function Weeks({ value, onChange, label }) {
    const b = { width: 44, height: 44, border: "none", background: "none", color: C.text, fontSize: 20, cursor: "pointer" };
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ ...LAB, flex: 1 }}>{label || "Dura"}</span>
            <div style={{ display: "flex", alignItems: "center", borderRadius: 10, background: C.raised }}>
                <button type="button" aria-label="Menos semanas" onClick={() => { haptic("tick"); onChange(Math.max(1, value - 1)); }} style={b}>−</button>
                <span style={{ minWidth: 88, textAlign: "center", ...NUMF, fontSize: 16 }}>{wTxt(value)}</span>
                <button type="button" aria-label="Mais semanas" onClick={() => { haptic("tick"); onChange(Math.min(26, value + 1)); }} style={b}>+</button>
            </div>
        </div>
    );
}
const inp = { ...field, flex: "none", width: "100%", background: C.bg };

function AddSheet({ per, today, onOp, onClose }) {
    const ph = phasesOf(per);
    const [kind, setKind] = useState("supinf"), [name, setName] = useState(""), [weeks, setWeeks] = useState(4);
    const [first, setFirst] = useState("Fase 1"), [fw, setFw] = useState(4), [next, setNext] = useState(false);
    const start = isoAt(mondayOf(today), next ? 7 : 0);
    const begins = ph ? phaseStartOf(per, ph.length - 1) && isoAt(phaseStartOf(per, ph.length - 1), ph[ph.length - 1].weeks * 7) : isoAt(start, fw * 7);
    return (
        <Sheet title={ph ? "Nova fase" : "Dividir em fases"} onClose={onClose}>
            {!ph && (
                <>
                    <span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>A ficha de agora vira a primeira fase. Quando ela acaba, a próxima entra sozinha, numa segunda-feira.</span>
                    <span style={LAB}>Fase de agora</span>
                    <input value={first} onChange={(e) => setFirst(e.target.value.slice(0, 30))} aria-label="Nome da fase de agora" style={inp} />
                    <Weeks value={fw} onChange={setFw} />
                    <div style={{ display: "flex", gap: 8 }}>{[["Esta semana é a 1", false], ["Conta da próxima", true]].map(([l, v]) => <button key={l} type="button" aria-pressed={next === v} onClick={() => setNext(v)} style={{ ...chipA2(next === v), flex: 1 }}>{l}</button>)}</div>
                </>
            )}
            <span style={{ ...LAB, marginTop: 6 }}>Próxima fase</span>
            <div style={{ display: "flex", flexDirection: "column", borderTop: "1px solid " + C.line }}>
                {Object.entries(SPLITS).map(([k, s]) => (
                    <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => { haptic("tick"); setKind(k); }} style={{ minHeight: 60, padding: "8px 0", display: "flex", alignItems: "center", gap: 12, border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                        <span aria-hidden="true" style={{ flex: "none", width: 20, height: 20, borderRadius: "50%", boxShadow: "inset 0 0 0 " + (kind === k ? "6px " + C.text : "1.5px " + C.dim) }} />
                        <span style={{ display: "flex", flexDirection: "column", gap: 2 }}><span style={{ fontSize: 16, fontWeight: 700 }}>{s.name}</span><span style={{ fontSize: 13, color: C.text3 }}>{s.sub}</span></span>
                    </button>
                ))}
            </div>
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 30))} placeholder={"Nome, ex.: " + (kind === "copia" || kind === "vazia" ? "Força" : SPLITS[kind].name)} aria-label="Nome da próxima fase" style={inp} />
            <Weeks value={weeks} onChange={setWeeks} />
            <span style={{ fontSize: 14, lineHeight: 1.45, color: C.text3 }}>{"Começa em " + dTxt(begins) + ". Os exercícios da ficha vão pra ela, e você ajusta. Quem está em ciclo continua na mesma semana do ciclo."}</span>
            <button type="button" onClick={() => { haptic("confirm"); onOp({ t: "add", kind, name: name.trim() || (kind === "copia" || kind === "vazia" ? "Fase " + ((ph ? ph.length : 1) + 1) : SPLITS[kind].name), weeks, firstName: first.trim(), firstWeeks: fw, phaseStart: start }); onClose(); }} style={btnPrimary}>Criar a fase</button>
        </Sheet>
    );
}

function EditSheet({ per, today, onOp, onClose }) {
    const [l, setL] = useState(phasesOf(per)), now = phaseAt(per, today), [st, setSt] = useState(per.phaseStart);
    const next = { ...per, phases: l, phaseStart: st };
    return (
        <Sheet title="Fases" onClose={onClose}>
            {l.map((p, i) => (
                <div key={p.id} style={{ display: "flex", flexDirection: "column", gap: 8, paddingBottom: 14, borderBottom: "1px solid " + C.line }}>
                    <span style={LAB}>{"Fase " + (i + 1) + ", " + dTxt(phaseStartOf(next, i)) + " a " + dTxt(isoAt(phaseStartOf(next, i), p.weeks * 7 - 1)) + (p.id === now.phase.id ? ", agora" : "")}</span>
                    <input value={p.name} onChange={(e) => setL(l.map((x) => (x.id === p.id ? { ...x, name: e.target.value.slice(0, 30) } : x)))} aria-label={"Nome da fase " + (i + 1)} style={inp} />
                    <Weeks value={p.weeks} onChange={(v) => setL(l.map((x) => (x.id === p.id ? { ...x, weeks: v } : x)))} />
                    {l.length > 1 && <button type="button" onClick={async () => { if (await ccConfirm("Os exercícios dela saem da ficha. O que já foi registrado continua no histórico, e a ficha vai pras fases arquivadas.", { title: "Apagar " + p.name + "?", ok: "Apagar", danger: true })) { onOp({ t: "remove", id: p.id }); onClose(); } }} style={{ ...btnText, alignSelf: "flex-start", color: C.accent }}>Apagar esta fase</button>}
                </div>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ ...LAB, flex: 1 }}>{"Começo, " + dTxt(st)}</span><button type="button" onClick={() => setSt(isoAt(st, -7))} style={btnText}>1 semana antes</button><button type="button" onClick={() => setSt(isoAt(st, 7))} style={{ ...btnText, marginLeft: 10 }}>Depois</button></div>
            <button type="button" onClick={() => { haptic("confirm"); onOp({ t: "meta", phases: l.map((p) => ({ ...p, name: p.name.trim() || "Fase" })), phaseStart: st }); onClose(); }} style={btnPrimary}>Salvar</button>
            <button type="button" onClick={async () => { if (await ccConfirm("A fase de agora vira a ficha normal, sem troca marcada. As outras vão pras fases arquivadas.", { title: "Encerrar as fases?", ok: "Encerrar", danger: true })) { onOp({ t: "end" }); onClose(); } }} style={{ ...btnText, color: C.accent }}>Encerrar as fases</button>
        </Sheet>
    );
}

function FasesV3({ per, today, phase, onPhase, onOp }) {
    const [sheet, setSheet] = useState(null); // "add" | "edit"
    const ph = phasesOf(per), now = ph && phaseAt(per, today), i = ph ? Math.max(0, ph.findIndex((p) => p.id === phase)) : 0;
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {!ph ? <button type="button" onClick={() => setSheet("add")} style={{ ...btnText, alignSelf: "flex-start" }}>Dividir em fases</button> : (
                <>
                    <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
                        {ph.map((p) => <button key={p.id} type="button" aria-pressed={p.id === phase} onClick={() => { haptic("tick"); onPhase(p.id); }} style={chipA2(p.id === phase)}>{p.name}</button>)}
                        <button type="button" aria-label="Nova fase" onClick={() => setSheet("add")} style={chipA2(false)}>+</button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                        <span style={{ fontSize: 14, color: C.text3 }}>{ph[i].id === now.phase.id ? (now.over ? "Em uso. Já passou das " + wTxt(now.weeks) : "Em uso, semana " + now.week + " de " + now.weeks) : i > now.i ? "Entra em " + dTxt(phaseStartOf(per, i)) + ", " + wTxt(ph[i].weeks) : "Já passou"}</span>
                        <button type="button" onClick={() => setSheet("edit")} style={btnText}>Ajustar</button>
                    </div>
                </>
            )}
            {sheet === "add" && <AddSheet per={per} today={today} onOp={onOp} onClose={() => setSheet(null)} />}
            {sheet === "edit" && ph && <EditSheet per={per} today={today} onOp={onOp} onClose={() => setSheet(null)} />}
        </div>
    );
}

export { FasesV3 };
