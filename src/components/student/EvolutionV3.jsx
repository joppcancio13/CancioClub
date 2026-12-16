import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { C, F, KICKER } from "../../styles/tokens";
import { daySummary, sortedHistory } from "../../utils/workout";
import { exerciseCatalog } from "../../data/exerciseCatalog";
import { suggestCatalogMatch } from "../../utils/catalogMatch";
import { Icon } from "../shared/Icon";

// grupo muscular de um exercício: o vínculo do catálogo; sem vínculo, o palpite pelo nome; senão "Outros"
const GROUP_ORDER = ["Peitoral", "Costas", "Ombros", "Bíceps", "Tríceps", "Quadríceps", "Isquiotibiais", "Glúteos", "Adutores", "Panturrilha", "Abdômen", "Outros"];
const groupOf = (ex) => { const c = ex.catalogId && exerciseCatalog[ex.catalogId]; if (c && c.grupo) return c.grupo; const m = suggestCatalogMatch(ex.name, exerciseCatalog); return (m && m.grupo) || (m && m.id && exerciseCatalog[m.id] && exerciseCatalog[m.id].grupo) || "Outros"; };

// Evolução (18/nov, pedido do professor: "muito feia e nada prática"). Antes: a maior carga do dia
// (inclusive aquecimento) numa linha esticada do mínimo ao máximo — 60 → 62,5 kg virava um pico.
// Agora: a série de trabalho mais pesada de cada treino como ponto, a linha do RECORDE (só sobe) por
// cima, eixo com folga e números de verdade; embaixo, os últimos treinos com a diferença pro anterior.

const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dShort = (iso) => { const [, m, d] = String(iso).split("-").map(Number); return d + " " + MO[m - 1]; };
const kg = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10).replace(".", ","));

// por exercício (agrupado pelo nome): um ponto por treino com a série de trabalho mais pesada
function evolutionSeries(week) {
    const g = {};
    Object.values(week || {}).forEach((list) => (Array.isArray(list) ? list : []).forEach((ex) => {
        const k = String(ex.name || "").trim().toLowerCase(); if (!k) return;
        const o = (g[k] = g[k] || { name: ex.name, group: groupOf(ex), byDate: {} });
        sortedHistory(ex.history || []).forEach((h) => {
            const s = daySummary(h); if (!h.date || !(s.load > 0)) return;
            const cur = o.byDate[h.date];
            if (!cur || s.load > cur.load) o.byDate[h.date] = { date: h.date, load: s.load, reps: s.reps, volume: (cur ? cur.volume : 0) + (s.volume || 0) };
            else cur.volume += s.volume || 0;
        });
    }));
    return Object.values(g).map((o) => {
        const pts = Object.values(o.byDate).sort((a, b) => (a.date < b.date ? -1 : 1));
        let best = 0; pts.forEach((p) => { p.pr = p.load > best; best = Math.max(best, p.load); p.best = best; });
        // correção 24/nov: exercício da ficha sem nenhuma carga registrada não tem pts[0] — antes isso
        // quebrava o Perfil inteiro; agora ele só fica fora da lista (o filtro logo abaixo)
        return { name: o.name, group: o.group, pts, last: pts[pts.length - 1], gain: pts.length ? best - pts[0].load : 0 };
    }).filter((x) => x.pts.length).sort((a, b) => (a.last.date < b.last.date ? 1 : a.last.date > b.last.date ? -1 : b.pts.length - a.pts.length));
}

