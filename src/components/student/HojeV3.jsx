import React, { useState } from "react";
import { createPortal } from "react-dom";
import { C, DAYS, F, NON_COUNTING_KINDS, KICKER, COL_LABEL } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { Icon, Caret } from "../shared/Icon";
import { ProfileGlyph } from "./ProfileGlyph";
import { describe } from "./WorkoutV3";
import { CheckinCard } from "./WeeklyV3";

// Tela "Hoje" do aluno — design v3 (design/v3/README.md, "Hoje"; decisões em design/v3/DECISOES.md).
// Saudação + nome, semana e sequência, card do dia em 4 estados (treino do dia, já feito, descanso,
// sem ficha), lista curta dos exercícios (DECISOES: preenche o espaço vazio do protótipo), último
// recado do professor e o botão principal fixo acima das abas.

const WEEKDAYS = ["DOMINGO", "SEGUNDA", "TERÇA", "QUARTA", "QUINTA", "SEXTA", "SÁBADO"];
const kicker = KICKER;
const colLabel = COL_LABEL;
const num = { fontVariantNumeric: "tabular-nums" };
const divider = { background: `linear-gradient(to right,${C.line},${C.line} calc(100% - 48px),transparent) no-repeat top/100% 1px` };
const br = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const mondayOf = (iso) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
// recuperação ativa (39): os 3 itens que o app já guarda por dia
const REC = [["hydration", "Hidratação", "2 litros de água"], ["sleep", "Sono", "7 horas ou mais"], ["mobility", "Mobilidade", "10 min, sem pressa"]];

function estimateMinutes(rows, targetDuration) {
    const m = String(targetDuration || "").match(/\d+/);
    if (m) return "~" + m[0] + " min";
    // sem duração na ficha: ~1 min por série + o descanso de cada uma
    const sec = rows.reduce((n, r) => n + r.sets.reduce((k, s) => k + 60 + (NON_COUNTING_KINDS.has(s.kind) ? 60 : r.rest), 0), 0);
    return sec ? "~" + Math.round(sec / 60) + " min" : "—";
}

