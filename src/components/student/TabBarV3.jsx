import React from "react";
import { C, F } from "../../styles/tokens";

// Barra de abas do aluno. A2 (21/dez): barra reta colada embaixo, como nos apps do celular,
// rótulos em maiúsculas na Archivo estreita. Antes era uma pílula flutuante (14c).
// Ícones desenhados aqui (traço do Phosphor) pra irem dentro do build: o app precisa funcionar offline.
const ICONS = {
    hoje: "M208 32h-24v-8a8 8 0 0 0-16 0v8H88v-8a8 8 0 0 0-16 0v8H48a16 16 0 0 0-16 16v160a16 16 0 0 0 16 16h160a16 16 0 0 0 16-16V48a16 16 0 0 0-16-16Zm0 176H48V88h160Zm0-136H48V48h24v8a8 8 0 0 0 16 0v-8h80v8a8 8 0 0 0 16 0v-8h24Z",
    treino: "M248 120h-8V88a16 16 0 0 0-16-16h-16v-8a16 16 0 0 0-16-16h-24a16 16 0 0 0-16 16v56h-48V64a16 16 0 0 0-16-16H64a16 16 0 0 0-16 16v8H32a16 16 0 0 0-16 16v32H8a8 8 0 0 0 0 16h8v32a16 16 0 0 0 16 16h16v8a16 16 0 0 0 16 16h24a16 16 0 0 0 16-16v-56h48v56a16 16 0 0 0 16 16h24a16 16 0 0 0 16-16v-8h16a16 16 0 0 0 16-16v-32h8a8 8 0 0 0 0-16ZM32 168V88h16v80Zm56 24H64V64h24Zm104 0h-24V64h24Zm32-24h-16V88h16Z",
    recados: "M128 24a104 104 0 0 0-91.82 152.88l-11.35 34.05a16 16 0 0 0 20.24 20.24l34.05-11.35A104 104 0 1 0 128 24Zm0 192a87.87 87.87 0 0 1-44.06-11.81 8 8 0 0 0-6.54-.67L40 216l12.47-37.4a8 8 0 0 0-.66-6.54A88 88 0 1 1 128 216Z",
    perfil: "M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24ZM74.08 197.5a64 64 0 0 1 107.84 0 87.83 87.83 0 0 1-107.84 0ZM96 120a32 32 0 1 1 32 32 32 32 0 0 1-32-32Zm97.76 66.41a79.66 79.66 0 0 0-36.06-28.75 48 48 0 1 0-59.4 0 79.66 79.66 0 0 0-36.06 28.75 88 88 0 1 1 131.52 0Z",
};
const TABS = [["hoje", "Hoje"], ["treino", "Treino"], ["recados", "Recados"], ["perfil", "Perfil"]];

function TabBarV3({ active, onChange, badge, hidden }) {
    return (
        <nav aria-label="Seções" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 98, background: C.bg, borderTop: "1px solid " + C.line, paddingBottom: "env(safe-area-inset-bottom, 0px)", transform: hidden ? "translateY(110%)" : "none", opacity: hidden ? 0 : 1, transition: "transform .25s ease, opacity .2s ease", pointerEvents: hidden ? "none" : "auto" }}>
            <div style={{ maxWidth: 636, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", padding: "6px 8px" }}>
                {TABS.map(([k, label]) => {
                    const on = k === active;
                    return (
                        <button key={k} type="button" onClick={() => onChange(k)} aria-label={label + (k === "recados" && badge > 0 ? ", recado novo" : "")} aria-current={on ? "page" : undefined}
                            style={{ position: "relative", height: 56, padding: 0, border: "none", background: "none", color: on ? C.text : C.text4, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, fontFamily: F.display, fontWeight: on ? 900 : 800, fontStretch: "75%", fontSize: 12, letterSpacing: "0.05em", textTransform: "uppercase", cursor: "pointer" }}>
                            <svg width="22" height="22" viewBox="0 0 256 256" aria-hidden="true"><path fill="currentColor" d={ICONS[k]} /></svg>
                            <span aria-hidden="true">{label}</span>
                            {k === "recados" && badge > 0 && <span aria-hidden="true" style={{ position: "absolute", top: 8, left: "calc(50% + 6px)", width: 9, height: 9, borderRadius: "50%", background: C.warn, boxShadow: "0 0 0 2px " + C.bg }} />}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}

export { TabBarV3 };
