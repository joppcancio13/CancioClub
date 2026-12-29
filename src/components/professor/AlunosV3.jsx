import React, { useState } from "react";
import { C, DAYS, F, JS2KEY, PILL_V3, KICKER } from "../../styles/tokens";
import { LAB, ACT, H1, H2, NUMF, BODY, chipA2, btnPrimary, btnOutline, btnText, field } from "../../styles/a2";
import { describe } from "../student/WorkoutV3";
import { amountTxt } from "../../utils/gps";

// Início do professor — design v3 (design/v3/README.md, Professor 1 "Alunos" 16b e 2 "Ao vivo";
// decisões em design/v3/DECISOES.md, 2: "na pista" atualiza a cada 30 s com a tela aberta).

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const kicker = KICKER;
const num = { fontVariantNumeric: "tabular-nums" };
const divider = { background: "none", borderBottom: `1px solid ${C.line}` };
const initials = (name) => String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
const br = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
const pillOf = (kind, done) => (done ? (kind === "warmup" ? PILL_V3.warmup : kind === "recon" ? PILL_V3.recon : PILL_V3.working) : PILL_V3.off);
const agoMin = (t, now) => Math.max(0, Math.round((now - t) / 60000));

// o treino de HOJE de um aluno: o dia da ficha que tem série registrada hoje (pode não ser o dia da semana)
export function liveOf(week, sessionsToday, today) {
    for (const d of DAYS) {
        const list = (week && week[d.key]) || [];
        const rows = list.map((ex) => describe(ex, today));
        const done = rows.reduce((n, r) => n + r.sets.filter((s) => s.done).length, 0);
        if (!done) continue;
        const total = rows.reduce((n, r) => n + r.sets.length, 0);
        const ats = rows.flatMap((r) => r.sets.filter((s) => s.done && s.log && typeof s.log.at === "number").map((s) => ({ at: s.log.at, r, s })));
        ats.sort((a, b) => a.at - b.at);
        return { dayKey: d.key, rows, done, total, first: ats[0] || null, last: ats[ats.length - 1] || null, finished: sessionsToday.some((x) => x.day === d.key) };
    }
    return null;
}

function Ring({ pct, label }) {
    const r = 14, c = 2 * Math.PI * r;
    return (
        <span style={{ position: "relative", width: 32, height: 32, flex: "none" }}>
            <svg width="32" height="32" viewBox="0 0 32 32" style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }} aria-hidden="true">
                <circle cx="16" cy="16" r={r} fill="none" stroke={C.raised} strokeWidth="2.5" />
                <circle cx="16" cy="16" r={r} fill="none" stroke={C.text} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
            </svg>
            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{label}</span>
        </span>
    );
}

