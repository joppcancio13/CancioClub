import React from "react";
import { C, F, KICKER, SILVER, PROGRESS } from "../../styles/tokens";

// Conquistas (20/nov): antes eram bolinhas com "1º", "5★", "7d" sem dizer o que significavam nem o que
// faltava. Agora são três trilhas — Constância, Força e Clube — com a data em que cada medalha veio e,
// pra próxima de cada linha, uma barra de quanto falta.

const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dShort = (iso) => { if (!iso) return ""; const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return d + " " + MO[m - 1] + (y !== new Date().getFullYear() ? " " + String(y).slice(2) : ""); };
const addMonths = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setMonth(d.getMonth() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const monthsSince = (iso) => { if (!iso) return 0; const a = new Date(String(iso).slice(0, 10) + "T12:00:00"), b = new Date(); let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()); if (b.getDate() < a.getDate()) m -= 1; return Math.max(0, m); };

// as trilhas, já com o que foi ganho, quando, e o próximo passo de cada linha
function achievementTracks({ freqTotal = 0, bestStreak = 0, checkins = [], prDates = [], memberSince, togetherDates = [] }) {
    const days = [...new Set(checkins || [])].sort();
    const prs = [...(prDates || [])].sort();
    const months = monthsSince(memberSince);
    const line = (id, label, value, steps, unit, dateOf) => {
        const medals = steps.map((n) => ({ id: id + n, n, label: n + " " + (n === 1 ? unit[0] : unit[1]), on: value >= n, date: value >= n && dateOf ? dateOf(n) : null }));
        const next = medals.find((m) => !m.on) || null;
        return { id, label, value, unit, medals, next };
    };
    return [
        { id: "constancia", title: "Constância", sub: "Aparecer é o que mais conta", lines: [
            line("treinos", "Treinos", freqTotal, [1, 10, 25, 50, 100], ["treino", "treinos"], (n) => days[n - 1] || null),
            line("seq", "Dias seguidos", bestStreak, [3, 7, 14, 30], ["dia seguido", "dias seguidos"], null),
        ] },
        { id: "forca", title: "Força", sub: "Cada recorde batido entra aqui", lines: [
            line("recordes", "Recordes batidos", prs.length, [1, 5, 10, 25, 50], ["recorde", "recordes"], (n) => prs[n - 1] || null),
        ] },
        { id: "clube", title: "Clube", sub: "Tempo de casa no Cancio Club", lines: [
            line("junto", "Treinos juntos", togetherDates.length, [1, 5, 10, 25], ["treino junto", "treinos juntos"], (n) => togetherDates[n - 1] || null), // v93
            line("meses", "Meses no Club", months, [1, 3, 6, 12, 24], ["mês", "meses"], (n) => (memberSince ? addMonths(memberSince, n) : null)),
        ] },
    ];
}
// todas as medalhas numa lista + a próxima mais perto de sair (pro bloco do Perfil)
function achievementSummary(tracks) {
    const all = tracks.flatMap((t) => t.lines.flatMap((l) => l.medals.map((m) => ({ ...m, line: l }))));
    const won = all.filter((m) => m.on);
    const nexts = tracks.flatMap((t) => t.lines.map((l) => l.next && { ...l.next, line: l, pct: l.value / l.next.n })).filter(Boolean);
    const next = nexts.sort((a, b) => b.pct - a.pct)[0] || null;
    return { all, won, next };
}

function Medal({ m, size = 56 }) {
    return (
        <span aria-hidden="true" style={{ width: size, height: size, flex: "none", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: size * (String(m.n).length > 2 ? 0.32 : 0.4),
            ...(m.on ? { backgroundImage: SILVER, color: C.bg } : { background: "transparent", color: C.text4, boxShadow: `inset 0 0 0 1.5px ${C.line2}` }) }}>{m.n}</span>
    );
}

function AchievementsV3({ tracks }) {
    const { won, all } = achievementSummary(tracks);
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            <div style={{ fontSize: 15, color: C.text3 }}><b style={{ color: C.text }}>{won.length}</b> de {all.length} medalhas</div>
            {tracks.map((t) => (
                <section key={t.id} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontFamily: F.display, fontSize: 20, fontWeight: 900, fontStretch: "110%" }}>{t.title}</span>
                        <span style={{ fontSize: 13, color: C.text3 }}>{t.sub}</span>
                    </div>
                    {t.lines.map((l) => (
                        <div key={l.id} style={{ display: "flex", flexDirection: "column", gap: 12, padding: 14, borderRadius: 16, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}` }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                                <span style={KICKER}>{l.label}</span>
                                <span style={{ fontSize: 13, color: C.text2, fontVariantNumeric: "tabular-nums" }}>{l.next ? l.value + " de " + l.next.n : "Todas ganhas"}</span>
                            </div>
                            {l.next && (
                                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                    <div style={{ height: 6, borderRadius: 3, background: C.raised, overflow: "hidden" }}><div style={{ width: Math.min(100, (l.value / l.next.n) * 100) + "%", height: "100%", backgroundImage: PROGRESS }} /></div>
                                    <span style={{ fontSize: 13, color: C.text3 }}>Próxima: <b style={{ color: C.text }}>{l.next.label}</b>{l.next.n - l.value > 0 ? " · falta" + (l.next.n - l.value === 1 ? " " : "m ") + (l.next.n - l.value) : ""}</span>
                                </div>
                            )}
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: "12px 6px" }}>
                                {l.medals.map((m) => (
                                    <div key={m.id} role="img" aria-label={m.label + (m.on ? ", conquistada" + (m.date ? " em " + dShort(m.date) : "") : ", ainda não")} style={{ minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                                        <Medal m={m} size={48} />
                                        <span style={{ fontSize: 11, lineHeight: 1.2, textAlign: "center", color: m.on ? C.text3 : C.text4 }}>{m.on ? (m.date ? dShort(m.date) : "feito") : "—"}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </section>
            ))}
        </div>
    );
}

export { AchievementsV3, achievementTracks, achievementSummary };
