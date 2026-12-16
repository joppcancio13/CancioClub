import React, { useMemo, useState } from "react";
import { C, F, KICKER, COL_LABEL } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { TYPES, MEDIDAS, CARDIO_GROUPS, DISTS, LEVELS, evalGoal, startValueFor, typeOfGoal, fmtVal, parseNum } from "../../utils/goals";

// Metas do aluno (16/dez) — lista com o anel de progresso e quanto falta; criar em 2 passos (tipo →
// detalhes, com prazo e "por que" opcionais); detalhe com anel grande, previsão, gráfico e marcos.
// O cálculo mora em utils/goals.js; aqui é só a tela.

const SIL = "linear-gradient(90deg,#6E7889,#F2F5FA)";
const btnMain = { minHeight: 52, borderRadius: 16, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: "pointer", width: "100%" };
const btnGhost = { minHeight: 48, borderRadius: 16, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.line2 || C.line}`, color: C.text2, fontFamily: F.body, fontWeight: 600, fontSize: 15, cursor: "pointer" };
const inp = { minHeight: 52, borderRadius: 12, border: "none", outline: "none", background: C.panel, color: C.text, fontFamily: F.body, fontSize: 17, padding: "0 14px", boxSizing: "border-box", width: "100%" };
const chip = (on) => ({ flex: "none", minHeight: 44, padding: "0 14px", borderRadius: 999, border: "none", cursor: "pointer", fontFamily: F.body, fontSize: 14, ...(on ? { background: C.text, color: C.bg, fontWeight: 700 } : { background: "transparent", color: C.text2, boxShadow: `inset 0 0 0 1px ${C.line}` }) });
const dShort = (iso) => { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); return d.getDate() + "/" + (d.getMonth() + 1); };
const dLong = (iso) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); return d.toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" }).replace(".", ""); };

function Ring({ pct, size = 64, stroke = 7, children }) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const id = "g" + size;
    return (
        <span style={{ position: "relative", width: size, height: size, flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }} aria-hidden="true">
                <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".55" stopColor="#AEB9CB" /><stop offset="1" stopColor="#6E7889" /></linearGradient></defs>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.raised} strokeWidth={stroke} />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.001, pct))} style={{ transition: "stroke-dashoffset .6s ease" }} />
            </svg>
            <span style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>{children}</span>
        </span>
    );
}

// evolução até a meta: linha dos registros + alvo tracejado
function GoalChart({ ev }) {
    const pts = ev.series;
    if (pts.length < 2) return null;
    const W = 320, H = 150, P = 10, PT = 26; // PT: espaço em cima pro rótulo da meta
    const vs = pts.map((p) => p.v).concat([ev.goal.target]);
    const lo = Math.min(...vs), hi = Math.max(...vs), rg = hi - lo || 1;
    const t0 = new Date(pts[0].date).getTime(), t1 = new Date(pts[pts.length - 1].date).getTime(), tr = t1 - t0 || 1;
    const x = (d) => P + ((new Date(d).getTime() - t0) / tr) * (W - 2 * P);
    const y = (v) => H - P - ((v - lo) / rg) * (H - P - PT);
    const line = pts.map((p) => x(p.date).toFixed(1) + "," + y(p.v).toFixed(1)).join(" ");
    const last = pts[pts.length - 1];
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={COL_LABEL}>EVOLUÇÃO</span>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxHeight: 160, display: "block" }} aria-label="Gráfico da evolução até a meta">
                <line x1={P} x2={W - P} y1={y(ev.goal.target)} y2={y(ev.goal.target)} stroke="#AEB9CB" strokeWidth="1.5" strokeDasharray="5 5" opacity=".7" />
                <text x={W - P} y={y(ev.goal.target) - 6} textAnchor="end" fontSize="11" fill="#AEB9CB" fontFamily={F.body}>meta {ev.targetTxt}</text>
                <polyline points={line} fill="none" stroke="#F2F5FA" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={x(last.date)} cy={y(last.v)} r="4.5" fill="#F2F5FA" />
            </svg>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.text3 }}><span>{dShort(pts[0].date)}</span><span>{dShort(last.date)}</span></div>
        </div>
    );
}

function GoalDetail({ ev, onBack, onShare, onDelete, prof }) {
    const g = ev.goal;
    const deadline = g.deadline ? (ev.daysLeft > 0 ? "Prazo: " + dLong(g.deadline) + " · faltam " + ev.daysLeft + (ev.daysLeft === 1 ? " dia" : " dias") : ev.daysLeft === 0 ? "Prazo: hoje" : "Prazo passou (" + dLong(g.deadline) + ")") : null;
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <button type="button" onClick={onBack} style={{ alignSelf: "flex-start", minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>‹ Metas</button>
            <span style={{ fontFamily: F.display, fontSize: 28, fontWeight: 900, fontStretch: "125%", lineHeight: 1.05 }}>{ev.title.toUpperCase()}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <Ring pct={ev.pct} size={136} stroke={12}>
                    <span style={{ fontFamily: F.display, fontSize: 34, fontWeight: 900, fontStretch: "110%" }}>{Math.round(ev.pct * 100)}%</span>
                </Ring>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                    <span style={{ fontFamily: F.display, fontSize: 30, fontWeight: 900, fontStretch: "110%", fontVariantNumeric: "tabular-nums" }}>{ev.curTxt}</span>
                    <span style={{ fontSize: 13, color: C.text3 }}>{(ev.monthly ? "este mês · " : "agora · ") + "meta " + ev.targetTxt}</span>
                    <span style={{ marginTop: 6, fontSize: 17, fontWeight: 700, color: ev.done ? C.text : "#C6D2E4" }}>{ev.done ? "★ Meta batida em " + dLong(ev.doneDate) : ev.missing}</span>
                </div>
            </div>
            {ev.projection && <div style={{ paddingLeft: 12, boxShadow: "inset 2px 0 0 #C6D2E4", fontSize: 15, lineHeight: 1.45, color: C.text2 }}>{ev.projection.text}</div>}
            {deadline && <span style={{ fontSize: 13, color: C.text3 }}>{deadline}</span>}
            <GoalChart ev={ev} />
            <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ ...COL_LABEL, marginBottom: 6 }}>MARCOS{ev.monthly ? " DESTE MÊS" : ""}</span>
                {LEVELS.map((l) => (
                    <div key={l} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 40, boxShadow: `inset 0 -1px 0 ${C.line}` }}>
                        <span style={{ width: 22, textAlign: "center", color: ev.milestones[l] ? C.text : C.text4 }}>{ev.milestones[l] ? "★" : "○"}</span>
                        <span style={{ flex: 1, fontSize: 15, color: ev.milestones[l] ? C.text : C.text3 }}>{l === 100 ? "Meta" : l + "%"}</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>{ev.milestones[l] ? dLong(ev.milestones[l]) : "—"}</span>
                    </div>
                ))}
            </div>
            {g.why && <div style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={COL_LABEL}>POR QUE ESSA META</span><span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>{g.why}</span></div>}
            {ev.startTxt && !ev.monthly && <span style={{ fontSize: 13, color: C.text3 }}>{"Começou em " + ev.startTxt + (g.createdAt ? " · criada em " + dLong(g.createdAt) : "")}</span>}
            {prof ? <ProfCongrats ev={ev} prof={prof} /> : <>
            <button type="button" onClick={() => { haptic("tick"); onShare(ev); }} style={btnMain}>{ev.done ? "Compartilhar meta batida" : "Compartilhar progresso"}</button>
            {g.suggested && <span style={{ fontSize: 13, color: C.text3, textAlign: "center" }}>Meta sugerida pelo professor</span>}
            <button type="button" onClick={() => { if (window.confirm("Apagar esta meta?")) { haptic("confirm"); onDelete(g.id); } }} style={{ minHeight: 44, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 13, cursor: "pointer" }}>Apagar meta</button></>}
        </div>
    );
}

function GoalForm({ ctx, exercises, onCancel, onSave, submitLabel }) {
    const [type, setType] = useState(null);
    const [f, setF] = useState({ exercise: exercises[0] || "", group: "corrida", dist: 5, field: "cintura", target: "", min: "", sec: "", deadline: "", why: "" });
    const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
    if (!type) return (
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            <span style={{ ...KICKER, marginBottom: 6 }}>NOVA META · QUAL O TIPO?</span>
            {TYPES.filter((t) => (t.key !== "carga" && t.key !== "reps") || exercises.length).map((t) => (
                <button key={t.key} type="button" onClick={() => { haptic("tick"); setType(t.key); }} style={{ minHeight: 64, display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, padding: "8px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{t.label}</span>
                    <span style={{ fontSize: 13, color: C.text3 }}>{t.hint}</span>
                </button>
            ))}
            <button type="button" onClick={onCancel} style={btnGhost}>Cancelar</button>
        </div>
    );
    const tdef = TYPES.find((t) => t.key === type);
    const target = type === "cardio_tempo" ? (parseInt(f.min || "0", 10) * 60 + parseInt(f.sec || "0", 10)) : parseNum(f.target);
    const draft = { type, target, exercise: f.exercise, group: f.group, dist: f.dist, field: f.field };
    const nowV = (type === "peso" || type === "medida" || type === "cardio_tempo" || type === "carga" || type === "reps" || type === "cardio_dist") ? startValueFor(draft, ctx) : null;
    const ok = target > 0 && ((type !== "carga" && type !== "reps") || !!f.exercise);
    const unit = { carga: "kg", reps: "reps", cardio_dist: "km", cardio_mes: "km", treinos_mes: "treinos", peso: "kg", medida: "cm" }[type];
    const label = (t) => <span style={COL_LABEL}>{t}</span>;
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <button type="button" onClick={() => setType(null)} style={{ alignSelf: "flex-start", minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>‹ Tipo de meta</button>
            <span style={KICKER}>{tdef.label.toUpperCase()}</span>
            {(type === "carga" || type === "reps") && (
                <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("EXERCÍCIO")}
                    <select value={f.exercise} onChange={(e) => set("exercise", e.target.value)} style={{ ...inp, fontSize: 15 }}>{exercises.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                </label>
            )}
            {(type === "cardio_dist" || type === "cardio_mes") && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("ATIVIDADE")}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{CARDIO_GROUPS.map(([k, l]) => <button key={k} type="button" onClick={() => set("group", k)} style={chip(f.group === k)}>{l}</button>)}</div>
                </div>
            )}
            {type === "cardio_tempo" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("DISTÂNCIA DA CORRIDA")}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{DISTS.map((d) => <button key={d} type="button" onClick={() => set("dist", d)} style={chip(f.dist === d)}>{d} km</button>)}</div>
                </div>
            )}
            {type === "medida" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("MEDIDA")}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{MEDIDAS.map(([k, l]) => <button key={k} type="button" onClick={() => set("field", k)} style={chip(f.field === k)}>{l}</button>)}</div>
                </div>
            )}
            {type === "cardio_tempo" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("TEMPO ALVO")}
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input inputMode="numeric" placeholder="min" value={f.min} onChange={(e) => set("min", e.target.value.replace(/\D/g, "").slice(0, 3))} style={{ ...inp, width: 100 }} />
                        <span style={{ fontSize: 22, fontWeight: 800 }}>:</span>
                        <input inputMode="numeric" placeholder="seg" value={f.sec} onChange={(e) => set("sec", e.target.value.replace(/\D/g, "").slice(0, 2))} style={{ ...inp, width: 100 }} />
                    </div>
                </div>
            ) : (
                <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("ALVO (" + unit.toUpperCase() + ")")}
                    <input inputMode="decimal" placeholder={type === "carga" ? "ex.: 200" : type === "reps" ? "ex.: 10" : type === "treinos_mes" ? "ex.: 14" : ""} value={f.target} onChange={(e) => set("target", e.target.value.replace(/[^0-9.,]/g, "").slice(0, 7))} style={inp} />
                </label>
            )}
            {nowV != null && <span style={{ fontSize: 13, color: C.text3 }}>{(submitLabel ? "Hoje o aluno está em " : "Hoje você está em ") + fmtVal(draft, nowV) + "."}</span>}
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("PRAZO (OPCIONAL)")}
                <input type="date" value={f.deadline} min={ctx.today} onChange={(e) => set("deadline", e.target.value)} style={{ ...inp, fontSize: 15, colorScheme: "dark" }} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>{label("POR QUE ESSA META? (OPCIONAL)")}
                <textarea rows={2} value={f.why} onChange={(e) => set("why", e.target.value.slice(0, 240))} placeholder="Ex.: competir no fim do ano, me sentir mais forte…" style={{ ...inp, minHeight: 72, padding: "12px 14px", fontSize: 15, resize: "none" }} />
            </label>
            <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={onCancel} style={{ ...btnGhost, flex: 1 }}>Cancelar</button>
                <button type="button" disabled={!ok} onClick={() => { haptic("confirm"); onSave({ ...draft, deadline: f.deadline || undefined, why: f.why.trim() || undefined }); }} style={{ ...btnMain, flex: 2, opacity: ok ? 1 : 0.5 }}>{submitLabel || "Criar meta"}</button>
            </div>
        </div>
    );
}

function GoalsV3({ goals, fixedRow, ctx, exercises, onSave, onShare, openId }) {
    const [mode, setMode] = useState(openId ? { kind: "detail", id: openId } : { kind: "list" });
    const evs = useMemo(() => (goals || []).map((g) => evalGoal(g, ctx)), [goals, ctx]);
    const create = (draft) => {
        const id = Date.now().toString(36);
        const g = { id, ...draft, createdAt: ctx.today };
        const st = startValueFor(g, ctx); if (st != null && (g.type === "peso" || g.type === "medida" || g.type === "cardio_tempo")) g.start = st;
        const ev = evalGoal(g, ctx); g.seen = { [ev.period]: ev.level }; // o que já está batido não comemora de novo
        onSave([...(goals || []), g]); setMode({ kind: "detail", id });
    };
    if (mode.kind === "new") return <GoalForm ctx={ctx} exercises={exercises} onCancel={() => setMode({ kind: "list" })} onSave={create} />;
    const open = mode.kind === "detail" && evs.find((e) => e.id === mode.id);
    if (open) return <GoalDetail ev={open} onBack={() => setMode({ kind: "list" })} onShare={onShare} onDelete={(id) => { onSave((goals || []).filter((x) => x.id !== id)); setMode({ kind: "list" }); }} />;
    const active = evs.filter((e) => !e.done || e.monthly), done = evs.filter((e) => e.done && !e.monthly);
    const card = (e) => (
        <button key={e.id} type="button" onClick={() => { haptic("tick"); setMode({ kind: "detail", id: e.id }); }} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 76, padding: "10px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
            <Ring pct={e.pct} size={58} stroke={6}><span style={{ fontSize: 13, fontWeight: 800 }}>{Math.round(e.pct * 100)}%</span></Ring>
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{e.title}</span>
                <span style={{ fontSize: 13, color: C.text3 }}>{e.done ? "★ Batida em " + dShort(e.doneDate) : e.curTxt + " · " + e.missing}</span>
                {e.goal.deadline && !e.done && <span style={{ fontSize: 12, color: C.text4 }}>{e.daysLeft >= 0 ? "prazo em " + e.daysLeft + (e.daysLeft === 1 ? " dia" : " dias") : "prazo passou"}</span>}
            </span>
            <span aria-hidden="true" style={{ color: C.text3 }}>›</span>
        </button>
    );
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {fixedRow && (
                <div style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 76, padding: "10px 0", borderBottom: `1px solid ${C.line}` }}>
                    <Ring pct={Math.min(1, fixedRow.cur / fixedRow.target)} size={58} stroke={6}><span style={{ fontSize: 13, fontWeight: 800 }}>{fixedRow.cur}/{fixedRow.target}</span></Ring>
                    <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{fixedRow.name}</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>Definida pelo professor na sua ficha</span>
                    </span>
                </div>
            )}
            {active.map(card)}
            {!evs.length && <span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2, padding: "6px 2px" }}>Crie uma meta e acompanhe quanto falta, quando você deve chegar lá e cada marco no caminho. Dá pra compartilhar o progresso e a meta batida.</span>}
            <button type="button" onClick={() => { haptic("tick"); setMode({ kind: "new" }); }} style={{ ...btnMain, marginTop: 6 }}>Nova meta</button>
            {done.length > 0 && (
                <>
                    <span style={{ ...KICKER, marginTop: 14 }}>METAS BATIDAS</span>
                    {done.map(card)}
                </>
            )}
        </div>
    );
}

// professor: parabenizar (vira recado ligado à meta) e o que já mandou sobre ela
function ProfCongrats({ ev, prof }) {
    const [text, setText] = useState("");
    const sent = prof.sent(ev.id);
    const QUICK = ev.done ? ["Meta batida! Parabéns!", "Que orgulho, mereceu!", "Bora pra próxima?"] : ["Tá chegando, segue firme!", "Boa evolução!", "Falta pouco!"];
    const send = (t) => { const v = (t || text).trim(); if (!v) return; haptic("confirm"); prof.onCongrats(ev, v); setText(""); };
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span style={COL_LABEL}>{"MANDAR UM RECADO PRO " + String(prof.name || "aluno").split(" ")[0].toUpperCase()}</span>
            {sent.map((m) => <span key={m.id} style={{ alignSelf: "flex-end", maxWidth: "84%", padding: "9px 12px", borderRadius: "14px 14px 4px 14px", background: C.text, color: C.bg, fontSize: 14 }}>{m.note || m.text}</span>)}
            <div style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "none" }}>{QUICK.map((q) => <button key={q} type="button" onClick={() => send(q)} style={chip(false)}>{q}</button>)}</div>
            <div style={{ display: "flex", gap: 8 }}>
                <input value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} onKeyDown={(e) => { if (e.key === "Enter") send(); }} placeholder="Escreva um recado sobre a meta" style={{ ...inp, flex: 1, fontSize: 15 }} />
                <button type="button" onClick={() => send()} disabled={!text.trim()} style={{ ...btnMain, width: 96, opacity: text.trim() ? 1 : 0.5 }}>Enviar</button>
            </div>
        </div>
    );
}

// metas do aluno vistas pelo professor (tela cheia): lista, detalhe com recado e "sugerir meta"
function ProfGoals({ name, goals, ctx, exercises, onClose, onSuggest, onCongrats, sent, suggested }) {
    const [mode, setMode] = useState({ kind: "list" });
    const evs = useMemo(() => (goals || []).map((g) => evalGoal(g, ctx)), [goals, ctx]);
    const prof = { name, onCongrats, sent };
    let body;
    if (mode.kind === "new") body = <GoalForm ctx={ctx} exercises={exercises} onCancel={() => setMode({ kind: "list" })} onSave={(draft) => { onSuggest(draft); setMode({ kind: "list" }); }} submitLabel="Sugerir ao aluno" />;
    else {
        const open = mode.kind === "detail" && evs.find((e) => e.id === mode.id);
        if (open) body = <GoalDetail ev={open} prof={prof} onBack={() => setMode({ kind: "list" })} />;
        else body = (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {evs.map((e) => (
                    <button key={e.id} type="button" onClick={() => setMode({ kind: "detail", id: e.id })} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 76, padding: "10px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                        <Ring pct={e.pct} size={58} stroke={6}><span style={{ fontSize: 13, fontWeight: 800 }}>{Math.round(e.pct * 100)}%</span></Ring>
                        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                            <span style={{ fontSize: 15, fontWeight: 700 }}>{e.title}</span>
                            <span style={{ fontSize: 13, color: C.text3 }}>{e.done ? "★ Batida em " + dShort(e.doneDate) : e.curTxt + " · " + e.missing}</span>
                            {sent(e.id).length > 0 && <span style={{ fontSize: 12, color: C.text4 }}>{"você mandou " + sent(e.id).length + (sent(e.id).length === 1 ? " recado" : " recados")}</span>}
                        </span>
                        <span aria-hidden="true" style={{ color: C.text3 }}>›</span>
                    </button>
                ))}
                {!evs.length && <span style={{ fontSize: 15, color: C.text2, padding: "6px 2px" }}>{String(name || "O aluno").split(" ")[0] + " ainda não criou metas. Sugira uma: ela chega nos recados e o aluno aceita com um toque."}</span>}
                {suggested.length > 0 && <span style={{ fontSize: 13, color: C.text3 }}>{"Sugestões esperando o aluno aceitar: " + suggested.map((x) => x.title).join(", ")}</span>}
                <button type="button" onClick={() => setMode({ kind: "new" })} style={{ ...btnMain, marginTop: 6 }}>Sugerir uma meta</button>
            </div>
        );
    }
    return (
        <div role="dialog" aria-modal="true" aria-label="Metas do aluno" style={{ position: "fixed", inset: 0, zIndex: 95, background: C.bg, color: C.text, fontFamily: F.body, overflowY: "auto" }}>
            <div style={{ maxWidth: 620, margin: "0 auto", padding: "calc(env(safe-area-inset-top, 0px) + 18px) 20px 40px", display: "flex", flexDirection: "column", gap: 16 }}>
                <button type="button" onClick={onClose} style={{ alignSelf: "flex-start", minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>‹ Ficha</button>
                <span style={{ fontFamily: F.display, fontSize: 28, fontWeight: 900, fontStretch: "125%" }}>{"METAS · " + String(name || "").split(" ")[0].toUpperCase()}</span>
                {body}
            </div>
        </div>
    );
}

// comemoração quando a meta passa de um marco (25/50/75/100%) — abre sozinha depois de registrar
const CEL_TEXT = { 25: "UM QUARTO DO CAMINHO", 50: "METADE DO CAMINHO", 75: "FALTA SÓ UM QUARTO", 100: "META BATIDA" };
function GoalCelebrate({ ev, level, onShare, onClose }) {
    const [shown, setShown] = useState(0);
    React.useEffect(() => { const t = setTimeout(() => setShown(ev.pct), 80); haptic("confirm"); return () => clearTimeout(t); }, []);
    return (
        <div role="dialog" aria-modal="true" aria-label="Marco da meta" style={{ position: "fixed", inset: 0, zIndex: 99, background: "rgba(5,6,10,.96)", color: C.text, fontFamily: F.body, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, animation: "cc-fade .25s ease" }}>
            <div style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, textAlign: "center" }}>
                <span style={{ ...KICKER, color: C.text2 }}>{CEL_TEXT[level] || "NOVO MARCO"}</span>
                <Ring pct={shown} size={190} stroke={14}>
                    <span style={{ fontFamily: F.display, fontSize: 48, fontWeight: 900, fontStretch: "110%" }}>{level === 100 ? "★" : Math.round(ev.pct * 100) + "%"}</span>
                </Ring>
                <span style={{ fontFamily: F.display, fontSize: 30, fontWeight: 900, fontStretch: "125%", lineHeight: 1.05 }}>{ev.title.toUpperCase()}</span>
                <span style={{ fontSize: 17, color: "#C6D2E4" }}>{level === 100 ? "Você chegou lá: " + ev.curTxt + "." : ev.curTxt + " · " + ev.missing}</span>
                <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                    <button type="button" onClick={() => onShare(ev)} style={btnMain}>Compartilhar</button>
                    <button type="button" onClick={onClose} style={{ minHeight: 44, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Fechar</button>
                </div>
            </div>
        </div>
    );
}

export { GoalsV3, Ring, GoalCelebrate, ProfGoals };
