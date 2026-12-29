import React from "react";
import { C } from "../../styles/tokens";
import { LAB } from "../../styles/a2";
import { formOf } from "../../utils/cycles";

// A semana do ciclo no exercício aberto (v105): em que semana está, como fazer e por quê
function CycleNote({ wk, big }) {
    if (!wk) return null;
    const box = { padding: "2px 0 2px 12px", boxShadow: "inset 2px 0 0 " + C.text2, display: "flex", flexDirection: "column", gap: 3, fontSize: big ? 15 : 14, lineHeight: 1.4, color: C.text2 };
    if (wk.over) return <div style={box}><span style={LAB}>Ciclo terminado</span><span>Combine com o professor o próximo.</span></div>;
    const f = formOf(wk.mv, wk.form);
    return <div style={box}><span style={LAB}>{"Semana " + (wk.i + 1) + " de " + wk.n + ", " + String(wk.focus || "").toLowerCase()}</span><span>{f.cue}</span>{wk.form !== "main" && !big && <span style={{ color: C.text3 }}>{f.why}</span>}</div>;
}

export { CycleNote };
