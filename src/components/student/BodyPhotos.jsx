import React, { useState } from "react";
import { createPortal } from "react-dom";
import { C, F, KICKER } from "../../styles/tokens";
import { Icon } from "../shared/Icon";
import { haptic } from "../../utils/misc";

// Corpo com corpo (18/nov): fotos de corpo do aluno — as da reavaliação e as que ele tira aqui.
// 30/nov (pedido do professor: "só consigo colocar uma de cada vez, e são pelo menos 3 posições"):
// cada sessão de fotos tem FRENTE, LADO e COSTAS. Dá pra escolher as três de uma vez na galeria (vão
// na ordem) ou tocar em cada espaço. O "antes e agora" compara a mesma posição.

const POSES = [["frente", "Frente"], ["lado", "Lado"], ["costas", "Costas"]];
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dShort = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return d + " " + MO[m - 1] + (y !== new Date().getFullYear() ? " " + y : ""); };
// 640 px, JPEG: cada foto fica com ~40–60 KB e vai junto com a ficha do aluno
const readPhoto = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const S = 640, c = document.createElement("canvas"); const k = Math.min(1, S / Math.max(img.width, img.height)); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.74)); }; img.src = r.result; }; r.readAsDataURL(file); });
const poseOf = (p) => (POSES.some(([k]) => k === p.pose) ? p.pose : "frente"); // fotos antigas (sem posição) contam como frente
const poseLabel = (k) => (POSES.find(([x]) => x === k) || POSES[0])[1];

