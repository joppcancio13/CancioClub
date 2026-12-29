import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { C, F, KICKER, COL_LABEL, SILVER } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { Icon, Caret } from "../shared/Icon";
import { RouteSvg } from "./CardioLive";
import { projectRoute, fmtClock, fmtPace, fmtSpeed, rateOf, rateTxt, amountOf } from "../../utils/gps";
import { GROUPS, EFFORTS, groupOf, secOf, amtOf, goesUp, longestLabel, totals, weeklyOf, recordsOf, trendOf, effortsOf } from "../../utils/cardioStats";

// Cardio — etapa 2 (15/dez): a área de cardio do aluno. Esporte no topo (Corrida / Caminhada / Bike),
// semana, mês, ano, km por semana, recordes, evolução do ritmo e a lista das atividades; cada uma
// abre com o percurso, as parciais, Compartilhar e Apagar.
// Etapa 3 (15/dez): a mesma tela serve ao professor (prop `prof`): sem gravar/apagar/compartilhar, e
// cada atividade ganha um comentário rápido que chega pro aluno como recado.

const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dLabel = (iso) => { const [y, m, d] = iso.split("-").map(Number); return WD[new Date(y, m - 1, d).getDay()] + ", " + d + " " + MO[m - 1]; };
const km2 = (v) => (Math.round(v * 100) / 100).toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2).replace(".", ",");
const hours = (sec) => { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? h + "h" + String(m).padStart(2, "0") : m + " min"; };

