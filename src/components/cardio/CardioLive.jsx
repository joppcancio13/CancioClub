import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { C, F, KICKER, COL_LABEL, SILVER } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { readPanelPhoto } from "../../utils/cardioStats";
import { cardioKcal, fmtKcal } from "../../utils/calories";
import { todayISO } from "../../utils/date";
import { ACTIVITIES, activityOf, newTrack, addPoint, breakSegment, currentPace, packRoute, projectRoute, fmtKm, fmtClock, fmtPace, fmtSpeed, amountOf, rateOf } from "../../utils/gps";

// Cardio com GPS (15/dez) — "bater de frente com o Strava": escolhe a atividade, grava tempo, distância,
// ritmo e parciais por km, mostra o percurso no fim e salva no cardioLog do aluno (com o traçado, pra
// virar card). No iPhone o navegador corta o GPS com a tela apagada, então a tela fica acesa (Wake Lock)
// e existe o modo bolso: tela preta, números bem apagados, toque travado (segura pra destravar).
// Sem GPS (academia e outras): só cronômetro e, no fim, o que a atividade mede (km, andares, metros ou nada).

const KEY = "cancio:cardioLive";
const EFFORTS = [["leve", "Leve"], ["moderado", "Moderado"], ["forte", "Forte"]];
// o que o aluno anota no fim, por atividade (dist, em gps.js)
const DIST = { km: { label: "KM DO PAINEL", ph: "ex: 5,2", hint: "os km" }, floors: { label: "ANDARES", ph: "ex: 45", hint: "os andares" }, m: { label: "METROS", ph: "ex: 2000", hint: "os metros" } };
// v104: "Já fiz" pode ser de um dos últimos 7 dias
const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const lastDays = () => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(todayISO() + "T12:00:00"); d.setDate(d.getDate() - i);
    const p = (n) => String(n).padStart(2, "0");
    return [d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()), i === 0 ? "Hoje" : i === 1 ? "Ontem" : WD[d.getDay()] + ", " + d.getDate() + "/" + (d.getMonth() + 1)];
});
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
const store = (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { } };
const elapsedOf = (t, now) => (t ? t.acc + (t.paused ? 0 : (now - t.start) / 1000) : 0);