// gaveta "Fotos de hoje": três espaços, um por posição
function TodaySheet({ onSave, onClose }) {
    const [shots, setShots] = useState({}); // pose -> dataURL
    const [busy, setBusy] = useState(false);
    const fill = async (files, startPose) => {
        const list = Array.from(files || []).slice(0, 3); if (!list.length) return;
        setBusy(true);
        try {
            const imgs = await Promise.all(list.map(readPhoto));
            setShots((cur) => {
                const next = { ...cur };
                if (startPose) { next[startPose] = imgs[0]; return next; }
                // várias de uma vez: preenche os espaços vazios na ordem Frente, Lado, Costas
                let i = 0; POSES.forEach(([k]) => { if (!next[k] && i < imgs.length) next[k] = imgs[i++]; });
                return next;
            });
            haptic("tick");
        } catch (e) { }
        setBusy(false);
    };
    const n = Object.keys(shots).length;
    return createPortal(
        <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 140, background: "rgba(5,6,10,.6)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
            <div role="dialog" aria-label="Fotos de hoje" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 560, background: C.panel, borderRadius: "24px 24px 0 0", padding: "18px 16px calc(env(safe-area-inset-bottom, 0px) + 18px)", display: "flex", flexDirection: "column", gap: 14, fontFamily: F.body, color: C.text }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontFamily: F.display, fontSize: 18, fontWeight: 900, fontStretch: "125%" }}>FOTOS DE HOJE</span>
                    <button type="button" onClick={onClose} style={{ minHeight: 44, padding: "0 4px", border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" }}>Cancelar</button>
                </div>
                <span style={{ fontSize: 13, color: C.text3, lineHeight: 1.45 }}>Mesma luz, mesmo lugar, corpo inteiro. Toque em cada posição ou escolha as três de uma vez.</span>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                    {POSES.map(([k, l]) => (
                        <label key={k} style={{ position: "relative", aspectRatio: "3 / 4", borderRadius: 14, overflow: "hidden", cursor: "pointer", background: C.bg, boxShadow: shots[k] ? "none" : `inset 0 0 0 1.5px ${C.outline}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
                            {shots[k]
                                ? <img src={shots[k]} alt={l} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                                : <><Icon name="plus" size={20} color={C.text3} /><span style={{ fontSize: 13, fontWeight: 700, color: C.text2 }}>{l}</span></>}
                            {shots[k] && <span style={{ position: "absolute", left: 6, bottom: 6, padding: "3px 8px", borderRadius: 999, background: "rgba(5,6,10,.72)", fontSize: 11, fontWeight: 700 }}>{l}</span>}
                            <input type="file" accept="image/*" aria-label={"Foto de " + l.toLowerCase()} onChange={(e) => { fill(e.target.files, k); e.target.value = ""; }} style={{ display: "none" }} />
                        </label>
                    ))}
                </div>
                <label style={{ minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, boxShadow: `inset 0 0 0 1px ${C.outline}`, color: C.text, fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: busy ? 0.6 : 1 }}>
                    <Icon name="plus" size={16} color={C.text} />{busy ? "Preparando…" : "Escolher as 3 da galeria"}
                    <input type="file" accept="image/*" multiple onChange={(e) => { fill(e.target.files, null); e.target.value = ""; }} disabled={busy} style={{ display: "none" }} />
                </label>
                <button type="button" disabled={!n || busy} onClick={() => { haptic("confirm"); onSave(POSES.filter(([k]) => shots[k]).map(([k]) => ({ pose: k, img: shots[k] }))); }}
                    style={{ height: 54, borderRadius: 16, border: "none", background: n ? C.text : C.raised, color: n ? C.bg : C.text4, fontFamily: F.body, fontWeight: 800, fontSize: 15, cursor: n ? "pointer" : "default" }}>
                    {n === 0 ? "Escolha as fotos" : n === 3 ? "Salvar as 3 fotos" : "Salvar " + n + (n === 1 ? " foto" : " fotos")}
                </button>
            </div>
        </div>,
        document.body
    );
}

function BodyPhotos({ photos, onAdd, onRemove }) {
    const [view, setView] = useState(null);
    const [adding, setAdding] = useState(false);
    const all = [...photos].sort((a, b) => (a.date < b.date ? -1 : 1));
    // a posição que aparece no "antes e agora": a primeira que tiver foto, a não ser que o aluno escolha outra
    const posesWith = POSES.filter(([k]) => all.some((p) => poseOf(p) === k)).map(([k]) => k);
    const [pose, setPose] = useState(null);
    const curPose = pose && posesWith.includes(pose) ? pose : posesWith[0] || "frente";
    const list = all.filter((p) => poseOf(p) === curPose);
    const first = list[0], last = list[list.length - 1];
    const days = [...new Set(all.map((p) => String(p.date).slice(0, 10)))].sort().reverse();
    const frame = (p, label) => (
        <button type="button" onClick={() => setView(p)} style={{ position: "relative", flex: 1, minWidth: 0, aspectRatio: "3 / 4", borderRadius: 14, overflow: "hidden", border: "none", padding: 0, background: C.panel, cursor: "zoom-in" }}>
            <img src={p.img} alt={label + " · " + dShort(p.date)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            <span style={{ position: "absolute", left: 8, bottom: 8, padding: "4px 8px", borderRadius: 999, background: "rgba(5,6,10,.72)", color: C.text, fontFamily: F.body, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em" }}>{label} · {dShort(p.date)}</span>
        </button>
    );
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {posesWith.length > 1 && (
                <div role="tablist" aria-label="Posição" style={{ alignSelf: "flex-start", display: "inline-flex", gap: 4, padding: 4, borderRadius: 999, background: C.panel }}>
                    {POSES.filter(([k]) => posesWith.includes(k)).map(([k, l]) => (
                        <button key={k} type="button" role="tab" aria-selected={curPose === k} onClick={() => setPose(k)} style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, border: "none", background: curPose === k ? C.text : "transparent", color: curPose === k ? C.bg : C.text3, fontFamily: F.body, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{l}</button>
                    ))}
                </div>
            )}
            {list.length >= 2 ? (
                <div style={{ display: "flex", gap: 8 }}>{frame(first, "ANTES")}{frame(last, "AGORA")}</div>
            ) : list.length === 1 ? (
                <div style={{ display: "flex", gap: 8 }}>
                    {frame(first, "INÍCIO")}
                    <div style={{ flex: 1, aspectRatio: "3 / 4", borderRadius: 14, boxShadow: `inset 0 0 0 1px ${C.outline}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, padding: 14, textAlign: "center", color: C.text3, fontFamily: F.body, fontSize: 13, lineHeight: 1.4 }}>
                        <Icon name="calendar" size={22} color={C.text3} />Tire de novo daqui a umas semanas pra comparar
                    </div>
                </div>
            ) : (
                <div style={{ padding: "22px 16px", borderRadius: 16, boxShadow: `inset 0 0 0 1px ${C.outline}`, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center", fontFamily: F.body }}>
                    <Icon name="user" size={28} color={C.text3} />
                    <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Suas primeiras fotos de corpo</span>
                    <span style={{ fontSize: 13, color: C.text3, lineHeight: 1.45, maxWidth: 300 }}>Frente, lado e costas. Mesma luz e mesma pose de tempos em tempos: daqui a um mês você compara lado a lado. Só você e seu professor veem.</span>
                </div>
            )}
            {/* sessões de fotos, da mais nova pra mais velha */}
            {days.length > 1 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {days.map((d) => (
                        <div key={d} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ width: 58, flex: "none", fontSize: 13, color: C.text3 }}>{dShort(d)}</span>
                            <div style={{ display: "flex", gap: 6 }}>
                                {all.filter((p) => String(p.date).slice(0, 10) === d).sort((a, b) => POSES.findIndex(([k]) => k === poseOf(a)) - POSES.findIndex(([k]) => k === poseOf(b))).map((p) => (
                                    <button key={p.id} type="button" onClick={() => setView(p)} aria-label={poseLabel(poseOf(p)) + " · " + dShort(p.date)} style={{ width: 48, height: 64, borderRadius: 10, overflow: "hidden", border: "none", padding: 0, cursor: "pointer", background: C.panel }}>
                                        <img src={p.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <button type="button" onClick={() => setAdding(true)} style={{ minHeight: 52, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, border: "none", background: all.length ? "transparent" : C.text, boxShadow: all.length ? `inset 0 0 0 1px ${C.outline}` : "none", color: all.length ? C.text : C.bg, fontFamily: F.body, fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
                <Icon name="plus" size={16} color={all.length ? C.text : C.bg} />{all.length ? "Fotos de hoje" : "Tirar as primeiras fotos"}
            </button>
            {adding && <TodaySheet onClose={() => setAdding(false)} onSave={(items) => { onAdd(items); setAdding(false); setPose(items[0] && items[0].pose); }} />}
            {view && createPortal(
                <div role="dialog" aria-modal="true" aria-label={"Foto de " + dShort(view.date)} onClick={() => setView(null)} style={{ position: "fixed", inset: 0, zIndex: 140, background: "rgba(5,6,10,.94)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: "calc(env(safe-area-inset-top) + 20px) 20px calc(env(safe-area-inset-bottom) + 20px)" }}>
                    <img src={view.img} alt="" style={{ maxWidth: "100%", maxHeight: "74vh", borderRadius: 16, objectFit: "contain" }} />
                    <span style={{ ...KICKER, color: C.text2 }}>{poseLabel(poseOf(view))} · {dShort(view.date)}{view.source === "reav" ? " · reavaliação" : ""}</span>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button type="button" onClick={() => setView(null)} style={{ minHeight: 44, padding: "0 18px", borderRadius: 999, border: "none", background: C.text, color: C.bg, fontFamily: F.body, fontWeight: 800, fontSize: 13, cursor: "pointer" }}>Fechar</button>
                        {view.source === "own" && onRemove && <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(view.id); setView(null); }} style={{ minHeight: 44, padding: "0 18px", borderRadius: 999, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.accentLine}`, color: C.accent, fontFamily: F.body, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Apagar foto</button>}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

export { BodyPhotos };