function Thumb({ route, photo }) {
    if (photo) return <img src={photo} alt="" style={{ flex: "none", width: 56, height: 44, borderRadius: 10, objectFit: "cover" }} />;
    const lines = projectRoute(route, 56, 44, 4);
    return (
        <span style={{ flex: "none", width: 56, height: 44, borderRadius: 10, background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {lines.length ? <svg width="56" height="44" viewBox="0 0 56 44" aria-hidden="true">{lines.map((g, i) => <polyline key={i} points={g.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ")} fill="none" stroke="#AEB9CB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />)}</svg>
                : <Icon name="route" size={20} stroke={16} color={C.text4} />}
        </span>
    );
}

const QUICK = ["Mandou bem!", "Ritmo excelente, continua assim.", "Vai com calma no começo, depois acelera.", "Lembra de hidratar bem."];

function CardioHistory({ list, today, onClose, onNew, onShare, onDelete, prof }) {
    const [draft, setDraft] = useState("");
    const [sent, setSent] = useState(null);
    const present = GROUPS.filter((g) => list.some((e) => groupOf(e).key === g.key));
    const [group, setGroup] = useState(() => (list[0] ? groupOf(list[0]).key : "corrida"));
    const [openId, setOpenId] = useState(null);
    const g = GROUPS.find((x) => x.key === group) || GROUPS[0];
    const mine = useMemo(() => list.filter((e) => groupOf(e).key === g.key), [list, g.key]);
    // v103: escada mede em andares, remo e natação em metros; sem distância nenhuma (corda, vôlei…), em tempo
    const byTime = !mine.some((e) => amtOf(e)), metric = byTime ? "time" : g.metric || "km";
    const show = (v) => (metric === "time" ? hours(v) : metric === "floors" ? String(v) : metric === "m" ? Math.round(v * 1000).toLocaleString("pt-BR") : km2(v));
    const mUnit = { km: "km", m: "m", floors: "andares", time: "" }[metric];
    const tot = totals(mine, today), weeks = weeklyOf(mine, today, byTime ? secOf : amtOf), rec = recordsOf(list, g.key), trend = trendOf(list, g.key);
    const open = openId ? list.find((e) => e.id === openId) : null;

    const btnMain = { height: 56, borderRadius: 16, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: "pointer" };
    const btnSec = { height: 52, borderRadius: 16, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer" };
    const num = (v, size = 30) => <span style={{ fontFamily: F.display, fontSize: size, fontWeight: 900, fontStretch: "75%", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{v}</span>;
    const section = (t) => <span style={{ ...COL_LABEL, marginTop: 8 }}>{t}</span>;
    const rateLine = (e) => { const r = rateOf(e); return r.v === "—" ? null : r.v + " " + r.u; };

    const shell = (title, back, children, footer) => createPortal(
        <div role="dialog" aria-modal="true" aria-label="Cardio" style={{ position: "fixed", inset: 0, zIndex: 99, background: C.bg, color: C.text, fontFamily: F.body, display: "flex", flexDirection: "column", animation: "cc-fade .25s ease" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 16px) 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                {back ? <button type="button" onClick={back} style={{ minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}><Caret dir="left" />Cardio</button> : <span style={KICKER}>{prof ? "CARDIO, " + String(prof.name || "").split(" ")[0].toUpperCase() : "CARDIO"}</span>}
                <button type="button" onClick={onClose} style={{ minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Fechar</button>
            </div>
            <div key={(open && open.id) || "geral"} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "8px 20px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
                {title && <span style={{ fontFamily: F.display, fontSize: 34, fontWeight: 900, fontStretch: "75%", lineHeight: 1 }}>{title}</span>}
                {children}
            </div>
            {footer && <div style={{ padding: "8px 20px calc(env(safe-area-inset-bottom) + 18px)", display: "flex", flexDirection: "column", gap: 8 }}>{footer}</div>}
        </div>, document.body);

    // ---------- uma atividade ----------
    if (open) {
        const og = groupOf(open), sp = Array.isArray(open.splits) ? open.splits : [], best = sp.length ? Math.min(...sp) : null;
        const r = recordsOf(list, og.key), badges = [];
        Object.entries(r.efforts).forEach(([n, x]) => { if (x.id === open.id) badges.push("Melhor " + n + " km"); });
        if (r.longest && r.longest.id === open.id && list.filter((e) => groupOf(e).key === og.key).length > 1) badges.push(longestLabel(og));
        if (r.bestAvg && r.bestAvg.id === open.id && list.filter((e) => groupOf(e).key === og.key).length > 1) badges.push(og.unit === "speed" ? "Maior velocidade média" : "Melhor ritmo médio");
        const rate = rateOf(open), amt = amountOf(open);
        const delBtn = <button type="button" onClick={() => { if (window.confirm((prof ? "Apagar esta atividade do aluno? Ela sai do histórico e dos recordes dele." : "Apagar esta atividade? Ela sai do histórico e dos recordes."))) { haptic("confirm"); onDelete(open.id); setOpenId(null); } }} style={{ minHeight: 44, border: "none", background: "none", color: C.text4, fontFamily: F.body, fontSize: 13, cursor: "pointer" }}>Apagar atividade</button>;
        return shell(String(open.activity || og.label).toUpperCase(), () => setOpenId(null),
            <>
                <span style={{ fontSize: 15, color: C.text3, marginTop: -6 }}>{dLabel(open.date)}{open.mode === "gps" ? ", GPS" : ""}</span>
                {Array.isArray(open.route) && open.route.length > 0 && <div style={{ padding: 12, borderRadius: 16, background: C.panel }}><RouteSvg route={open.route} /></div>}
                {open.photo && <a href={open.photo} target="_blank" rel="noreferrer" style={{ display: "block", borderRadius: 16, overflow: "hidden", background: C.panel }}><img src={open.photo} alt="Foto do painel" style={{ display: "block", width: "100%", maxHeight: 320, objectFit: "contain" }} /></a>}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                    {[amt && [amt.u === "km" ? km2(amt.n) : amt.v, amt.u.toUpperCase()], [fmtClock(secOf(open)), "TEMPO"], amt && rate.v !== "—" && [rate.v, og.unit === "speed" ? "KM/H" : og.unit === "floors" ? "POR MINUTO" : "RITMO " + rate.u.toUpperCase()]].filter(Boolean).map(([v, l]) => <div key={l} style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={COL_LABEL}>{l}</span>{num(v, 34)}</div>)}
                </div>
                {badges.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{badges.map((b) => <span key={b} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 10, backgroundImage: SILVER, color: C.bg, fontSize: 13, fontWeight: 800 }}><Icon name="star" size={12} stroke={10} fill color={C.bg} />{b}</span>)}</div>}
                {sp.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        {section("PARCIAIS")}
                        {sp.map((s, i) => (
                            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "7px 0", boxShadow: `inset 0 -1px 0 ${C.line}`, fontVariantNumeric: "tabular-nums" }}>
                                <span style={{ width: 44, fontSize: 13, color: C.text3 }}>km {i + 1}</span>
                                <div style={{ flex: 1, height: 8, borderRadius: 4, background: C.raised, overflow: "hidden" }}><div style={{ width: Math.max(12, (best / s) * 100) + "%", height: "100%", backgroundImage: SILVER }} /></div>
                                <span style={{ width: 52, textAlign: "right", fontSize: 15, fontWeight: 700, color: s === best ? C.text : C.text2 }}>{og.unit === "speed" ? fmtSpeed(1000, s) : fmtPace(s)}</span>
                            </div>
                        ))}
                    </div>
                )}
                {open.effort && <span style={{ fontSize: 15, color: C.text2 }}>Esforço: {{ leve: "leve", moderado: "moderado", forte: "forte" }[open.effort] || open.effort}</span>}
            </>,
            prof ? (() => {
                const delBtn2 = delBtn;
                const said = prof.comments(open.id);
                const send = (t) => { const x = String(t || "").trim(); if (!x) return; haptic("confirm"); prof.onComment(open, x); setDraft(""); setSent(open.id); };
                return (
                    <>
                        {said.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 96, overflowY: "auto" }}>{said.map((m) => <span key={m.id} style={{ fontSize: 13, color: C.text3, lineHeight: 1.4 }}>Você comentou: “{m.note || m.text}”</span>)}</div>}
                        {sent === open.id && <span style={{ fontSize: 13, color: C.text2 }}>Enviado pros recados do aluno.</span>}
                        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
                            {QUICK.map((q) => <button key={q} type="button" onClick={() => send(q)} style={{ flex: "none", minHeight: 40, padding: "0 12px", borderRadius: 10, border: "none", background: C.panel, color: C.text, fontFamily: F.body, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>{q}</button>)}
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(draft); }} placeholder="Comentar esta atividade" style={{ flex: 1, minWidth: 0, height: 52, borderRadius: 14, border: "none", outline: "none", background: C.panel, color: C.text, fontFamily: F.body, fontSize: 15, padding: "0 14px" }} />
                            <button type="button" disabled={!draft.trim()} onClick={() => send(draft)} style={{ ...btnMain, height: 52, padding: "0 18px", opacity: draft.trim() ? 1 : 0.5 }}>Enviar</button>
                        </div>
                        {delBtn2}
                    </>
                );
            })() : <>
                <button type="button" onClick={() => { haptic("tick"); onShare(open); }} style={btnMain}>Compartilhar</button>
                {delBtn}
            </>);
    }

    // ---------- vazio ----------
    if (!list.length) return shell(prof ? "CARDIO" : "SEU CARDIO", null,
        <span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>{prof ? String(prof.name || "O aluno").split(" ")[0] + " ainda não registrou nenhum cardio. Quando gravar uma corrida, caminhada, bike ou esteira, aparece aqui com distância, ritmo e recordes." : "Ainda não tem nenhuma atividade. Grave uma corrida, caminhada ou pedalada com o GPS, ou registre a esteira, a escada, o remo e outras atividades. Distância, ritmo e recordes aparecem aqui."}</span>,
        prof ? null : <button type="button" onClick={onNew} style={btnMain}>Gravar atividade</button>);

    // ---------- visão geral ----------
    const maxW = Math.max(0.01, ...weeks.map((w) => w.v));
    const recRows = [
        ...(g.efforts ? EFFORTS.filter(([n]) => rec.efforts[n]).map(([n, l]) => ["Melhor " + l, fmtClock(rec.efforts[n].sec), rec.efforts[n]]) : []),
        rec.longest && [longestLabel(g), show(rec.longest.n) + (mUnit === "andares" ? "" : " " + mUnit), rec.longest],
        rec.bestAvg && [g.unit === "speed" ? "Maior velocidade média" : "Melhor ritmo médio", rateTxt(g.unit, rec.bestAvg.pace), rec.bestAvg],
        rec.longestTime && ["Mais tempo", hours(rec.longestTime.sec), rec.longestTime],
    ].filter(Boolean);
    // gráfico de evolução: ritmo (menor é melhor → em cima) ou velocidade (maior em cima)
    const TW = 320, TH = 110;
    const tv = trend.map((p) => p.v), lo = Math.min(...tv), hi = Math.max(...tv), span = hi - lo || 1;
    const ty = (v) => { const f = (v - lo) / span; return 14 + (goesUp(g) ? 1 - f : f) * (TH - 28); };
    const tx = (i) => (trend.length > 1 ? 10 + (i * (TW - 20)) / (trend.length - 1) : TW / 2);
    const fmtT = (v) => rateTxt(g.unit, g.unit === "speed" ? 3600 / v : g.unit === "floors" ? 60 / v : v);

    return shell(prof ? "CARDIO" : "SEU CARDIO", null,
        <>
            {present.length > 1 && (
                <div role="tablist" style={{ display: "flex", gap: 8, flex: "none", overflowX: "auto", scrollbarWidth: "none", margin: "0 -20px", padding: "0 20px" }}>
                    {present.map((x) => { const on = x.key === g.key; return <button key={x.key} type="button" role="tab" aria-selected={on} onClick={() => { haptic("tick"); setGroup(x.key); }} style={{ flex: "none", minHeight: 40, padding: "0 14px", borderRadius: 10, border: "none", background: on ? C.text : C.panel, color: on ? C.bg : C.text, fontFamily: F.body, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{x.label}</button>; })}
                </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                {[["SEMANA", tot.week], ["MÊS", tot.month], ["ANO", tot.year]].map(([l, t]) => (
                    <div key={l} style={{ padding: "12px 12px 10px", borderRadius: 16, background: C.panel, display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                        <span style={COL_LABEL}>{l}</span>
                        <span>{num(show(byTime ? t.sec : t.amt), byTime ? 24 : 30)}{mUnit && <span style={{ fontSize: 13, color: C.text3, display: metric === "floors" ? "block" : "inline", marginTop: metric === "floors" ? 2 : 0 }}> {mUnit}</span>}</span>
                        <span style={{ fontSize: 11, color: C.text3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.count} {t.count === 1 ? "atividade" : "atividades"}{t.sec && !byTime ? ", " + hours(t.sec) : ""}</span>
                    </div>
                ))}
            </div>

            {section({ km: "KM", m: "METROS", floors: "ANDARES", time: "TEMPO" }[metric] + " POR SEMANA")}
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 110 }}>
                {weeks.map((w, i) => { const last = i === weeks.length - 1; const [, m, d] = w.start.split("-").map(Number); return (
                    <div key={w.start} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
                        {(last || w.v === maxW) && w.v > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: last ? C.text : C.text3, fontVariantNumeric: "tabular-nums" }}>{show(w.v)}</span>}
                        <div style={{ width: "100%", height: Math.max(3, (w.v / maxW) * 70), borderRadius: 4, background: w.v ? SILVER : C.raised, opacity: last || !w.v ? 1 : 0.55 }} />
                        <span style={{ fontSize: 10, color: C.text4 }}>{d}/{m}</span>
                    </div>
                ); })}
            </div>

            {recRows.length > 0 && section("RECORDES")}
            {recRows.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column" }}>
                    {recRows.map(([l, v, ref]) => (
                        <button key={l} type="button" onClick={() => setOpenId(ref.id)} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 52, padding: 0, border: "none", background: "none", boxShadow: `inset 0 -1px 0 ${C.line}`, color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                            <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 1 }}><span style={{ fontSize: 15, fontWeight: 600 }}>{l}</span><span style={{ fontSize: 11, color: C.text4 }}>{dLabel(ref.date)}</span></span>
                            {num(v, 22)}
                            <Icon name="caretRight" size={14} color={C.text4} />
                        </button>
                    ))}
                </div>
            )}

            {trend.length >= 3 && section(g.unit === "speed" ? "VELOCIDADE MÉDIA, ÚLTIMAS " + trend.length : "RITMO MÉDIO, ÚLTIMAS " + trend.length)}
            {trend.length >= 3 && (
                <div style={{ padding: "10px 12px", borderRadius: 16, background: C.panel }}>
                    <svg viewBox={`0 0 ${TW} ${TH}`} width="100%" style={{ display: "block", maxHeight: 150 }} aria-label="Evolução">
                        <polyline points={trend.map((p, i) => tx(i).toFixed(1) + "," + ty(p.v).toFixed(1)).join(" ")} fill="none" stroke="#AEB9CB" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                        {trend.map((p, i) => <circle key={p.id} cx={tx(i)} cy={ty(p.v)} r={i === trend.length - 1 ? 4.5 : 3} fill={i === trend.length - 1 ? "#FFFFFF" : "#6E7889"} />)}
                    </svg>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.text3, fontVariantNumeric: "tabular-nums" }}><span>{fmtT(trend[0].v)}</span><span style={{ color: C.text, fontWeight: 700 }}>{fmtT(trend[trend.length - 1].v)}</span></div>
                </div>
            )}

            {section("ATIVIDADES")}
            <div style={{ display: "flex", flexDirection: "column" }}>
                {mine.map((e) => { const rate = rateLine(e), a = amountOf(e); return (
                    <button key={e.id} type="button" onClick={() => setOpenId(e.id)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", border: "none", background: "none", boxShadow: `inset 0 -1px 0 ${C.line}`, color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                        <Thumb route={e.route} photo={e.photo} />
                        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                            <span style={{ fontSize: 15, fontWeight: 700 }}>{e.activity || g.label}{effortsOf(e)[5] && rec.efforts[5] && rec.efforts[5].id === e.id ? " ★" : ""}{prof && prof.comments(e.id).length ? <span style={{ fontSize: 11, fontWeight: 600, color: C.text3 }}>{" , comentado"}</span> : null}</span>
                            <span style={{ fontSize: 13, color: C.text3, fontVariantNumeric: "tabular-nums" }}>{[dLabel(e.date), a ? (a.u === "km" ? km2(a.n) : a.v) + " " + a.u : null, fmtClock(secOf(e)), rate].filter(Boolean).join(", ")}</span>
                        </span>
                        <Icon name="caretRight" size={14} color={C.text4} />
                    </button>
                ); })}
            </div>
        </>,
        prof ? null : <button type="button" onClick={onNew} style={btnMain}>Gravar atividade</button>);
}

export { CardioHistory };
