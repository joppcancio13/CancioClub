import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { C, F, DAYS } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { Icon } from "../shared/Icon";
import { catalogByGroup, exerciseCatalog } from "../../data/exerciseCatalog";

// v92 — "Montar meu treino": o aluno monta um treino fora da ficha (viagem, outra academia, um dia a
// mais). Vale direto; o professor recebe um recado com o treino.
// v94 — "Meus treinos": cada treino montado fica guardado (um dia extra da ficha, chave "o_…"; o antigo
// "livre" entra na lista) pra repetir quando quiser; treinar, séries, recordes e compartilhar funcionam
// igual aos outros dias. Dá pra sugerir o treino como modelo pro professor (ele aprova nos Modelos).
// No treino junto (mode "junto") o treino montado vira o treino dos dois.
// Exercícios: os da ficha do aluno, a biblioteca do app (por grupo) ou um nome escrito à mão.

const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const newId = () => "own" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const REPS = ["6", "8", "10", "12", "15", "20"];

function Stepper({ value, onChange, min = 1, max = 8, label }) {
    const b = { width: 36, height: 36, borderRadius: 999, border: "none", background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontSize: 18, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
    return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <button type="button" aria-label={"Menos " + label} onClick={() => onChange(Math.max(min, value - 1))} style={b}>−</button>
            <span style={{ minWidth: 22, textAlign: "center", fontFamily: F.display, fontWeight: 900, fontSize: 18, fontVariantNumeric: "tabular-nums" }}>{value}</span>
            <button type="button" aria-label={"Mais " + label} onClick={() => onChange(Math.min(max, value + 1))} style={b}>+</button>
        </span>
    );
}

function Picker({ fichaNames, chosen, onPick, onClose }) {
    const [q, setQ] = useState("");
    const [group, setGroup] = useState("Todos");
    const taken = new Set(chosen.map((e) => norm(e.name)));
    const groups = ["Todos", ...(fichaNames.length ? ["Da sua ficha"] : []), ...catalogByGroup.map((g) => g.grupo)];
    const items = useMemo(() => {
        const fromFicha = fichaNames.map((f) => ({ key: "f:" + f.name, name: f.name, catalogId: f.catalogId, tag: "da sua ficha" }));
        const fromCat = Object.values(exerciseCatalog).map((e) => ({ key: "c:" + e.id, name: e.nome, catalogId: e.id, tag: e.grupo, grupo: e.grupo }));
        const seen = new Set(fromFicha.map((x) => norm(x.name)));
        let all = [...fromFicha, ...fromCat.filter((x) => !seen.has(norm(x.name)))];
        if (group === "Da sua ficha") all = fromFicha; else if (group !== "Todos") all = all.filter((x) => x.grupo === group);
        const n = norm(q);
        if (n) all = all.filter((x) => n.split(/\s+/).every((t) => norm(x.name).includes(t)));
        return all.sort((a, b) => (a.tag === "da sua ficha" ? -1 : 0) - (b.tag === "da sua ficha" ? -1 : 0) || a.name.localeCompare(b.name));
    }, [q, group, fichaNames]);
    const typed = q.trim();
    const exact = items.some((x) => norm(x.name) === norm(typed));
    return createPortal(
        <div role="dialog" aria-modal="true" aria-label="Escolher exercício" style={{ position: "fixed", inset: 0, zIndex: 260, background: C.bg, color: C.text, fontFamily: F.body, display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 14px) 20px 10px", display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ flex: 1, fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 22 }}>EXERCÍCIO</span>
                <button type="button" onClick={onClose} style={{ minHeight: 44, border: "none", background: "none", color: C.text3, fontSize: 15, cursor: "pointer" }}>Fechar</button>
            </div>
            <div style={{ padding: "0 20px" }}>
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar ou escrever o nome" aria-label="Buscar exercício"
                    style={{ width: "100%", boxSizing: "border-box", height: 48, padding: "0 16px", borderRadius: 14, border: "none", background: C.panel, boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontSize: 16, outline: "none" }} />
            </div>
            <div style={{ overflowX: "auto", scrollbarWidth: "none", padding: "12px 20px 6px", display: "flex", gap: 6, flex: "none" }}>
                {groups.map((g) => (
                    <button key={g} type="button" onClick={() => setGroup(g)} style={{ flex: "none", minHeight: 36, padding: "0 14px", borderRadius: 999, border: "none", whiteSpace: "nowrap", cursor: "pointer", fontFamily: F.body, fontSize: 13, fontWeight: 600, background: group === g ? C.text : "rgba(255,255,255,.06)", color: group === g ? C.bg : C.text2 }}>{g}</button>
                ))}
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "4px 20px calc(env(safe-area-inset-bottom) + 20px)" }}>
                {typed && !exact && (
                    <button type="button" onClick={() => onPick({ name: typed.charAt(0).toUpperCase() + typed.slice(1) })}
                        style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "8px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, cursor: "pointer", textAlign: "left", fontFamily: F.body }}>
                        <span style={{ width: 36, height: 36, flex: "none", borderRadius: 999, background: C.text, color: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="plus" size={16} stroke={26} /></span>
                        <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}><span style={{ fontSize: 16, fontWeight: 700 }}>{"Adicionar “" + typed + "”"}</span><span style={{ fontSize: 13, color: C.text3 }}>Exercício escrito por você</span></span>
                    </button>
                )}
                {items.map((x) => {
                    const on = taken.has(norm(x.name));
                    return (
                        <button key={x.key} type="button" disabled={on} onClick={() => onPick({ name: x.name, catalogId: x.catalogId })}
                            style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, minHeight: 56, padding: "8px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, cursor: on ? "default" : "pointer", textAlign: "left", fontFamily: F.body, opacity: on ? 0.4 : 1 }}>
                            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                                <span style={{ fontSize: 16, fontWeight: 600 }}>{x.name}</span>
                                <span style={{ fontSize: 12, color: C.text3 }}>{on ? "já está no treino" : x.tag}</span>
                            </span>
                            {!on && <Icon name="plus" size={16} color={C.text2} stroke={22} />}
                        </button>
                    );
                })}
                {!items.length && !typed && <p style={{ color: C.text3, fontSize: 14 }}>Nenhum exercício nesse grupo.</p>}
            </div>
        </div>,
        document.body
    );
}

