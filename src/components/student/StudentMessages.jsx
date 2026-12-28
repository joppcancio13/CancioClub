import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { C, F } from "../../styles/tokens";
import { PersonAvatar } from "../shared/PersonAvatar";

// Conversa aluno ↔ professor — design v3 (README · Recados: balões, faixa de contexto da série,
// eventos de treino na linha do tempo, respostas rápidas). Usada dos dois lados (`side`).

const QUICK = { aluno: ["Senti dor", "Carga leve demais", "Carga pesada demais", "Faltei"], prof: ["Para e me chama", "Tira 2,5 kg", "Boa, segue assim"] };
const dayLabel = (iso) => { const d = new Date(iso); const t = new Date(); return d.toDateString() === t.toDateString() ? "HOJE" : d.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "").toUpperCase(); };
const time = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
// recado mandado pelo "Recado sobre esta série" vem como "Exercício · Série 1 · 40 kg × 9 — texto"
const splitContext = (text) => { const m = String(text || "").match(/^(.+? · .+?) — ([\s\S]+)$/); return m ? { link: m[1], body: m[2] } : { link: null, body: text }; };
// A2 (21/dez): Archivo estreita, rótulos em maiúsculas, balões com cantos menos redondos, sem "·"
const kicker = { fontFamily: F.display, fontSize: 12, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase" };
const ACT = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase" };
// "Exercício · Série 1 · 40 kg × 9" vira duas linhas: o exercício e o resto separado por vírgula
const linkParts = (link) => { const p = String(link).split(" · "); return { ex: p[0], rest: p.slice(1).join(", ") }; };

// v97: cabeçalho da conversa, preso no topo dos dois lados. Com o teclado aberto o iPhone empurra a página
// pra cima sem avisar o "sticky": o visualViewport diz quanto, e o cabeçalho desce o mesmo tanto.
function ChatHead({ children, style }) {
    const [off, setOff] = useState(0);
    useEffect(() => {
        const vv = window.visualViewport; if (!vv) return;
        const f = () => setOff(vv.scale > 1.05 ? 0 : Math.max(0, Math.round(vv.offsetTop)));
        vv.addEventListener("resize", f); vv.addEventListener("scroll", f);
        return () => { vv.removeEventListener("resize", f); vv.removeEventListener("scroll", f); };
    }, []);
    return <div data-chat-head="" style={{ position: "sticky", top: off, zIndex: 60, display: "flex", alignItems: "center", gap: 10, margin: "0 -20px", padding: "calc(env(safe-area-inset-top, 0px) + 12px) 20px 12px", background: C.bg, boxShadow: "inset 0 -1px 0 " + C.line, ...style }}>{children}</div>;
}

// other: { name, photo } de quem está do outro lado · docked: campo de digitar preso embaixo da tela
// (acima das abas), como em qualquer app de conversa — antes ele descia junto com as mensagens
function StudentMessages({ messages, onSend, side = "aluno", placeholder, emptyText, events = [], quick, pinned, onEditPin, other, docked = true, extra, draft }) {
    const [text, setText] = useState(draft || ""); // draft: texto pronto (lembrete de mensalidade), só vai se enviar
    const dockRef = useRef(null);
    const [dockH, setDockH] = useState(140);
    useLayoutEffect(() => { if (!docked || !dockRef.current || typeof ResizeObserver === "undefined") return; const ro = new ResizeObserver(() => setDockH(dockRef.current ? dockRef.current.offsetHeight : 140)); ro.observe(dockRef.current); return () => ro.disconnect(); }, [docked]);
    // abre na última mensagem e acompanha as novas
    const count = messages.length + events.length;
    useEffect(() => { if (!docked) return; const t = setTimeout(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: count ? "smooth" : "auto" }), 60); return () => clearTimeout(t); }, [count, docked]);
    const send = (t) => { const v = (t ?? text).trim(); if (!v) return; onSend(v); setText(""); };
    const items = [...messages.map((m) => ({ kind: "msg", date: m.date, m })), ...events.map((e) => ({ kind: "event", date: e.date, e }))].sort((a, b) => (a.date < b.date ? -1 : 1));
    let lastDay = null;
    const isMine = (it) => it && it.kind === "msg" && (side === "prof" ? !!it.m.fromProf : !it.m.fromProf);
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontStretch: "87.5%" }}>
            {/* recado fixado (v4): o combinado do professor fica no topo da conversa, dos dois lados */}
            {(pinned || onEditPin) && (
                <button type="button" onClick={onEditPin || undefined} disabled={!onEditPin} style={{ display: "flex", flexDirection: "column", gap: 4, padding: "4px 0 4px 14px", border: "none", background: "none", boxShadow: pinned ? "inset 2px 0 0 #C6D2E4" : `inset 2px 0 0 ${C.outline}`, color: C.text, textAlign: "left", cursor: onEditPin ? "pointer" : "default", fontFamily: F.body }}>
                    <span style={{ ...kicker, color: C.text3 }}>{pinned ? "Combinado fixado pelo professor" : "Fixar um combinado"}</span>
                    <span style={{ fontSize: 16, lineHeight: 1.4, color: pinned ? C.text : C.text3, whiteSpace: "pre-wrap" }}>{pinned || "Ex.: treinos seg, qua e sex. Mandar recado se sentir dor."}</span>
                </button>
            )}
            {items.length === 0 && <div style={{ fontFamily: F.body, fontSize: 14, color: C.text3, textAlign: "center", padding: "18px 0" }}>{emptyText ?? "Conte ao professor como foi: dor, carga, falta."}</div>}
            {items.map((it, idx) => {
                const dl = dayLabel(it.date); const head = dl !== lastDay; lastDay = dl;
                const headEl = head && <div style={{ ...kicker, textAlign: "center", color: C.text4, paddingTop: 6 }}>{dl}</div>;
                if (it.kind === "event") return (
                    <React.Fragment key={"e" + it.e.id}>
                        {headEl}
                        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, color: C.text3 }}>
                            <span aria-hidden="true" style={{ width: 12, height: 12, flex: "none", borderRadius: 3, background: C.text2 }} />
                            <span style={{ flex: 1, minWidth: 0 }}>{it.e.text}</span>
                            {it.e.right && <span>{it.e.right}</span>}
                        </div>
                    </React.Fragment>
                );
                const m = it.m; const mine = side === "prof" ? !!m.fromProf : !m.fromProf; const { link, body } = splitContext(m.text);
                return (
                    <React.Fragment key={m.id}>
                        {headEl}
                        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, justifyContent: mine ? "flex-end" : "flex-start" }}>
                        {!mine && other && (() => { const nx = items[idx + 1]; const lastOfRun = !nx || nx.kind !== "msg" || isMine(nx) || dayLabel(nx.date) !== dl; return lastOfRun ? <PersonAvatar photo={other.photo} name={other.name} size={28} style={{ marginBottom: 20 }} /> : <span style={{ width: 28, flex: "none" }} />; })()}
                        <div style={{ display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start", gap: 4, maxWidth: "84%", minWidth: 0 }}>
                            <div style={{ maxWidth: "100%", borderRadius: mine ? "14px 14px 4px 14px" : "14px 14px 14px 4px", overflow: "hidden", ...(mine ? { background: C.text, color: C.bg } : { background: C.panel, color: C.text, boxShadow: "inset 0 0 0 1px " + C.line }) }}>
                                {link && (() => { const lp = linkParts(link); return <div style={{ padding: "10px 14px 8px", background: mine ? "#DCE4F0" : C.raised, color: mine ? C.bg : C.text, display: "flex", flexDirection: "column", gap: 2 }}><span style={{ ...kicker, fontSize: 13, fontWeight: 900 }}>{lp.ex}</span>{lp.rest && <span style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{lp.rest.charAt(0).toUpperCase() + lp.rest.slice(1)}</span>}</div>; })()}
                                <div style={{ padding: "11px 14px", fontFamily: F.body, fontSize: 16, lineHeight: 1.4, whiteSpace: "pre-wrap" }}>{body}</div>
                            </div>
                            {extra && extra(m)}
                            <span style={{ fontFamily: F.body, fontSize: 12, color: C.text4 }}>{time(m.date) + (mine && side === "aluno" ? (m.read ? ", lido" : ", enviado") : "")}</span>
                        </div>
                        </div>
                    </React.Fragment>
                );
            })}
            {docked && <div aria-hidden="true" style={{ height: dockH + 92 }} />}
            <div ref={dockRef} style={docked ? { position: "fixed", left: 0, right: 0, bottom: "calc(env(safe-area-inset-bottom, 0px) + 80px)", zIndex: 90, padding: "12px 20px 8px", background: C.bg, boxShadow: "inset 0 1px 0 " + C.line } : undefined}>
            <div style={{ maxWidth: 620, margin: "0 auto", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "none", paddingTop: docked ? 0 : 6 }}>
                {(quick || QUICK[side]).map((q) => (
                    <button key={q} type="button" onClick={() => (side === "prof" ? send(q) : setText((t) => (t ? t + " " : "") + q + ". "))}
                        style={{ flex: "none", minHeight: 44, padding: "0 14px", borderRadius: 10, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${q === "Senti dor" ? C.accentLine : C.outline}`, color: q === "Senti dor" ? C.accent : C.text, fontFamily: F.display, fontStretch: "75%", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>{q}</button>
                ))}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} rows={1}
                    placeholder={placeholder ?? "Escreva um recado"} aria-label={placeholder ?? "Escreva um recado"}
                    style={{ flex: 1, boxSizing: "border-box", minHeight: 48, padding: 13, borderRadius: 10, border: "none", outline: "none", resize: "none", background: C.panel, color: C.text, fontFamily: F.body, fontStretch: "87.5%", fontSize: 16, lineHeight: 1.4, maxHeight: 140, fieldSizing: "content", boxShadow: `inset 0 0 0 1px ${C.line}` }} />
                <button type="button" onClick={() => send()} disabled={!text.trim()}
                    style={{ height: 48, flex: "none", padding: "0 16px", borderRadius: 10, border: "none", background: text.trim() ? C.text : C.raised, color: text.trim() ? C.bg : C.text4, cursor: text.trim() ? "pointer" : "default", ...ACT, fontSize: 16 }}>Enviar</button>
            </div>
            </div>
            </div>
        </div>
    );
}

export { StudentMessages, ChatHead, splitContext };
