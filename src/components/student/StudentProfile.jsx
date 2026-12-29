import React, { useState, useMemo } from "react";
import { C, F, SIL_URL, KICKER } from "../../styles/tokens";
import { Icon, Caret } from "../shared/Icon";
import { ProfileGlyph } from "./ProfileGlyph";
import { BackButton } from "../shared/BackButton";
import { EvolutionV3, evolutionSeries } from "./EvolutionV3";
import { reassessInfo } from "./Reassessment";
import { BodyPhotos } from "./BodyPhotos";
import { AchievementsV3, achievementTracks, achievementSummary } from "./AchievementsV3";
import { fmtMemberNo, fmtSince, memberKind, memberLine } from "../../utils/members";
import { todayISO } from "../../utils/date";
import { computeDayRecords } from "../../utils/records";
import { flatOf, pastOf } from "../../utils/period";
import { AssessmentSummary } from "../assessment/AssessmentSummary";
import { GoalsV3 } from "./GoalsV3";
import { BadgesView } from "./WeeklyV3";
import { evalGoal } from "../../utils/goals";

// Perfil do aluno (versão 1c): topo "pôster" + blocos que abrem o detalhe.
// Aluno edita foto, contato e metas de carga. A meta de frequência vem da ficha (professor).
const TILE_ON = "linear-gradient(135deg,#FFFFFF,#AEB9CB 55%,#6E7889)";
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const num = (v) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : null; };
const kgs = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
const dShort = (iso) => { if (!iso) return ""; const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return `${d} ${MO[m - 1]}`; };
// A2 (21/dez): rótulos em maiúsculas na Archivo estreita, ações em maiúsculas, sem "·"
const label = { fontFamily: F.display, fontSize: 13, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase", color: C.text3 };
const ACT = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase" };
const block = { padding: 16, borderRadius: 16, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}`, display: "flex", flexDirection: "column", gap: 6, border: "none", textAlign: "left", cursor: "pointer", color: C.text, fontFamily: F.body };
const big = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: 36, lineHeight: 1, marginTop: "auto" };
const small = { fontSize: 13, color: "#AEB7C6" };
const unit = { fontSize: 15, color: C.muted, fontWeight: 500 };

function readPhoto(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const S = 320, c = document.createElement("canvas"); c.width = S; c.height = S; const k = Math.max(S / img.width, S / img.height); c.getContext("2d").drawImage(img, (S - img.width * k) / 2, (S - img.height * k) / 2, img.width * k, img.height * k); res(c.toDataURL("image/jpeg", 0.8)); }; img.src = r.result; }; r.readAsDataURL(file); });
}
function Avatar({ src, name, size }) {
    const ini = String(name || "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    return React.createElement("div", { style: { width: size, height: size, borderRadius: "50%", flexShrink: 0, overflow: "hidden", background: "#1A1D24", boxShadow: `inset 0 0 0 2px ${C.silver}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: size * 0.33, color: C.silver } },
        src ? React.createElement("img", { src, alt: "", style: { width: "100%", height: "100%", objectFit: "cover" } }) : ini);
}
// frente 4 (18/nov): convite pelo menu de compartilhar do celular; sem ele, abre o WhatsApp com o texto
const APP_URL = "https://cancioclub.netlify.app";
const inviteFriend = async () => {
    const text = "Tô treinando com o Prof. Cancio pelo Cancio Club: treino montado pra mim, carga, recordes e evolução no celular. Bora treinar junto? Fala com ele que ele monta o seu.";
    try { if (navigator.share) { await navigator.share({ title: "Cancio Club", text, url: APP_URL }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + APP_URL), "_blank", "noopener");
};
const row = (t, s, onClick, color) => React.createElement("button", { key: t, className: "cc-tap", onClick, style: { minHeight: 56, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, border: "none", borderBottom: `1px solid ${C.line}`, background: "none", padding: 0, cursor: "pointer", textAlign: "left", fontFamily: F.body, color: color || C.text } },
    React.createElement("span", { style: { display: "flex", flexDirection: "column", gap: 2 } }, React.createElement("span", { style: { fontSize: 15, fontWeight: 600 } }, t), s && React.createElement("span", { style: { fontSize: 13, color: C.muted } }, s)),
    !color && React.createElement(Icon, { name: "caretRight", size: 16, color: C.text3 }));

// melhor carga por data, por exercício (agrupado pelo nome) — base de recordes e evolução
function loadSeries(week) {
    const g = {};
    Object.values(week || {}).forEach((list) => (Array.isArray(list) ? list : []).forEach((ex) => {
        const k = String(ex.name || "").trim().toLowerCase(); if (!k) return;
        if (!g[k]) g[k] = { name: ex.name, pts: {} };
        (ex.history || []).forEach((h) => { const best = Math.max(0, ...((h.entries || []).map((e) => num(e.load) || 0))); if (h.date && best > 0) g[k].pts[h.date] = Math.max(g[k].pts[h.date] || 0, best); });
    }));
    return Object.values(g).map((x) => ({ name: x.name, pts: Object.entries(x.pts).sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, v]) => ({ date, v })) })).filter((x) => x.pts.length);
}
function Spark({ pts, h, stroke }) {
    if (pts.length < 2) return React.createElement("div", { style: { height: h } });
    const vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), r = hi - lo || 1;
    const d = pts.map((p, i) => `${(i / (pts.length - 1)) * 300 + 10},${h - 6 - ((p.v - lo) / r) * (h - 12)}`).join(" ");
    return React.createElement("svg", { viewBox: `0 0 320 ${h}`, width: "100%", height: h, preserveAspectRatio: "none", "aria-hidden": "true" }, React.createElement("polyline", { points: d, fill: "none", stroke: C.silver, strokeWidth: stroke || 2.5, strokeLinejoin: "round", vectorEffect: "non-scaling-stroke" }));
}

