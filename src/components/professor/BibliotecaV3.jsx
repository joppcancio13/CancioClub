import React, { useState } from "react";
import { C, DAYS, F, KICKER } from "../../styles/tokens";
import { planSummary } from "../../utils/workout";
import { haptic } from "../../utils/misc";
import { TemplateEditorV3, NewTemplateSheet } from "./TemplateEditorV3";
import { PremiumEmptyState } from "../shared/PremiumEmptyState";
import { LibraryExercises } from "./LibraryExercises";
import { LAB, ACT, H1, H2, NUMF, BODY, chipA2, btnPrimary } from "../../styles/a2";

// Biblioteca — design v3 (README · Professor 8, protótipo 25b): abas Modelos (primeiro) e Exercícios.
// Modelos: cartões que abrem a lista, "Aplicar em um aluno" (escolhe aluno e dia ali mesmo) e "Editar".
// Exercícios: busca que também cria, com quantas fichas usam cada exercício.

const kicker = LAB;
const divider = { background: `linear-gradient(to right,${C.line},${C.line} calc(100% - 48px),transparent) no-repeat bottom/100% 1px` };
const ghost = { border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text2, cursor: "pointer", ...ACT, fontSize: 14 };
const norm = (s) => String(s || "").trim().toLowerCase();
const chip = chipA2;
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

