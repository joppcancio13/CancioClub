import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { C, F } from "../../styles/tokens";
import { haptic } from "../../utils/misc";
import { Avatar } from "./StudentProfile";

// v93 — "Treinar junto": dois (ou mais) alunos do Cancio Club que treinaram lado a lado registram isso.
// v94: quem mostra o código escolhe o treino dos dois (o de hoje, um dos "Meus treinos" ou um montado na
// hora); quem digita recebe uma cópia. Conta no perfil quando cada um TERMINA esse treino.
// Um mostra um código de 4 letras (vale 10 minutos); os outros digitam no celular deles. Quem grava é o
// servidor, nas fichas de todos — aqui só aparece o resultado. Cada um vê do outro o primeiro nome, a
// foto e o nome do treino do dia.

const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dShort = (iso) => { const [y, m, d] = String(iso || "").slice(0, 10).split("-").map(Number); return d ? d + " " + MO[m - 1] + (y !== new Date().getFullYear() ? " " + String(y).slice(2) : "") : ""; };
const TTL = 10 * 60 * 1000;
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
// "treinos juntos" = dias com pelo menos um parceiro (um treino em grupo conta uma vez)
const togetherDays = (list) => [...new Set((list || []).map((e) => e.date))].sort();

const btnMain = { width: "100%", minHeight: 56, borderRadius: 16, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 16, cursor: "pointer" };
const btnSec = { width: "100%", minHeight: 56, borderRadius: 16, border: "none", background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontWeight: 700, fontSize: 16, cursor: "pointer" };
const kicker = { fontSize: 12, fontWeight: 800, letterSpacing: ".14em", color: C.text3 };