const kcalN = (v) => Math.round(v).toLocaleString("pt-BR");
function StudentProfile({ onOpenBill, billLine, onOpenTogether, student, week, checkins, freqTotal, freqWeek, weeklyTarget, bestStreak, notifPerm, onAskNotify, onUpdate, onOpenCard, onOpenSelo, onOpenMyData, onOpenReassess, onMessage, onLogout, onClose, todayDone, diaryView, diaryCount, onOpenWeek, onOpenAvisos, cardioRow, calories, goalCtx, onShareGoal, startView, startGoal, weekly }) {
    const [view, setView] = useState(startView || null);
    const [contact, setContact] = useState(null);
    const [goalForm, setGoalForm] = useState(null);
    const series = useMemo(() => loadSeries(week), [week]);
    const records = useMemo(() => series.map((s) => { const b = s.pts.reduce((m, p) => (p.v > m.v ? p : m), s.pts[0]); return { name: s.name, best: b.v, date: b.date }; }).sort((a, b) => b.best - a.best), [series]);
    const evo = useMemo(() => evolutionSeries(week).map((x) => ({ name: x.name, pts: x.pts.map((p) => ({ date: p.date, v: p.best })) })), [week]);
    // bloco Evolução (20/nov): o exercício que mais subiu desde o começo; sem subida, o mais recente
    const evoTop = useMemo(() => evo.filter((x) => x.pts.length > 1).reduce((m, x) => { const g = x.pts[x.pts.length - 1].v - x.pts[0].v; return !m || g > m.g ? { x, g } : m; }, null), [evo]);
    // recordes DE VERDADE: quantas vezes o aluno bateu a própria melhor marca, dia a dia, com a mesma
    // regra da comemoração no fim do treino (computeDayRecords: salto > 12 kg é tratado como erro).
    // `records` (acima) continua sendo a melhor carga por exercício, usada no bloco e na lista.
    const prDates = useMemo(() => {
        const out = [];
        Object.values(week || {}).forEach((list) => (Array.isArray(list) ? list : []).forEach((ex) => {
            new Set((ex.history || []).map((h) => h.date)).forEach((d) => { computeDayRecords([student.per ? { ...ex, past: pastOf(flatOf(week), ex) } : ex], d).forEach(() => out.push(d)); });
        }));
        return out.sort();
    }, [week]);
    const prCount = prDates.length;
    // ym no fuso do aparelho (toISOString é UTC: virava o mês às 21h no último dia)
    const now = new Date(), ym = todayISO().slice(0, 7), dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const monthSet = new Set((checkins || []).filter((d) => String(d).startsWith(ym)).map((d) => Number(String(d).slice(8, 10))));
    const a = student.assessment || {};
    const measures = [{ date: student.assessmentAt, peso: num(a.peso), cintura: a.cintura, quadril: a.quadril, braco: a.braco, coxa: a.coxa, base: true }, ...(student.reassessments || [])].filter((x) => x.date);
    const lastM = measures[measures.length - 1], prevM = measures[measures.length - 2];
    const goals = student.goals || [];
    const goalRows = [
        weeklyTarget != null && { id: "_freq", name: `${weeklyTarget} treinos por semana`, cur: freqWeek, target: weeklyTarget, fixed: true },
        ...goals.map((g) => { const r = records.find((x) => x.name.trim().toLowerCase() === String(g.exercise).trim().toLowerCase()); return { id: g.id, name: `${g.exercise} ${kgs(g.target)} kg`, cur: r ? r.best : 0, target: g.target, unit: "kg" }; }),
    ].filter(Boolean);
    // conquistas (20/nov): três trilhas com data e progresso — ver AchievementsV3
    const togetherDates = [...new Set((student.together || []).map((e) => e.date))].sort(); // v93: treinos juntos (dias)
    const tracks = achievementTracks({ freqTotal, bestStreak, checkins, prDates, togetherDates, memberSince: student.memberSince || student.startDate || student.assessmentAt });
    const ach = achievementSummary(tracks);
    const phone = student.contactPhone ?? a.whatsapp ?? "", email = student.contactEmail ?? "";

    const shell = (title, body) => React.createElement("div", { role: "dialog", "aria-modal": "true", style: { position: "fixed", inset: 0, zIndex: 96, background: C.ink, overflowY: "auto" } },
        React.createElement("div", { style: { maxWidth: 540, margin: "0 auto", padding: "calc(env(safe-area-inset-top) + 18px) 20px calc(env(safe-area-inset-bottom) + 112px)", display: "flex", flexDirection: "column", gap: 20, color: C.text, fontFamily: F.body, fontStretch: "87.5%" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                // no começo do Perfil as abas de baixo fazem o papel de voltar; dentro de uma seção, volta pro Perfil
                view ? React.createElement(BackButton, { onClick: () => setView(null), label: "Perfil" }) : React.createElement("span", { style: label }, "Perfil"),
                !view && React.createElement("button", { className: "cc-tap", onClick: () => setView("editar"), style: { minHeight: 44, padding: 0, border: "none", background: "none", color: C.silver, cursor: "pointer", ...ACT, fontSize: 15 } }, "Editar")),
            title && React.createElement("h1", { style: { margin: 0, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 38, lineHeight: 1 } }, title),
            body));

    // diário de treinos (pedido do professor, 16/nov): saiu do Hoje e virou um bloco do Perfil
    if (view === "diario") return shell("DIÁRIO", diaryView || null);
    if (view === "recordes") return shell("RECORDES", records.length ? React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, records.map((r) => React.createElement("div", { key: r.name, style: { minHeight: 52, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, padding: "12px 0", borderBottom: `1px solid ${C.line}` } },
        React.createElement("span", { style: { fontSize: 15, fontWeight: 600 } }, r.name),
        React.createElement("span", { style: { display: "flex", alignItems: "baseline", gap: 8, flexShrink: 0 } }, React.createElement("span", { style: { fontSize: 13, color: C.muted } }, dShort(r.date)), React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: 24 } }, kgs(r.best)), React.createElement("span", { style: { fontSize: 13, color: C.muted } }, "kg")))))
        : React.createElement("div", { style: small }, "Seus recordes aparecem aqui assim que você registrar carga."));

    if (view === "evolucao") return shell("EVOLUÇÃO", React.createElement(EvolutionV3, { week, initial: evoTop && evoTop.g > 0 ? evoTop.x.name : undefined }));

    // metas (16/dez): tipos, quanto falta, previsão, marcos e card — ver GoalsV3 / utils/goals
    if (view === "metas") {
        const exNames = [...new Set(Object.values(week || {}).flatMap((l) => (Array.isArray(l) ? l : []).map((e) => String(e.name || "").trim())).filter(Boolean))].sort((x, y) => x.localeCompare(y, "pt-BR"));
        return shell("METAS", React.createElement(GoalsV3, { goals, ctx: goalCtx, exercises: exNames, openId: startGoal, onShare: onShareGoal, fixedRow: goalRows.find((g) => g.fixed) || null, onSave: (next) => onUpdate({ goals: next }) }));
    }

    if (view === "selos") return shell("DESAFIOS E SELOS", React.createElement(BadgesView, { badges: (weekly && weekly.badges) || [], ch: weekly && weekly.ch }));

    if (view === "corpo") {
        const keys = [["peso", "Peso", "kg"], ["cintura", "Cintura", "cm"], ["quadril", "Quadril", "cm"], ["braco", "Braço", "cm"], ["coxa", "Coxa", "cm"]];
        // fotos: as da reavaliação + as tiradas aqui (bodyPhotos)
        const photos = [...(student.reassessments || []).filter((r) => r.foto && r.date).map((r, i) => ({ id: "reav" + i, date: String(r.date).slice(0, 10), img: r.foto, source: "reav" })),
            ...(student.bodyPhotos || []).map((b) => ({ ...b, source: "own" }))];
        return shell("ANTES E DEPOIS", React.createElement(React.Fragment, null,
            React.createElement(BodyPhotos, { photos, measures, onAdd: (items) => { const t = Date.now().toString(36); onUpdate({ bodyPhotos: [...(student.bodyPhotos || []), ...items.map((it, i) => ({ id: "bp" + t + i, date: todayISO(), pose: it.pose, img: it.img }))].slice(-18) }); }, onRemove: (id) => onUpdate({ bodyPhotos: (student.bodyPhotos || []).filter((b) => b.id !== id) }) }),
            React.createElement("button", { className: "cc-tap", onClick: onOpenReassess, style: { height: 56, flex: "none", borderRadius: 14, border: "none", background: C.text, color: C.bg, cursor: "pointer", ...ACT, fontSize: 16 } }, "Fazer reavaliação"),
            React.createElement("span", { style: { ...label, marginTop: 6 } }, "MEDIDAS"),
            lastM ? React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, keys.filter(([k]) => num(lastM[k]) != null).map(([k, l, u]) => { const d = prevM && num(prevM[k]) != null ? num(lastM[k]) - num(prevM[k]) : null; return React.createElement("div", { key: k, style: { minHeight: 52, display: "flex", alignItems: "center", gap: 12, borderBottom: `1px solid ${C.line}` } }, React.createElement("span", { style: { flex: 1, fontSize: 15, fontWeight: 600 } }, l), d != null && d !== 0 && React.createElement("span", { style: { fontSize: 13, color: C.text3 } }, (d > 0 ? "+" : "\u2212") + kgs(Math.abs(d)) + " " + u), React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: 24 } }, kgs(num(lastM[k])), React.createElement("span", { style: { fontSize: 13, color: C.text3, fontWeight: 600, marginLeft: 3 } }, u))); })) : React.createElement("div", { style: small }, "Sem medidas ainda."),
            React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, [...measures].reverse().map((m, i) => React.createElement("div", { key: i, style: { minHeight: 52, display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${C.line}` } }, React.createElement("span", { style: { fontSize: 15, fontWeight: 600 } }, m.base ? "Anamnese" : "Reavaliação"), React.createElement("span", { style: { fontSize: 13, color: C.muted } }, new Date(m.date).toLocaleDateString("pt-BR") + (m.peso ? `, ${kgs(m.peso)} kg` : "")))))));
    }

    if (view === "conquistas") return shell("CONQUISTAS", React.createElement(AchievementsV3, { tracks }));

    if (view === "anamnese") return shell(null, student.assessment ? React.createElement(AssessmentSummary, { assessment: student.assessment, assessmentAt: student.assessmentAt }) : React.createElement("div", { style: small }, "Anamnese ainda não respondida."));

    if (view === "editar") {
        const c = contact || { phone, email };
        const inp = { minHeight: 48, borderRadius: 10, border: "none", outline: "none", background: C.panel2, color: C.text, fontFamily: F.body, fontSize: 15, padding: "0 12px" };
        return shell("EDITAR PERFIL", React.createElement(React.Fragment, null,
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 16 } }, React.createElement(Avatar, { src: student.photo, name: student.name, size: 84 }),
                React.createElement("label", { className: "cc-tap", style: { minHeight: 44, display: "flex", alignItems: "center", padding: "0 16px", borderRadius: 10, boxShadow: `inset 0 0 0 1px ${C.line2}`, color: C.silver, fontWeight: 600, fontSize: 15, cursor: "pointer" } }, "Trocar foto",
                    React.createElement("input", { type: "file", accept: "image/*", style: { display: "none" }, onChange: async (e) => { const f = e.target.files[0]; if (f) onUpdate({ photo: await readPhoto(f) }); } }))),
            React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 6 } }, React.createElement("span", { style: label }, "WHATSAPP"), React.createElement("input", { inputMode: "tel", value: c.phone, onChange: (e) => setContact({ ...c, phone: e.target.value }), style: inp })),
            React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 6 } }, React.createElement("span", { style: label }, "E-MAIL"), React.createElement("input", { inputMode: "email", type: "email", value: c.email, onChange: (e) => setContact({ ...c, email: e.target.value }), style: inp })),
            React.createElement("button", { className: "cc-tap", disabled: !contact, onClick: () => { onUpdate({ contactPhone: c.phone.trim(), contactEmail: c.email.trim() }); setContact(null); setView(null); }, style: { minHeight: 52, borderRadius: 16, border: "none", background: C.text, color: C.ink, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: "pointer", opacity: contact ? 1 : 0.4 } }, "Salvar"),
            React.createElement("div", { style: small }, "Nome e dados de saúde só o professor altera.")));
    }

    // ----- calorias (16/dez): só GASTO estimado — o app não diz quanto comer -----
    if (view === "calorias" && calories) {
        const big = (v, l) => React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4, padding: "14px 0", borderBottom: `1px solid ${C.line}` } },
            React.createElement("span", { style: { fontFamily: F.display, fontSize: 32, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums" } }, v),
            React.createElement("span", { style: small }, l));
        return shell("CALORIAS", React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 0 } },
            big(calories.today ? "~" + kcalN(calories.today) + " kcal" : "—", "nos treinos e no cardio de hoje"),
            big(calories.week ? "~" + kcalN(calories.week) + " kcal" : "—", "nesta semana" + (calories.days ? ", " + calories.days + (calories.days === 1 ? " dia de treino" : " dias de treino") : "")),
            calories.rest ? big("~" + kcalN(calories.rest) + " kcal", "por dia em repouso (o corpo parado)") : null,
            calories.todayTotal ? big("~" + kcalN(calories.todayTotal) + " kcal", "hoje no total (repouso + rotina + treino)") : null,
            React.createElement("div", { style: { ...small, lineHeight: 1.5, marginTop: 6 } }, "Estimativas pelo seu peso (" + String(calories.kg).replace(".", ",") + " kg), pela duração e intensidade dos treinos e pelos km do cardio. Podem variar uns 20 a 30% pra mais ou pra menos, como em qualquer relógio ou app." + (calories.rest ? "" : " O gasto em repouso aparece quando a anamnese tem altura, idade e sexo.") + " Pra saber quanto comer, procure um nutricionista.")));
    }

    // ----- ajustes (corte 18/nov): o que é configuração sai da página principal -----
    if (view === "ajustes") return shell("AJUSTES", React.createElement("div", { style: { display: "flex", flexDirection: "column" } },
        row("Contato", [phone, email].filter(Boolean).join(", ") || "Adicionar telefone e e-mail", () => setView("editar")),
        row("Minha anamnese", student.assessmentAt ? "Respondida em " + new Date(student.assessmentAt).toLocaleDateString("pt-BR") + ". Só leitura." : "Ainda não respondida", () => setView("anamnese")),
        onOpenBill && row("Renovar o plano", billLine, onOpenBill),
        onOpenAvisos ? row("Avisos", "Recados, ficha, lembrete do treino e horários", onOpenAvisos) : notifPerm !== "unsupported" && row("Notificações", notifPerm === "granted" ? "Ligadas" : notifPerm === "denied" ? "Bloqueadas nos ajustes do celular" : "Ligar recados e lembretes", notifPerm === "default" ? onAskNotify : undefined),
        row("Meus dados", "LGPD. Baixar ou pedir exclusão.", onOpenMyData),
        row("Sair", null, onLogout, C.warn)));

    // ----- perfil (repaginado 17/dez: "não gosto dessas caixas") -----
    // sem cartões com borda: topo com foto e nome, a faixa de números e seções em lista limpa — cada
    // linha com o título, uma linha curta e o número principal à direita. Tudo que existe aparece aqui.
    const top = records[0], evo0 = evoTop && evoTop.g > 0 ? evoTop.x : evo[0];
    const g0 = goalRows[0];
    const hasNo = Number.isInteger(student.memberNo);
    const since = fmtSince(student.memberSince || student.startDate || student.assessmentAt);
    const evoDelta = evo0 && evo0.pts.length > 1 ? evo0.pts[evo0.pts.length - 1].v - evo0.pts[0].v : null;
    const pesoDelta = lastM && lastM.peso && prevM && prevM.peso ? lastM.peso - prevM.peso : null;
    const bodyN = (student.bodyPhotos || []).length + (student.reassessments || []).filter((r) => r.foto).length;
    const hasBody = !!(lastM && lastM.peso);
    const goalEvs = goalCtx ? goals.map((g) => evalGoal(g, goalCtx)) : [];
    const goalOpen = goalEvs.filter((e) => !e.done || e.monthly).sort((x, y) => y.pct - x.pct)[0];
    const sec = (t) => React.createElement("span", { key: "s-" + t, style: { ...label, marginTop: 10, marginBottom: -20, paddingBottom: 6, borderBottom: "1px solid " + C.line } }, t.charAt(0) + t.slice(1).toLowerCase());
    const val = (v, u) => React.createElement(React.Fragment, null, v, u && React.createElement("span", { style: { fontSize: 14, color: C.text3, fontWeight: 800, marginLeft: 2 } }, u));
    // linha com número: título + linha curta à esquerda, número (e mini gráfico) à direita
        // A2: ícone de traço num quadrado liso (ProfileGlyph), título, linha curta e o número grande; sem o mini gráfico
    const ROW_ICON = { evo: "chart", rec: "trophy", metas: "target", corpo: "camera", selos: "medal", conq: "star", diario: "book", semana: "calendar", cardio: "route", kcal: "flame", cart: "card", selo: "seal", convite: "userPlus", ajustes: "gear", junto: "together", reav: "body" };
    const stat = (key, title, sub, value, onClick) => React.createElement("button", { key, className: "cc-tap", onClick, style: { minHeight: 68, display: "flex", alignItems: "center", gap: 14, padding: "12px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", cursor: "pointer", textAlign: "left", fontFamily: F.body, fontStretch: "87.5%", color: C.text } },
        ROW_ICON[key] && React.createElement(ProfileGlyph, { name: ROW_ICON[key] }),
        React.createElement("span", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 } },
            React.createElement("span", { style: { fontSize: 18, fontWeight: 700 } }, title),
            sub && React.createElement("span", { style: { fontSize: 14, color: C.text3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, sub)),
        value != null && React.createElement("span", { style: { flex: "none", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: 28, lineHeight: 1 } }, value),
        React.createElement(Icon, { name: "caretRight", size: 16, color: C.text4 }));
    const list = (...items) => React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, ...items.filter(Boolean));
    return shell(null, React.createElement(React.Fragment, null,
        todayDone && React.createElement("button", { className: "cc-tap", onClick: todayDone.onView, style: { display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 14, border: "none", cursor: "pointer", textAlign: "left", background: C.text, color: C.ink, fontFamily: F.body, fontStretch: "87.5%" } },
            React.createElement("span", { style: { display: "flex", flexDirection: "column", gap: 2, minWidth: 0 } },
                React.createElement("span", { style: { ...label, color: "#3A404C" } }, "Treino de hoje feito"),
                React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 24, lineHeight: 1, textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, todayDone.name)),
            React.createElement("span", { style: { marginLeft: "auto", flexShrink: 0, ...ACT, fontSize: 15 } }, "Compartilhar")),
        // topo: foto e nome, sem cartão; tocar abre a carteirinha
        React.createElement("button", { className: "cc-tap", onClick: onOpenCard, "aria-label": "Abrir a carteirinha", style: { display: "flex", alignItems: "center", gap: 16, padding: "4px 0", border: "none", background: "none", cursor: "pointer", textAlign: "left", color: C.text, fontFamily: F.body } },
            React.createElement(Avatar, { src: student.photo, name: student.name, size: 72 }),
            React.createElement("span", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 5 } },
                React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 34, lineHeight: 0.95, textTransform: "uppercase", overflowWrap: "anywhere" } }, student.name),
                React.createElement("span", { style: { fontSize: 14, color: C.text3 } }, (hasNo || memberKind(student) !== "Membro" ? String(memberLine(student)).replace(/ · /g, ", ") + ". Desde " : "Membro desde ") + since + "."))),
        React.createElement("button", { className: "cc-tap", onClick: onOpenCard, style: { height: 48, borderRadius: 12, border: "none", background: "none", boxShadow: "inset 0 0 0 1px " + C.outline, color: C.text, cursor: "pointer", ...ACT, fontSize: 16 } }, "Ver carteirinha"),
        // números numa faixa
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", padding: "14px 0", boxShadow: "inset 0 1px 0 " + C.line + ", inset 0 -1px 0 " + C.line } },
            [[freqTotal, freqTotal === 1 ? "treino" : "treinos"], [bestStreak, "maior sequência"], [prCount, prCount === 1 ? "recorde" : "recordes"]].map(([v, l], i) => React.createElement("div", { key: l, style: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6, boxShadow: i ? "inset 1px 0 0 " + C.line : "none", padding: i ? "0 0 0 14px" : 0 } },
                React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: 44, lineHeight: 0.9 } }, v || 0),
                React.createElement("span", { style: { ...label, fontSize: 12, lineHeight: 1.2 } }, l)))),
        sec("PROGRESSO"),
        list(
            stat("evo", "Evolução", evo0 ? evo0.name : "Aparece depois de 2 treinos com carga", evoDelta != null ? val((evoDelta >= 0 ? "+" : "−") + kgs(Math.abs(evoDelta)), "kg") : null, () => setView("evolucao")),
            stat("rec", "Recordes", top ? top.name : "Seu primeiro recorde aparece aqui", top ? val(kgs(top.best), "kg") : null, () => setView("recordes")),
            stat("metas", "Metas", goalOpen ? goalOpen.title + ". " + goalOpen.missing.charAt(0).toUpperCase() + goalOpen.missing.slice(1) : goalEvs.length ? "Todas batidas. Criar outra" : g0 ? g0.cur + " de " + g0.target + " treinos nesta semana" : "Criar uma meta", goalOpen ? val(Math.round(goalOpen.pct * 100), "%") : null, () => setView("metas")),
            stat("corpo", "Corpo, antes e depois", hasBody ? (pesoDelta != null ? (pesoDelta > 0 ? "+" : pesoDelta < 0 ? "−" : "") + kgs(Math.abs(pesoDelta)) + " kg, " : "") + (bodyN ? bodyN + (bodyN === 1 ? " foto" : " fotos") : (pesoDelta != null ? "medidas de " : "Medidas de ") + dShort(String(lastM.date))) : "Medidas e fotos: comece aqui", hasBody ? val(kgs(lastM.peso), "kg") : null, () => setView("corpo")),
            onOpenReassess && (() => { const ri = reassessInfo(student); return stat("reav", "Reavaliação", ri.line, ri.due ? React.createElement("span", { style: { ...ACT, fontSize: 15 } }, "Fazer") : null, onOpenReassess); })(),
            weekly && stat("selos", "Desafios e selos", (weekly.ch.done ? "Semana completa" : "Desafios da semana") + (weekly.badges.length ? ", " + weekly.badges.length + (weekly.badges.length === 1 ? " selo" : " selos") : ""), val(weekly.ch.count, "/3"), () => setView("selos")),
            stat("conq", "Conquistas", ach.next ? "Próxima: " + ach.next.label + " (" + ach.next.line.value + "/" + ach.next.n + ")" : "Todas conquistadas", val(ach.won.length, "/" + ach.all.length), () => setView("conquistas"))),
        sec("HISTÓRICO"),
        list(
            diaryView && stat("diario", "Diário", "Seus treinos dia a dia", diaryCount ? val(diaryCount, diaryCount === 1 ? "treino" : "treinos") : null, () => setView("diario")),
            onOpenTogether && stat("junto", "Treinar junto", togetherDates.length ? "Com " + [...new Set((student.together || []).map((e) => ((student.togetherPeople || {})[e.withId] || {}).name || e.withName))].slice(0, 3).join(", ") : "Treinou com alguém do Club? Registre aqui", togetherDates.length ? val(togetherDates.length, togetherDates.length === 1 ? "treino" : "treinos") : null, onOpenTogether),
            onOpenWeek && stat("semana", "Resumo da semana", "Treinos, recordes e séries da semana", null, onOpenWeek),
            cardioRow && stat("cardio", "Cardio", cardioRow.sub, null, cardioRow.onOpen),
            calories && stat("kcal", "Calorias", calories.week ? "Gasto estimado em treinos nesta semana" : "Estimativa do gasto nos treinos", calories.week ? val("~" + kcalN(calories.week), "kcal") : null, () => setView("calorias"))),
        sec("MAIS"),
        list(
            stat("cart", "Carteirinha", "Seu cartão de membro pra mostrar ou postar", null, onOpenCard),
            stat("selo", "Selo Cancio Club", "Imagem do selo pra usar ou postar", null, onOpenSelo),
            stat("convite", "Indicar um amigo", "Treinar junto é mais fácil", null, inviteFriend),
            stat("ajustes", "Ajustes", "Contato, anamnese, avisos e seus dados", null, () => setView("ajustes")))));
}
export { StudentProfile, Avatar };
