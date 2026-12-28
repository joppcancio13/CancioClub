import React, { useState } from "react";
import { C } from "../../styles/tokens";
import { LAB, H2, NUMF, BODY, ACT, btnPrimary, btnOutline, btnText } from "../../styles/a2";
import { haptic } from "../../utils/misc";
import { brl, dayLong, billMoment } from "../../utils/billing";

// Pagamento do aluno (v99): o app lembra no lugar do professor. v100: a contagem de dias
// pra renovar o plano fica sempre no Hoje; de 3 dias antes em diante ganha destaque, até o professor confirmar. Nada no treino é bloqueado.
function BillCard({ bill, onOpen }) {
    const m = billMoment(bill);
    if (!m.show) return null;
    const sub = m.sub.charAt(0).toUpperCase() + m.sub.slice(1);
    if (!m.near) return (
        <button type="button" className="cc-tap" onClick={onOpen} style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", gap: 14, textAlign: "left", padding: "0 0 14px", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, cursor: "pointer", ...BODY }}>
            <span aria-hidden="true" style={{ ...NUMF, flex: "none", fontSize: 38, lineHeight: 1 }}>{m.days}</span>
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span aria-label={m.title} style={{ fontSize: 16, fontWeight: 700 }}>dias pra renovar o plano</span>
                <span style={{ fontSize: 14, color: C.text3 }}>{sub}</span>
            </span>
            <span style={{ flex: "none", ...ACT, color: C.text3 }}>Ver</span>
        </button>
    );
    return (
        <button type="button" className="cc-tap" onClick={onOpen} style={{ position: "relative", width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 12, textAlign: "left", padding: "12px 14px", borderRadius: 14, border: "none", background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}`, color: C.text, cursor: "pointer", ...BODY }}>
            <span aria-hidden="true" style={{ flex: "none", width: 8, height: 8, borderRadius: "50%", background: m.late ? C.accent : C.silver }} />
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 17, fontWeight: 800 }}>{m.title}</span>
                <span style={{ fontSize: 14, color: C.text3 }}>{sub}</span>
            </span>
            <span style={{ flex: "none", ...ACT, color: C.silver }}>{bill.claimed || bill.on === false ? "Ver" : "Renovar"}</span>
        </button>
    );
}

async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; }
}

function BillPaySheet({ bill, onPaid, onTalk, onClose }) {
    const [copied, setCopied] = useState(null);
    const m = billMoment(bill);
    return (
        <div role="dialog" aria-modal="true" aria-label="Renovar o plano" style={{ position: "fixed", inset: 0, zIndex: 135, color: C.text, ...BODY }}>
            <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(5,6,10,.72)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxWidth: 620, margin: "0 auto", boxSizing: "border-box", borderRadius: "14px 14px 0 0", background: C.panel, boxShadow: `inset 0 1px 0 ${C.line}`, padding: "16px 20px calc(20px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", gap: 16, maxHeight: "90dvh", overflowY: "auto" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                    <span style={H2}>Renovar o plano</span>
                    <button type="button" onClick={onClose} style={{ ...btnText, color: C.text3 }}>Fechar</button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {bill.value && <span style={{ ...NUMF, fontSize: 44, lineHeight: 1 }}>{brl(bill.value)}</span>}
                    <span style={{ fontSize: 16, color: m.late && !bill.claimed ? C.accent : C.text2 }}>Combinado pra {dayLong(bill.due)}{m.days > 1 && !bill.claimed ? ", daqui a " + m.days + " dias" : ""}</span>
                </div>
                {bill.pix ? (
                    <div>
                        <span style={{ ...LAB, display: "block" }}>Chave Pix</span>
                        <span style={{ display: "block", marginTop: 8, fontSize: 18, fontWeight: 700, overflowWrap: "anywhere", userSelect: "all" }}>{bill.pix}</span>
                        {bill.pixName && <span style={{ display: "block", marginTop: 2, fontSize: 14, color: C.text3 }}>Em nome de {bill.pixName}</span>}
                        <button type="button" onClick={async () => { haptic("tick"); setCopied(await copyText(bill.pix)); }} style={{ ...btnOutline, width: "100%", marginTop: 12 }}>{copied ? "Chave copiada" : "Copiar chave"}</button>
                        {copied === false && <span role="status" style={{ display: "block", marginTop: 8, fontSize: 14, color: C.text3 }}>Não deu pra copiar. Segure o dedo na chave pra selecionar.</span>}
                    </div>
                ) : bill.claimed ? null : <span style={{ fontSize: 15, color: C.text3 }}>Combine com o professor como fazer o pagamento.</span>}
                {bill.claimed
                    ? <span role="status" style={{ fontSize: 15, lineHeight: 1.4, color: C.text2 }}>Você avisou que pagou. Agora é só o professor confirmar.</span>
                    : bill.on === false ? null : <button type="button" onClick={() => { haptic("confirm"); onPaid(); }} style={btnPrimary}>Já paguei</button>}
                <button type="button" onClick={onTalk} style={{ ...btnText, alignSelf: "center" }}>{bill.claimed ? "Falar com o professor" : "Preciso mudar a data"}</button>
            </div>
        </div>
    );
}

export { BillCard, BillPaySheet };
