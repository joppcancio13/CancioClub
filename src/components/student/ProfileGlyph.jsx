import React from "react";

// Ícones do Perfil — A2 (21/dez). Antes (v91) eram preenchidos com degradê prata num quadrado com
// brilho; agora são de traço, todos na mesma grade de 24, mesma espessura e uma cor só, num quadrado
// liso com contorno fino. Desenhados aqui pra irem dentro do build (o app funciona offline).
const G = {
    // evolução: linha subindo com seta
    chart: <><path d="M3 17l5.5-5.5 4 4L20 8" /><path d="M14.5 8H20v5.5" /></>,
    // recordes: troféu
    trophy: <><path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0Z" /><path d="M7.5 6H4.5a3 3 0 0 0 3 4.5M16.5 6h3a3 3 0 0 1-3 4.5" /><path d="M12 14v3.5M8.5 20.5h7M9.5 17.5h5" /></>,
    // metas: alvo
    target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.6" fill="currentColor" /></>,
    // corpo antes e depois: dois quadros lado a lado
    camera: <><rect x="3" y="5" width="7.5" height="14" rx="1.5" /><rect x="13.5" y="5" width="7.5" height="14" rx="1.5" /><circle cx="6.75" cy="10" r="1.5" /><circle cx="17.25" cy="10" r="1.5" /><path d="M4.75 16c.5-1.5 1.1-2.2 2-2.2s1.5.7 2 2.2M15.25 16c.5-1.5 1.1-2.2 2-2.2s1.5.7 2 2.2" /></>,
    // desafios e selos: medalha com fita
    medal: <><path d="M8 3h3l2 5M16 3h-3l-1.2 3" /><circle cx="12" cy="14.5" r="5.5" /><path d="M12 12.2v4.6M10.2 13.3l1.8-1.1" /></>,
    // conquistas: estrela
    star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z" />,
    // diário: caderno com linhas
    book: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8.5 3v18M11.5 8h4.5M11.5 11.5h4.5M11.5 15h3" /></>,
    // resumo da semana: calendário com marca
    calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /><path d="M9 14.5l2 2 4-4" /></>,
    // cardio: rota com início e fim
    route: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M7.8 17h6.7a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6h6.7" /></>,
    // calorias: chama
    flame: <path d="M12 21a6 6 0 0 0 6-6c0-4.5-3.5-6.5-4.5-11C10.5 6.5 9.5 9 9.5 11.5 8.3 10.8 7.7 9.8 7.5 8.5 6.6 9.8 6 11.6 6 15a6 6 0 0 0 6 6Z" />,
    // carteirinha: cartão com foto e linhas
    card: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M5 16c.6-1.4 1.6-2 3-2s2.4.6 3 2M14 10h4.5M14 13.5h3" /></>,
    // selo Cancio Club: o globo espelhado da marca
    seal: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M5 7.5h14M5 16.5h14" /><ellipse cx="12" cy="12" rx="4" ry="8.5" /></>,
    // indicar um amigo
    userPlus: <><circle cx="9.5" cy="8" r="3.5" /><path d="M3 20c.6-3.6 3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M18.5 8v6M15.5 11h6" /></>,
    // ajustes: engrenagem
    gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8l1.5 2.3 2.7-.6.6 2.7 2.3 1.5-1.2 2.4 1.2 2.4-2.3 1.5-.6 2.7-2.7-.6L12 21.2l-1.5-2.3-2.7.6-.6-2.7-2.3-1.5L6.1 12 4.9 9.7l2.3-1.5.6-2.7 2.7.6Z" /></>,
    // montar treino: halter com mais
    build: <><path d="M2.5 12h2M14.5 12h1M4.5 8.5v7M7.5 6.5v11M12.5 6.5v11M15.5 8.5v7M7.5 12h5" /><path d="M19.5 4v5M17 6.5h5" /></>,
    // treinar junto: duas pessoas
    together: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5c.5-3.3 2.8-5 6-5s5.5 1.7 6 5" /><circle cx="16.5" cy="9.5" r="2.5" /><path d="M16.5 14c2.4 0 4 1.4 4.5 4" /></>,
};

function ProfileGlyph({ name, size = 44 }) {
    const draw = G[name];
    return (
        <span aria-hidden="true" style={{ flex: "none", width: size, height: size, boxSizing: "border-box", borderRadius: Math.round(size * 0.27), display: "flex", alignItems: "center", justifyContent: "center", background: "#0E1015", boxShadow: "inset 0 0 0 1px #1E222A", color: "#C6D2E4" }}>
            <svg width={Math.round(size * 0.56)} height={Math.round(size * 0.56)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                {draw || <circle cx="12" cy="12" r="5" />}
            </svg>
        </span>
    );
}

export { ProfileGlyph };
