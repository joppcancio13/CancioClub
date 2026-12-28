import React, { useState } from "react";
import { C, F } from "../../styles/tokens";
import { BackButton } from "../shared/BackButton";
import { Icon } from "../shared/Icon";
import { LAB, H1, NUMF, BODY, btnPrimary } from "../../styles/a2";

const FIELDS = [["peso", "Peso (kg)", "decimal"], ["cintura", "Cintura (cm)", "decimal"], ["quadril", "Quadril (cm)", "decimal"], ["braco", "Bra\u00E7o (cm)", "decimal"], ["coxa", "Coxa (cm)", "decimal"]];
const readPhoto = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const S = 480, c = document.createElement("canvas"); const k = Math.min(1, S / Math.max(img.width, img.height)); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.8)); }; img.src = r.result; }; r.readAsDataURL(file); });
// quando vence a reavaliação: a cada N semanas (padrão 6) desde a última ou desde a anamnese
// próxima reavaliação: N semanas depois da última (a do aluno, ou a que o professor marcou como feita —
// design v4, 53a "Feita hoje"); "Adiar 1 semana" empurra pelo reassessSnoozeUntil
function nextReassess(student) {
    if (!student || !student.assessmentAt) return null;
    const list = student.reassessments || [];
    const dates = [student.assessmentAt, list.length ? list[list.length - 1].date : null, student.reassessDoneAt].filter(Boolean).map((d) => new Date(d).getTime());
    const weeks = Number(student.reassessEvery) || 6;
    let next = Math.max(...dates) + weeks * 7 * 864e5;
    if (student.reassessSnoozeUntil) next = Math.max(next, new Date(student.reassessSnoozeUntil).getTime());
    return next;
}
function reassessDue(student) {
    const next = nextReassess(student);
    return next != null && Date.now() >= next;
}
// v97: a mesma informação em todo lugar que leva pra reavaliação (Hoje, Perfil, ficha do professor)
const dm = (t) => new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(/\./g, "").replace(/ de /g, " ");
function reassessInfo(student) {
    const next = nextReassess(student), list = (student && student.reassessments) || [], last = list[list.length - 1] || null;
    const due = next != null && Date.now() >= next, days = next != null ? Math.floor((Date.now() - next) / 864e5) : 0;
    return { due, last, line: next == null ? "Peso, medidas e foto, quando quiser" : due ? (days > 1 ? "Venceu há " + days + " dias" : days === 1 ? "Venceu ontem" : "Está na hora") : "Próxima em " + dm(next) };
}
// último valor conhecido de cada medida (reavaliações, da mais nova pra mais antiga, e por fim a anamnese)
function lastValues(student) {
    const st = student || {}, as = st.assessment || {}, num = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? null : n; };
    const src = [...(st.reassessments || [])].reverse().concat([{ date: st.assessmentAt, ...as }]);
    const out = {}; FIELDS.forEach(([k]) => { const r = src.find((x) => num(x[k]) != null); if (r) out[k] = { v: num(r[k]), date: r.date }; });
    return out;
}
// quem preenche: o aluno, no app dele, ou o professor (`prof`), pela ficha, com o histórico embaixo
function Reassessment({ student, prof, onSubmit, onClose, children }) {
    const [f, setF] = useState({});
    const [busy, setBusy] = useState(false);
    const num = (v) => (v ? Number(String(v).replace(",", ".")) || undefined : undefined);
    const ok = !!num(f.peso), before = lastValues(student);
    const br = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
    const box = (k, l, m) => {
        const u = k === "peso" ? "kg" : "cm", old = before[k], now = num(f[k]), d = old && now != null ? Math.round((now - old.v) * 10) / 10 : null;
        return <label key={k} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "12px 14px", borderRadius: 14, background: C.panel, gridColumn: k === "peso" ? "1 / -1" : undefined, cursor: "text" }}>
            <span style={LAB}>{l.replace(/ \(.*\)/, "")}</span>
            <span style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <input inputMode={m} value={f[k] || ""} placeholder={old ? br(old.v) : "0"} aria-label={l} className="cc-reav" onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^0-9.,]/g, "") })}
                    style={{ flex: 1, minWidth: 0, width: "100%", padding: 0, border: "none", outline: "none", background: "none", color: C.text, ...NUMF, fontSize: k === "peso" ? 52 : 36, lineHeight: 1 }} />
                <span style={{ fontSize: 15, fontWeight: 700, color: C.text3 }}>{u}</span>
            </span>
            <span style={{ fontSize: 13, color: d ? C.text2 : C.text3 }}>{d != null ? (d === 0 ? "igual à última" : (d > 0 ? "+" : "−") + br(Math.abs(d)) + " " + u + " desde a última") : old ? "antes: " + br(old.v) + " " + u : k === "peso" ? "obrigatório" : "opcional"}</span>
        </label>;
    };
    const first = String((student && student.name) || "").split(" ")[0];
    return (
        <div role="dialog" aria-modal="true" aria-label="Reavaliação" style={{ position: "fixed", inset: 0, zIndex: 140, background: C.bg, color: C.text, overflowY: "auto", ...BODY }}>
            <style>{".cc-reav::placeholder{color:#3A404C;opacity:1}"}</style>
            <div style={{ maxWidth: 540, margin: "0 auto", padding: "calc(env(safe-area-inset-top, 0px) + 20px) 20px 28px", display: "flex", flexDirection: "column", gap: 16 }}>
                <BackButton onClick={onClose} label="Voltar" />
                <div>
                    <h1 style={H1}>Reavaliação</h1>
                    <p style={{ margin: "10px 0 0", fontSize: 16, lineHeight: 1.45, color: C.text3 }}>{prof ? "Anote as medidas de hoje" + (first ? " de " + first : "") + ". Só o peso é obrigatório." : "Leva 2 minutos. Seu professor compara com a última e ajusta o treino. Só o peso é obrigatório."}</p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{FIELDS.map(([k, l, m]) => box(k, l, m))}</div>
                <label style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "0 14px", borderRadius: 14, boxShadow: `inset 0 0 0 1px ${C.outline}`, cursor: "pointer" }}>
                    {f.foto ? <img src={f.foto} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 10 }} /> : <Icon name="plus" size={18} color={C.silver} />}
                    <span style={{ fontSize: 16, fontWeight: 600 }}>{f.foto ? "Trocar foto" : "Foto de corpo (opcional)"}</span>
                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={async (e) => { const file = e.target.files[0]; if (file) { try { const foto = await readPhoto(file); setF((p) => ({ ...p, foto })); } catch (_) { } } }} />
                </label>
                <button type="button" className="cc-tap" disabled={!ok || busy} onClick={() => { setBusy(true); onSubmit({ date: new Date().toISOString(), peso: num(f.peso), cintura: num(f.cintura), quadril: num(f.quadril), braco: num(f.braco), coxa: num(f.coxa), foto: f.foto || undefined, ...(prof ? { byProf: true } : {}) }); }}
                    style={{ ...btnPrimary, height: 60, fontSize: 18, ...(ok ? {} : { background: C.raised, color: C.text4, cursor: "default" }) }}>{prof ? "Salvar reavaliação" : "Enviar pro professor"}</button>
                {children}
            </div>
        </div>
    );
}
// histórico pro professor: linha de base (anamnese) + cada reavaliação, com a diferença pra anterior
function ReassessmentHistory({ student, onSave }) {
    const list = student.reassessments || [];
    const base = { date: student.assessmentAt, peso: Number(String((student.assessment || {}).peso || "").replace(",", ".")) || undefined, base: true };
    const all = [base, ...list].filter((x) => x.date);
    const cols = FIELDS.filter(([k]) => all.some((r) => r[k] != null));
    const d = (a, b) => (a == null || b == null ? "" : (a - b > 0 ? " +" : " ") + String(Math.round((a - b) * 10) / 10).replace(".", ","));
    return React.createElement("div", { style: { borderRadius: 16, boxShadow: `inset 0 0 0 1px ${C.line2}`, padding: "14px 16px", marginBottom: 16 } },
        React.createElement("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 } },
            React.createElement("div", { style: { fontFamily: F.body, fontWeight: 700, fontSize: 15, color: C.text } }, "Reavalia\u00E7\u00F5es"),
            React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 6, fontFamily: F.body, fontSize: 13, color: C.muted } }, "a cada",
                React.createElement("select", { value: String(student.reassessEvery || 6), onChange: (e) => onSave({ reassessEvery: Number(e.target.value) }), style: { minHeight: 36, background: C.panel2, color: C.text, border: "none", borderRadius: 10, padding: "0 8px", fontFamily: F.body, fontSize: 13 } }, [4, 6, 8, 12].map((n) => React.createElement("option", { key: n, value: String(n) }, n + " sem."))))),
        list.length === 0 ? React.createElement("div", { style: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 8, lineHeight: 1.5 } }, "O aluno recebe o pedido quando vencer o prazo. A primeira compara\u00E7\u00E3o \u00E9 com a anamnese.")
            : React.createElement("div", { style: { overflowX: "auto", marginTop: 10 } }, React.createElement("table", { style: { borderCollapse: "collapse", width: "100%", fontFamily: F.body, fontSize: 13, color: C.text } },
                React.createElement("thead", null, React.createElement("tr", null, [["d", "Data"], ...cols.map(([k, l]) => [k, l.replace(/ \(.*\)/, "")])].map(([k, l]) => React.createElement("th", { key: k, style: { textAlign: "left", fontWeight: 600, fontSize: 11, color: C.muted, padding: "0 10px 6px 0", whiteSpace: "nowrap" } }, l)))),
                React.createElement("tbody", null, all.map((r, i) => React.createElement("tr", { key: i, style: { borderTop: `1px solid ${C.line}` } },
                    React.createElement("td", { style: { padding: "8px 10px 8px 0", whiteSpace: "nowrap", color: C.muted } }, new Date(r.date).toLocaleDateString("pt-BR") + (r.base ? ", anamnese" : "")),
                    cols.map(([k]) => { const prev = all.slice(0, i).reverse().find((x) => x[k] != null); return React.createElement("td", { key: k, style: { padding: "8px 10px 8px 0", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } }, r[k] != null ? String(r[k]).replace(".", ",") : "\u2014", r[k] != null && prev && React.createElement("span", { style: { color: C.muted, fontSize: 11 } }, d(r[k], prev[k]))); })))))),
        list.some((r) => r.foto) && React.createElement("div", { style: { display: "flex", gap: 8, overflowX: "auto", marginTop: 12 } }, list.filter((r) => r.foto).map((r, i) => React.createElement("img", { key: i, src: r.foto, alt: "Foto " + new Date(r.date).toLocaleDateString("pt-BR"), style: { height: 120, borderRadius: 10, flexShrink: 0 } }))));
}
export { Reassessment, ReassessmentHistory, reassessDue, nextReassess, reassessInfo };
