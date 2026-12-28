import React, { useState } from "react";
import { C, F, KICKER } from "../../styles/tokens";
import { PremiumEmptyState } from "../shared/PremiumEmptyState";
import { StudentMessages, ChatHead, splitContext } from "../student/StudentMessages";
import { PersonAvatar } from "../shared/PersonAvatar";
import { Icon } from "../shared/Icon";
import { LAB, ACT, H1, H2, BODY, btnPrimary, btnOutline, btnText, field } from "../../styles/a2";

// Recados do professor — design v3 (README · Professor 7 "Recados" e "Conversa"): contador de não
// lidos, lista de conversas por aluno e a conversa no mesmo padrão de balões do app da aluna.

const when = (iso) => { const d = new Date(iso); const t = new Date(); return d.toDateString() === t.toDateString() ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(/\./g, ""); };
const initials = (name) => String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
const kicker = LAB;
const divider = { borderBottom: `1px solid ${C.line}` };

function ProfInbox({ messages, students, onReply, onOpen, initialOpen, draft, onOpenFicha, quickReplies, onPin }) {
    const [pinEdit, setPinEdit] = useState(null); // texto do combinado sendo editado
    const [openId, setOpenId] = useState(initialOpen || null);
    const [ready, setReady] = useState(draft); // lembrete pronto: some depois que a conversa fecha
    const [picking, setPicking] = useState(false); // "+ Nova conversa": escolher o aluno
    const [q, setQ] = useState("");
    const by = {};
    messages.forEach((m) => { (by[m.studentId] = by[m.studentId] || []).push(m); });
    const threads = Object.keys(by).map((sid) => { const ms = by[sid]; const last = ms.reduce((a, b) => (a.date > b.date ? a : b)); return { sid, ms, last, unread: ms.filter((m) => !m.read && !m.fromProf).length, st: students.find((x) => x.id === sid) }; }).sort((a, b) => (a.last.date < b.last.date ? 1 : -1));
    // conversa nova (aluno ainda sem recados) também abre — antes o professor não conseguia puxar assunto
    const open = threads.find((t) => t.sid === openId) || (openId && students.some((x) => x.id === openId) ? { sid: openId, ms: [], unread: 0, st: students.find((x) => x.id === openId) } : null);
    const name = (t) => (t.st ? t.st.name : "Aluno removido");

    if (open) return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, ...BODY }}>
            <ChatHead>
                <button type="button" onClick={() => { setOpenId(null); setReady(undefined); }} aria-label="Voltar" style={{ minHeight: 44, minWidth: 32, padding: 0, border: "none", background: "none", color: C.text3, cursor: "pointer", display: "flex", alignItems: "center" }}><Icon name="caretLeft" size={20} stroke={20} /></button>
                <PersonAvatar photo={open.st && open.st.photo} name={name(open)} size={40} />
                <span style={{ flex: 1, minWidth: 0, ...H2, fontSize: 24 }}>{name(open)}</span>
                {open.st && onOpenFicha && <button type="button" onClick={() => onOpenFicha(open.sid)} style={{ ...btnText, flex: "none" }}>Ficha</button>}
            </ChatHead>
            {pinEdit !== null && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <textarea autoFocus value={pinEdit} onChange={(e) => setPinEdit(e.target.value)} rows={3} placeholder="O combinado que fica no topo da conversa" aria-label="Combinado fixado" style={{ ...field, height: "auto", width: "100%", padding: 12, resize: "none", lineHeight: 1.4 }} />
                    <div style={{ display: "flex", gap: 8 }}>
                        <button type="button" onClick={() => { onPin(open.sid, pinEdit.trim() || null); setPinEdit(null); }} style={{ ...btnPrimary, flex: 2, height: 48, borderRadius: 10, padding: 0, fontSize: 14 }}>{pinEdit.trim() ? "Fixar" : "Tirar o combinado"}</button>
                        <button type="button" onClick={() => setPinEdit(null)} style={{ ...btnOutline, flex: 1, height: 48, borderRadius: 10, padding: 0, fontSize: 14 }}>Cancelar</button>
                    </div>
                </div>
            )}
            <StudentMessages key={open.sid} draft={open.sid === initialOpen ? ready : undefined} messages={open.ms} side="prof" pinned={open.st && open.st.pinnedNote ? open.st.pinnedNote.text : null} onEditPin={onPin && pinEdit === null ? () => setPinEdit((open.st && open.st.pinnedNote && open.st.pinnedNote.text) || "") : undefined} quick={(() => { if (!quickReplies) return undefined; const lastIn = [...open.ms].filter((m) => !m.fromProf).sort((a, b) => (a.date < b.date ? -1 : 1)).pop(); return lastIn && splitContext(lastIn.text).link ? quickReplies.serie : quickReplies.geral; })()} onSend={(t) => onReply(t, open.sid)} other={{ name: name(open), photo: open.st && open.st.photo }} placeholder={"Responder " + name(open).split(" ")[0]} emptyText={"Nenhum recado ainda. Escreva pra " + name(open).split(" ")[0] + ". Chega na aba Recados do app."} />
        </div>
    );

    if (picking) {
        const qq = q.trim().toLowerCase();
        const list = students.filter((x) => !qq || String(x.name).toLowerCase().includes(qq)).sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR"));
        return (
            <div style={{ display: "flex", flexDirection: "column", gap: 14, ...BODY }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button type="button" onClick={() => { setPicking(false); setQ(""); }} aria-label="Voltar" style={{ minHeight: 44, minWidth: 32, padding: 0, border: "none", background: "none", color: C.text3, cursor: "pointer", display: "flex", alignItems: "center" }}><Icon name="caretLeft" size={20} stroke={20} /></button>
                    <h1 style={{ ...H1, fontSize: 34 }}>Nova conversa</h1>
                </div>
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar aluno" aria-label="Buscar aluno"
                    type="search" style={{ ...field, width: "100%" }} />
                <div style={{ display: "flex", flexDirection: "column" }}>
                    {list.map((x) => (
                        <button key={x.id} type="button" onClick={() => { setPicking(false); setQ(""); setOpenId(x.id); if (by[x.id] && by[x.id].some((m) => !m.read && !m.fromProf)) onOpen(x.id); }}
                            style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", border: "none", background: "none", ...divider, color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                            <PersonAvatar photo={x.photo} name={x.name} size={40} />
                            <span style={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: 700 }}>{x.name}</span>
                            <span style={{ ...LAB, fontSize: 11 }}>{by[x.id] ? "Já conversam" : ""}</span>
                        </button>
                    ))}
                    {list.length === 0 && <span style={{ fontSize: 13, color: C.text3, padding: "12px 0" }}>Nenhum aluno com esse nome.</span>}
                </div>
            </div>
        );
    }

    const unreadN = threads.reduce((n, t) => n + t.unread, 0);
    return (
        <div style={{ display: "flex", flexDirection: "column", ...BODY }}>
            <span style={{ ...kicker, color: unreadN ? C.text2 : C.text3 }}>{unreadN ? unreadN + (unreadN === 1 ? " não lido" : " não lidos") : "Tudo lido"}</span>
            <div style={{ marginTop: 6, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
                <h1 style={H1}>Recados</h1>
                {students.length > 0 && <button type="button" onClick={() => setPicking(true)} style={{ ...btnText, flex: "none" }}>Nova conversa</button>}
            </div>
            {threads.length === 0 && (
                <div style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 8 }}>
                    <h2 style={H2}>Nenhum recado ainda</h2>
                    <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, fontWeight: 500, color: C.text3 }}>Toque em Nova conversa pra escrever pra um aluno. O recado que ele mandar também aparece aqui.</p>
                </div>
            )}
            <div style={{ marginTop: 16, display: "flex", flexDirection: "column", borderTop: threads.length ? `1px solid ${C.line}` : "none" }}>
                {threads.map((t) => {
                    const { link, body } = splitContext(t.last.text);
                    return (
                        <button key={t.sid} type="button" onClick={() => { setOpenId(t.sid); if (t.unread) onOpen(t.sid); }}
                            style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", border: "none", background: "none", ...divider, color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
                            <PersonAvatar photo={t.st && t.st.photo} name={name(t)} size={44} />
                            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                                <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                                    <span style={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: t.unread ? 800 : 700 }}>{name(t)}</span>
                                    <span style={{ ...LAB, fontSize: 11 }}>{when(t.last.date)}</span>
                                </span>
                                <span style={{ fontSize: 14, fontWeight: 500, color: t.unread ? C.text : C.text3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {(t.last.fromProf ? "Você: " : "") + (link ? String(link).split(" · ")[0] + ". " : "") + body}
                                </span>
                            </span>
                            {t.unread > 0 && <span aria-label={t.unread + " não lidos"} style={{ width: 10, height: 10, flex: "none", borderRadius: "50%", background: C.accent }} />}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export { ProfInbox };
