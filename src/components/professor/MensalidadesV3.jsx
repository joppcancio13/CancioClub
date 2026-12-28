import React, { useEffect, useState } from "react";
import { sb } from "../../lib/supabaseClient";
import { C } from "../../styles/tokens";
import { LAB, ACT, H1, H2, NUMF, BODY, chipA2, btnPrimary, btnOutline, btnText, field } from "../../styles/a2";
import { PersonAvatar } from "../shared/PersonAvatar";
import { haptic, uid } from "../../utils/misc";
import { todayISO } from "../../utils/date";
import { ccConfirm } from "../../utils/confirm";
import { memberKind, hasFixedTitle } from "../../utils/members";
import { SITS, MOL, fmtDay, brl, parseBrl, addDays, addMonths, billInfo, withPayment, withoutPayment, monthMoney } from "../../utils/billing";

// Mensalidades (v98) — organização do professor: quem paga, quem é cortesia e a data combinada com cada um.
// Não existe vencimento padrão: ao receber, o professor escolhe a próxima data. v99: com o lembrete automático ligado, o app cobra no lugar do professor (AutoBill).
const small = { flex: "none", height: 44, borderRadius: 10, padding: "0 14px", fontSize: 14 };
const hint = { fontSize: 14, lineHeight: 1.4, color: C.text3 };
const lab = { ...LAB, display: "block" };

function Sheet({ title, sub, onClose, children }) {
    return (
        <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", inset: 0, zIndex: 120, color: C.text, ...BODY }}>
            <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(5,6,10,.72)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxWidth: 620, margin: "0 auto", boxSizing: "border-box", borderRadius: "14px 14px 0 0", background: C.panel, boxShadow: `inset 0 1px 0 ${C.line}`, padding: "16px 20px calc(20px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", gap: 14, maxHeight: "90dvh", overflowY: "auto" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 5 }}><span style={LAB}>{sub}</span><span style={{ ...H2, overflowWrap: "anywhere" }}>{title}</span></span>
                    <button type="button" onClick={onClose} style={{ ...btnText, flex: "none", color: C.text3 }}>Fechar</button>
                </div>
                {children}
            </div>
        </div>
    );
}
const inp = { ...field, width: "100%", background: C.bg, colorScheme: "dark", marginTop: 8 };
const Money = ({ label, value, onChange }) => <label><span style={lab}>{label}</span><input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} placeholder="R$" style={inp} /></label>;
const asText = (v) => (v ? String(v).replace(".", ",") : "");