function HojeV3({ student, greetWord, weekLine, streak, todayKey, dayKey, dayDate, week, dayNames, cardio, dayDone, inProgress, lastProfMsg, unreadFromProf,
    sessions, recovery, onToggleRecovery, onCloseRest, onSwapDay, onStart, onShare, onOpenRecados, onCardio, banners, goalHint, feel, onFeel, onTellProf, weekly, onOpenBadges, onBuild, myItems, juntoItems, onTogether, togetherCount, onOpenPerfil, phaseLine }) {
    // dayKey: o dia da ficha que o aluno vai treinar hoje (o da semana, ou o que ele trocou em "Treinar outro dia")
    const k = dayKey || todayKey;
    const [swapOpen, setSwapOpen] = useState(false);
    const list = (week && week[k]) || [];
    const rows = list.map((ex) => describe(ex, dayDate));
    const dayName = (dayNames && dayNames[k]) || "";
    const title = String(dayName || (list.length ? "Treino" : "")).split("·")[0].trim().toUpperCase();
    const weekday = WEEKDAYS[new Date(dayDate + "T00:00:00").getDay()];
    const hasAnyWorkout = Object.values(week || {}).some((l) => Array.isArray(l) && l.length);
    const fichaDays = DAYS.filter((d) => (week[d.key] || []).length || (cardio && cardio[d.key]));
    const state = !hasAnyWorkout ? "empty" : dayDone ? "done" : list.length ? "train" : cardio && cardio[k] ? "train" : "rest";
    const recN = recovery ? REC.filter(([key]) => recovery[key]).length : 0;
    const nameOf = (key) => String((dayNames && dayNames[key]) || ((week[key] || []).length ? "Treino" : "Cardio")).split("·")[0].trim();
    // v94: "Meus treinos" (vários) · v97: mais as cópias de treino junto de hoje
    const own = (juntoItems || []).concat(myItems || []);
    const mon = mondayOf(dayDate);
    const statusOf = (key) => { const ss = (sessions || []).filter((x) => x.day === key && x.date >= mon && x.date <= dayDate).sort((a, b) => (a.date < b.date ? 1 : -1)); if (!ss.length) return "ainda não fez essa semana"; const d = new Date(ss[0].date + "T12:00:00"); return "feito " + WD[d.getDay()] + " " + d.getDate() + "/" + MO[d.getMonth()]; };
    const firstName = String(student.name || "").split(" ")[0].toUpperCase();
    const totalSets = rows.reduce((n, r) => n + r.sets.length, 0);
    const doneSets = rows.reduce((n, r) => n + r.sets.filter((s) => s.done).length, 0);

    const cta = state === "train" ? { label: inProgress ? "Continuar treino" : list.length ? "Começar treino" : "Começar cardio", onClick: onStart }
        : state === "done" ? { label: "Ver e compartilhar", onClick: onShare }
        : state === "rest" && onCloseRest ? { label: "Fechar o dia, " + recN + " de " + REC.length, onClick: () => { haptic("confirm"); onCloseRest(); } } : null;
    const canSwap = (state === "train" && !inProgress || state === "done") && (fichaDays.length > 1 || own.length) && onSwapDay;

    // A2 (21/dez): tudo na Archivo estreita, sem brilhos de fundo, sem card dentro de card,
    // botão principal dentro da seção do treino e check-in recolhido numa linha
    const LAB = { fontFamily: F.display, fontSize: 13, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase", color: C.text3 };
    const ACT = { fontFamily: F.display, fontSize: 15, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase" };
    const NUM = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", ...num };
    const textBtn = { minHeight: 44, padding: 0, border: "none", background: "none", color: C.text2, cursor: "pointer", ...ACT };
    const lineRow = { width: "100%", minHeight: 64, padding: "14px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, display: "flex", alignItems: "center", gap: 12, textAlign: "left", cursor: "pointer", fontFamily: F.body, fontStretch: "87.5%" };
    const dateLabel = (() => { const d = new Date(dayDate + "T12:00:00"); const wd = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"][d.getDay()]; const mo = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"][d.getMonth()]; return wd + ", " + d.getDate() + " de " + mo; })();
    const helloName = String(student.name || "").split(" ")[0];
    const initials = String(student.name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    // a semana (seg a dom): feito, planejado, hoje ou folga
    const weekDays = DAYS.map((dd, i) => {
        const d = new Date(mon + "T12:00:00"); d.setDate(d.getDate() + i);
        const iso = d.toISOString().slice(0, 10);
        const done = (sessions || []).some((s) => s.date === iso);
        const planned = !!((week[dd.key] || []).length || (cardio && cardio[dd.key]));
        return { key: dd.key, letter: dd.short.charAt(0), n: d.getDate(), done, planned, today: iso === dayDate };
    });
    const weekText = [weekLine, streak > 0 ? "Sequência de " + streak + (streak === 1 ? " dia" : " dias") : ""].filter(Boolean).map((t) => String(t).charAt(0).toUpperCase() + String(t).slice(1)).join(". ") + ".";
    const [feelOpen, setFeelOpen] = useState(false);
    const goalLine = (r) => goalHint && goalHint.exercise && String(r.ex.name || "").trim().toLowerCase() === String(goalHint.exercise).trim().toLowerCase();
    const label = state === "done" ? "Treino feito" : state === "rest" ? "Dia de descanso" : state === "empty" ? "Sua ficha" : (inProgress ? "Treino de hoje, " + doneSets + " de " + totalSets + " séries" : "Treino de hoje" + (totalSets ? ", " + totalSets + " séries" : ""));
    const bigTitle = state === "rest" ? "RECUPERAÇÃO" : state === "empty" ? "AINDA SEM FICHA" : title || "TREINO";
    const tile = { minHeight: 80, padding: "10px 6px", borderRadius: 14, border: "none", background: "none", boxShadow: "inset 0 0 0 1px " + C.line, color: C.text, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer", fontFamily: F.body, fontStretch: "87.5%", fontSize: 15, fontWeight: 800 };
    const extras = [
        onCardio && { key: "cardio", label: "Cardio", onClick: onCardio, svg: <path d="M6.5 13.5l7-7M7 15a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM17 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" /> },
        onBuild && !inProgress && { key: "build", label: (myItems || []).length ? "Meus treinos" : "Montar treino", onClick: onBuild, svg: <path d="M2 10h2M18 10h2M4 6.5v7M7 4.5v11M15 4.5v11M18 6.5v7M7 10h8" /> },
        onTogether && { key: "junto", label: "Treinar junto", onClick: onTogether, svg: <path d="M10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM16.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM1.5 17c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M13 12.6c2.6 0 4.6 1.3 5.3 4.4" /> },
    ].filter(Boolean);

    return (
        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 16, paddingBottom: 110, fontStretch: "87.5%" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                    <span style={LAB}>{dateLabel}</span>
                    <h1 style={{ margin: 0, fontFamily: F.display, fontSize: 38, lineHeight: 1, fontWeight: 900, fontStretch: "75%", overflowWrap: "anywhere" }}>{"Olá, " + helloName}</h1>
                </div>
                {onOpenPerfil && <button type="button" aria-label="Perfil" onClick={onOpenPerfil} style={{ width: 44, height: 44, flex: "none", borderRadius: "50%", border: "none", background: C.raised, color: C.text, cursor: "pointer", ...NUM, fontSize: 16 }}>{initials}</button>}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "6px 0 16px", borderBottom: "1px solid " + C.line }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
                    {weekDays.map((d) => (
                        <div key={d.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                            <span style={{ ...NUM, fontSize: 12, fontWeight: 800, color: d.today ? C.text : d.planned ? C.text3 : C.text4 }}>{d.letter}</span>
                            <span aria-label={d.done ? "feito" : d.today ? "hoje" : d.planned ? "planejado" : "folga"} style={{ width: 32, height: 32, boxSizing: "border-box", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", ...NUM, fontSize: 15, fontWeight: 800,
                                ...(d.done ? { background: C.text, color: C.bg } : d.today ? { boxShadow: "inset 0 0 0 1.5px " + C.silver, color: C.text } : d.planned ? { boxShadow: "inset 0 0 0 1px " + C.outline, color: C.text3 } : { color: C.text4 }) }}>{d.n}</span>
                        </div>
                    ))}
                </div>
                <span style={{ fontSize: 13, color: C.text3 }}>{weekText}{phaseLine ? " " + phaseLine : ""}</span>
            </div>

            {banners}

            <section aria-label={label} style={{ display: "flex", flexDirection: "column", paddingTop: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 }}>
                    <span style={LAB}>{label}</span>
                    {canSwap && <button type="button" onClick={() => { haptic("tick"); setSwapOpen(true); }} style={textBtn}>{state === "done" ? "Fazer outro" : "Trocar"}</button>}
                </div>
                <h2 style={{ margin: 0, fontFamily: F.display, fontSize: bigTitle.length > 22 ? 36 : 44, lineHeight: 0.95, fontWeight: 900, fontStretch: "75%", textWrap: "balance" }}>{bigTitle}</h2>

                {state === "rest" && <span style={{ marginTop: 10, fontSize: 15, lineHeight: 1.45, color: C.text2 }}>Dia de descanso ativo. Marque o que fez.</span>}
                {state === "rest" && recovery && (
                    <div style={{ display: "flex", flexDirection: "column", marginTop: 10, borderTop: "1px solid " + C.line }}>
                        {REC.map(([key, t, d]) => { const on = !!recovery[key]; return (
                            <button key={key} type="button" aria-pressed={on} onClick={() => { haptic("tick"); onToggleRecovery(key); }}
                                style={{ ...lineRow, gap: 14, minHeight: 60, padding: "8px 0", color: on ? C.text3 : C.text }}>
                                <span aria-hidden="true" style={{ flex: "none", width: 28, height: 28, borderRadius: 8, background: on ? C.text : "transparent", boxShadow: on ? "none" : "inset 0 0 0 1.5px " + C.dim, display: "flex", alignItems: "center", justifyContent: "center" }}>{on ? <Icon name="check" size={16} stroke={30} color={C.bg} /> : null}</span>
                                <span style={{ flex: 1, fontSize: 18, fontWeight: 700 }}>{t}</span>
                                <span style={{ fontSize: 13, color: C.text3 }}>{d}</span>
                            </button>
                        ); })}
                    </div>
                )}
                {state === "empty" && <span style={{ marginTop: 10, fontSize: 15, lineHeight: 1.45, color: C.text2 }}>Seu professor ainda está montando o seu treino. Assim que ficar pronto, ele aparece aqui.</span>}
                {state === "train" && list.length === 0 && <span style={{ marginTop: 10, fontSize: 15, color: C.text2 }}>Hoje é dia de cardio.</span>}

                {(state === "train" || state === "done") && rows.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", marginTop: 18, borderTop: "1px solid " + C.line }}>
                        {rows.map((r, i) => {
                            const g = goalLine(r);
                            return (
                                <div key={r.ex.id} style={{ display: "flex", alignItems: "baseline", gap: 14, padding: "13px 0", borderBottom: "1px solid " + C.line }}>
                                    <span style={{ width: 24, flex: "none", ...NUM, fontSize: 20, fontWeight: 800, color: C.text4 }}>{String(i + 1).padStart(2, "0")}</span>
                                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                                        <span style={{ fontSize: 18, fontWeight: 700, color: r.allDone ? C.text4 : C.text }}>{r.ex.name}</span>
                                        {r.ex.wk && !r.ex.wk.over && <span style={{ fontSize: 13, color: C.text3 }}>{"Semana " + (r.ex.wk.i + 1) + " de " + r.ex.wk.n + ", " + String(r.ex.wk.focus || "").toLowerCase()}</span>}
                                        {g && <button type="button" onClick={() => { haptic("tick"); goalHint.onOpen(); }} style={{ alignSelf: "flex-start", padding: 0, border: "none", background: "none", color: C.text2, fontFamily: F.body, fontStretch: "87.5%", fontSize: 13, fontWeight: 500, cursor: "pointer", textAlign: "left" }}>{goalHint.line}</button>}
                                    </span>
                                    <span style={{ flex: "none", ...NUM, fontSize: 17, fontWeight: 800, color: C.text3 }}>{r.workCount + " × " + (r.planReps || "—")}</span>
                                </div>
                            );
                        })}
                    </div>
                )}

                {cta && <button type="button" onClick={cta.onClick} style={{ marginTop: 20, height: 56, borderRadius: 14, border: "none", background: C.text, color: C.bg, cursor: "pointer", ...ACT, fontSize: 20 }}>{cta.label}</button>}
            </section>

            {state !== "empty" && onFeel && (feel && feel.at || feelOpen
                ? <CheckinCard key={feel && feel.at ? feel.at : "novo"} feel={feel} onSave={onFeel} onTellProf={onTellProf} />
                : <button type="button" aria-expanded={false} onClick={() => { haptic("tick"); setFeelOpen(true); }} style={lineRow}>
                    <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 18, fontWeight: 800 }}>Como você está hoje?</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>Sono, energia e dor. O professor acompanha.</span>
                    </span>
                    <Caret dir="down" />
                </button>)}

            {state !== "empty" && extras.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 6 }}>
                    <span style={LAB}>Outras opções</span>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(" + extras.length + ", minmax(0, 1fr))", gap: 8 }}>
                        {extras.map((x) => (
                            <button key={x.key} type="button" className="cc-tap" onClick={() => { haptic("tick"); x.onClick(); }} style={tile}>
                                <svg width="22" height="20" viewBox="0 0 20 20" fill="none" stroke={C.text2} strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">{x.svg}</svg>
                                {x.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {lastProfMsg && unreadFromProf && (
                <button type="button" onClick={onOpenRecados} style={{ ...lineRow, alignItems: "flex-start", padding: "14px", borderRadius: 14, borderBottom: "none", boxShadow: "inset 0 0 0 1px " + C.line }}>
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                        <span style={LAB}>Recado novo do professor</span>
                        <span style={{ fontSize: 15, lineHeight: 1.4, color: C.text, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{lastProfMsg.text}</span>
                    </span>
                    <Caret />
                </button>
            )}

            {/* trocar o treino (17/dez, "muito feio"): gaveta por cima das abas (portal), lista limpa com o
                status de cada dia; o escolhido fica marcado e quem falta na semana ganha um ponto */}
            {swapOpen && createPortal(
                <div role="dialog" aria-modal="true" aria-label="Treinar outro dia" style={{ position: "fixed", inset: 0, zIndex: 200, color: C.text, fontFamily: F.body }}>
                    <div onClick={() => setSwapOpen(false)} style={{ position: "absolute", inset: 0, background: "rgba(5,6,10,.78)", animation: "cc-fade .2s ease" }} />
                    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxWidth: 620, margin: "0 auto", boxSizing: "border-box", borderRadius: "24px 24px 0 0", background: C.bg, boxShadow: "0 -1px 0 " + C.line, padding: "10px 20px calc(24px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", maxHeight: "86vh", overflowY: "auto" }}>
                        <span aria-hidden="true" style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, background: C.raised }} />
                        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginTop: 14 }}>
                            <span style={{ fontFamily: F.display, fontSize: 24, fontWeight: 900, fontStretch: "75%", lineHeight: 1 }}>TROCAR TREINO</span>
                            <button type="button" onClick={() => setSwapOpen(false)} style={{ minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Fechar</button>
                        </div>
                        <span style={{ fontSize: 14, color: C.text3, marginBottom: 8 }}>{state === "done" ? "Já fez um hoje. Escolha o próximo:" : "Hoje é dia de " + nameOf(todayKey) + ". Escolha outro da sua ficha:"}</span>
                        {fichaDays.map((dd) => {
                            const cur = dd.key === k; const st = dd.key === todayKey && !cur && !(sessions || []).some((x) => x.day === dd.key && x.date === dayDate) ? "o de hoje" : cur ? (state === "done" ? "feito hoje" : "escolhido pra hoje") : statusOf(dd.key);
                            const pending = st.indexOf("ainda") === 0, done = st.indexOf("feito") === 0;
                            return (
                                <button key={dd.key} type="button" onClick={() => { haptic("confirm"); setSwapOpen(false); if (!cur) onSwapDay(dd.key); }}
                                    style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 68, padding: "8px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body, opacity: done && !cur ? 0.55 : 1 }}>
                                    <span style={{ width: 44, height: 44, flex: "none", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", ...(cur ? { background: C.text, color: C.bg } : { boxShadow: "inset 0 0 0 1px " + C.outline, color: C.text2 }) }}>{dd.short.toUpperCase()}</span>
                                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                                        <span style={{ fontFamily: F.display, fontSize: 17, fontWeight: 900, fontStretch: "75%", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nameOf(dd.key)}</span>
                                        <span style={{ fontSize: 13, color: pending ? C.text2 : C.text3, display: "flex", alignItems: "center", gap: 6 }}>{pending && <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: "#C6D2E4" }} />}{st}</span>
                                    </span>
                                    {cur ? <Icon name="check" size={18} color={C.text} /> : <Caret />}
                                </button>
                            );
                        })}
                        {own.map((o) => { const cur = o.key === k; return (
                            <button key={o.key} type="button" onClick={() => { haptic("confirm"); setSwapOpen(false); if (!cur) onSwapDay(o.key); }}
                                style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 68, padding: "8px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                                <ProfileGlyph name={o.tmp ? "together" : "build"} />
                                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                                    <span style={{ fontFamily: F.display, fontSize: 17, fontWeight: 900, fontStretch: "75%", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{o.name}</span>
                                    <span style={{ fontSize: 13, color: C.text3 }}>{cur ? (state === "done" ? "feito hoje" : "escolhido pra hoje") : o.tmp ? (o.from ? "treino junto com " + o.from : "treino junto") : "montado por você"}</span>
                                </span>
                                {cur ? <Icon name="check" size={18} color={C.text} /> : <Caret />}
                            </button>); })}
                        {onBuild && <button type="button" onClick={() => { setSwapOpen(false); onBuild(); }} style={{ alignSelf: "flex-start", marginTop: 14, minHeight: 40, padding: "0 16px", borderRadius: 10, border: "none", background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontSize: 14, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8 }}><Icon name="plus" size={14} stroke={26} />{(myItems || []).length ? "Meus treinos" : "Montar meu treino"}</button>}
                        <span style={{ marginTop: 12, fontSize: 13, color: C.text3 }}>O professor fica sabendo da troca.</span>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

export { HojeV3 };