function AlunosV3({ billing, rows, data, now, search, onSearch, onAdd, onOpen, onAttn, onReav, onBatch, templates = [], liveId, onLive, onMessage, onIgnore }) {
    const [view, setView] = useState("lista"); // Lista | Semana (51a)
    const [sel, setSel] = useState(null); // seleção em lote (49a): null = desligada; senão os ids marcados
    const [batch, setBatch] = useState(null); // gaveta do lote: { kind: "model" | "copy", pick, mode, dayKey }
    const [filter, setFilter] = useState("todos"); // lista única: todos, hoje, atenção
    const [attnAll, setAttnAll] = useState(false);
    const [goneOpen, setGoneOpen] = useState(false);
    const today = (() => { const d = new Date(now); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
    const enriched = rows.map((r) => {
        const sid = r.s.id;
        const sess = ((data.sessions && data.sessions[sid]) || []).filter((x) => x.date === today);
        const live = liveOf((data.workouts && data.workouts[sid]) || {}, sess, today);
        return { ...r, live, onPista: !!live && !live.finished, sessToday: sess[sess.length - 1] || null };
    });

    // ---------- Ao vivo ----------
    const liveRow = liveId && enriched.find((r) => r.s.id === liveId && r.live);
    if (liveRow) {
        const { s, live } = liveRow;
        const dn = String(((data.dayNames && data.dayNames[s.id]) || {})[live.dayKey] || (DAYS.find((d) => d.key === live.dayKey) || {}).full || "Treino").split("·")[0].trim();
        const pct = live.total ? Math.round((live.done / live.total) * 100) : 0;
        return (
            <section style={{ paddingBottom: 40, ...BODY }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button type="button" onClick={() => onLive(null)} aria-label="Voltar" style={{ ...btnText, padding: "0 10px 0 0", color: C.text3 }}>‹ Alunos</button>
                    <span style={{ ...LAB, flex: 1, textAlign: "right", color: liveRow.onPista ? C.text2 : C.text4 }}>{liveRow.onPista ? "Ao vivo" : "Treino de hoje feito"}</span>
                </div>
                <h1 style={{ ...H1, marginTop: 6, overflowWrap: "anywhere" }}>{s.name}</h1>
                <span style={{ display: "block", marginTop: 8, fontSize: 15, fontWeight: 500, color: C.text3, ...num }}>{dn}, {live.done} de {live.total} séries</span>
                <div style={{ marginTop: 12, height: 4, borderRadius: 2, background: C.line, overflow: "hidden" }}><div style={{ width: pct + "%", height: "100%", background: C.text }} /></div>
                {live.last && (
                    <div style={{ marginTop: 18, padding: "2px 0 2px 14px", boxShadow: "inset 2px 0 0 #C6D2E4", display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ ...LAB }}>Última série, {agoMin(live.last.at, now) < 1 ? "agora" : "há " + agoMin(live.last.at, now) + " min"}</span>
                        <span style={{ fontSize: 16, fontWeight: 600, ...num }}>{live.last.r.ex.name}. {live.last.s.label.charAt(0) + live.last.s.label.slice(1).toLowerCase()}, {br(live.last.s.log.load)} kg × {live.last.s.log.reps}</span>
                    </div>
                )}
                <div style={{ marginTop: 14, display: "flex", flexDirection: "column" }}>
                    {live.rows.map((r, i) => (
                        <div key={r.ex.id} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 48, ...divider }}>
                            <span style={{ width: 22, ...NUMF, fontSize: 15, color: r.allDone ? C.text2 : C.text4 }}>{r.allDone ? "✓" : String(i + 1).padStart(2, "0")}</span>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 600, color: r.allDone ? C.text3 : C.text }}>{r.ex.name}</span>
                            <span style={{ display: "flex", gap: 3, flex: "none" }}>{r.sets.map((x) => <span key={x.id} style={{ width: 12, height: 12, borderRadius: 3, ...pillOf(x.kind, x.done) }} />)}</span>
                        </div>
                    ))}
                </div>
                <div style={{ marginTop: 16, display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13, color: C.text3 }}>
                    {[["warmup", "Aquecimento"], ["recon", "Reconhecimento"], ["working", "Válida"]].map(([k, l]) => (
                        <span key={k} style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 2, ...pillOf(k, true) }} />{l}</span>
                    ))}
                </div>
                <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <button type="button" onClick={() => onMessage(s)} style={{ ...btnOutline, padding: 0 }}>Mandar recado</button>
                    <button type="button" onClick={() => onOpen(s)} style={{ ...btnPrimary, padding: 0 }}>Abrir ficha</button>
                </div>
                <span style={{ display: "block", marginTop: 12, fontSize: 13, color: C.text4, textAlign: "center" }}>Atualiza sozinho a cada 30 s.</span>
            </section>
        );
    }

    // ---------- Alunos ----------
    // arrumação (pedido do professor, 16/nov): busca no topo, "Precisa de atenção" com no máx. 3 e
    // uma lista só em ordem alfabética com filtros — sai a divisão "Treinam hoje" / "Outros"
    const d = new Date(now);
    const q = search.trim().toLowerCase();
    const pista = enriched.filter((r) => r.onPista);
    // "Ignorar" (18/nov): some da lista de atenção até o motivo mudar ou passar 7 dias — vale em todos os aparelhos
    const ignored = (data && data.attnIgnored) || {};
    const isIgnored = (r) => { const ig = ignored[r.s.id]; return !!(ig && r.alert && ig.k === r.alert.k && ig.until > now); };
    // quem está treinando agora não é sumido, mesmo sem treino finalizado nos últimos dias
    const attn = enriched.filter((r) => r.alert && !isIgnored(r) && !(r.alert.k === "SUMIDO" && r.live));
    const ACTION = { RECADO: "Responder", SUMIDO: "Chamar", LGPD: "Ver", FADIGA: "Ver", ANAMNESE: "Revisar", "REAVALIAÇÃO": "Ver", REAV: "Ver" };
    const WARN = new Set(["SUMIDO", "LGPD", "FADIGA", "REAV"]);
    const trainsToday = (r) => !!(r.done || r.wait || r.live);
    const FILTERS = [["todos", "Todos", enriched.length], ["hoje", "Treinam hoje", enriched.filter(trainsToday).length], ["atencao", "Atenção", attn.length]];
    const list = enriched.filter((r) => (!q || r.s.name.toLowerCase().includes(q)) && (filter === "todos" || (filter === "hoje" ? trainsToday(r) : !!r.alert)))
        .sort((a, b) => String(a.s.name).localeCompare(String(b.s.name), "pt-BR"));
    // cardio registrado hoje (15/dez): "corrida 5,2 km" — sem as atividades que o aluno apagou
    const cardioToday = (s) => {
        const gone = new Set(Object.entries(s.removedCardio || {}).filter(([, t]) => t > 0).map(([id]) => id));
        const cs = ((data.cardioLog && data.cardioLog[s.id]) || []).filter((c) => c && c.date === today && !gone.has(c.id));
        return cs.length ? cs.map((c) => String(c.activity || "cardio").toLowerCase() + " " + (amountTxt(c, 1) || (c.minutes || 0) + " min")).join(" + ") : null;
    };
    const status = (r) => {
        const ct = cardioToday(r.s);
        if (r.onPista) return { t: "Treinando agora", strong: true };
        if (r.done || (r.live && r.live.finished)) return { t: "Feito hoje" + (r.sessToday && r.sessToday.durationSec ? ", " + Math.round(r.sessToday.durationSec / 60) + " min" : "") + (ct ? " + " + ct : ""), done: true };
        if (ct) return { t: ct.charAt(0).toUpperCase() + ct.slice(1) + " hoje", done: true };
        if (r.alert && !(r.alert.k === "SUMIDO" && r.live)) return { t: r.alert.t, warn: WARN.has(r.alert.k) && r.alert.k !== "SUMIDO" };
        return { t: r.sub || "" };
    };
    const chip = chipA2;
    const avatar = (name) => <span style={{ width: 40, height: 40, flex: "none", borderRadius: "50%", background: C.raised, display: "flex", alignItems: "center", justifyContent: "center", ...NUMF, fontSize: 15, color: C.text2 }}>{initials(name)}</span>;

    return (
        <section style={{ paddingBottom: 20, ...BODY }}>
            <span style={{ ...LAB, ...num }}>{sel ? "Selecionando" : WEEKDAYS[d.getDay()] + ", " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0")}</span>
            <div style={{ marginTop: 6, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
                <h1 style={H1}>{sel ? sel.length + (sel.length === 1 ? " aluno" : " alunos") : "Alunos"}</h1>
                {onBatch && enriched.length > 1 && <button type="button" onClick={() => { setSel(sel ? null : []); setBatch(null); }} style={{ ...btnText, flex: "none" }}>{sel ? "Cancelar" : "Selecionar"}</button>}
            </div>
            <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
                <input type="search" value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Buscar aluno" aria-label="Buscar aluno"
                    style={{ ...field, flex: 1, minWidth: 0 }} />
                <button type="button" onClick={onAdd} aria-label="Novo aluno" style={{ ...btnPrimary, flex: "none", height: 48, borderRadius: 10, padding: "0 16px" }}>Novo</button>
            </div>

            {pista.length > 0 && !q && (
                <>
                    <div style={{ ...LAB, marginTop: 22, color: C.text2 }}>Treinando agora ({pista.length})</div>
                    <div style={{ margin: "8px -20px 0", padding: "0 20px", display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" }}>
                        {pista.map((r) => (
                            <button key={r.s.id} type="button" onClick={() => onLive(r.s.id)} style={{ flex: "none", display: "flex", alignItems: "center", gap: 10, padding: "8px 14px 8px 8px", borderRadius: 14, border: "none", background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}`, color: C.text, cursor: "pointer", ...BODY }}>
                                <Ring pct={r.live.total ? r.live.done / r.live.total : 0} label={initials(r.s.name)} />
                                <span style={{ display: "flex", flexDirection: "column", textAlign: "left" }}>
                                    <span style={{ fontSize: 16, fontWeight: 700 }}>{String(r.s.name).split(" ").slice(0, 2).join(" ")}</span>
                                    <span style={{ fontSize: 13, color: C.text3, ...num }}>{r.live.done} de {r.live.total}{r.live.first ? ", " + agoMin(r.live.first.at, now) + " min" : ""}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </>
            )}

            {/* v98: só aparece quando tem alguém atrasado */}
            {billing && !q && !sel && (
                <button type="button" onClick={billing.onOpen} style={{ width: "100%", minHeight: 52, marginTop: 18, padding: "0 14px", display: "flex", alignItems: "center", gap: 10, borderRadius: 10, border: "none", background: "transparent", boxShadow: "inset 0 0 0 1px " + C.line, color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 15 }}><b>Mensalidades</b>, {billing.line}</span><span aria-hidden="true" style={{ color: C.text3 }}>›</span>
                </button>
            )}
            {attn.length > 0 && !q && (() => {
                // arrumação (21/dez): o que pede ação agora aparece um por um; os sumidos viram uma linha só que abre a lista
                const urgent = attn.filter((r) => r.alert.k !== "SUMIDO");
                const gone = attn.filter((r) => r.alert.k === "SUMIDO").sort((a, b) => (b.alert.days || 0) - (a.alert.days || 0));
                const row = (r, quiet) => (
                    <div key={r.s.id} style={{ display: "flex", flexDirection: "column", borderBottom: `1px solid ${C.line}` }}>
                        <button type="button" onClick={() => onAttn(r)} style={{ display: "flex", alignItems: "center", gap: 14, padding: quiet ? "12px 0" : "14px 0", background: "none", border: "none", color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                            {avatar(r.s.name)}
                            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                                <span style={{ fontSize: 17, fontWeight: 700 }}>{r.s.name}</span>
                                <span style={{ fontSize: 14, fontWeight: 500, color: !quiet && WARN.has(r.alert.k) ? C.accent : C.text3 }}>{r.alert.t}{r.alert.more ? ", e mais " + r.alert.more + (r.alert.more === 1 ? " aviso" : " avisos") : ""}</span>
                            </span>
                            <span style={{ flex: "none", ...ACT, color: C.text }}>{ACTION[r.alert.k] || "Ver"}</span>
                        </button>
                        {quiet && onIgnore && (
                            <button type="button" onClick={() => onIgnore(r.s.id, r.alert.k)} style={{ ...btnText, alignSelf: "flex-start", minHeight: 36, margin: "-10px 0 4px 54px", fontSize: 13, color: C.text4 }}>Ignorar 7 dias</button>
                        )}
                        {/* reavaliação vencida (53a): duas ações na própria linha */}
                        {r.alert.k === "REAV" && onReav && (
                            <div style={{ display: "flex", gap: 8, padding: "0 0 14px 54px" }}>
                                <button type="button" onClick={() => onReav(r.s.id, "done")} style={{ ...btnPrimary, height: 44, borderRadius: 10, padding: "0 14px", fontSize: 14 }}>Feita hoje</button>
                                <button type="button" onClick={() => onReav(r.s.id, "snooze")} style={{ ...btnOutline, height: 44, borderRadius: 10, padding: "0 14px", fontSize: 14 }}>Adiar 1 semana</button>
                            </div>
                        )}
                    </div>
                );
                const first = (r) => String(r.s.name).split(" ")[0];
                const goneNames = gone.slice(0, 3).map(first).join(", ") + (gone.length > 3 ? " e mais " + (gone.length - 3) : "");
                return (
                    <>
                        <div style={{ ...LAB, marginTop: 26, paddingBottom: 6, color: urgent.length ? C.accent : C.text3, borderBottom: `1px solid ${C.line}` }}>{urgent.length ? "Precisa de atenção (" + urgent.length + ")" : "Acompanhar"}</div>
                        <div style={{ display: "flex", flexDirection: "column" }}>
                            {(attnAll ? urgent : urgent.slice(0, 3)).map((r) => row(r, false))}
                        </div>
                        {urgent.length > 3 && <button type="button" onClick={() => setAttnAll(!attnAll)} style={{ ...btnText, marginTop: 4, padding: 0, textAlign: "left" }}>{attnAll ? "Mostrar menos" : "Ver os " + urgent.length}</button>}
                        {gone.length > 0 && (
                            <>
                                <button type="button" aria-expanded={goneOpen} onClick={() => setGoneOpen(!goneOpen)} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", background: "none", border: "none", borderBottom: `1px solid ${C.line}`, color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                                    <span style={{ width: 40, flex: "none", textAlign: "center", ...NUMF, fontSize: 28, lineHeight: 1 }}>{gone.length}</span>
                                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                                        <span style={{ fontSize: 17, fontWeight: 700 }}>Sem treinar há 7 dias ou mais</span>
                                        <span style={{ fontSize: 14, fontWeight: 500, color: C.text3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{goneNames}</span>
                                    </span>
                                    <span style={{ flex: "none", ...ACT, color: C.text }}>{goneOpen ? "Fechar" : "Ver"}</span>
                                </button>
                                {goneOpen && <div style={{ display: "flex", flexDirection: "column", paddingLeft: 8, boxShadow: `inset 2px 0 0 ${C.line}` }}>{gone.map((r) => row(r, true))}</div>}
                            </>
                        )}
                    </>
                );
            })()}

            {/* filtros numa linha só; Lista/Semana na linha de baixo (antes os dois disputavam o mesmo espaço) */}
            <div style={{ margin: "26px -20px 0", padding: "0 20px", display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" }}>
                {FILTERS.map(([k, l, n]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} style={chip(filter === k)}>{l + " (" + n + ")"}</button>)}
            </div>
            <div style={{ marginTop: 16, paddingBottom: 6, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, borderBottom: `1px solid ${C.line}` }}>
                <span style={{ ...LAB, ...num }}>{list.length + (list.length === 1 ? " aluno" : " alunos")}</span>
                {!sel && (
                    <div role="tablist" aria-label="Ver como" style={{ flex: "none", display: "flex", gap: 4 }}>
                        {[["lista", "Lista"], ["semana", "Semana"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} style={{ ...chip(view === k), minHeight: 40, padding: "0 12px", fontSize: 13 }}>{l}</button>)}
                    </div>
                )}
            </div>
            {view === "semana" && !sel && <WeekGrid list={list} data={data} today={today} />}
            <div style={{ display: view === "semana" && !sel ? "none" : "flex", flexDirection: "column", paddingBottom: sel ? 90 : 0 }}>
                {list.map((r) => {
                    const st = status(r);
                    const on = sel && sel.includes(r.s.id);
                    return (
                        <button key={r.s.id} type="button" aria-pressed={sel ? !!on : undefined} onClick={() => (sel ? setSel(on ? sel.filter((x) => x !== r.s.id) : [...sel, r.s.id]) : r.onPista ? onLive(r.s.id) : onOpen(r.s))}
                            style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 64, padding: "10px 0", border: "none", ...divider, color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                            {sel ? <span aria-hidden="true" style={{ width: 28, height: 28, flex: "none", margin: "0 4px", borderRadius: 8, background: on ? C.text : "transparent", boxShadow: on ? "none" : "inset 0 0 0 1.5px #3A404C", color: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900 }}>{on ? "✓" : ""}</span> : avatar(r.s.name)}
                            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                                <span style={{ fontSize: 17, fontWeight: 700 }}>{r.s.name}</span>
                                {st.t && <span style={{ fontSize: 14, fontWeight: 500, color: st.warn ? C.accent : st.strong ? C.text : st.done ? C.text2 : C.text3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{st.t}</span>}
                            </span>
                            <span style={{ flex: "none", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                                <span style={{ ...NUMF, fontSize: 22, lineHeight: 1 }}>{Math.min(r.st.week, 99)}<span style={{ color: C.text4 }}>/{r.planned || "–"}</span></span>
                                <WeekStrip r={r} data={data} today={today} />
                            </span>
                        </button>
                    );
                })}
                {list.length === 0 && <span style={{ padding: "16px 0", fontSize: 13, color: C.text3 }}>{q ? "Nenhum aluno com esse nome." : filter === "hoje" ? "Ninguém treina hoje." : filter === "atencao" ? "Ninguém precisa de atenção agora." : "Nenhum aluno ainda. Toque em Novo pra cadastrar."}</span>}
            </div>
            {sel && sel.length > 0 && !batch && (
                <div style={{ position: "fixed", left: 12, right: 12, bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 95, maxWidth: 636, margin: "0 auto", padding: 8, borderRadius: 16, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}, 0 8px 24px rgba(0,0,0,.5)`, display: "flex", gap: 6 }}>
                    <button type="button" disabled={!templates.length} onClick={() => setBatch({ kind: "model", pick: 0, mode: "novo", dayKey: JS2KEY[new Date(now).getDay()] })} style={{ ...btnPrimary, flex: 1, padding: 0, borderRadius: 12, background: templates.length ? C.text : C.raised, color: templates.length ? C.bg : C.text4 }}>Aplicar modelo</button>
                    <button type="button" onClick={() => setBatch({ kind: "copy", pick: 0 })} style={{ ...btnOutline, flex: 1, padding: 0, borderRadius: 12 }}>Copiar ficha de…</button>
                </div>
            )}
            {batch && sel && <BatchSheet batch={batch} setBatch={setBatch} sel={sel} rows={enriched} templates={templates} data={data}
                onDone={(b) => { onBatch({ ...b, sids: sel }); setBatch(null); setSel(null); }} />}
        </section>
    );
}

// grade da semana (51a): aluno × dia, com feito (prata), treinando (branco com halo), faltou (traço) e ainda vai (contorno)
const WK = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];
// semana de um aluno, dia a dia: feito, treinando, faltou, ainda vai ou sem treino marcado (usado na grade e na barrinha da lista)
function weekOf(r, data, today) {
    const t = new Date(today + "T12:00:00"); const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const dates = WK.map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return iso(d); });
    const sid = r.s.id; const wk = ((data.workouts || {})[sid]) || {}; const cd = ((data.cardio || {})[sid]) || {};
    const sess = ((data.sessions || {})[sid]) || [];
    const states = WK.map((k, i) => {
        const date = dates[i]; const pl = (wk[k] || []).length > 0 || !!cd[k];
        if (sess.some((x) => x.date === date)) return "feito";
        if (date === today && r.onPista) return "treinando";
        if (!pl) return null;
        return date < today ? "faltou" : "vai";
    });
    return { dates, states };
}
// barrinha de 7 dias na linha do aluno (21/dez): a semana inteira num relance, no lugar do "SEMANA"
function WeekStrip({ r, data, today }) {
    const { dates, states } = weekOf(r, data, today);
    // feito: barra cheia prata; treinando: branca; ainda vai: contorno (hoje mais claro); faltou: toco baixo; sem treino: pontinho
    const look = (st, isToday) => st === "feito" ? { height: 16, background: C.text2 } : st === "treinando" ? { height: 16, background: C.text } : st === "vai" ? { height: 16, boxShadow: `inset 0 0 0 1.5px ${isToday ? C.text3 : C.dim}` } : st === "faltou" ? { height: 5, background: C.text4 } : { height: 2, background: C.line2 };
    const label = { feito: "feito", treinando: "treinando", faltou: "faltou", vai: "ainda vai" };
    return (
        <span role="img" aria-label={"Semana: " + states.map((st, i) => "STQQSSD"[i] + " " + (label[st] || "sem treino")).join(", ")} style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 16 }}>
            {states.map((st, i) => <span key={i} style={{ width: 8, borderRadius: 2, ...look(st, dates[i] === today) }} />)}
        </span>
    );
}
function WeekGrid({ list, data, today }) {
    const t = new Date(today + "T12:00:00"); const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    const dates = WK.map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d.toISOString().slice(0, 10); });
    const cell = (st) => {
        const base = { width: 22, height: 22, borderRadius: 6, margin: "0 auto" };
        if (st === "feito") return <span style={{ ...base, display: "block", background: C.text2 }} />;
        if (st === "treinando") return <span style={{ ...base, display: "block", background: C.text, boxShadow: "0 0 0 3px rgba(242,245,250,.18)" }} />;
        if (st === "faltou") return <span style={{ ...base, display: "flex", alignItems: "center", justifyContent: "center", background: "#171B22" }}><span style={{ width: 10, height: 2, borderRadius: 1, background: C.text3 }} /></span>;
        if (st === "vai") return <span style={{ ...base, display: "block", boxShadow: "inset 0 0 0 1.5px #3A404C" }} />;
        return <span style={{ ...base, display: "block" }} />;
    };
    return (
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) repeat(7, 28px) 40px", gap: 4, alignItems: "center", padding: "0 0 6px" }}>
                <span />{WK.map((k, i) => <span key={k} style={{ ...KICKER, fontSize: 11, letterSpacing: "0.04em", textAlign: "center", color: dates[i] === today ? C.text : C.text3 }}>{"STQQSSD"[i]}</span>)}<span />
            </div>
            {list.map((r) => {
                const sid = r.s.id; const wk = ((data.workouts || {})[sid]) || {}; const cd = ((data.cardio || {})[sid]) || {};
                const sess = ((data.sessions || {})[sid]) || [];
                let done = 0, planned = 0;
                const states = WK.map((k, i) => {
                    const date = dates[i]; const pl = (wk[k] || []).length > 0 || !!cd[k];
                    if (pl) planned += 1;
                    if (sess.some((x) => x.date === date)) { done += 1; return "feito"; }
                    if (date === today && r.onPista) return "treinando";
                    if (!pl) return null;
                    return date < today ? "faltou" : "vai";
                });
                return (
                    <div key={sid} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) repeat(7, 28px) 40px", gap: 4, alignItems: "center", minHeight: 48, ...divider }}>
                        <span style={{ fontSize: 16, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.s.name}</span>
                        {states.map((st, i) => <span key={i}>{cell(st)}</span>)}
                        <span style={{ textAlign: "right", ...NUMF, fontSize: 18 }}>{done}<span style={{ color: C.text4 }}>/{planned}</span></span>
                    </div>
                );
            })}
            <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 14, fontSize: 13, color: C.text3 }}>
                {[["feito", "feito"], ["treinando", "treinando"], ["faltou", "faltou"], ["vai", "ainda vai"]].map(([k, l]) => <span key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}>{cell(k)}{l}</span>)}
            </div>
        </div>
    );
}