// etiquetas do aluno: título (aparece na carteirinha) e pagamento (só o professor vê)
function BillingSheet({ student, onSave, onClose, onPay }) {
    const b = student.billing || {}, fixed = hasFixedTitle(student);
    const [title, setTitle] = useState(memberKind(student) === "Membro fundador" ? "fundador" : "membro");
    const [st, setSt] = useState(b.status || null);
    const [val, setVal] = useState(asText(b.value));
    const [due, setDue] = useState(b.due || "");
    const [note, setNote] = useState(b.note || "");
    const pays = [...(b.payments || [])].reverse();
    const billing = () => ({ ...b, status: st || undefined, value: parseBrl(val), due: due || null, note: note.trim() || undefined, at: Date.now() });
    const patch = () => ({ ...(fixed ? {} : { memberTitle: title }), ...(st || b.status ? { billing: billing() } : {}) });
    const pick = (k) => { haptic("tick"); if (k !== st && (k === "cortesia" || st === "cortesia")) setDue(""); setSt(k === st ? null : k); };
    const drop = async (p) => { if (await ccConfirm("Se foi o último, a data combinada volta pra que estava antes.", { title: "Apagar esse pagamento?", ok: "Apagar", danger: true })) { const nb = withoutPayment(b, p.id); onSave({ billing: nb }); setDue(nb.due || ""); } };
    return (
        <Sheet title={student.name} sub="Etiquetas" onClose={onClose}>
            <div>
                <span style={lab}>Título</span>
                {fixed ? <span style={{ display: "block", marginTop: 8, fontSize: 17, fontWeight: 700 }}>{memberKind(student)}</span> : (
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>{[["fundador", "Membro fundador"], ["membro", "Membro"]].map(([k, l]) => <button key={k} type="button" aria-pressed={title === k} onClick={() => { haptic("tick"); setTitle(k); }} style={{ ...chipA2(title === k), flex: 1 }}>{l}</button>)}</div>
                )}
                <span style={{ ...hint, display: "block", marginTop: 8 }}>Aparece na carteirinha do aluno.</span>
            </div>
            <div>
                <span style={lab}>Pagamento</span>
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>{SITS.map(([k, l]) => <button key={k} type="button" aria-pressed={st === k} onClick={() => pick(k)} style={{ ...chipA2(st === k), flex: 1, padding: "0 8px" }}>{l}</button>)}</div>
                <span style={{ ...hint, display: "block", marginTop: 8 }}>{st === "cortesia" ? "Usa o app inteiro e não entra na cobrança." : st === "pausado" ? "Fica fora da cobrança até você mudar." : st === "pagante" ? "Com a data combinada, ele vê no app quantos dias faltam pra renovar." : "Sem etiqueta, o aluno não entra na cobrança."} O aluno não vê a etiqueta.</span>
            </div>
            {st === "pagante" && (
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
                    <Money label="Valor" value={val} onChange={setVal} />
                    <label style={{ minWidth: 0 }}><span style={lab}>Data combinada</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} style={inp} /></label>
                </div>
            )}
            {st === "cortesia" && <label><span style={lab}>Rever em (opcional)</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} style={inp} /></label>}
            {st && <label><span style={lab}>Anotação só sua</span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={st === "pagante" ? "Ex.: paga por Pix depois do dia 10" : "Ex.: da família"} style={inp} /></label>}
            <div style={{ display: "flex", gap: 8 }}>
                {st === "pagante" && onPay && <button type="button" onClick={() => { onSave(patch()); onPay(); }} style={{ ...btnOutline, flex: 1, padding: 0 }}>Recebi</button>}
                <button type="button" onClick={() => { haptic("confirm"); onSave(patch()); onClose(); }} style={{ ...btnPrimary, flex: 2, padding: 0 }}>Salvar</button>
            </div>
            {pays.length > 0 && (
                <div>
                    <span style={lab}>Pagamentos</span>
                    {pays.map((p) => (
                        <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 48, borderBottom: `1px solid ${C.line}` }}>
                            <span style={{ flex: 1, fontSize: 15 }}>{fmtDay(p.date)}</span>
                            <span style={{ ...NUMF, fontSize: 17 }}>{p.value ? brl(p.value) : "sem valor"}</span>
                            <button type="button" onClick={() => drop(p)} aria-label={"Apagar pagamento de " + fmtDay(p.date)} style={{ ...btnText, color: C.text3, fontSize: 13 }}>Apagar</button>
                        </div>
                    ))}
                </div>
            )}
        </Sheet>
    );
}

