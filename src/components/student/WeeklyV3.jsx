import React, { useState } from "react";
import { C, F, KICKER, COL_LABEL } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { FEEL, FEEL_KEYS, feelDone, feelText, weekLabel } from "../../utils/weekly";

// Hoje (16/dez): check-in rápido do dia (sono, energia, dor — 3 toques) e os 3 desafios da semana.
// Perfil: os selos das semanas completas. O cálculo mora em utils/weekly.js.

const chip = (on) => ({ flex: 1, minHeight: 44, padding: "0 8px", borderRadius: 12, border: "none", cursor: "pointer", fontFamily: F.body, fontSize: 14, ...(on ? { background: C.text, color: C.bg, fontWeight: 700 } : { background: C.bg, color: C.text2, boxShadow: `inset 0 0 0 1px ${C.line}` }) });

function CheckinCard({ feel, onSave, onTellProf }) {
    const [edit, setEdit] = useState(false);
    const [draft, setDraft] = useState(feel || {});
    const done = feelDone(feel);
    if (done && !edit) return (
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 12, minHeight: 52, padding: "8px 14px", borderRadius: 20, boxShadow: "inset 0 0 0 1px " + C.line }}>
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={COL_LABEL}>CHECK-IN DE HOJE</span>
                <span style={{ fontSize: 14, color: C.text2 }}>{feelText(feel)}</span>
            </span>
            {feel.dor === 2 && onTellProf && <button type="button" onClick={onTellProf} style={{ flex: "none", minHeight: 44, padding: "0 12px", borderRadius: 12, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Avisar o prof</button>}
            <button type="button" onClick={() => { setDraft(feel); setEdit(true); }} style={{ flex: "none", minHeight: 44, padding: "0 6px", border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 13, cursor: "pointer" }}>Editar</button>
        </div>
    );
    const pick = (k, v) => {
        haptic("tick");
        const next = { ...draft, [k]: v };
        setDraft(next);
        if (feelDone(next)) { onSave({ ...next, at: new Date().toISOString() }); setEdit(false); }
    };
    return (
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10, padding: "14px 14px 16px", borderRadius: 20, background: C.panel }}>
            <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>Como você está hoje?</span>
                <span style={{ fontSize: 13, color: C.text3 }}>3 toques · o professor acompanha</span>
            </span>
            {FEEL_KEYS.map((k) => (
                <div key={k} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ ...COL_LABEL, width: 64, flex: "none" }}>{FEEL[k].label.toUpperCase()}</span>
                    {FEEL[k].opts.map((o, i) => <button key={o} type="button" aria-pressed={draft[k] === i} onClick={() => pick(k, i)} style={chip(draft[k] === i)}>{o}</button>)}
                </div>
            ))}
        </div>
    );
}

function Bar({ pct }) {
    return <span aria-hidden="true" style={{ display: "block", height: 6, borderRadius: 3, background: C.raised, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: Math.round(pct * 100) + "%", borderRadius: 3, background: "linear-gradient(90deg,#6E7889,#F2F5FA)", transition: "width .5s ease" }} /></span>;
}

function ChallengesCard({ ch, badges, onOpenBadges }) {
    return (
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 12, padding: "14px 14px 16px", borderRadius: 20, boxShadow: "inset 0 0 0 1px " + C.line }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
                <span style={KICKER}>{ch.done ? "★ SEMANA COMPLETA" : "DESAFIOS DA SEMANA"}</span>
                <span style={{ fontSize: 13, color: C.text3 }}>{ch.count + "/3 · " + weekLabel(ch.week)}</span>
            </div>
            {ch.list.map((c) => (
                <div key={c.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14 }}>
                        <span style={{ color: c.done ? C.text : C.text2, fontWeight: c.done ? 700 : 400 }}>{(c.done ? "★ " : "") + c.title}</span>
                        <span style={{ color: C.text3, fontVariantNumeric: "tabular-nums" }}>{Math.min(c.cur, c.target) + "/" + c.target + (c.unit ? " " + c.unit : "")}</span>
                    </div>
                    <Bar pct={c.pct} />
                </div>
            ))}
            {React.createElement(onOpenBadges ? "button" : "span", { type: onOpenBadges ? "button" : undefined, onClick: onOpenBadges || undefined, style: { alignSelf: "flex-start", minHeight: onOpenBadges ? 44 : 0, display: "flex", alignItems: "center", padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 13, cursor: onOpenBadges ? "pointer" : "default" } },
                ch.done ? "Selo da semana garantido" + (onOpenBadges ? " · ver seus selos ›" : "") : "Bata os 3 e ganhe o selo da semana" + (badges.length && onOpenBadges ? " · " + badges.length + (badges.length === 1 ? " selo" : " selos") + " ›" : ""))}
        </div>
    );
}

// selo: a bola prateada com o período da semana
function Badge({ b }) {
    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <span aria-hidden="true" style={{ width: 72, height: 72, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%,#FFFFFF,#AEB9CB 45%,#4E5666)", boxShadow: "inset 0 -3px 8px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", color: "#11141A", fontFamily: F.display, fontWeight: 900, fontSize: 24 }}>★</span>
            <span style={{ fontSize: 12, color: C.text2, textAlign: "center" }}>{weekLabel(b.week)}</span>
        </div>
    );
}
function BadgesView({ badges, ch }) {
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <span style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>Toda semana tem 3 desafios: treinar, fazer cardio e o check-in do dia. Bateu os 3, ganhou o selo da semana.</span>
            {ch && <ChallengesCard ch={ch} badges={badges} />}
            <span style={KICKER}>{badges.length ? badges.length + (badges.length === 1 ? " SELO" : " SELOS") : "NENHUM SELO AINDA"}</span>
            {badges.length > 0 ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(88px, 1fr))", gap: 16 }}>{badges.map((b) => <Badge key={b.week} b={b} />)}</div>
            ) : <span style={{ fontSize: 14, color: C.text3 }}>O primeiro sai quando você fechar uma semana com os 3 desafios.</span>}
        </div>
    );
}

export { CheckinCard, ChallengesCard, BadgesView };
