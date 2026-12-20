import React, { useState } from "react";
import { createPortal } from "react-dom";
import { C, DAYS, F, NON_COUNTING_KINDS, KICKER, COL_LABEL } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { Icon, Caret } from "../shared/Icon";
import { ProfileGlyph } from "./ProfileGlyph";
import { describe } from "./WorkoutV3";
import { CheckinCard, ChallengesCard } from "./WeeklyV3";

// Tela "Hoje" do aluno — design v3 (design/v3/README.md · "Hoje"; decisões em design/v3/DECISOES.md).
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
// reflexos prata em losango no fundo (44b) — o selo grande saiu
const SPARKS = [[8, 40, 10, 0.5], [18, 22, 6, 0.35], [80, 60, 12, 0.45], [64, 30, 5, 0.3], [88, 140, 7, 0.35], [44, 96, 4, 0.25]];

function estimateMinutes(rows, targetDuration) {
    const m = String(targetDuration || "").match(/\d+/);
    if (m) return "~" + m[0] + " min";
    // sem duração na ficha: ~1 min por série + o descanso de cada uma
    const sec = rows.reduce((n, r) => n + r.sets.reduce((k, s) => k + 60 + (NON_COUNTING_KINDS.has(s.kind) ? 60 : r.rest), 0), 0);
    return sec ? "~" + Math.round(sec / 60) + " min" : "—";
}