function TplCard({ tpl, open, onToggle, inUse, students, defaultStudent, onApply, onEdit, onRemove }) {
    const [applied, setApplied] = useState(null);
    const [picking, setPicking] = useState(false);
    const [sid, setSid] = useState(defaultStudent || (students[0] && students[0].id));
    const [dk, setDk] = useState(null);
    const [confirmDel, setConfirmDel] = useState(false);
    const st = students.find((s) => s.id === sid);
    const close = () => { setPicking(false); setDk(null); setConfirmDel(false); };
    const sub = (tpl.level && !open ? tpl.level + ", " : "") + (open ? "" : plural(tpl.exercises.length, "exercício", "exercícios") + ", ") + (inUse ? (open ? "em uso por " : "") + plural(inUse, "aluno", "alunos") : "sem uso");
    return (
        <div style={{ borderRadius: 14, background: open ? C.panel : "transparent", boxShadow: `inset 0 0 0 1px ${C.line}`, overflow: "hidden" }}>
            <button type="button" onClick={() => { close(); setApplied(null); onToggle(); }} aria-expanded={open}
                style={{ width: "100%", minHeight: 44, display: "flex", flexDirection: "column", gap: 4, padding: "14px 16px", border: "none", background: "none", color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                <span style={{ ...H2, fontSize: 22, minWidth: 0 }}>{tpl.name}</span>
                <span style={{ fontSize: 14, fontWeight: 500, color: C.text3 }}>{sub}</span>
            </button>
            {open && (
                <div style={{ padding: "0 16px 14px", display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        {tpl.exercises.map((e, j) => (
                            <div key={j} style={{ display: "flex", gap: 10, padding: "7px 0", boxShadow: `inset 0 1px 0 ${C.line}` }}>
                                <span style={{ width: 20, flex: "none", ...NUMF, fontSize: 14, color: C.text4, paddingTop: 1 }}>{j + 1}</span>
                                <span style={{ flex: 1, minWidth: 0, ...BODY, fontSize: 16, fontWeight: 700 }}>{e.name}</span>
                                <span style={{ flex: "none", fontSize: 15, fontWeight: 600, fontStretch: "75%", color: C.text2, fontVariantNumeric: "tabular-nums" }}>{planSummary(e)}</span>
                            </div>
                        ))}
                    </div>
                    {applied && !picking && <span role="status" style={{ fontSize: 13, color: C.text2 }}>{"Aplicado em " + applied + "."}</span>}
                    {picking ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            <span style={kicker}>Aluno</span>
                            <div style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "none" }}>
                                {students.map((s) => <button key={s.id} type="button" aria-pressed={s.id === sid} onClick={() => setSid(s.id)} style={chip(s.id === sid)}>{s.name.split(" ")[0]}</button>)}
                            </div>
                            <span style={kicker}>Dia da ficha</span>
                            <div style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "none" }}>
                                {DAYS.map((d) => <button key={d.key} type="button" aria-pressed={d.key === dk} onClick={() => setDk(d.key)} style={chip(d.key === dk)}>{d.short}</button>)}
                            </div>
                            <span style={{ fontSize: 13, color: C.text3, lineHeight: 1.4 }}>Os exercícios entram no fim do dia escolhido. Nada da ficha é apagado.</span>
                            <div style={{ display: "flex", gap: 8 }}>
                                <button type="button" disabled={!st || !dk} onClick={() => { haptic("confirm"); onApply(sid, dk); setApplied(st.name.split(" ")[0] + ", " + DAYS.find((d) => d.key === dk).full.toLowerCase()); close(); }}
                                    style={{ ...btnPrimary, flex: 2, height: 48, padding: "0 10px", borderRadius: 10, fontSize: 14, background: st && dk ? C.text : C.raised, color: st && dk ? C.bg : C.text4, cursor: st && dk ? "pointer" : "default" }}>
                                    {st && dk ? "Aplicar em " + st.name.split(" ")[0] + ", " + DAYS.find((d) => d.key === dk).full : "Escolha aluno e dia"}
                                </button>
                                <button type="button" onClick={close} style={{ ...ghost, flex: 1, minHeight: 46, borderRadius: 10 }}>Cancelar</button>
                            </div>
                        </div>
                    ) : confirmDel ? (
                        <div style={{ display: "flex", gap: 8 }}>
                            <button type="button" onClick={() => { haptic("confirm"); onRemove(); }} style={{ ...ghost, flex: 2, minHeight: 46, borderRadius: 10, boxShadow: `inset 0 0 0 1px ${C.accentLine}`, color: C.accent }}>Apagar o modelo</button>
                            <button type="button" onClick={() => setConfirmDel(false)} style={{ ...ghost, flex: 1, minHeight: 46, borderRadius: 10 }}>Manter</button>
                        </div>
                    ) : (
                        <div style={{ display: "flex", gap: 8 }}>
                            <button type="button" disabled={!students.length} onClick={() => setPicking(true)} style={{ ...btnPrimary, flex: 2, height: 48, padding: "0 10px", borderRadius: 10, fontSize: 14 }}>Aplicar em aluno</button>
                            <button type="button" onClick={onEdit} style={{ ...ghost, flex: 1, minHeight: 46, borderRadius: 10 }}>Editar</button>
                            <button type="button" onClick={() => setConfirmDel(true)} aria-label="Apagar modelo" style={{ ...ghost, width: 46, flex: "none", minHeight: 46, borderRadius: 10, color: C.text4 }}>
                                <svg width="18" height="18" viewBox="0 0 256 256" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" d="M216 56H40M104 104v64M152 104v64M200 56v152a8 8 0 0 1-8 8H64a8 8 0 0 1-8-8V56M168 56V40a16 16 0 0 0-16-16h-48a16 16 0 0 0-16 16v16" /></svg>
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function BibliotecaV3({ templates, library, students, workouts, dayNames, defaultStudent, onApplyTemplate, onAddTemplate, onUpdateTemplate, onRemoveTemplate, onAddLib, onUpdateLib, onRemoveLib, onLinkCatalog, suggestions = [], onSeeSuggestion }) {
    const [tab, setTab] = useState("modelos");
    const [openTpl, setOpenTpl] = useState(null);
    const [editing, setEditing] = useState(null); // null · { id } (editar) · { draft } (novo, já com a origem escolhida)
    const [newOpen, setNewOpen] = useState(false); // "+ Novo modelo": de onde começar (41d)

    // uso: modelo = alunos com algum dia batizado com o nome do modelo; exercício = fichas (alunos) que o têm
    const tplUse = (t) => students.filter((s) => Object.values((dayNames || {})[s.id] || {}).some((n) => norm(n) === norm(t.name))).length;
    const editTpl = editing && editing.id ? templates.find((t) => t.id === editing.id) : null;

    if (editing) return (
        <TemplateEditorV3 key={editing.id || "novo"} isNew={!editTpl} initial={editTpl || editing.draft} inUse={editTpl ? tplUse(editTpl) : 0} library={library} onCancel={() => setEditing(null)}
            onSave={(name, exs, level) => { if (editTpl) onUpdateTemplate(editTpl.id, name, exs, level); else onAddTemplate(name, exs, level); if (editing.sug && onSeeSuggestion) onSeeSuggestion(editing.sug); setEditing(null); }} />
    );

    return (
        <div style={{ display: "flex", flexDirection: "column", color: C.text, ...BODY }}>
            <span style={LAB}>{tab === "modelos" ? "Treinos prontos" : "Exercícios do app"}</span>
            <h1 style={{ ...H1, marginTop: 6 }}>Biblioteca</h1>
            <div role="tablist" style={{ marginTop: 16, alignSelf: "flex-start", display: "inline-flex", gap: 4 }}>
                {[["modelos", "Modelos"], ["exercicios", "Exercícios"]].map(([k, l]) => (
                    <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                        style={chipA2(tab === k)}>{l}</button>
                ))}
            </div>

            {tab === "modelos" && (
                <>
                    {/* v94: treinos que alunos montaram e sugeriram como modelo */}
                    {suggestions.length > 0 && (
                        <div style={{ marginTop: 18, padding: "14px 16px", borderRadius: 14, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.outline}` }}>
                            <div style={LAB}>{suggestions.length === 1 ? "Sugestão de aluno" : suggestions.length + " sugestões de alunos"}</div>
                            {suggestions.map((sg) => (
                                <div key={sg.id} style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.line}` }}>
                                    <div style={{ ...H2, fontSize: 22 }}>{sg.name}</div>
                                    <div style={{ marginTop: 4, fontSize: 14, color: C.text3 }}>{"De " + sg.studentName + ". " + sg.exercises.map((e) => e.name + " " + e.sets + "×" + e.reps).join(", ")}</div>
                                    <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                                        <button type="button" onClick={() => setEditing({ draft: { name: sg.name, exercises: sg.exercises }, sug: sg })} style={{ ...btnPrimary, height: 44, borderRadius: 10, padding: "0 16px", fontSize: 14 }}>Revisar e salvar</button>
                                        <button type="button" onClick={() => onSeeSuggestion && onSeeSuggestion(sg)} style={{ ...ghost, minHeight: 44, padding: "0 16px", borderRadius: 10 }}>Descartar</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 8 }}>
                        {templates.length === 0 && (
                            <div style={{ padding: "18px 0 6px", display: "flex", flexDirection: "column", gap: 8 }}>
                                <h2 style={H2}>Nenhum modelo ainda</h2>
                                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, fontWeight: 500, color: C.text3 }}>Monte um dia de treino pronto e aplique em qualquer aluno com um toque.</p>
                            </div>
                        )}
                        {templates.map((t) => (
                            <TplCard key={t.id} tpl={t} open={openTpl === t.id} onToggle={() => setOpenTpl(openTpl === t.id ? null : t.id)} inUse={tplUse(t)}
                                students={students} defaultStudent={defaultStudent}
                                onApply={(sid, dk) => onApplyTemplate(t, sid, dk)} onEdit={() => setEditing({ id: t.id })} onRemove={() => { setOpenTpl(null); onRemoveTemplate(t.id); }} />
                        ))}
                    </div>
                    <button type="button" onClick={() => setNewOpen(true)} style={templates.length === 0 ? { ...btnPrimary, marginTop: 16 } : { ...ghost, marginTop: 12, minHeight: 52, borderRadius: 14, color: C.text }}>Novo modelo</button>
                    {newOpen && <NewTemplateSheet students={students} workouts={workouts || {}} dayNames={dayNames || {}} templates={templates} onClose={() => setNewOpen(false)} onPick={(draft) => { setNewOpen(false); setEditing({ draft }); }} />}
                </>
            )}

            {tab === "exercicios" && <LibraryExercises library={library} students={students} workouts={workouts} onAddLib={onAddLib} onUpdateLib={onUpdateLib} onRemoveLib={onRemoveLib} onLinkCatalog={onLinkCatalog} />}
        </div>
    );
}

export { BibliotecaV3 };