// gráfico (17/dez, "evolução está esquisita"): a carga de cada treino numa linha com área, os recordes
// em destaque e, ao tocar ou arrastar, o valor do dia escolhido. Antes eram "degraus" do recorde e,
// com poucos treinos, o último ponto ficava solto acima da linha.
function Chart({ pts }) {
    const [sel, setSel] = useState(pts.length - 1);
    const W = 340, H = 200, L = 30, R = 12, T = 34, B = 24;
    const loads = pts.map((p) => p.load);
    let lo = Math.min(...loads), hi = Math.max(...loads);
    const span = Math.max(hi - lo, hi * 0.2, 5); const mid = (hi + lo) / 2;
    lo = Math.max(0, Math.floor((mid - span * 0.62) / 5) * 5); hi = Math.ceil((mid + span * 0.62) / 5) * 5;
    const x = (i) => (pts.length === 1 ? (L + W - R) / 2 : L + (i / (pts.length - 1)) * (W - L - R));
    const y = (v) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
    const ticks = [lo, (lo + hi) / 2, hi];
    const line = pts.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(p.load).toFixed(1)).join("");
    const area = line + "L" + x(pts.length - 1).toFixed(1) + "," + (H - B) + "L" + x(0).toFixed(1) + "," + (H - B) + "Z";
    const i0 = Math.max(0, Math.min(pts.length - 1, sel)), p0 = pts[i0];
    const pick = (e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; let best = 0; pts.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; }); setSel(best); };
    const tipX = Math.max(L + 40, Math.min(W - R - 40, x(i0)));
    return (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Gráfico de carga por treino" style={{ display: "block", touchAction: "pan-y", cursor: "crosshair" }}
            onPointerDown={pick} onPointerMove={(e) => { if (e.buttons || e.pointerType !== "mouse") pick(e); }}>
            <defs><linearGradient id="evoArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C6D2E4" stopOpacity=".22" /><stop offset="1" stopColor="#C6D2E4" stopOpacity="0" /></linearGradient></defs>
            {ticks.map((t) => (
                <g key={t}>
                    <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={C.line} strokeWidth="1" />
                    <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill={C.text4} fontFamily="Archivo, system-ui">{kg(Math.round(t * 2) / 2)}</text>
                </g>
            ))}
            {pts.length > 1 && <path d={area} fill="url(#evoArea)" />}
            {pts.length > 1 && <path d={line} fill="none" stroke="#E6ECF5" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
            <line x1={x(i0)} x2={x(i0)} y1={T - 6} y2={H - B} stroke={C.text4} strokeWidth="1" strokeDasharray="3 3" />
            {pts.map((p, i) => <circle key={p.date} cx={x(i)} cy={y(p.load)} r={i === i0 ? 6 : p.pr ? 4 : 2.5} fill={p.pr || i === i0 ? "#F2F5FA" : C.bg} stroke={p.pr || i === i0 ? "#F2F5FA" : C.text3} strokeWidth="1.5" />)}
            <text x={tipX} y={14} textAnchor="middle" fontSize="13" fontWeight="800" fill={C.text} fontFamily="Archivo, system-ui">{kg(p0.load) + " kg" + (p0.reps ? " × " + p0.reps : "")}</text>
            <text x={tipX} y={27} textAnchor="middle" fontSize="10" fill={C.text3} fontFamily="Archivo, system-ui">{dShort(p0.date) + (p0.pr && i0 > 0 ? " · recorde" : "")}</text>
            <text x={L} y={H - 6} fontSize="10" fill={C.text4} fontFamily="Archivo, system-ui">{dShort(pts[0].date)}</text>
            <text x={W - R} y={H - 6} textAnchor="end" fontSize="10" fill={C.text4} fontFamily="Archivo, system-ui">{dShort(pts[pts.length - 1].date)}</text>
        </svg>
    );
}