function HojeV3({ student, greetWord, weekLine, streak, todayKey, dayKey, dayDate, week, dayNames, cardio, dayDone, inProgress, lastProfMsg, unreadFromProf,
    sessions, recovery, onToggleRecovery, onCloseRest, onSwapDay, onStart, onShare, onOpenRecados, onCardio, banners, goalHint, feel, onFeel, onTellProf, weekly, onOpenBadges, onBuild, myItems, onTogether, togetherCount }) {
    // dayKey: o dia da ficha que o aluno vai treinar hoje (o da semana, ou o que ele trocou em "Treinar outro dia")
    const k = dayKey || todayKey;
    const [swapOpen, setSwapOpen] = useState(false);
    const [listOpen, setListOpen] = useState(false); // lista dos exercícios do dia, recolhida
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
    // v94: "Meus treinos" (vários); a cópia de um treino junto aparece na troca só quando é a escolhida
    const own = (myItems || []).concat(k && String(k).indexOf("o_") === 0 && !(myItems || []).some((o) => o.key === k) && (week[k] || []).length ? [{ key: k, name: nameOf(k), n: week[k].length, tmp: true }] : []);
    const mon = mondayOf(dayDate);
    const statusOf = (key) => { const ss = (sessions || []).filter((x) => x.day === key && x.date >= mon && x.date <= dayDate).sort((a, b) => (a.date < b.date ? 1 : -1)); if (!ss.length) return "ainda não fez essa semana"; const d = new Date(ss[0].date + "T12:00:00"); return "feito " + WD[d.getDay()] + " " + d.getDate() + "/" + MO[d.getMonth()]; };
    const firstName = String(student.name || "").split(" ")[0].toUpperCase();
    const totalSets = rows.reduce((n, r) => n + r.sets.length, 0);
    const doneSets = rows.reduce((n, r) => n + r.sets.filter((s) => s.done).length, 0);

    const cta = state === "train" ? { label: inProgress ? "Continuar treino" : list.length ? "Começar treino" : "Começar cardio", onClick: onStart }
        : state === "done" ? { label: "Ver e compartilhar", onClick: onShare }
        : state === "rest" && onCloseRest ? { label: "Fechar o dia · " + recN + " de " + REC.length, onClick: () => { haptic("confirm"); onCloseRest(); } } : null;
    const canSwap = state === "train" && !inProgress && (fichaDays.length > 1 || own.length) && onSwapDay;

    return (
        <div style={{ position: "relative", display: "flex", flexDirection: "column", paddingBottom: cta ? 150 : 110 }}>
            {SPARKS.map(([x, y, sz, op], i) => <span key={i} aria-hidden="true" style={{ position: "absolute", left: x + "%", top: y, width: sz, height: sz, borderRadius: 2, transform: "rotate(45deg)", background: "linear-gradient(135deg,#FFFFFF,#AEB9CB 55%,#6E7889)", opacity: op, boxShadow: "0 0 " + sz * 2 + "px rgba(198,210,228," + op + ")", pointerEvents: "none" }} />)}
            <span style={{ position: "relative", fontSize: 15, color: C.text3 }}>{greetWord}</span>
            <span style={{ position: "relative", marginTop: 2, fontFamily: F.display, fontSize: 30, fontWeight: 900, fontStretch: "125%", lineHeight: 1, overflowWrap: "anywhere" }}>{firstName}</span>
            <div style={{ position: "relative", marginTop: 14, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 13, color: C.text2 }}>
                <span>{weekLine}</span>
                {streak > 0 && <><span style={{ color: C.dim }}>·</span><span>{streak} {streak === 1 ? "dia" : "dias"} de sequência</span></>}
            </div>

            {banners}

            <div style={{ marginTop: 28, padding: "18px 16px", borderRadius: 24, background: C.panel, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                    <span style={{ ...kicker, color: state === "done" ? C.text2 : C.text4 }}>
                        {state === "done" ? weekday + " · TREINO FEITO" : state === "rest" ? weekday + " · DESCANSO" : state === "empty" ? "SUA FICHA" : weekday + " · HOJE É DIA DE"}
                    </span>
                    {state === "done" && <span aria-hidden="true" style={{ color: C.text2, fontWeight: 800 }}>✓</span>}
                </div>
                {(() => {
                    const t = state === "rest" ? "RECUPERAÇÃO" : state === "empty" ? "AINDA SEM FICHA" : title || "TREINO";
                    // palavra longa não pode quebrar no meio: diminui o corpo em vez de quebrar
                    const longest = Math.max(...t.split(/\s+/).map((w) => w.length));
                    const size = longest > 11 ? 24 : longest > 8 ? 28 : 36;
                    return <span style={{ fontFamily: F.display, fontSize: size, fontWeight: 900, fontStretch: "125%", lineHeight: 1, textWrap: "balance" }}>{t}</span>;
                })()}
                {state === "rest" && <span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>Dia de descanso ativo. Marque o que fez.</span>}
                {state === "rest" && recovery && (
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        {REC.map(([key, t, d]) => { const on = !!recovery[key]; return (
                            <button key={key} type="button" aria-pressed={on} onClick={() => { haptic("tick"); onToggleRecovery(key); }}
                                style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 60, padding: 0, border: "none", background: "none", boxShadow: `inset 0 -1px 0 ${C.line}`, color: on ? C.text3 : C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                                <span aria-hidden="true" style={{ flex: "none", width: 28, height: 28, borderRadius: 8, background: on ? C.text : "transparent", boxShadow: on ? "none" : "inset 0 0 0 1.5px #3A404C", color: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900 }}>{on ? <Icon name="check" size={16} stroke={30} color={C.bg} /> : null}</span>
                                <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{t}</span>
                                <span style={{ fontSize: 13, color: C.text3 }}>{d}</span>
                            </button>
                        ); })}
                    </div>
                )}
                {state === "empty" && <span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>Seu professor ainda está montando o seu treino. Assim que ficar pronto, ele aparece aqui.</span>}

                {(state === "train" || state === "done") && rows.length > 0 && (
                    <>
                        <span style={{ fontSize: 15, color: C.text2, ...num }}>{[rows.length + (rows.length === 1 ? " exercício" : " exercícios"), (state === "done" || inProgress ? doneSets + " de " + totalSets : totalSets) + " séries", estimateMinutes(rows, student.targetDuration)].join(" · ")}</span>
                        <button type="button" onClick={() => setListOpen(!listOpen)} aria-expanded={listOpen} style={{ alignSelf: "flex-start", minHeight: 40, marginTop: 4, padding: "0 16px", borderRadius: 999, border: "none", background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontSize: 14, fontWeight: 700, cursor: "pointer" }}>{listOpen ? "Esconder os exercícios" : "Ver os exercícios"}<Caret dir={listOpen ? "up" : "down"} /></button>
                        {listOpen && <div style={{ display: "flex", flexDirection: "column" }}>
                            {rows.map((r, i) => (
                                <div key={r.ex.id} style={{ display: "flex", gap: 12, alignItems: "baseline", padding: "9px 0", ...divider }}>
                                    <span style={{ width: 20, fontSize: 13, color: C.text3, ...num }}>{String(i + 1).padStart(2, "0")}</span>
                                    <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 600, fontStretch: "110%", color: r.allDone ? C.text4 : C.text }}>{r.ex.name}</span>
                                    <span style={{ flex: "none", fontSize: 15, fontWeight: 600, fontStretch: "75%", color: C.text3, ...num }}>{r.workCount}×{r.planReps || "—"}{r.planLoad ? " · " + br(r.planLoad) + " kg" : ""}</span>
                                </div>
                            ))}
                        </div>}
                    </>
                )}
                {state === "train" && list.length === 0 && <span style={{ fontSize: 15, color: C.text2 }}>Hoje é dia de cardio.</span>}
            </div>

            {state !== "empty" && <div aria-hidden="true" style={{ marginTop: 14, height: 1, background: C.line }} />}
            {/* 16/dez: o treino de hoje tem o exercício de uma meta — lembra quanto falta */}
            {goalHint && state !== "empty" && (
                <button type="button" className="cc-tap" onClick={() => { haptic("tick"); goalHint.onOpen(); }}
                    style={{ width: "100%", minHeight: 64, padding: "10px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, display: "flex", alignItems: "center", gap: 14, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                    <span aria-hidden="true" style={{ flex: "none", width: 40, height: 40, borderRadius: "50%", boxShadow: "inset 0 0 0 1px " + C.outline, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>{goalHint.pct}%</span>
                    <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{goalHint.text}</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>{goalHint.sub}</span>
                    </span>
                    <Caret />
                </button>
            )}

            {/* 15/dez: cardio livre com GPS (corrida, caminhada, bike) a qualquer dia, fora da ficha */}
            {onCardio && state !== "empty" && (
                <button type="button" className="cc-tap" onClick={() => { haptic("tick"); onCardio(); }}
                    style={{ width: "100%", minHeight: 64, padding: "10px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, display: "flex", alignItems: "center", gap: 14, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                    <ProfileGlyph name="route" />
                    <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>Cardio</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>Corrida, caminhada ou bike com GPS</span>
                    </span>
                    <Caret />
                </button>
            )}
            {/* v92: treino extra montado pelo próprio aluno */}
            {onBuild && state !== "empty" && !inProgress && (
                <button type="button" className="cc-tap" onClick={() => { haptic("tick"); onBuild(); }}
                    style={{ width: "100%", minHeight: 64, padding: "10px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, display: "flex", alignItems: "center", gap: 14, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                    <ProfileGlyph name="build" />
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{(myItems || []).length ? "Meus treinos" : "Montar meu treino"}</span>
                        <span style={{ fontSize: 13, color: C.text3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(myItems || []).length ? (myItems.length === 1 ? myItems[0].name : myItems.length + " treinos montados por você") : "Um treino seu, pra repetir quando quiser"}</span>
                    </span>
                    <Caret />
                </button>
            )}

            {/* v93: treinar junto com outro aluno do Club (código de 4 letras) */}
            {onTogether && state !== "empty" && (
                <button type="button" className="cc-tap" onClick={() => { haptic("tick"); onTogether(); }}
                    style={{ width: "100%", minHeight: 64, padding: "10px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, display: "flex", alignItems: "center", gap: 14, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                    <ProfileGlyph name="together" />
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>Treinar junto</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>{togetherCount ? togetherCount + (togetherCount === 1 ? " treino junto" : " treinos juntos") + " · treinar de novo" : "Um escolhe o treino, os dois fazem juntos"}</span>
                    </span>
                    <Caret />
                </button>
            )}

            {/* 16/dez: check-in do dia (sono, energia, dor) e os desafios da semana */}
            {onFeel && state !== "empty" && <CheckinCard key={feel && feel.at ? feel.at : "novo"} feel={feel} onSave={onFeel} onTellProf={onTellProf} />}
            {weekly && state !== "empty" && <ChallengesCard ch={weekly.ch} badges={weekly.badges} onOpenBadges={onOpenBadges} />}

            {lastProfMsg && unreadFromProf && (
                <button type="button" onClick={onOpenRecados} style={{ marginTop: 12, width: "100%", padding: "12px 14px", borderRadius: 16, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.line}`, display: "flex", gap: 12, textAlign: "left", cursor: "pointer", color: C.text }}>
                    <span style={{ width: 32, height: 32, flex: "none", borderRadius: "50%", background: C.raised, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>PROF</span>
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{unreadFromProf ? "Recado novo do professor" : "Prof. · último recado"}</span>
                        <span style={{ fontSize: 15, lineHeight: 1.4, color: C.text2, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{lastProfMsg.text}</span>
                    </span>
                </button>
            )}

            {cta && (
                <div style={{ position: "fixed", left: 0, right: 0, bottom: "calc(96px + env(safe-area-inset-bottom, 0px))", zIndex: 40, display: "flex", justifyContent: "center", pointerEvents: "none", paddingLeft: "max(12px, env(safe-area-inset-left, 0px))", paddingRight: "max(12px, env(safe-area-inset-right, 0px))" }}>
                    <div style={{ pointerEvents: "auto", width: "100%", maxWidth: 636, display: "flex", gap: 8 }}>
                    {canSwap && <button type="button" onClick={() => { haptic("tick"); setSwapOpen(true); }} style={{ flex: "none", width: 120, height: 56, borderRadius: 16, border: "none", background: C.bg, boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer" }}>Trocar</button>}
                    <button type="button" onClick={cta.onClick} style={{ flex: 1, minWidth: 0, height: 56, borderRadius: 16, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: "pointer" }}>{cta.label}</button>
                    </div>
                </div>
            )}

            {/* trocar o treino (17/dez, "muito feio"): gaveta por cima das abas (portal), lista limpa com o
                status de cada dia; o escolhido fica marcado e quem falta na semana ganha um ponto */}
            {swapOpen && createPortal(
                <div role="dialog" aria-modal="true" aria-label="Treinar outro dia" style={{ position: "fixed", inset: 0, zIndex: 200, color: C.text, fontFamily: F.body }}>
                    <div onClick={() => setSwapOpen(false)} style={{ position: "absolute", inset: 0, background: "rgba(5,6,10,.78)", animation: "cc-fade .2s ease" }} />
                    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxWidth: 620, margin: "0 auto", boxSizing: "border-box", borderRadius: "24px 24px 0 0", background: C.bg, boxShadow: "0 -1px 0 " + C.line, padding: "10px 20px calc(24px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", maxHeight: "86vh", overflowY: "auto" }}>
                        <span aria-hidden="true" style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, background: C.raised }} />
                        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginTop: 14 }}>
                            <span style={{ fontFamily: F.display, fontSize: 24, fontWeight: 900, fontStretch: "125%", lineHeight: 1 }}>TROCAR TREINO</span>
                            <button type="button" onClick={() => setSwapOpen(false)} style={{ minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Fechar</button>
                        </div>
                        <span style={{ fontSize: 14, color: C.text3, marginBottom: 8 }}>{"Hoje é dia de " + nameOf(todayKey) + ". Escolha outro da sua ficha:"}</span>
                        {fichaDays.map((dd) => {
                            const cur = dd.key === k; const st = dd.key === todayKey && !cur ? "o de hoje" : cur ? "escolhido pra hoje" : statusOf(dd.key);
                            const pending = st.indexOf("ainda") === 0, done = st.indexOf("feito") === 0;
                            return (
                                <button key={dd.key} type="button" onClick={() => { haptic("confirm"); setSwapOpen(false); if (!cur) onSwapDay(dd.key); }}
                                    style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 68, padding: "8px 0", border: "none", borderBottom: "1px solid " + C.line, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body, opacity: done && !cur ? 0.55 : 1 }}>
                                    <span style={{ width: 44, height: 44, flex: "none", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", ...(cur ? { background: C.text, color: C.bg } : { boxShadow: "inset 0 0 0 1px " + C.outline, color: C.text2 }) }}>{dd.short.toUpperCase()}</span>
                                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                                        <span style={{ fontFamily: F.display, fontSize: 17, fontWeight: 900, fontStretch: "110%", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nameOf(dd.key)}</span>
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
                                    <span style={{ fontFamily: F.display, fontSize: 17, fontWeight: 900, fontStretch: "110%", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{o.name}</span>
                                    <span style={{ fontSize: 13, color: C.text3 }}>{cur ? "escolhido pra hoje" : o.tmp ? "treino junto" : "montado por você"}</span>
                                </span>
                                {cur ? <Icon name="check" size={18} color={C.text} /> : <Caret />}
                            </button>); })}
                        {onBuild && <button type="button" onClick={() => { setSwapOpen(false); onBuild(); }} style={{ alignSelf: "flex-start", marginTop: 14, minHeight: 40, padding: "0 16px", borderRadius: 999, border: "none", background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontSize: 14, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8 }}><Icon name="plus" size={14} stroke={26} />{(myItems || []).length ? "Meus treinos" : "Montar meu treino"}</button>}
                        <span style={{ marginTop: 12, fontSize: 13, color: C.text3 }}>O professor fica sabendo da troca.</span>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

export { HojeV3 };
