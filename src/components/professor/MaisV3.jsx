import React from "react";
import { C, F } from "../../styles/tokens";
import { LAB, ACT, H1, BODY, btnText } from "../../styles/a2";
import { PersonAvatar, avatarFromFile } from "../shared/PersonAvatar";
import { Icon } from "../shared/Icon";

// Mais — design v4: Respostas rápidas, Ver demonstração (os Avisos entram com a fase de avisos),
// depois Selo e Backup, e "Sair da conta" separado no fim.
function Row({ title, sub, onClick, open }) {
    return (
        <button type="button" onClick={onClick} aria-expanded={open} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 68, padding: "12px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, textAlign: "left", cursor: "pointer", ...BODY }}>
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 17, fontWeight: 700 }}>{title}</span>
                {sub && <span style={{ fontSize: 14, fontWeight: 500, color: C.text3 }}>{sub}</span>}
            </span>
            <Icon name="caretRight" size={16} color={C.text4} style={{ transform: open ? "rotate(90deg)" : "none" }} />
        </button>
    );
}
const group = { display: "flex", flexDirection: "column", borderTop: `1px solid ${C.line}` };

function MaisV3({ onBilling, billingLine, repliesCount, demo, advOpen, onAvisos, onReplies, onDemo, onSelo, onBackup, onLogout, profPhoto, onProfPhoto, children }) {
    const pick = async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f || !onProfPhoto) return; try { onProfPhoto(await avatarFromFile(f)); } catch (err) { } };
    return (
        <div style={{ display: "flex", flexDirection: "column", color: C.text, ...BODY }}>
            <span style={LAB}>Ajustes</span>
            <h1 style={{ ...H1, marginTop: 6 }}>Mais</h1>
            {onProfPhoto && (
                <label style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 14, padding: "4px 0 14px", cursor: "pointer" }}>
                    <PersonAvatar photo={profPhoto} name="Prof Cancio" size={56} />
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 17, fontWeight: 700 }}>{profPhoto ? "Sua foto" : "Pôr sua foto"}</span>
                        <span style={{ fontSize: 14, fontWeight: 500, color: C.text3 }}>Os alunos veem nos recados</span>
                    </span>
                    <span style={{ ...ACT, color: C.text2 }}>{profPhoto ? "Trocar" : "Escolher"}</span>
                    <input type="file" accept="image/*" onChange={pick} style={{ display: "none" }} />
                </label>
            )}
            <div style={{ ...group, marginTop: onProfPhoto ? 0 : 18 }}>
                {onBilling && <Row title="Mensalidades" sub={billingLine} onClick={onBilling} />}
                {onAvisos && <Row title="Avisos" sub="Dor, recados, fim de treino e reavaliação no celular" onClick={onAvisos} />}
                <Row title="Respostas rápidas" sub={repliesCount + " respostas que aparecem na conversa"} onClick={onReplies} />
                {!demo && <Row title="Ver demonstração" sub="Alunos fictícios pra testar ou mostrar o app. Nada é salvo." onClick={onDemo} />}
            </div>
            <span style={{ ...LAB, marginTop: 28, paddingBottom: 6 }}>Marca e dados</span>
            <div style={{ ...group }}>
                <Row title="Selo Cancio Club" sub="Imagem do selo pra perfil ou redes" onClick={onSelo} />
                <Row title="Backup e restauração" sub="Exportar, importar ou restaurar um aluno" onClick={onBackup} open={advOpen} />
            </div>
            {advOpen && <div style={{ marginTop: 12 }}>{children}</div>}
            {onLogout && (
                <button type="button" onClick={onLogout} style={{ marginTop: 32, height: 52, border: "none", borderRadius: 14, background: "transparent", boxShadow: "inset 0 0 0 1px rgba(232,121,75,.45)", color: C.accent, cursor: "pointer", ...ACT }}>Sair da conta</button>
            )}
        </div>
    );
}

export { MaisV3 };