function RouteSvg({ route, h = 220 }) {
    const W = 320;
    const lines = projectRoute(route, W, h, 16);
    if (!lines.length) return null;
    const first = lines[0][0], lastSeg = lines[lines.length - 1], last = lastSeg[lastSeg.length - 1];
    return (
        <svg viewBox={`0 0 ${W} ${h}`} width="100%" style={{ display: "block", maxHeight: h }} aria-label="Percurso">
            <defs><linearGradient id="cc-rt" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2={h}><stop offset="0" stopColor="#FFFFFF" /><stop offset=".55" stopColor="#AEB9CB" /><stop offset="1" stopColor="#6E7889" /></linearGradient></defs>
            {lines.map((g, i) => <polyline key={i} points={g.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ")} fill="none" stroke="url(#cc-rt)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />)}
            <circle cx={first[0]} cy={first[1]} r="6" fill={C.bg} stroke="#AEB9CB" strokeWidth="3" />
            <circle cx={last[0]} cy={last[1]} r="6" fill="#FFFFFF" />
        </svg>
    );
}

function CardioLive({ initialType, planned, onClose, onSave, onHistory, kg, pickDay }) {
    const saved = useRef(load()).current;
    const [type, setType] = useState(saved ? saved.type : initialType || "corrida");
    const act = activityOf(type);
    const [phase, setPhase] = useState(saved ? "live" : "pick"); // pick → live → summary
    const [photoBusy, setPhotoBusy] = useState(false);
    const [t, setT] = useState(saved ? saved.t : null);
    const track = useRef(saved ? saved.track : newTrack());
    const [, bump] = useState(0);
    const [now, setNow] = useState(Date.now());
    const [gps, setGps] = useState({ state: "idle", acc: null }); // idle | searching | ok | weak | denied | off
    const [pocket, setPocket] = useState(false);
    const [hold, setHold] = useState(0);
    const [log, setLog] = useState(null);
    const tRef = useRef(t); tRef.current = t;
    const elapsed = elapsedOf(t, now);
    const tr = track.current;

    // relógio
    useEffect(() => { if (phase !== "live" || !t || t.paused) return; const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, [phase, t]);
    // GPS: liga já na escolha (pra achar sinal antes de começar) e segue durante a atividade
    useEffect(() => {
        if (!act.gps || phase === "summary") return;
        if (!navigator.geolocation) { setGps({ state: "off", acc: null }); return; }
        setGps((g) => ({ ...g, state: g.state === "idle" ? "searching" : g.state }));
        const id = navigator.geolocation.watchPosition((pos) => {
            const acc = Math.round(pos.coords.accuracy || 999);
            setGps({ state: acc <= 20 ? "ok" : acc <= 35 ? "weak" : "searching", acc });
            const cur = tRef.current;
            if (phase !== "live" || !cur || cur.paused) return;
            const before = track.current.splits.length;
            addPoint(track.current, pos, elapsedOf(cur, Date.now()), type);
            if (track.current.splits.length > before) haptic("confirm"); // fechou um km
            bump((n) => n + 1);
        }, (err) => setGps({ state: err && err.code === 1 ? "denied" : "searching", acc: null }), { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
        return () => navigator.geolocation.clearWatch(id);
    }, [act.gps, phase, type]);
    // tela acesa durante a gravação (volta a pedir quando o app volta pro primeiro plano)
    useEffect(() => {
        if (phase !== "live" || !("wakeLock" in navigator)) return;
        let lock = null, off = false;
        const ask = async () => { try { if (!off && document.visibilityState === "visible") { lock = await navigator.wakeLock.request("screen"); } } catch (e) { } };
        ask();
        const vis = () => { if (document.visibilityState === "visible") ask(); };
        document.addEventListener("visibilitychange", vis);
        return () => { off = true; document.removeEventListener("visibilitychange", vis); try { lock && lock.release(); } catch (e) { } };
    }, [phase]);
    // guarda o andamento no aparelho: se a página recarregar no meio, volta de onde parou
    const lastStore = useRef(0);
    useEffect(() => { lastStore.current = 0; }, [t]); // pausa/continua grava na hora
    useEffect(() => { if (phase !== "live" || !t) return; if (now - lastStore.current < 4000 && lastStore.current) return; lastStore.current = now; store({ type, t, track: track.current }); }, [phase, t, now, type]);

    const start = () => { haptic("confirm"); track.current = newTrack(); setT({ start: Date.now(), acc: 0, paused: false }); setNow(Date.now()); setPhase("live"); };
    const toggle = () => { haptic("tick"); setT((x) => { if (x.paused) { breakSegment(track.current); return { ...x, paused: false, start: Date.now() }; } return { ...x, paused: true, acc: x.acc + (Date.now() - x.start) / 1000 }; }); };
    const finish = () => {
        haptic("confirm");
        const sec = Math.max(1, Math.round(elapsedOf(t, Date.now())));
        const km = act.gps ? Math.round(tr.dist / 10) / 100 : 0;
        setLog({ sec, min: Math.max(1, Math.round(sec / 60)), km, kmText: km ? String(km).replace(".", ",") : "", effort: (planned && planned.effort) || null, route: act.gps ? packRoute(tr.segs) : [], splits: act.gps ? tr.splits.slice() : [] });
        setT(null); store(null); setPocket(false); setPhase("summary");
    };
    const skipToLog = () => { haptic("tick"); setLog({ pickDay, date: todayISO(), sec: 0, min: Number(planned && planned.target) || 30, km: 0, kmText: "", effort: (planned && planned.effort) || null, route: [], splits: [] }); setPhase("summary"); };
    const discard = () => { if (phase === "live" && !window.confirm("Descartar esta atividade?")) return; store(null); onClose(); };
    // o que foi digitado vira km (metros são guardados em km) ou andares
    const doneOf = (txt) => {
        const v = act.dist === "km" ? parseFloat(String(txt).replace(",", ".")) || 0 : parseInt(txt) || 0;
        if (!v || !act.dist) return {};
        return act.dist === "floors" ? { floors: v } : { km: act.dist === "m" ? v / 1000 : Math.round(v * 100) / 100 };
    };
    const actName = (type === "outro" && log && String(log.name || "").trim()) || act.label;
    const save = (share) => {
        if (!log) return;
        const durationSec = log.sec && !log.minEdited ? log.sec : log.min * 60; // tempo do cronômetro, a não ser que o aluno tenha corrigido os minutos
        const entry = { date: log.date || todayISO(), activity: actName, type, minutes: Math.max(1, Math.round(durationSec / 60)), durationSec, ...doneOf(log.kmText), effort: log.effort || undefined, mode: act.gps && log.route.length ? "gps" : "manual" };
        if (log.route.length) entry.route = log.route;
        if (log.splits.length) entry.splits = log.splits;
        if (log.photo) entry.photo = log.photo; // foto do painel (comprovante)
        haptic("confirm"); onSave(entry, share);
    };

    // modo bolso: segura 1,2 s pra destravar
    const holdRef = useRef(null);
    const holdStart = () => { const t0 = Date.now(); clearInterval(holdRef.current); holdRef.current = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / 1200); setHold(p); if (p >= 1) { clearInterval(holdRef.current); setHold(0); haptic("confirm"); setPocket(false); } }, 40); };
    const holdEnd = () => { clearInterval(holdRef.current); setHold(0); };
    useEffect(() => () => clearInterval(holdRef.current), []);

    const pace = currentPace(tr);
    const avg = tr.dist > 30 && elapsed > 0 ? (elapsed / tr.dist) * 1000 : null;
    const rateLabel = act.unit === "speed" ? "KM/H" : "RITMO /KM";
    const rateNow = act.unit === "speed" ? (pace ? String(Math.round((3600 / pace) * 10) / 10).replace(".", ",") : "—") : fmtPace(pace);
    const rateAvg = act.unit === "speed" ? fmtSpeed(tr.dist, elapsed) : fmtPace(avg);
    const gpsLine = { idle: "", searching: "Procurando sinal de GPS…", ok: "GPS ok" + (gps.acc ? ", ±" + gps.acc + " m" : ""), weak: "Sinal fraco" + (gps.acc ? ", ±" + gps.acc + " m" : ""), denied: "Localização bloqueada. Libere nos Ajustes do celular pra medir a distância.", off: "Este aparelho não tem GPS disponível." }[gps.state];

    const btnMain = { height: 56, borderRadius: 16, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: "pointer" };
    const btnSec = { height: 52, borderRadius: 16, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer" };
    // narrow: três números lado a lado (resumo) — fonte estreita, como no histórico, pra "1:02:15" não invadir a coluna do lado
    const big = (v, l, size = 64, narrow) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <span style={COL_LABEL}>{l}</span>
            <span style={{ fontFamily: F.display, fontSize: narrow ? Math.round(size * (String(v).length >= 7 ? 0.8 : 1)) : size, fontWeight: 900, fontStretch: narrow ? "75%" : "125%", lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "clip", ...(narrow ? { height: size, display: "flex", alignItems: "flex-end" } : {}) }}>{v}</span>
        </div>
    );
    const shell = (children) => createPortal(
        <div role="dialog" aria-modal="true" aria-label="Cardio" style={{ position: "fixed", inset: 0, zIndex: 99, background: C.bg, color: C.text, fontFamily: F.body, display: "flex", flexDirection: "column", animation: "cc-fade .25s ease" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 16px) 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={KICKER}>{phase === "summary" ? "RESUMO" : phase === "live" ? act.label.toUpperCase() + (t && t.paused ? ", PAUSADO" : "") : "CARDIO"}</span>
                {phase !== "live" && <button type="button" onClick={discard} style={{ minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>{phase === "summary" ? "Descartar" : "Fechar"}</button>}
            </div>
            {children}
        </div>, document.body);

    if (phase === "pick") return shell(
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "8px 20px calc(env(safe-area-inset-bottom) + 20px)", display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
                <span style={{ fontFamily: F.display, fontSize: 38, fontWeight: 900, fontStretch: "75%", lineHeight: 1 }}>BORA?</span>
                {onHistory && <button type="button" onClick={onHistory} style={{ minHeight: 40, padding: 0, border: "none", background: "none", color: C.text2, fontFamily: F.body, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Seu cardio ›</button>}
            </div>
            {[["NA RUA, COM GPS", ACTIVITIES.filter((a) => a.gps)], ["NA ACADEMIA", ACTIVITIES.filter((a) => a.gym)], ["OUTRAS", ACTIVITIES.filter((a) => !a.gps && !a.gym)]].map(([label, list]) => (
                <div key={label} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <span style={COL_LABEL}>{label}</span>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                        {list.map((a) => { const on = a.key === type; return (
                            <button key={a.key} type="button" aria-pressed={on} onClick={() => { haptic("tick"); setType(a.key); }}
                                style={{ minHeight: 56, padding: "8px 6px", borderRadius: 14, border: "none", backgroundImage: on ? SILVER : "none", background: on ? undefined : C.panel, color: on ? C.bg : C.text, fontFamily: F.body, fontWeight: 700, fontSize: 14, lineHeight: 1.2, cursor: "pointer" }}>{a.label}</button>
                        ); })}
                    </div>
                </div>
            ))}
            {planned && planned.note && <div style={{ fontSize: 15, lineHeight: 1.45, color: C.text2 }}>{"“" + planned.note + "”"}</div>}
            <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
                {act.gps ? <span style={{ fontSize: 13, lineHeight: 1.45, color: gps.state === "denied" ? C.accent : C.text3 }}>{gpsLine || "Procurando sinal de GPS…"}{gps.state !== "denied" && gps.state !== "off" ? (gps.state === "searching" ? " " : ". ") + "No iPhone, deixe a tela ligada: use o modo bolso durante a atividade." : ""}</span>
                    : <span style={{ fontSize: 13, lineHeight: 1.45, color: C.text3 }}>{act.dist ? "O app marca o tempo e, no fim, você coloca " + DIST[act.dist].hint + (act.gym ? " do painel do aparelho." : ".") : "O app marca o tempo. No fim, você diz como foi."}</span>}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}>
                    <button type="button" onClick={skipToLog} style={btnSec}>Já fiz</button>
                    <button type="button" onClick={start} style={btnMain}>Começar</button>
                </div>
            </div>
        </div>
    );

    if (phase === "live") return (
        <>
            {shell(
                <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "8px 20px calc(env(safe-area-inset-bottom) + 20px)", gap: 22 }}>
                    {big(fmtClock(elapsed), "TEMPO", 76)}
                    {act.gps && big(fmtKm(tr.dist), "DISTÂNCIA, KM", 76)}
                    {act.gps && (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                            {big(rateNow, rateLabel + ", AGORA", 40)}
                            {big(rateAvg, act.unit === "speed" ? "KM/H, MÉDIA" : "RITMO MÉDIO", 40)}
                        </div>
                    )}
                    {act.gps && tr.splits.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: 13, color: C.text3, fontVariantNumeric: "tabular-nums" }}>
                            {tr.splits.slice(-4).map((s, i, arr) => <span key={i}>km {tr.splits.length - arr.length + i + 1}, {fmtPace(s)}</span>)}
                        </div>
                    )}
                    {act.gps && <span style={{ fontSize: 13, color: gps.state === "ok" ? C.text4 : C.text3 }}>{gpsLine}</span>}
                    <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
                        <button type="button" onClick={() => { haptic("tick"); setPocket(true); }} style={btnSec}>Modo bolso</button>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                            <button type="button" onClick={toggle} style={btnSec}>{t && t.paused ? "Continuar" : "Pausar"}</button>
                            <button type="button" onClick={finish} style={btnMain}>Terminar</button>
                        </div>
                        {t && t.paused && <button type="button" onClick={discard} style={{ minHeight: 40, border: "none", background: "none", color: C.text4, fontFamily: F.body, fontSize: 13, cursor: "pointer" }}>Descartar atividade</button>}
                    </div>
                </div>
            )}
            {pocket && createPortal(
                <div onPointerDown={holdStart} onPointerUp={holdEnd} onPointerLeave={holdEnd} onPointerCancel={holdEnd} onContextMenu={(e) => e.preventDefault()}
                    style={{ position: "fixed", inset: 0, zIndex: 101, background: "#000", color: "#2E333D", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}>
                    <span style={{ fontFamily: F.display, fontSize: 72, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums" }}>{fmtClock(elapsed)}</span>
                    {act.gps && <span style={{ fontFamily: F.display, fontSize: 56, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums" }}>{fmtKm(tr.dist)} km</span>}
                    <div style={{ position: "absolute", bottom: "calc(env(safe-area-inset-bottom) + 40px)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 160, height: 4, borderRadius: 2, background: "#14171D", overflow: "hidden" }}><div style={{ width: hold * 100 + "%", height: "100%", background: "#3A404C" }} /></div>
                        <span style={{ fontFamily: F.body, fontSize: 13 }}>Segure a tela para destravar</span>
                    </div>
                </div>, document.body)}
        </>
    );

    // resumo
    const secNow = log.sec && !log.minEdited ? log.sec : log.min * 60;
    const now1 = { type, activity: act.label, ...doneOf(log.kmText), durationSec: secNow, effort: log.effort };
    const amt = amountOf(now1), sumRate = rateOf(now1), d = DIST[act.dist];
    const photoName = act.gps || act.gym && type !== "corda" ? "Foto do painel" : "Foto";
    const best = log.splits.length ? Math.min(...log.splits) : null;
    const kcalTxt = fmtKcal(cardioKcal(now1, kg));
    return shell(
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "8px 20px calc(env(safe-area-inset-bottom) + 20px)", display: "flex", flexDirection: "column", gap: 18 }}>
            <span style={{ fontFamily: F.display, fontSize: 34, fontWeight: 900, fontStretch: "75%", lineHeight: 1 }}>{actName.toUpperCase()}</span>
            {type === "outro" && (
                <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span style={COL_LABEL}>QUAL ATIVIDADE</span>
                    <input value={log.name || ""} maxLength={24} placeholder="ex: Patins" onChange={(e) => { const v = e.target.value; setLog((l) => ({ ...l, name: v })); }}
                        style={{ height: 52, borderRadius: 12, border: "none", background: C.panel, color: C.text, fontFamily: F.body, fontSize: 17, fontWeight: 700, padding: "0 14px", outline: "none", boxSizing: "border-box", width: "100%" }} />
                </label>
            )}
            {log.pickDay && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <span style={COL_LABEL}>QUANDO FOI</span>
                    <div style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", margin: "0 -20px", padding: "0 20px" }}>
                        {lastDays().map(([d, l]) => { const on = d === log.date; return <button key={d} type="button" aria-pressed={on} onClick={() => { haptic("tick"); setLog((x) => ({ ...x, date: d })); }} style={{ flex: "none", height: 44, padding: "0 14px", borderRadius: 10, border: "none", background: on ? C.text : C.panel, color: on ? C.bg : C.text, fontFamily: F.body, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{l}</button>; })}
                    </div>
                </div>
            )}
            {log.route.length > 0 && <div style={{ padding: 12, borderRadius: 16, background: C.panel }}><RouteSvg route={log.route} /></div>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                {d && big(amt ? amt.v : "—", act.dist === "km" ? "KM" : d.label, 40, true)}
                {big(fmtClock(secNow), "TEMPO", 40, true)}
                {d && big(sumRate.v, act.unit === "speed" ? "KM/H" : act.unit === "floors" ? "POR MINUTO" : "RITMO " + sumRate.u.toUpperCase(), 40, true)}
            </div>
            {kcalTxt && <span style={{ marginTop: -6, fontSize: 13, color: C.text3 }}><span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{kcalTxt}</span>{" gastas, estimativa"}</span>}
            {/* sem GPS (ou GPS que não pegou): o aluno ajusta tempo e coloca o que o painel mostra */}
            {(!act.gps || !log.route.length) && (
                <div style={{ display: "grid", gridTemplateColumns: d ? "1fr 1fr" : "1fr", gap: 8 }}>
                    {d && <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <span style={COL_LABEL}>{d.label}</span>
                        <input inputMode={act.dist === "km" ? "decimal" : "numeric"} placeholder={d.ph} value={log.kmText} onChange={(e) => { const v = act.dist === "km" ? e.target.value.replace(/[^0-9.,]/g, "").slice(0, 6) : e.target.value.replace(/\D/g, "").slice(0, act.dist === "m" ? 5 : 4); setLog((l) => ({ ...l, kmText: v })); }}
                            style={{ height: 52, borderRadius: 12, border: "none", background: C.panel, color: C.text, fontFamily: F.display, fontSize: 22, fontWeight: 800, padding: "0 14px", outline: "none", boxSizing: "border-box", width: "100%" }} />
                    </label>}
                    <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <span style={COL_LABEL}>MINUTOS</span>
                        <input inputMode="numeric" value={String(log.min)} onChange={(e) => { const v = parseInt(e.target.value.replace(/\D/g, "").slice(0, 3)) || 0; setLog((l) => ({ ...l, min: v, minEdited: true })); }}
                            style={{ height: 52, borderRadius: 12, border: "none", background: C.panel, color: C.text, fontFamily: F.display, fontSize: 22, fontWeight: 800, padding: "0 14px", outline: "none", boxSizing: "border-box", width: "100%" }} />
                    </label>
                </div>
            )}
            {/* foto do painel (16/dez): comprovante opcional do registro manual — nada é lido dela */}
            {(!act.gps || !log.route.length) && (log.photo ? (
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 10, borderRadius: 16, background: C.panel }}>
                    <img src={log.photo} alt="Foto do painel" style={{ width: 64, height: 64, flex: "none", borderRadius: 10, objectFit: "cover" }} />
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{photoName}</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>Vai junto com a atividade</span>
                    </span>
                    <button type="button" onClick={() => setLog((l) => ({ ...l, photo: null }))} style={{ minHeight: 44, padding: "0 12px", border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 13, cursor: "pointer" }}>Tirar</button>
                </div>
            ) : (
                <label style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 56, padding: "0 14px", borderRadius: 16, boxShadow: "inset 0 0 0 1px " + C.line, cursor: "pointer" }}>
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{photoBusy ? "Carregando foto…" : photoName}</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>Opcional, comprova o treino e entra no card</span>
                    </span>
                    <span aria-hidden="true" style={{ fontSize: 22, color: C.text3 }}>+</span>
                    <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; setPhotoBusy(true); readPanelPhoto(f).then((ph) => { haptic("tick"); setLog((l) => ({ ...l, photo: ph })); }).catch(() => window.alert("Não consegui abrir essa foto. Tenta outra.")).finally(() => setPhotoBusy(false)); }} />
                </label>
            ))}
            {log.splits.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ ...COL_LABEL, marginBottom: 6 }}>PARCIAIS</span>
                    {log.splits.map((s, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "7px 0", boxShadow: `inset 0 -1px 0 ${C.line}`, fontVariantNumeric: "tabular-nums" }}>
                            <span style={{ width: 44, fontSize: 13, color: C.text3 }}>km {i + 1}</span>
                            <div style={{ flex: 1, height: 8, borderRadius: 4, background: C.raised, overflow: "hidden" }}><div style={{ width: Math.max(12, (best / s) * 100) + "%", height: "100%", backgroundImage: SILVER }} /></div>
                            <span style={{ width: 52, textAlign: "right", fontSize: 15, fontWeight: 700, color: s === best ? C.text : C.text2 }}>{act.unit === "speed" ? fmtSpeed(1000, s) : fmtPace(s)}</span>
                        </div>
                    ))}
                </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={COL_LABEL}>COMO FOI</span>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                    {EFFORTS.map(([k, l]) => { const on = log.effort === k; return <button key={k} type="button" aria-pressed={on} onClick={() => setLog((x) => ({ ...x, effort: on ? null : k }))} style={{ height: 44, borderRadius: 10, border: "none", background: on ? C.text : C.panel, color: on ? C.bg : C.text, fontFamily: F.body, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{l}</button>; })}
                </div>
            </div>
            <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                <button type="button" disabled={log.min < 1} onClick={() => save(true)} style={{ ...btnMain, opacity: log.min < 1 ? 0.5 : 1 }}>Salvar e compartilhar</button>
                <button type="button" disabled={log.min < 1} onClick={() => save(false)} style={btnSec}>Só salvar</button>
            </div>
        </div>
    );
}

// tem atividade gravando guardada no aparelho? (pra reabrir a tela sozinho depois de recarregar)
const hasLiveCardio = () => !!load();

export { CardioLive, RouteSvg, hasLiveCardio };
