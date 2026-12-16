import React from "react";

// Ícones do app (frente 2 do refinamento, 18/nov): traço único, mesmo peso e grade 256 em todos,
// desenhados aqui (sem pacote externo, pra não pesar o app). Substituem os símbolos de texto
// (›, ★, ×, ⌃) que deixavam cada tela com um sotaque diferente.
const PATHS = {
    caretRight: "M96 48l80 80-80 80",
    caretLeft: "M160 208l-80-80 80-80",
    caretUp: "M48 160l80-80 80 80",
    caretDown: "M208 96l-80 80-80-80",
    check: "M40 144l56 56L216 80",
    x: "M200 56L56 200M56 56l144 144",
    plus: "M40 128h176M128 40v176",
    star: "M128 24l30 68 74 6-56 49 17 72-65-39-65 39 17-72-56-49 74-6z",
    chat: "M216 48H40a8 8 0 0 0-8 8v128a8 8 0 0 0 8 8h40v40l48-40h88a8 8 0 0 0 8-8V56a8 8 0 0 0-8-8Z",
    bell: "M56 104a72 72 0 0 1 144 0c0 36 8 64 16 80H40c8-16 16-44 16-80ZM96 216a32 32 0 0 0 64 0",
    lock: "M48 88h160a8 8 0 0 1 8 8v112a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8V96a8 8 0 0 1 8-8ZM88 88V56a40 40 0 0 1 80 0v32",
    share: "M176 160l40-40-40-40M216 120h-88a88 88 0 0 0-88 88",
    download: "M128 40v128M80 120l48 48 48-48M40 208h176",
    gear: "M128 88a40 40 0 1 0 0 80 40 40 0 0 0 0-80ZM128 24v24M128 208v24M24 128h24M208 128h24M54 54l17 17M185 185l17 17M54 202l17-17M185 71l17-17",
    calendar: "M40 56h176v160H40zM40 96h176M88 32v40M168 32v40",
    trophy: "M80 40h96v64a48 48 0 0 1-96 0ZM80 64H40v16a40 40 0 0 0 40 40M176 64h40v16a40 40 0 0 1-40 40M128 152v40M96 216h64",
    chart: "M40 200l56-64 40 40 80-96M40 216h176",
    user: "M128 136a48 48 0 1 0 0-96 48 48 0 0 0 0 96ZM40 216a88 88 0 0 1 176 0",
    // percurso (cardio): dois pontos ligados por um caminho em S
    // v87, linhas do Perfil
    target: "M128 32a96 96 0 1 0 0 192a96 96 0 1 0 0-192ZM128 80a48 48 0 1 0 0 96a48 48 0 1 0 0-96ZM128 120a8 8 0 1 0 0 16a8 8 0 1 0 0-16Z",
    camera: "M40 88h40l16-24h64l16 24h40v120H40ZM128 104a40 40 0 1 0 0 80a40 40 0 1 0 0-80Z",
    medal: "M88 32l40 72 40-72M128 104a56 56 0 1 0 0 112a56 56 0 1 0 0-112ZM128 136v48",
    book: "M128 64c-24-16-56-24-88-24v152c32 0 64 8 88 24 24-16 56-24 88-24V40c-32 0-64 8-88 24ZM128 64v152",
    flame: "M128 224c-40 0-72-28-72-68 0-48 48-72 56-128 32 24 48 56 48 88 12-8 20-20 24-32 16 20 16 44 16 72 0 40-32 68-72 68Z",
    card: "M32 64h192v128H32ZM32 104h192M64 160h48",
    seal: "M128 24a104 104 0 1 0 0 208a104 104 0 1 0 0-208ZM128 72a56 56 0 1 0 0 112a56 56 0 1 0 0-112Z",
    userPlus: "M112 136a48 48 0 1 0 0-96 48 48 0 0 0 0 96ZM24 216a88 88 0 0 1 176 0M200 64v64M168 96h64",
    route: "M40 192a24 24 0 1 0 48 0a24 24 0 1 0-48 0ZM168 64a24 24 0 1 0 48 0a24 24 0 1 0-48 0ZM88 192h48a32 32 0 0 0 0-64h-32a32 32 0 0 1 0-64h64",
};

function Icon({ name, size = 18, stroke = 18, color = "currentColor", fill = false, style, title }) {
    const d = PATHS[name] || PATHS.caretRight;
    return (
        <svg width={size} height={size} viewBox="0 0 256 256" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : "true"} style={{ display: "block", flex: "none", ...style }}>
            <path d={d} fill={fill ? color : "none"} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

// seta pequena que acompanha um texto de link ("Ver carteirinha ›"), alinhada à linha de base
function Caret({ dir = "right", size = 12, style }) {
    const name = { right: "caretRight", left: "caretLeft", up: "caretUp", down: "caretDown" }[dir];
    return <Icon name={name} size={size} stroke={30} style={{ display: "inline-block", verticalAlign: "-1px", margin: dir === "left" ? "0 5px 0 0" : "0 0 0 5px", ...style }} />;
}

export { Icon, Caret };
