import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { C } from "../../styles/tokens";
import { LAB, H2, NUMF, BODY, ACT, btnPrimary, btnText } from "../../styles/a2";
import { haptic } from "../../utils/misc";
import { pushSupported, isIOS, deviceOn, subscribePush, sendTestPush, loadPrefs } from "../../utils/push";
import { onInstallChange, canPromptInstall, promptInstall, isMobile, isInstalled, inAppBrowser } from "../../utils/install";

// Ativar o app (v100): o próprio app leva o aluno a pôr o Cancio Club na tela inicial e a ligar os avisos.
// Fica no Hoje até terminar; a janela abre sozinha na primeira vez e depois no máximo uma vez por semana.
// Quem desligou os avisos de propósito não é chamado de novo.
const KEY = "cancio:ativarEm", WEEK = 7 * 864e5;

async function nextStep(code, skipInstall) {
    if (inAppBrowser()) return "navegador";
    if (isMobile() && !isInstalled() && !skipInstall) return "instalar";
    if (!pushSupported()) return null;
    const on = await deviceOn("student", code);
    if (on === true || on === "off") return null;
    return Notification.permission === "denied" ? "bloqueado" : "avisos";
}
const CARD = {
    navegador: ["Abra no seu navegador", "Por aqui não dá pra instalar o app.", "Ver"],
    instalar: ["Coloque o app na tela inicial", "Abre num toque, em tela cheia.", "Instalar"],
    avisos: ["Ligue os avisos", "Recados do professor, treino do dia e seu plano.", "Ligar"],
    bloqueado: ["Avisos bloqueados", "Veja como liberar no celular.", "Ver"],
};

function Steps({ items }) {
    return <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 14 }}>{items.map((t, i) => <li key={i} style={{ display: "flex", gap: 14, alignItems: "baseline", fontSize: 17, lineHeight: 1.35 }}><span aria-hidden="true" style={{ ...NUMF, flex: "none", width: 20, fontSize: 22, color: C.text3 }}>{i + 1}</span><span>{t}</span></li>)}</ol>;
}