// lista dos exercícios por grupo muscular, com busca — abre por cima, como uma gaveta
function ExercisePicker({ series, current, onPick, onClose }) {
    const [q, setQ] = useState("");
    const qq = q.trim().toLowerCase();
    const list = series.filter((x) => !qq || x.name.toLowerCase().includes(qq));
    const groups = GROUP_ORDER.map((g) => [g, list.filter((x) => x.group === g).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))]).filter(([, xs]) => xs.length);
    // portal: abre no nível de cima da página, acima das abas (o Perfil forma uma camada mais baixa)
    return createPortal(
        <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 130, background: "rgba(5,6,10,.6)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
            <div role="dialog" aria-label="Escolher exercício" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 560, maxHeight: "82vh", display: "flex", flexDirection: "column", background: C.panel, borderRadius: "24px 24px 0 0", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
                <div style={{ padding: "16px 16px 10px", display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontFamily: F.display, fontSize: 18, fontWeight: 900, fontStretch: "125%" }}>EXERCÍCIOS</span>
                        <button type="button" onClick={onClose} style={{ minHeight: 44, padding: "0 4px", border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Fechar</button>
                    </div>
                    {series.length > 8 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar exercício" aria-label="Buscar exercício" style={{ height: 44, boxSizing: "border-box", padding: "0 12px", borderRadius: 12, border: "none", outline: "none", background: C.bg, boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontFamily: F.body, fontSize: 16 }} />}
                </div>
                <div style={{ overflowY: "auto", padding: "0 16px 16px" }}>
                    {groups.map(([g, xs]) => (
                        <div key={g} style={{ display: "flex", flexDirection: "column", marginTop: 6 }}>
                            <span style={{ ...KICKER, padding: "8px 0 4px" }}>{g}</span>
                            {xs.map((x) => {
                                const on = x.name === current;
                                return (
                                    <button key={x.name} type="button" onClick={() => onPick(x.name)} aria-pressed={on} style={{ minHeight: 52, display: "flex", alignItems: "center", gap: 10, padding: "0 4px", border: "none", background: "none", boxShadow: `inset 0 -1px 0 ${C.line}`, color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                                        <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: on ? 800 : 600 }}>{x.name}</span>
                                        <span style={{ fontSize: 13, color: C.text3, fontVariantNumeric: "tabular-nums" }}>{kg(x.pts.reduce((m, p) => Math.max(m, p.load), 0))} kg{x.gain > 0 ? " · +" + kg(x.gain) : ""}</span>
                                        {on && <Icon name="check" size={16} color={C.text} />}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                    {groups.length === 0 && <div style={{ padding: "16px 0", fontSize: 13, color: C.text3 }}>Nenhum exercício com esse nome.</div>}
                </div>
            </div>
        </div>,
        document.body
    );
}

function EvolutionV3({ week, initial }) {
    const series = useMemo(() => evolutionSeries(week), [week]);
    const [name, setName] = useState(initial || (series[0] ? series[0].name : null));
    const [picking, setPicking] = useState(false);
    const s = series.find((x) => x.name === name) || series[0];
    if (!s) return <div style={{ fontSize: 15, color: C.text3 }}>Registre carga em pelo menos um treino pra ver a evolução.</div>;
    const first = s.pts[0], last = s.last, best = s.pts.reduce((m, p) => (p.load > m.load ? p : m), first);
    const gain = best.load - first.load;
    const recent = s.pts.slice(-6).reverse();
    return (
        <>
            {/* escolher o exercício (20/nov, "ficar rolando os nomes incomodava"): um botão que abre a lista por grupo */}
            <button type="button" onClick={() => setPicking(true)} aria-haspopup="dialog" style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "4px 0 12px", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body }}>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={KICKER}>{s.group}</span>
                    <span style={{ fontSize: 20, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</span>
                </span>
                {series.length > 1 && <span style={{ flex: "none", display: "inline-flex", alignItems: "center", gap: 6, minHeight: 36, padding: "0 12px", borderRadius: 999, boxShadow: `inset 0 0 0 1px ${C.outline}`, fontSize: 13, fontWeight: 700, color: C.text2 }}>{series.length + " exercícios"}<Icon name="caretDown" size={14} /></span>}
            </button>
            {picking && <ExercisePicker series={series} current={s.name} onPick={(n) => { setName(n); setPicking(false); }} onClose={() => setPicking(false)} />}
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={KICKER}>Recorde</span>
                    <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 56, lineHeight: 0.9, fontVariantNumeric: "tabular-nums" }}>{kg(best.load)}<span style={{ fontSize: 22, color: C.text3, fontWeight: 700 }}> kg</span></span>
                    <span style={{ fontSize: 13, color: C.text3 }}>{(best.reps ? "× " + best.reps + " · " : "") + dShort(best.date)}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, paddingBottom: 2 }}>
                    <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 28, color: gain > 0 ? C.text : C.text3, fontVariantNumeric: "tabular-nums" }}>{gain > 0 ? "+" + kg(gain) + " kg" : "="}</span>
                    <span style={{ fontSize: 13, color: C.text3 }}>{gain > 0 ? "desde " + dShort(first.date) : "mantendo desde " + dShort(first.date)}</span>
                </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <Chart pts={s.pts} />
                <span style={{ fontSize: 11, color: C.text3, textAlign: "center" }}>{s.pts.length > 1 ? "Toque ou arraste no gráfico · ponto cheio = recorde" : "Mais um treino e a linha aparece"}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", padding: "14px 0", boxShadow: `inset 0 1px 0 ${C.line}, inset 0 -1px 0 ${C.line}` }}>
                {[[String(s.pts.length), s.pts.length === 1 ? "treino" : "treinos"], [kg(last.load) + " kg", "último · " + dShort(last.date)], [last.volume > 0 ? (last.volume >= 1000 ? kg(Math.round(last.volume / 100) / 10) + " t" : kg(Math.round(last.volume)) + " kg") : "—", "volume no último"]].map(([v, l], i) => (
                    <div key={l} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, textAlign: "center", padding: "0 6px", boxShadow: i ? `inset 1px 0 0 ${C.line}` : "none" }}>
                        <span style={{ fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 22, fontVariantNumeric: "tabular-nums" }}>{v}</span>
                        <span style={{ fontSize: 11, color: C.text3 }}>{l}</span>
                    </div>
                ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ ...KICKER, marginBottom: 4 }}>Últimos treinos</span>
                {recent.map((p) => {
                    const i = s.pts.indexOf(p); const prev = s.pts[i - 1]; const d = prev ? p.load - prev.load : 0;
                    return (
                        <div key={p.date} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 52, boxShadow: `inset 0 -1px 0 ${C.line}` }}>
                            <span style={{ width: 56, flex: "none", fontSize: 13, color: C.text3 }}>{dShort(p.date)}</span>
                            <span style={{ flex: 1, fontSize: 16, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{kg(p.load)} kg{p.reps ? <span style={{ color: C.text3, fontWeight: 500 }}> × {p.reps}</span> : null}</span>
                            {p.pr && i > 0 && <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", color: C.bg, background: C.text, borderRadius: 999, padding: "3px 8px" }}>RECORDE</span>}
                            <span style={{ width: 64, flex: "none", textAlign: "right", fontSize: 13, fontWeight: 700, color: d > 0 ? C.text : C.text4, fontVariantNumeric: "tabular-nums" }}>{prev ? (d > 0 ? "+" : d < 0 ? "−" : "") + (d ? kg(Math.abs(d)) + " kg" : "igual") : ""}</span>
                        </div>
                    );
                })}
            </div>
        </>
    );
}

export { EvolutionV3, evolutionSeries };
