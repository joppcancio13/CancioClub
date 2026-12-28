import { C, F } from "./tokens";

// Estilo A2 (dez/2026): Archivo condensado nos títulos, rótulos, números e ações; corpo a 87,5%.
// Sem gradientes, sem pílulas, raios de 10 a 14, rótulos em caixa alta.
const LAB = { fontFamily: F.display, fontSize: 13, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase", color: C.text3 };
const ACT = { fontFamily: F.display, fontSize: 15, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase" };
const H1 = { margin: 0, fontFamily: F.display, fontSize: 40, lineHeight: 1, fontWeight: 900, fontStretch: "75%", textTransform: "uppercase" };
const H2 = { margin: 0, fontFamily: F.display, fontSize: 26, lineHeight: 1, fontWeight: 900, fontStretch: "75%", textTransform: "uppercase" };
const NUMF = { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums" };
const BODY = { fontFamily: F.body, fontStretch: "87.5%" };
const LINE = { borderBottom: `1px solid ${C.line}` };

const chipA2 = (on) => ({ flex: "none", minHeight: 44, padding: "0 14px", borderRadius: 10, border: "none", cursor: "pointer", ...ACT, fontSize: 14, ...(on ? { background: C.text, color: C.bg } : { background: "transparent", color: C.text2, boxShadow: `inset 0 0 0 1px ${C.outline}` }) });
const btnPrimary = { height: 52, padding: "0 18px", borderRadius: 14, border: "none", background: C.text, color: C.bg, cursor: "pointer", ...ACT };
const btnOutline = { height: 52, padding: "0 18px", borderRadius: 14, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, cursor: "pointer", ...ACT };
const btnText = { minHeight: 44, padding: "0 2px", border: "none", background: "none", color: C.text2, cursor: "pointer", ...ACT };
const field = { boxSizing: "border-box", height: 48, padding: "0 14px", border: "none", borderRadius: 10, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}`, color: C.text, fontFamily: F.body, fontStretch: "87.5%", fontSize: 16, fontWeight: 500, outline: "none" };

export { LAB, ACT, H1, H2, NUMF, BODY, LINE, chipA2, btnPrimary, btnOutline, btnText, field };