// recebi: valor, dia e a próxima data combinada
function PaySheet({ student, onSave, onClose }) {
    const b = student.billing || {}, today = todayISO(), base = b.due || today;
    const [val, setVal] = useState(asText(b.value));
    const [date, setDate] = useState(today);
    const OPTS = [["15d", "15 dias", addDays(base, 15)], ["1m", "1 mês", addMonths(base, 1)], ["3m", "3 meses", addMonths(base, 3)], ["sem", "Sem data", ""]];
    const [due, setDue] = useState(addMonths(base, 1));
    const v = parseBrl(val);
    return (
        <Sheet title={student.name} sub="Recebi" onClose={onClose}>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
                <Money label="Valor" value={val} onChange={setVal} />
                <label style={{ minWidth: 0 }}><span style={lab}>Recebido em</span><input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} style={inp} /></label>
            </div>
            <div>
                <span style={lab}>Próximo pagamento</span>
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>{OPTS.map(([k, l, d]) => <button key={k} type="button" aria-pressed={due === d} onClick={() => { haptic("tick"); setDue(d); }} style={{ ...chipA2(due === d), flex: 1, padding: "0 4px" }}>{l}</button>)}</div>
                <input type="date" aria-label="Outra data" value={due} onChange={(e) => setDue(e.target.value)} style={inp} />
                <span style={{ ...hint, display: "block", marginTop: 8 }}>{b.due ? "Contado da data combinada, " + fmtDay(b.due) + ". Se quiser, escolha outro dia." : "Escolha a data que vocês combinaram."}</span>
            </div>
            <button type="button" disabled={!v} onClick={() => { haptic("confirm"); onSave({ billing: withPayment(b, { id: uid(), date, value: v, due }) }); onClose(); }} style={{ ...btnPrimary, background: v ? C.text : C.raised, color: v ? C.bg : C.text4 }}>{v ? "Confirmar " + brl(v) : "Coloque o valor"}</button>
        </Sheet>
    );
}

// abre a gaveta certa por cima de qualquer tela (Mensalidades ou a ficha do aluno)
function BillingFlow({ student, start = "edit", onSave, onClose }) {
    const [mode, setMode] = useState(start);
    if (!student) return null;
    return mode === "pay" ? <PaySheet student={student} onSave={onSave} onClose={onClose} /> : <BillingSheet student={student} onSave={onSave} onClose={onClose} onPay={() => setMode("pay")} />;
}

