// Instalar o app na tela inicial (v100). No Android o navegador avisa que dá pra instalar (beforeinstallprompt);
// guardamos o aviso pra usar no toque do aluno. No iPhone não existe isso: a tela mostra o passo a passo.
import { isIOS, isStandalone } from "./push";
let evt = null; const subs = new Set(); const tell = () => subs.forEach((f) => f());
const FLAG = "cancio:instalado";
if (typeof window !== "undefined") {
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); evt = e; try { localStorage.removeItem(FLAG); } catch (x) { } tell(); }); // só chega se NÃO estiver instalado
    window.addEventListener("appinstalled", () => { evt = null; try { localStorage.setItem(FLAG, "1"); } catch (x) { } tell(); });
}
const onInstallChange = (f) => { subs.add(f); return () => subs.delete(f); };
const canPromptInstall = () => !!evt;
async function promptInstall() { const e = evt; if (!e) return false; evt = null; e.prompt(); const r = await e.userChoice; tell(); return r && r.outcome === "accepted"; }
const isMobile = () => isIOS() || /android/i.test(navigator.userAgent || "");
const isInstalled = () => { try { return isStandalone() || localStorage.getItem(FLAG) === "1"; } catch (e) { return isStandalone(); } };
// aberto por dentro do Instagram, Facebook...: ali não dá pra instalar nem receber aviso
const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|; wv\)/i.test(navigator.userAgent || "");
export { onInstallChange, canPromptInstall, promptInstall, isMobile, isInstalled, inAppBrowser };
