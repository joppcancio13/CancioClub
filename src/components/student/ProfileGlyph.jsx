import React from "react";

// Ícones do Perfil — A2 (21/dez). Traço na grade de 24, mesma espessura e uma cor só (prata), sem caixa
// em volta: a linha já tem a divisória, o ícone solto alinha melhor com o título. Antes (v91) eram
// preenchidos com degradê num quadrado com brilho. Desenhados aqui pra irem dentro do build (offline).
const G = {
    // evolução: linha subindo com seta
    chart: <><path d="M3.5 17.5l5.5-5.5 4 4 7.5-7.5" /><path d="M15 8.5h5.5V14" /></>,
    // recordes: troféu
    trophy: <><path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0Z" /><path d="M7.5 6H4.5a3 3 0 0 0 3 4.5M16.5 6h3a3 3 0 0 1-3 4.5" /><path d="M12 14v3.5M8.5 20.5h7M9.5 17.5h5" /></>,
    // metas: alvo
    target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /></>,
    // corpo: balança (peso e medidas)
    camera: <><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M6.8 12a5.2 5.2 0 0 1 10.4 0" /><path d="M12 12l2.2-3" /></>,
    // reavaliação: fita métrica
    body: <><rect x="2.5" y="8" width="19" height="8" rx="2" /><path d="M6.5 8v3.2M10.2 8v4.4M13.8 8v3.2M17.5 8v4.4" /></>,
    // desafios e selos: medalha com fita
    medal: <><path d="M8 3l3 6.2M16 3l-3 6.2" /><circle cx="12" cy="15" r="5.5" /><circle cx="12" cy="15" r="2" /></>,
    // conquistas: estrela
    star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z" />,
    // diário: caderno com linhas
    book: <><rect x="5" y="3.5" width="14" height="17" rx="2" /><path d="M9 3.5v17M12.5 8.5h3.5M12.5 12h3.5M12.5 15.5h2" /></>,
    // resumo da semana: calendário com marca
    calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /><path d="M9 14.5l2 2 4-4" /></>,
    // cardio: rota com início e fim
    route: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M7.8 17h6.7a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6h6.7" /></>,
    // calorias: chama com a língua de dentro
    flame: <><path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4.5-3.5-6.8-5-11.5-2.7 2.3-3.6 4.8-3.6 7.3-1.3-.7-2-1.9-2.2-3.3C6.5 8.4 5.5 10.8 5.5 14.5A6.5 6.5 0 0 0 12 21Z" /><path d="M12 21a2.8 2.8 0 0 1-2.8-2.8c0-1.9 1.6-3 2.8-5 1.2 2 2.8 3.1 2.8 5A2.8 2.8 0 0 1 12 21Z" /></>,
    // carteirinha: cartão com foto e linhas
    card: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M5 16c.6-1.4 1.6-2 3-2s2.4.6 3 2M14 10h4.5M14 13.5h3" /></>,
    // selo Cancio Club: o globo espelhado da marca
    seal: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M5 7.5h14M5 16.5h14" /><ellipse cx="12" cy="12" rx="4" ry="8.5" /></>,
    // indicar um amigo
    userPlus: <><circle cx="9.5" cy="8" r="3.5" /><path d="M3.5 20c.6-3.6 2.8-5.5 6-5.5s5.4 1.9 6 5.5" /><path d="M18.5 8.5v6M15.5 11.5h6" /></>,
    // ajustes: controles deslizantes
    gear: <><path d="M4 6.5h8.2M17.8 6.5H20M4 12h2.2M11.8 12H20M4 17.5h6.2M15.8 17.5H20" /><circle cx="15" cy="6.5" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="13" cy="17.5" r="2" /></>,
    // montar treino: halter
    build: <><rect x="3" y="8.5" width="3" height="7" rx="1" /><rect x="6" y="6.5" width="3" height="11" rx="1" /><rect x="15" y="6.5" width="3" height="11" rx="1" /><rect x="18" y="8.5" width="3" height="7" rx="1" /><path d="M9 12h6" /></>,
    // treinar junto: duas pessoas
    together: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5c.5-3.3 2.8-5 6-5s5.5 1.7 6 5" /><circle cx="16.5" cy="9.5" r="2.5" /><path d="M16.5 14c2.4 0 4 1.4 4.5 4" /></>,
};

// size: o lado do ícone (padrão 26). Solto, sem caixa; a coluna tem largura fixa pra os títulos alinharem.
function ProfileGlyph({ name, size = 26 }) {
    const draw = G[name];
    return (
        <span aria-hidden="true" style={{ flex: "none", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", color: "#C6D2E4" }}>
            <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                {draw || <circle cx="12" cy="12" r="5" />}
            </svg>
        </span>
    );
}

export { ProfileGlyph };