// lembrete automático: uma linha só dele na nuvem ("billing"), lida pelas funções student e push
function AutoBill({ demo, students }) {
    const [cfg, setCfg] = useState(null); // null = carregando
    const [open, setOpen] = useState(false);
    const [pix, setPix] = useState(""), [nome, setNome] = useState("");
    const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
    const load = async () => {
        setMsg("");
        try {
            if (demo) { setCfg({}); return; }
            const { data, error } = await sb.from("cancio").select("data").eq("id", "billing").maybeSingle();
            if (error) throw error;
            const c = (data && data.data) || {}; setCfg(c); setPix(c.pix || ""); setNome(c.pixName || "");
        } catch (e) { setMsg("Não deu pra ver o lembrete automático. Confira a internet."); }
    };
    useEffect(() => { load(); }, []);
    const save = async (on) => {
        const next = { on, pix: pix.trim(), pixName: nome.trim(), at: Date.now() };
        setBusy(true); setMsg("");
        try {
            if (!demo) { const { error } = await sb.from("cancio").upsert({ id: "billing", data: next }); if (error) throw error; }
            haptic("confirm"); setCfg(next); setOpen(false);
        } catch (e) { setMsg("Não deu pra salvar. Confira a internet e tente de novo."); }
        setBusy(false);
    };
    const on = !!(cfg && cfg.on);
    const n = students.filter((s) => (s.billing || {}).status === "pagante" && s.billing.due).length;
    return (
        <div style={{ marginTop: 12, padding: "14px 16px", borderRadius: 14, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}`, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 17, fontWeight: 700 }}>Lembrete automático</span>
                    <span style={{ fontSize: 14, color: C.text3 }}>{!cfg ? (msg ? "Sem conexão" : "Carregando") : on ? "Ligado. " + (n === 0 ? "Nenhum pagante com data ainda." : n === 1 ? "O app lembra 1 aluno." : "O app lembra " + n + " alunos.") : "Desligado. O pagante só vê a contagem de dias."}</span>
                </span>
                {cfg ? <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={{ ...btnOutline, ...small }}>{open ? "Fechar" : on ? "Ajustar" : "Ligar"}</button> : msg && <button type="button" onClick={load} style={{ ...btnOutline, ...small }}>Tentar</button>}
            </div>
            {open && (
                <>
                    <span style={hint}>O pagante com data combinada já vê na tela Hoje quantos dias faltam pra renovar o plano: uma linha discreta e, na última semana, um cartão em destaque. Com o lembrete ligado, ele também vê o seu Pix, pode avisar que pagou e, se passar da data, o app mostra que está em aberto. Quem ligou os avisos recebe no celular: 3 dias antes, no dia, 2 dias depois e uma vez por semana. Cortesia e pausado não veem nada.</span>
                    <label><span style={lab}>Sua chave Pix</span><input value={pix} onChange={(e) => setPix(e.target.value)} maxLength={80} autoCapitalize="none" autoCorrect="off" placeholder="CPF, celular, e-mail ou aleatória" style={inp} /></label>
                    <label><span style={lab}>Nome que aparece no Pix</span><input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} style={inp} /></label>
                    <button type="button" disabled={busy || !pix.trim()} onClick={() => save(true)} style={{ ...btnPrimary, background: pix.trim() ? C.text : C.raised, color: pix.trim() ? C.bg : C.text4 }}>{busy ? "Salvando" : !pix.trim() ? "Coloque a chave Pix" : on ? "Salvar" : "Ligar lembrete"}</button>
                    {on && <button type="button" disabled={busy} onClick={() => save(false)} style={{ ...btnText, alignSelf: "center", color: C.accent }}>Desligar</button>}
                </>
            )}
            {msg && <span role="status" style={hint}>{msg}</span>}
        </div>
    );
}

const GROUPS = [["disse", "Disseram que pagaram"], ["atrasado", "Atrasados"], ["semdata", "Falta combinar a data"], ["logo", "Vencem em até 7 dias"], ["emdia", "Em dia"], ["rever", "Cortesias pra rever"], ["sem", "Sem etiqueta"], ["cortesia", "Cortesia"], ["pausado", "Pausados"]];

function MensalidadesV3({ students, onBack, onOpen, onPay, onRemind, onNotPaid, demo }) {
    const today = todayISO();
    const [ym, setYm] = useState(today.slice(0, 7));
    const [listOpen, setListOpen] = useState(false);
    const m = monthMoney(students, ym), now = ym === today.slice(0, 7);
    const move = (n) => { haptic("tick"); setYm(addMonths(ym + "-01", n).slice(0, 7)); };
    const rows = students.map((s) => ({ s, i: billInfo(s, today) }));
    const [y, mo] = ym.split("-").map(Number);
    const arrow = { width: 44, height: 44, border: "none", background: "none", color: C.text2, fontSize: 22, cursor: "pointer" };
    return (
        <div style={{ display: "flex", flexDirection: "column", color: C.text, ...BODY }}>
            <button type="button" onClick={onBack} style={{ ...btnText, alignSelf: "flex-start", color: C.text3 }}>‹ Voltar</button>
            <h1 style={{ ...H1, marginTop: 4 }}>Mensalidades</h1>
            <div style={{ marginTop: 18, padding: "6px 16px 14px", borderRadius: 14, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}` }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "0 -14px" }}>
                    <button type="button" aria-label="Mês anterior" onClick={() => move(-1)} style={arrow}>‹</button>
                    <span style={{ ...LAB, color: C.text2 }}>{MOL[mo - 1] + " " + y}</span>
                    <button type="button" aria-label="Próximo mês" onClick={() => move(1)} style={arrow}>›</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 12, marginTop: 4 }}>
                    <span style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={LAB}>Recebido</span><span style={{ ...NUMF, fontSize: 30, lineHeight: 1 }}>{brl(m.got)}</span></span>
                    <span style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={LAB}>{now ? "A receber" : "Combinado até lá"}</span><span style={{ ...NUMF, fontSize: 30, lineHeight: 1, color: C.text2 }}>{brl(m.open)}</span></span>
                </div>
                {m.noValue > 0 && <span style={{ ...hint, display: "block", marginTop: 10 }}>{m.noValue === 1 ? "1 pagante está sem valor e fica fora da soma." : m.noValue + " pagantes estão sem valor e ficam fora da soma."}</span>}
                {m.items.length > 0 && <button type="button" aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)} style={{ ...btnText, marginTop: 6, fontSize: 14 }}>{listOpen ? "Esconder recebidos" : "Ver " + m.items.length + (m.items.length === 1 ? " recebido" : " recebidos")}</button>}
                {listOpen && m.items.map(({ s, p }) => <div key={p.id} style={{ display: "flex", gap: 10, minHeight: 40, alignItems: "center", borderTop: `1px solid ${C.line}`, fontSize: 15 }}><span style={{ flex: 1, minWidth: 0 }}>{s.name}</span><span style={{ color: C.text3 }}>{fmtDay(p.date)}</span><span style={{ ...NUMF, fontSize: 16 }}>{p.value ? brl(p.value) : "–"}</span></div>)}
            </div>
            <AutoBill demo={demo} students={students} />
            {GROUPS.map(([g, label]) => {
                const list = rows.filter((r) => r.i.g === g).sort((a, b) => { const x = (a.s.billing || {}).due || "", z = (b.s.billing || {}).due || ""; return x === z ? a.s.name.localeCompare(b.s.name, "pt-BR") : x < z ? -1 : 1; });
                if (!list.length) return null;
                const act = g === "disse" || g === "atrasado" || g === "logo" || g === "semdata";
                return (
                    <section key={g} style={{ marginTop: 26 }}>
                        <span style={{ ...lab, paddingBottom: 8, borderBottom: `1px solid ${C.line}`, color: g === "atrasado" ? C.accent : C.text3 }}>{label} ({list.length})</span>
                        {list.map(({ s, i }) => (
                            <div key={s.id} style={{ borderBottom: `1px solid ${C.line}`, padding: "10px 0" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <button type="button" onClick={() => onOpen(s.id)} style={{ flex: 1, minWidth: 0, minHeight: 48, display: "flex", alignItems: "center", gap: 12, padding: 0, border: "none", background: "none", color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                                        <PersonAvatar photo={s.photo} name={s.name} size={40} />
                                        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                                            <span style={{ fontSize: 17, fontWeight: 700 }}>{s.name}</span>
                                            <span style={{ fontSize: 14, color: g === "atrasado" ? C.accent : C.text3 }}>{g === "sem" ? memberKind(s) : i.line}</span>
                                            {(s.billing || {}).note && <span style={{ fontSize: 14, color: C.text3 }}>{s.billing.note}</span>}
                                        </span>
                                    </button>
                                    {!act && <button type="button" onClick={() => onOpen(s.id)} style={{ ...btnText, flex: "none", fontSize: 14 }}>{g === "sem" ? "Etiquetar" : "Mudar"}</button>}
                                </div>
                                {act && (
                                    <div style={{ display: "flex", gap: 8, marginTop: 8, paddingLeft: 52 }}>
                                        <button type="button" onClick={() => onPay(s.id)} style={{ ...btnPrimary, ...small }}>Recebi</button>
                                        {g === "disse" ? <button type="button" onClick={() => onNotPaid(s.id)} style={{ ...btnOutline, ...small }}>Não caiu</button> : (
                                            <>
                                                <button type="button" onClick={() => onOpen(s.id)} style={{ ...btnOutline, ...small }}>Mudar data</button>
                                                <button type="button" onClick={() => onRemind(s.id)} style={{ ...btnOutline, ...small }}>Lembrar</button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </section>
                );
            })}
            <span style={{ ...hint, marginTop: 22 }}>Suas anotações e o histórico de pagamentos ficam só com você. O botão Lembrar abre a conversa com o texto pronto, e só vai quando você enviar.</span>
        </div>
    );
}

export { MensalidadesV3, BillingFlow };