// gaveta do lote (49a): aplicar um modelo (como novo dia ou substituindo um dia) ou copiar a ficha de outro aluno
function BatchSheet({ batch, setBatch, sel, rows, templates, onDone }) {
    const names = sel.map((id) => { const r = rows.find((x) => x.s.id === id); return r ? String(r.s.name).split(" ")[0] : "?"; });
    const isModel = batch.kind === "model";
    const opts = isModel ? templates.map((t) => ({ id: t.id, t: t.name, s: t.exercises.length + (t.exercises.length === 1 ? " exercício" : " exercícios") }))
        : rows.filter((r) => !sel.includes(r.s.id)).map((r) => ({ id: r.s.id, t: "Ficha de " + r.s.name, s: "sem cargas nem histórico" }));
    const pick = opts[batch.pick] || opts[0];
    const DAYL = { seg: "segunda", ter: "terça", qua: "quarta", qui: "quinta", sex: "sexta", sab: "sábado", dom: "domingo" };
    return (
        <div role="dialog" aria-modal="true" aria-label={isModel ? "Aplicar modelo" : "Copiar ficha"} style={{ position: "fixed", inset: 0, zIndex: 120, color: C.text, ...BODY }}>
            <div onClick={() => setBatch(null)} style={{ position: "absolute", inset: 0, background: "rgba(5,6,10,.72)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxWidth: 620, margin: "0 auto", boxSizing: "border-box", borderRadius: "20px 20px 0 0", background: C.panel, padding: "12px 20px calc(20px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", gap: 8, maxHeight: "86vh", overflowY: "auto" }}>
                <span aria-hidden="true" style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, background: C.raised }} />
                <span style={{ ...H2, marginTop: 8 }}>{(isModel ? "Aplicar em " : "Copiar para ") + names.join(", ")}</span>
                {opts.length === 0 && <span style={{ fontSize: 15, color: C.text3 }}>{isModel ? "Nenhum modelo salvo ainda." : "Nenhum outro aluno pra copiar."}</span>}
                {opts.map((o, i) => { const on = pick && pick.id === o.id; return (
                    <button key={o.id} type="button" onClick={() => setBatch({ ...batch, pick: i })} style={{ minHeight: 56, display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, padding: "8px 14px", borderRadius: 12, border: "none", background: on ? C.raised : C.bg, boxShadow: on ? `inset 0 0 0 1.5px ${C.text}` : `inset 0 0 0 1px ${C.line}`, color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                        <span style={{ fontSize: 16, fontWeight: 700 }}>{o.t}</span><span style={{ fontSize: 14, color: C.text3 }}>{o.s}</span>
                    </button>
                ); })}
                {isModel && (
                    <>
                        <span style={{ ...LAB, marginTop: 6 }}>Entra como</span>
                        <div style={{ display: "flex", gap: 6 }}>
                            {[["novo", "Novo dia"], ["sub", "Substitui " + DAYL[batch.dayKey]]].map(([k, l]) => <button key={k} type="button" aria-pressed={batch.mode === k} onClick={() => setBatch({ ...batch, mode: k })} style={{ ...chipA2(batch.mode === k), flex: 1 }}>{l}</button>)}
                        </div>
                        {batch.mode === "sub" && (
                            <div style={{ display: "flex", gap: 4 }}>
                                {WK.map((k) => <button key={k} type="button" aria-pressed={batch.dayKey === k} onClick={() => setBatch({ ...batch, dayKey: k })} style={{ ...chipA2(batch.dayKey === k), flex: 1, padding: 0, fontSize: 13 }}>{DAYL[k].slice(0, 3)}</button>)}
                            </div>
                        )}
                        <span style={{ fontSize: 13, color: C.text3 }}>{batch.mode === "novo" ? "Entra no primeiro dia vazio da ficha de cada um." : "Os exercícios desse dia saem; o que já foi registrado neles vai pras fases arquivadas."}</span>
                    </>
                )}
                {!isModel && <span style={{ fontSize: 13, color: C.text3 }}>A ficha inteira é trocada pela cópia. A anterior de cada um fica guardada nas fases arquivadas.</span>}
                <button type="button" disabled={!pick} onClick={() => onDone(isModel ? { kind: "model", tplId: pick.id, mode: batch.mode, dayKey: batch.dayKey } : { kind: "copy", fromSid: pick.id })}
                    style={{ ...btnPrimary, marginTop: 6, height: 56, background: pick ? C.text : C.raised, color: pick ? C.bg : C.text4 }}>{(isModel ? "Aplicar em " : "Copiar para ") + sel.length}</button>
            </div>
        </div>
    );
}

export { AlunosV3 };