function Toggle({ on, onChange, title, sub }) {
    return (
        <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
            style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 16, border: "none", background: C.panel, textAlign: "left", cursor: "pointer", color: C.text, fontFamily: F.body }}>
            <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span>
                {sub && <span style={{ fontSize: 13, color: C.text3 }}>{sub}</span>}
            </span>
            <span aria-hidden="true" style={{ width: 44, height: 26, flex: "none", borderRadius: 999, background: on ? C.text : C.raised, position: "relative", transition: "background .15s" }}>
                <span style={{ position: "absolute", top: 3, left: on ? 21 : 3, width: 20, height: 20, borderRadius: "50%", background: on ? C.bg : C.text3, transition: "left .15s" }} />
            </span>
        </button>
    );
}

function OwnWorkoutBuilder({ initialName, initialList, week, onSave, onDelete, onClose, mode = "save", suggested }) {
    const junto = mode === "junto";
    const [suggest, setSuggest] = useState(false);
    const [keep, setKeep] = useState(false);
    const [name, setName] = useState(initialName || "");
    const [list, setList] = useState(() => (initialList || []).map((e) => ({ id: e.id, name: e.name, sets: Number(e.sets) || 3, reps: String(e.reps || "10"), catalogId: e.catalogId })));
    const [picking, setPicking] = useState(false);
    const editing = (initialList || []).length > 0;
    const fichaNames = useMemo(() => {
        const out = [], seen = new Set();
        DAYS.forEach((d) => ((week || {})[d.key] || []).forEach((e) => { const k = norm(e.name); if (k && !seen.has(k)) { seen.add(k); out.push({ name: e.name, catalogId: e.catalogId }); } }));
        return out;
    }, [week]);
    const upd = (i, patch) => setList((l) => l.map((e, j) => (j === i ? { ...e, ...patch } : e)));
    const move = (i, d) => setList((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const n = l.slice(); [n[i], n[j]] = [n[j], n[i]]; return n; });
    const totalSets = list.reduce((n, e) => n + e.sets, 0);
    const finalName = name.trim() || "Meu treino";
    const save = (start) => { if (!list.length) return; haptic("confirm"); onSave(finalName, list, { start, suggest: !junto && suggest, keep: junto && keep }); };
    const chip = (on) => ({ minHeight: 32, padding: "0 11px", borderRadius: 999, border: "none", cursor: "pointer", fontFamily: F.body, fontSize: 13, fontWeight: 700, background: on ? C.text : "rgba(255,255,255,.06)", color: on ? C.bg : C.text2, fontVariantNumeric: "tabular-nums" });
    const iconBtn = { width: 36, height: 36, flex: "none", borderRadius: 999, border: "none", background: "none", color: C.text3, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };

    return createPortal(
        <div role="dialog" aria-modal="true" aria-label="Montar meu treino" style={{ position: "fixed", inset: 0, zIndex: junto ? 250 : 240, background: C.bg, color: C.text, fontFamily: F.body, display: "flex", flexDirection: "column", animation: "cc-fade .2s ease" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 14px) 20px 0", display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ flex: 1, fontSize: 12, fontWeight: 800, letterSpacing: ".14em", color: C.text3 }}>{junto ? "TREINO JUNTO · MONTAR" : editing ? "EDITAR MEU TREINO" : "MONTAR MEU TREINO"}</span>
                <button type="button" onClick={onClose} style={{ minHeight: 44, border: "none", background: "none", color: C.text3, fontSize: 15, cursor: "pointer" }}>Fechar</button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "6px 20px 24px" }}>
                <input value={name} onChange={(e) => setName(e.target.value.slice(0, 32))} placeholder="Meu treino" aria-label="Nome do treino"
                    style={{ width: "100%", boxSizing: "border-box", padding: "6px 0 10px", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, outline: "none", fontFamily: F.display, fontWeight: 900, fontStretch: "110%", fontSize: name.length > 14 ? 22 : 28, textTransform: "uppercase" }} />
                <p style={{ margin: "10px 0 4px", fontSize: 14, color: C.text3, lineHeight: 1.4 }}>{junto ? "O treino que vocês dois vão fazer. Seu parceiro recebe uma cópia." : "Um treino seu, fora da ficha. Fica em Meus treinos pra repetir quando quiser, e o professor recebe um recado com ele."}</p>
                {list.length > 0 && <p style={{ margin: "14px 0 0", fontSize: 13, color: C.text2, fontVariantNumeric: "tabular-nums" }}>{list.length + (list.length === 1 ? " exercício · " : " exercícios · ") + totalSets + " séries"}</p>}
                <div style={{ display: "flex", flexDirection: "column", marginTop: 6 }}>
                    {list.map((e, i) => (
                        <div key={e.id || e.name} style={{ padding: "14px 0", borderBottom: `1px solid ${C.line}`, display: "flex", flexDirection: "column", gap: 10 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ width: 22, fontSize: 13, color: C.text3, fontVariantNumeric: "tabular-nums" }}>{String(i + 1).padStart(2, "0")}</span>
                                <span style={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: 700 }}>{e.name}</span>
                                <button type="button" aria-label="Subir" disabled={!i} onClick={() => move(i, -1)} style={{ ...iconBtn, opacity: i ? 1 : 0.3 }}><Icon name="caretUp" size={14} stroke={26} /></button>
                                <button type="button" aria-label="Descer" disabled={i === list.length - 1} onClick={() => move(i, 1)} style={{ ...iconBtn, opacity: i < list.length - 1 ? 1 : 0.3 }}><Icon name="caretDown" size={14} stroke={26} /></button>
                                <button type="button" aria-label={"Tirar " + e.name} onClick={() => setList((l) => l.filter((_, j) => j !== i))} style={iconBtn}><Icon name="x" size={14} stroke={26} /></button>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", paddingLeft: 30 }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><span style={{ fontSize: 12, color: C.text3 }}>séries</span><Stepper label="séries" value={e.sets} onChange={(v) => upd(i, { sets: v })} /></span>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                                    <span style={{ fontSize: 12, color: C.text3, marginRight: 4 }}>reps</span>
                                    {REPS.map((r) => <button key={r} type="button" onClick={() => upd(i, { reps: r })} style={chip(e.reps === r)}>{r}</button>)}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
                <button type="button" onClick={() => { haptic("tick"); setPicking(true); }}
                    style={{ marginTop: 16, width: "100%", minHeight: 56, borderRadius: 16, border: "none", background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <Icon name="plus" size={16} stroke={24} />{list.length ? "Adicionar exercício" : "Adicionar o primeiro exercício"}
                </button>
                {!junto && <div style={{ marginTop: 18 }}>{suggested ? <p style={{ margin: 0, fontSize: 13, color: C.text3 }}>{suggested}</p> : <Toggle on={suggest} onChange={setSuggest} title="Sugerir ao professor como modelo" sub="Ele avalia e pode usar com outros alunos." />}</div>}
                {junto && <div style={{ marginTop: 18 }}><Toggle on={keep} onChange={setKeep} title="Guardar também em Meus treinos" sub="Pra repetir esse treino outro dia." /></div>}
                {editing && onDelete && !junto && <button type="button" onClick={onDelete} style={{ marginTop: 18, minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 14, cursor: "pointer" }}>Apagar este treino</button>}
            </div>
            <div style={{ padding: "10px 20px calc(env(safe-area-inset-bottom) + 16px)", display: "flex", gap: 8, boxShadow: `0 -1px 0 ${C.line}` }}>
                {!junto && <button type="button" disabled={!list.length} onClick={() => save(false)} style={{ flex: "none", width: 110, height: 56, borderRadius: 16, border: "none", background: C.bg, boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer", opacity: list.length ? 1 : 0.4 }}>Salvar</button>}
                <button type="button" disabled={!list.length} onClick={() => save(true)} style={{ flex: 1, height: 56, borderRadius: 16, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: "pointer", opacity: list.length ? 1 : 0.4 }}>{junto ? "Usar no treino junto" : "Salvar e treinar agora"}</button>
            </div>
            {picking && <Picker fichaNames={fichaNames} chosen={list} onClose={() => setPicking(false)} onPick={(x) => { haptic("tick"); setList((l) => [...l, { id: null, name: x.name, catalogId: x.catalogId, sets: 3, reps: "10" }]); setPicking(false); }} />}
        </div>,
        document.body
    );
}

// v94 — lista "Meus treinos": os treinos que o aluno montou, pra treinar de novo, editar ou montar outro
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dShort = (iso) => { const [, m, d] = String(iso || "").split("-").map(Number); return d ? d + " " + MO[m - 1] : ""; };
function MyWorkouts({ items, todayKey, onTrain, onEdit, onNew, onClose }) {
    return createPortal(
        <div role="dialog" aria-modal="true" aria-label="Meus treinos" style={{ position: "fixed", inset: 0, zIndex: 235, background: C.bg, color: C.text, fontFamily: F.body, display: "flex", flexDirection: "column", animation: "cc-fade .2s ease" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 14px) 20px 0", display: "flex", alignItems: "center" }}>
                <span style={{ flex: 1, fontSize: 12, fontWeight: 800, letterSpacing: ".14em", color: C.text3 }}>MEUS TREINOS</span>
                <button type="button" onClick={onClose} style={{ minHeight: 44, border: "none", background: "none", color: C.text3, fontSize: 15, cursor: "pointer" }}>Fechar</button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "6px 20px 24px" }}>
                <h1 style={{ margin: "6px 0 0", fontFamily: F.display, fontWeight: 900, fontStretch: "125%", fontSize: 32, lineHeight: 1, textTransform: "uppercase" }}>Treinos montados por você</h1>
                <p style={{ margin: "10px 0 0", fontSize: 14, color: C.text3, lineHeight: 1.4 }}>Pra viagem, outra academia ou um dia a mais. A ficha do professor continua igual.</p>
                <div style={{ marginTop: 14 }}>
                    {!items.length && <p style={{ fontSize: 15, color: C.text2 }}>Nenhum treino ainda. Monte o primeiro.</p>}
                    {items.map((it) => {
                        const cur = it.key === todayKey;
                        return (
                            <div key={it.key} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 72, padding: "8px 0", borderBottom: `1px solid ${C.line}` }}>
                                <button type="button" onClick={() => onEdit(it.key)} aria-label={"Editar " + it.name} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3, padding: 0, border: "none", background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                                    <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "110%", fontSize: 18, textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name}</span>
                                    <span style={{ fontSize: 13, color: C.text3 }}>{[it.n + (it.n === 1 ? " exercício" : " exercícios"), it.last ? "último: " + dShort(it.last) : "ainda não feito", it.tag].filter(Boolean).join(" · ")}</span>
                                </button>
                                <button type="button" onClick={() => onTrain(it.key)} disabled={cur} style={{ flex: "none", minHeight: 40, padding: "0 14px", borderRadius: 999, border: "none", background: cur ? "rgba(255,255,255,.06)" : C.text, color: cur ? C.text3 : C.bg, fontFamily: F.body, fontWeight: 700, fontSize: 13, cursor: cur ? "default" : "pointer" }}>{cur ? "É o de hoje" : "Treinar hoje"}</button>
                            </div>
                        );
                    })}
                </div>
                <button type="button" onClick={onNew} style={{ marginTop: 16, width: "100%", minHeight: 56, borderRadius: 16, border: "none", background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><Icon name="plus" size={16} stroke={24} />Montar um treino novo</button>
            </div>
        </div>,
        document.body
    );
}

export { OwnWorkoutBuilder, MyWorkouts };