function ActivateCard({ code, ready }) {
    const [step, setStep] = useState(null);
    const [open, setOpen] = useState(false);
    const [skip, setSkip] = useState(false);
    const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [done, setDone] = useState(false);
    const [, tick] = useState(0);
    useEffect(() => {
        let live = true;
        const look = () => { tick((n) => n + 1); nextStep(code, skip).then((s) => { if (live) setStep(s); }); };
        look();
        const off = onInstallChange(look);
        document.addEventListener("visibilitychange", look);
        return () => { live = false; off(); document.removeEventListener("visibilitychange", look); };
    }, [code, skip]);
    // abre sozinha, sem atropelar anamnese, boas-vindas ou o pagamento
    useEffect(() => {
        if (!step || !ready || open) return;
        let last = 0; try { last = Number(localStorage.getItem(KEY)) || 0; } catch (e) { }
        if (Date.now() - last < WEEK) return;
        const t = setTimeout(() => { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { } setOpen(true); }, 1500);
        return () => clearTimeout(t);
    }, [step, ready, open]);
    if (!step && !done) return null;
    const close = () => { setOpen(false); setMsg(""); setSkip(false); setDone(false); };
    const install = async () => { haptic("tick"); setBusy(true); try { await promptInstall(); } catch (e) { } setBusy(false); };
    const turnOn = async () => {
        setBusy(true); setMsg("");
        try {
            await subscribePush("student", { code }, loadPrefs("student") || {});
            haptic("confirm"); setDone(true); setStep(null);
            sendTestPush("student", { code }).catch(() => { });
        } catch (e) { setMsg(e && e.message ? e.message : "Não deu certo. Tente de novo."); nextStep(code, skip).then(setStep); }
        setBusy(false);
    };
    const ios = isIOS(), prompt = canPromptInstall();
    const p = { margin: 0, fontSize: 16, lineHeight: 1.45, color: C.text2 };
    const s = done ? "pronto" : step, two = isMobile() && !inAppBrowser();
    const title = { navegador: "Abra no navegador", instalar: "Coloque na tela inicial", avisos: "Ligue os avisos", bloqueado: "Libere os avisos", pronto: "Tudo pronto" }[s];
    return (
        <>
            {step && (
                <button type="button" className="cc-tap" onClick={() => { haptic("tick"); setOpen(true); }} style={{ position: "relative", width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 12, textAlign: "left", padding: "12px 14px", borderRadius: 14, border: "none", background: "none", boxShadow: `inset 0 0 0 1px ${C.line}`, color: C.text, cursor: "pointer", ...BODY }}>
                    <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}><span style={{ fontSize: 17, fontWeight: 800 }}>{CARD[step][0]}</span><span style={{ fontSize: 14, color: C.text3 }}>{CARD[step][1]}</span></span>
                    <span style={{ flex: "none", ...ACT, color: C.silver }}>{CARD[step][2]}</span>
                </button>
            )}
            {open && createPortal( // no body: dentro da tela a barra de abas ficaria por cima
                <div role="dialog" aria-modal="true" aria-label="Ativar o app" style={{ position: "fixed", inset: 0, zIndex: 135, color: C.text, ...BODY }}>
                    <div onClick={close} style={{ position: "absolute", inset: 0, background: "rgba(5,6,10,.72)" }} />
                    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxWidth: 620, margin: "0 auto", boxSizing: "border-box", borderRadius: "14px 14px 0 0", background: C.panel, boxShadow: `inset 0 1px 0 ${C.line}`, padding: "20px 20px calc(16px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", gap: 18, maxHeight: "90dvh", overflowY: "auto" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {two && !done && s !== "bloqueado" && <span style={LAB}>{s === "instalar" ? "Passo 1 de 2" : "Passo 2 de 2"}</span>}
                            <h2 style={H2}>{title}</h2>
                        </div>
                        {s === "navegador" && <><p style={p}>Você abriu o Cancio Club por dentro de outro aplicativo. Aqui não dá pra instalar nem receber avisos.</p><Steps items={["Toque nos três pontinhos no canto da tela", ios ? "Escolha abrir no Safari ou no navegador" : "Escolha abrir no Chrome ou no navegador"]} /></>}
                        {s === "instalar" && <p style={p}>O Cancio Club fica como um aplicativo no seu celular{ios ? ", e só assim o iPhone deixa ele mandar avisos." : ": abre num toque e em tela cheia."}</p>}
                        {s === "instalar" && (ios
                            ? <Steps items={["Toque em Compartilhar, o quadrado com a seta pra cima", "Escolha Adicionar à Tela de Início e confirme", "Abra o Cancio Club pelo ícone novo e entre com o seu código"]} />
                            : !prompt && <Steps items={["Toque nos três pontinhos do navegador", "Escolha Instalar app ou Adicionar à tela inicial", "Abra o Cancio Club pelo ícone novo"]} />)}
                        {s === "avisos" && <p style={p}>O celular avisa quando o professor responder, quando sua ficha mudar, nos dias de treino e perto de renovar o plano. Você escolhe o que quer receber no Perfil.</p>}
                        {s === "bloqueado" && <><p style={p}>Você não autorizou os avisos antes, então só dá pra liberar pelo celular.</p><Steps items={ios ? ["Abra os Ajustes do iPhone", "Entre em Notificações e escolha Cancio Club", "Ligue Permitir Notificações e volte aqui"] : ["Segure o dedo no ícone do Cancio Club", "Toque em Informações do app e depois em Notificações", "Permita os avisos e volte aqui"]} /></>}
                        {s === "pronto" && <p role="status" style={p}>Os avisos estão ligados neste celular. Um aviso de teste deve chegar em instantes.</p>}
                        {msg && <span role="alert" style={{ fontSize: 14, color: C.accent }}>{msg}</span>}
                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            {s === "instalar" && !ios && prompt && <button type="button" disabled={busy} onClick={install} style={btnPrimary}>Instalar</button>}
                            {s === "avisos" && <button type="button" disabled={busy} onClick={turnOn} style={btnPrimary}>{busy ? "Ligando" : "Ligar avisos"}</button>}
                            {s === "instalar" && !ios && <button type="button" onClick={() => setSkip(true)} style={{ ...btnText, alignSelf: "center" }}>Só ligar os avisos</button>}
                            <button type="button" onClick={close} style={done || s === "navegador" || s === "bloqueado" || (s === "instalar" && ios) ? btnPrimary : { ...btnText, alignSelf: "center", color: C.text3 }}>{done ? "Fechar" : s === "avisos" || (s === "instalar" && !ios) ? "Agora não" : "Entendi"}</button>
                        </div>
                    </div>
                </div>, document.body)}
        </>
    );
}

export { ActivateCard };