function PartnerRow({ person, sub, right }) {
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 64, padding: "8px 0", borderBottom: `1px solid ${C.line}` }}>
            <Avatar src={person && person.photo} name={person && person.name} size={44} />
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 16, fontWeight: 700 }}>{(person && person.name) || "Parceiro"}</span>
                {sub && <span style={{ fontSize: 13, color: C.text3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
            </span>
            {right}
        </div>
    );
}

function TogetherV3({ me, together, people, choices, builtPlan, onBuildPlan, onStart, onStatus, onJoin, onGot, onTrain, onClose }) {
    const [view, setView] = useState("home");
    const [plan, setPlan] = useState(null); // { key, name, n } — o treino que os dois vão fazer
    const lastBuilt = useRef(builtPlan);
    useEffect(() => { if (builtPlan && builtPlan !== lastBuilt.current) { lastBuilt.current = builtPlan; setPlan(builtPlan); setJoined([]); setView("show"); } }, [builtPlan]);
    const [pin, setPin] = useState(null); // { pin, since, localExp }
    const [joined, setJoined] = useState([]); // [{entry, personId, person}] desta vez
    const [typed, setTyped] = useState("");
    const [err, setErr] = useState(null);
    const [busy, setBusy] = useState(false);
    const [now, setNow] = useState(Date.now());
    const inputRef = useRef(null);
    const list = together || [], ppl = people || {};
    const days = togetherDays(list);
    const personOf = (e) => ppl[e.withId] || { name: e.withName, photo: null };

    // mostrar o código: pede ao servidor, conta o tempo e pergunta a cada 3 s quem já entrou
    useEffect(() => {
        if (view !== "show") return;
        let off = false, timer = null;
        const t0 = Date.now(), seen = new Set();
        setErr(null); setPin(null);
        onStart(plan && plan.key).then((r) => {
            if (off) return;
            const p = { pin: r.pin, since: r.exp - TTL, localExp: t0 + TTL };
            setPin(p);
            const poll = () => onStatus(p.since).then((s) => {
                if (off) return;
                const fresh = (s.entries || []).filter((g) => g && g.entry && !seen.has(g.entry.id));
                if (!fresh.length) return;
                fresh.forEach((g) => seen.add(g.entry.id));
                haptic("confirm"); onGot(fresh); setJoined((old) => [...old, ...fresh]);
            }).catch(() => {}).finally(() => { if (!off && Date.now() < p.localExp) timer = setTimeout(poll, 3000); });
            timer = setTimeout(poll, 2500);
        }).catch((e) => { if (!off) setErr(e.message || "Sem conexão. Tente de novo."); });
        return () => { off = true; clearTimeout(timer); };
    }, [view]);
    useEffect(() => { if (view !== "show") return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [view]);
    useEffect(() => { if (view === "enter") setTimeout(() => inputRef.current && inputRef.current.focus(), 80); }, [view]);

    const submit = async () => {
        const p = typed.toUpperCase().replace(/[^A-Z]/g, "");
        if (p.length !== 4) { setErr("O código tem 4 letras."); return; }
        setBusy(true); setErr(null);
        try { const r = await onJoin(p); haptic("confirm"); onGot([r]); setJoined([r]); if (r.plan) setPlan(r.plan); setView("done"); }
        catch (e) { setErr(e.message || "Sem conexão. Tente de novo."); }
        setBusy(false);
    };

    const left = pin ? pin.localExp - now : TTL;
    const shell = (children, footer) => createPortal(
        <div role="dialog" aria-modal="true" aria-label="Treinar junto" style={{ position: "fixed", inset: 0, zIndex: 240, background: C.bg, color: C.text, fontFamily: F.body, display: "flex", flexDirection: "column", animation: "cc-fade .2s ease" }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 14px) 20px 0", display: "flex", alignItems: "center", gap: 10 }}>
                {view !== "home" && view !== "done" ? <button type="button" onClick={() => { setView(view === "show" ? "pick" : "home"); setErr(null); setTyped(""); }} style={{ minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontSize: 15, cursor: "pointer" }}>‹ Voltar</button> : null}{view === "home" || view === "done" ? <span style={kicker}>TREINAR JUNTO</span> : null}
                <span style={{ flex: 1 }} />
                <button type="button" onClick={onClose} style={{ minHeight: 44, border: "none", background: "none", color: C.text3, fontSize: 15, cursor: "pointer" }}>Fechar</button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "8px 20px 24px", display: "flex", flexDirection: "column" }}>{children}</div>
            {footer && <div style={{ padding: "10px 20px calc(env(safe-area-inset-bottom) + 16px)", display: "flex", flexDirection: "column", gap: 8 }}>{footer}</div>}
        </div>,
        document.body
    );

    if (view === "pick") {
        const opt = (k, title, sub, onClick) => (
            <button key={k} type="button" className="cc-tap" onClick={onClick} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, minHeight: 68, padding: "8px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 18, textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
                    <span style={{ fontSize: 13, color: C.text3 }}>{sub}</span>
                </span>
                <span aria-hidden="true" style={{ color: C.text4, fontSize: 20 }}>›</span>
            </button>
        );
        const pick = (pl) => { haptic("tick"); setPlan(pl); setJoined([]); setView("show"); };
        const c = choices || {}, own = c.own || [];
        return shell(
            <>
                <h1 style={{ margin: "6px 0 0", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 30, lineHeight: 1, textTransform: "uppercase" }}>Qual treino vocês vão fazer?</h1>
                <p style={{ margin: "10px 0 0", fontSize: 14, color: C.text3, lineHeight: 1.45 }}>Seu parceiro recebe uma cópia dos exercícios. Cada um registra as próprias cargas.</p>
                <div style={{ marginTop: 14 }}>
                    {c.today && opt("hoje", c.today.name, "Seu treino de hoje, " + c.today.n + (c.today.n === 1 ? " exercício" : " exercícios"), () => pick(c.today))}
                    {own.length > 0 && <span style={{ ...kicker, display: "block", marginTop: 20 }}>MEUS TREINOS</span>}
                    {own.map((o) => opt(o.key, o.name, o.n + (o.n === 1 ? " exercício" : " exercícios"), () => pick({ key: o.key, name: o.name, n: o.n })))}
                </div>
                <button type="button" style={{ ...btnSec, marginTop: 20 }} onClick={() => { haptic("tick"); onBuildPlan && onBuildPlan(); }}>Montar um treino agora</button>
            </>
        );
    }

    if (view === "show") return shell(
        <>
            <p style={{ margin: "8px 0 0", fontSize: 15, color: C.text2, lineHeight: 1.45 }}>Mostre este código pro seu parceiro. Ele abre <b>Treinar junto</b> no app dele e digita.</p>
            {plan && <p style={{ margin: "10px 0 0", fontSize: 14, color: C.text3 }}>{"Vocês vão fazer: "}<b style={{ color: C.text }}>{plan.name}</b></p>}
            <div style={{ margin: "28px 0 6px", display: "flex", justifyContent: "center", gap: 10 }} aria-label={pin ? "Código " + pin.pin.split("").join(" ") : "Gerando código"}>
                {(pin ? pin.pin.split("") : ["·", "·", "·", "·"]).map((ch, i) => (
                    <span key={i} style={{ width: 68, height: 88, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", background: C.panel, boxShadow: `inset 0 0 0 1px ${C.outline}`, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 52, color: pin ? C.text : C.text4 }}>{ch}</span>
                ))}
            </div>
            <p style={{ textAlign: "center", margin: "8px 0 0", fontSize: 13, color: C.text3, fontVariantNumeric: "tabular-nums" }}>{err ? "" : !pin ? "Gerando…" : left > 0 ? "Vale por " + mmss(left) + ", dá pra mais de um parceiro" : "Código vencido"}</p>
            {err && <p role="alert" style={{ textAlign: "center", color: C.text, fontSize: 14 }}>{err}</p>}
            <div style={{ marginTop: 22 }}>
                <span style={kicker}>{joined.length ? "ENTRARAM" : "ESPERANDO O PARCEIRO"}</span>
                {!joined.length && pin && left > 0 && <p style={{ margin: "10px 0 0", fontSize: 14, color: C.text3, display: "flex", alignItems: "center", gap: 8 }}><span style={{ width: 8, height: 8, borderRadius: 99, background: C.text2, display: "inline-block", animation: "cc-glow 1.4s ease-in-out infinite" }} />assim que ele digitar, aparece aqui</p>}
                {joined.map((j) => <PartnerRow key={j.entry.id} person={j.person} sub={plan ? "Entrou, vai fazer " + plan.name : "Entrou"} />)}
            </div>
        </>,
        // v97: dá pra começar a qualquer momento — antes, se o aviso de que o parceiro entrou não chegasse, a tela travava aqui
        <>
            {joined.length ? <button type="button" style={btnMain} onClick={() => setView("done")}>Pronto</button> : null}
            {!joined.length && left <= 0 && pin ? <button type="button" style={btnMain} onClick={() => { setView("home"); setTimeout(() => setView("show"), 0); }}>Gerar outro código</button> : null}
            {!joined.length && plan && onTrain && (pin || err) ? <>
                <button type="button" style={btnSec} onClick={() => onTrain(plan.key)}>Começar o treino</button>
                {pin && left > 0 && <span style={{ textAlign: "center", fontSize: 13, color: C.text3 }}>O código continua valendo se você sair daqui.</span>}
            </> : null}
        </>
    );

    if (view === "enter") return shell(
        <>
            <p style={{ margin: "8px 0 0", fontSize: 15, color: C.text2, lineHeight: 1.45 }}>Digite o código de 4 letras que aparece no celular do seu parceiro.</p>
            <input ref={inputRef} value={typed} maxLength={4} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="Código do parceiro"
                onChange={(e) => { setTyped(e.target.value.toUpperCase().replace(/[^A-Za-z]/g, "").slice(0, 4)); setErr(null); }}
                onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
                style={{ margin: "28px auto 0", width: 300, maxWidth: "100%", boxSizing: "border-box", height: 88, borderRadius: 16, border: "none", background: C.panel, boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, textAlign: "center", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 52, letterSpacing: ".3em", paddingLeft: ".3em", outline: "none", textTransform: "uppercase" }} />
            {err && <p role="alert" style={{ textAlign: "center", color: C.text, fontSize: 14, marginTop: 14 }}>{err}</p>}
        </>,
        <button type="button" disabled={busy || typed.length !== 4} onClick={submit} style={{ ...btnMain, opacity: busy || typed.length !== 4 ? 0.4 : 1 }}>{busy ? "Conferindo…" : "Confirmar"}</button>
    );

    if (view === "done") {
        const ps = joined.map((j) => j.person);
        return shell(
            <>
                <div style={{ display: "flex", justifyContent: "center", marginTop: 34 }}>
                    {[me, ...ps].slice(0, 4).map((p, i) => <span key={i} style={{ marginLeft: i ? -18 : 0, borderRadius: 10, boxShadow: `0 0 0 4px ${C.bg}` }}><Avatar src={p && p.photo} name={p && p.name} size={88} /></span>)}
                </div>
                <span style={{ ...kicker, textAlign: "center", marginTop: 26 }}>TREINO JUNTO</span>
                <span style={{ textAlign: "center", marginTop: 8, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 30, lineHeight: 1.05, textTransform: "uppercase" }}>{"Você + " + ps.map((p) => p.name).join(" + ")}</span>
                {plan && <div style={{ marginTop: 22, padding: "14px 16px", borderRadius: 16, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.outline}` }}>
                    <span style={kicker}>BORA TREINAR</span>
                    <div style={{ marginTop: 6, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 22, textTransform: "uppercase" }}>{plan.name}</div>
                    {plan.n ? <div style={{ marginTop: 2, fontSize: 13, color: C.text3 }}>{plan.n + (plan.n === 1 ? " exercício" : " exercícios")}</div> : null}
                </div>}
                <p style={{ fontSize: 13, color: C.text3, marginTop: 14, lineHeight: 1.45 }}>Conta no perfil quando você terminar este treino, e o card do dia sai com a faixa “treino junto”. O professor fica sabendo.</p>
            </>,
            <>
                {plan && onTrain && <button type="button" style={btnMain} onClick={() => onTrain(plan.key)}>Começar o treino</button>}
                <button type="button" style={btnSec} onClick={onClose}>Fechar</button>
            </>
        );
    }

    // início: o que é, os dois caminhos e o histórico
    const byPerson = {};
    list.forEach((e) => { const k = e.withId; (byPerson[k] = byPerson[k] || { n: 0, last: "" }); byPerson[k].n += 1; if (e.date > byPerson[k].last) byPerson[k].last = e.date; });
    const partners = Object.entries(byPerson).sort((a, b) => b[1].n - a[1].n || (a[1].last < b[1].last ? 1 : -1));
    return shell(
        <>
            <h1 style={{ margin: "6px 0 0", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 34, lineHeight: 1, textTransform: "uppercase" }}>Vai treinar com alguém do Club?</h1>
            <p style={{ margin: "12px 0 0", fontSize: 15, color: C.text2, lineHeight: 1.45 }}>Um escolhe o treino e mostra o código, o outro digita e recebe o mesmo treino. Conta no perfil quando vocês terminarem.</p>
            <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 8 }}>
                <button type="button" style={btnMain} onClick={() => { haptic("tick"); setJoined([]); setView("pick"); }}>Escolher o treino e mostrar o código</button>
                <button type="button" style={btnSec} onClick={() => { haptic("tick"); setTyped(""); setErr(null); setView("enter"); }}>Digitar o código do parceiro</button>
            </div>
            <div style={{ marginTop: 30, display: "grid", gridTemplateColumns: "1fr 1fr", padding: "14px 0", boxShadow: "inset 0 1px 0 " + C.line + ", inset 0 -1px 0 " + C.line }}>
                {[[days.length, days.length === 1 ? "treino junto" : "treinos juntos"], [partners.length, partners.length === 1 ? "parceiro" : "parceiros"]].map(([v, l], i) => (
                    <div key={l} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, boxShadow: i ? "inset 1px 0 0 " + C.line : "none" }}>
                        <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 32, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{v}</span>
                        <span style={{ fontSize: 12, color: C.text3 }}>{l}</span>
                    </div>
                ))}
            </div>
            {partners.length > 0 && <>
                <span style={{ ...kicker, marginTop: 24 }}>PARCEIROS</span>
                {partners.map(([id, x]) => <PartnerRow key={id} person={ppl[id] || { name: (list.find((e) => e.withId === id) || {}).withName }} sub={"último treino junto: " + dShort(x.last)} right={<span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 24, fontVariantNumeric: "tabular-nums" }}>{x.n}</span>} />)}
                <span style={{ ...kicker, marginTop: 24 }}>ÚLTIMOS</span>
                {[...list].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at)).slice(0, 12).map((e) => (
                    <div key={e.id} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "12px 0", borderBottom: `1px solid ${C.line}` }}>
                        <span style={{ width: 54, flex: "none", fontSize: 13, color: C.text3 }}>{dShort(e.date)}</span>
                        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                            <span style={{ fontSize: 15, fontWeight: 700 }}>{"com " + personOf(e).name}</span>
                            <span style={{ fontSize: 13, color: C.text3 }}>{[e.workout && "você: " + e.workout, e.withWorkout && personOf(e).name + ": " + e.withWorkout].filter(Boolean).join(", ") || "treino junto"}</span>
                        </span>
                    </div>
                ))}
            </>}
        </>
    );
}

export { TogetherV3 };
