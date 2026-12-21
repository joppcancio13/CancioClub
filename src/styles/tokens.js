import React from "react";

/* ================================================================== */
/*  Cancio Club                                                        */
/* ================================================================== */
const C = {
    ink: "#05060A", panel: "#0E1015", panel2: "#171B22", line: "#1E222A", line2: "#2E333D",
    // muted era #7D8698 (o mesmo do text4); na v4 (55a) texto que precisa ser lido é #AEB7C6 — as telas
    // antigas que usam `muted` passaram a seguir isso de uma vez (frente 2 do refinamento, 18/nov)
    text: "#F2F5FA", muted: "#AEB7C6", silver: "#C6D2E4", amber: "#DCE4F0", amberDim: "#2A303B", warn: "#E8794B",
    // ---- v3 (design/v3/README.md · tokens). Nomes novos; os de cima continuam valendo pras telas
    // ainda não redesenhadas. `amber` é um prata (nome antigo) — nas telas v3 use text2/text3/text4.
    bg: "#05060A", raised: "#171B22", pending: "#1A1D24", border: "#2A2E37", outline: "#2E333D", dim: "#3A404C",
    text2: "#C6D2E4", text3: "#AEB7C6", text4: "#7D8698",
    accent: "#E8794B", accentLine: "rgba(232,121,75,.35)", // laranja: SÓ alerta (restrição, erro, alerta clínico, "senti dor")
};
// gradientes v3: prata da conquista (série válida feita, código digitado) e barra de progresso
const SILVER = "linear-gradient(135deg,#FFFFFF,#AEB9CB 55%,#6E7889)";
// A2 (dez/2026): barra de progresso chapada, sem degradê
const PROGRESS = "linear-gradient(#F2F5FA,#F2F5FA)";
// pastilha por série: o tom sobe com o esforço (aquecimento < reconhecimento < válida); não feita = vazia com fio
const PILL_V3 = {
    warmup: { background: "#3A404C", boxShadow: "none" },
    recon: { background: "#7D8698", boxShadow: "none" },
    working: { background: "#F2F5FA", boxShadow: "none" }, // A2: sem degradê
    off: { background: "#1A1D24", boxShadow: "inset 0 0 0 1px #2A2E37" },
};
// 12a · chapado prata: sem sombra nem vidro. Raios: 10 botão/campo/chip · 16 card · 24 sheet. Texto: 11 · 13 · 15 · 18 · 24.
const R = { field: 10, row: 16, card: 16, sheet: 24, btn: 10 };
const cardShadow = `inset 0 0 0 1px ${C.line}`;
// vidro fosco — usado nos painéis do professor (mantém a profundidade translúcida original)
// (nome mantido por compatibilidade — agora é chapado, sem blur/sombra)
const glassPanel = {
    borderRadius: 16,
    background: C.panel,
    boxShadow: `inset 0 0 0 1px ${C.line}`,
};
// fundo chapado, só com fio — usado nas telas do aluno no lugar do glassPanel (redesign estético 4:
// "sem glassPanel/sombras, fundo chapado, cards só com fio")
const flatPanel = {
    borderRadius: 24,
    background: C.ink,
    boxShadow: `inset 0 0 0 1px ${C.line}`,
};
// pílula de progresso/seleção "acesa" (handoff: linear-gradient(135deg,#FFFFFF,#AEB9CB 55%,#6E7889))
// e "vazia" (inset 0 0 0 1px #2A2E37)
const PILL_ON = "linear-gradient(135deg,#FFFFFF,#AEB9CB 55%,#6E7889)";
const PILL_OFF_SHADOW = "inset 0 0 0 1px #2A2E37";
const F = {
    display: "'Archivo', system-ui, sans-serif",
    body: "'Archivo', system-ui, sans-serif",
    mono: "'Archivo', system-ui, sans-serif",
};
// física de mola compartilhada — só nos pontos de maior contato (chips, cards), não em tudo,
// senão vira ruído visual em vez de reforçar "isso respondeu ao meu toque"
const EASE = {
    spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    springSoft: "cubic-bezier(0.22, 1.12, 0.36, 1)",
};
const DAYS = [
    { key: "seg", short: "Seg", full: "Segunda", wd: 1 }, { key: "ter", short: "Ter", full: "Terça", wd: 2 },
    { key: "qua", short: "Qua", full: "Quarta", wd: 3 }, { key: "qui", short: "Qui", full: "Quinta", wd: 4 },
    { key: "sex", short: "Sex", full: "Sexta", wd: 5 }, { key: "sab", short: "Sáb", full: "Sábado", wd: 6 },
    { key: "dom", short: "Dom", full: "Domingo", wd: 0 },
];
const JS2KEY = { 0: "dom", 1: "seg", 2: "ter", 3: "qua", 4: "qui", 5: "sex", 6: "sab" };
const MILESTONES = [5, 10, 20, 30, 50, 100];
const KIND_CYCLE = ["warmup", "recon", "working", "rest-pause", "cluster", "back-off"];
const KIND_LABELS = { warmup: "Aquec.", recon: "Reconhec.", working: "Trabalho", "rest-pause": "Rest-pause", cluster: "Cluster", "back-off": "Back-off" };
// séries de aquecimento e de reconhecimento não entram na tonelagem, no teto de progressão nem na
// referência de recorde — são calibração (testar o corpo/a carga do dia), não o trabalho prescrito.
const NON_COUNTING_KINDS = new Set(["warmup", "recon"]);
const TRAIN_PHRASES = [
    "Esquece o celular, foca na próxima série.",
    "Menos ego na carga, mais qualidade na execução.",
    "A mágica acontece quando você controla a descida.",
    "Menos papo no salão, mais técnica no treino.",
    "Volume alto no fone, técnica fina no movimento.",
    "Ajusta a postura e deixa o som ditar o ritmo.",
    "Sem pressa. Sente o músculo trabalhar.",
    "Frequência importa mais que intensidade cega.",
];
const REST_PHRASES = [
    "A pista principal fechou. Hoje é dia de lounge e sofá.",
    "Som desligado. O corpo pede pausa.",
    "Recovery ativado. Água, sono e zero pressa hoje.",
    "Hoje o VIP é ficar de boa. Pula o treino sem culpa.",
    "Músculo cresce no silêncio. Aproveita o off.",
];
const SHARE_PHRASES = [
    "O clube é fechado, mas o resultado é público.",
    "Bons treinos merecem holofotes. Inspire alguém.",
    "A pista é nossa. Mostre quem dita o ritmo.",
    "A constância é a sua assinatura. Compartilhe.",
    "O trabalho feito no silêncio faz o barulho mais alto.",
    "Selo Cancio Club de qualidade. Exiba seu progresso.",
    "VIP na pista. Mostre como se faz.",
    "Menos papo, mais carga. Deixe os números falarem.",
    "Registrado, autenticado e homologado pelo Clube.",
    "A elite não se esconde. Solta o seu card.",
];
const GREET_MANHA = ["Bom dia. Pista liberada,", "Bom dia. Primeiro play,", "Bom dia. Som na caixa,", "Bom dia. Set montado,"];
const GREET_TARDE = ["Boa tarde. Ritmo de pico,", "Boa tarde. Salão on,", "Boa tarde. Fone no talo,", "Boa tarde. Ajusta o BPM,"];
const GREET_NOITE = ["Boa noite. Sessão noturna,", "Boa noite. O Club é seu,", "Boa noite. Último drop,", "Boa noite. Fechando a pista,"];
const SESS_KEY = "cancio:sess";
const FEEDBACK_QUESTIONS = [
    "Como foi o treino de hoje?", "E aí, como você se sentiu hoje?", "Curtiu o treino?",
    "Como foi o pique hoje?", "Valeu o esforço? Conta pra gente.", "Missão cumprida. Como foi?",
    "Como está se sentindo depois do treino?", "Deixa aqui como foi o seu treino.",
];
const BALL_URL = "selo-bola-transparente.png?v=15";
// 17d — silhueta chapada (mesmo degradê das pastilhas, juntas transparentes): card, figurinhas, estados vazios.
// A pequena (8 fileiras) é pra tamanhos abaixo de ~32px, onde a de 14 fileiras embaralha.
const SIL_URL = "selo-silhueta.png?v=15";
const SIL_SMALL_URL = "selo-silhueta-pequena.png?v=15";
// pontinhos de brilho fixos (sem jitter entre renders) ao redor da bola — assinatura "disco club"
const SPARKLE_SPOTS = [
    { x: -6, y: 4, delay: 0, size: 5 },
    { x: 100, y: -8, delay: 0.9, size: 4 },
    { x: 92, y: 46, delay: 1.8, size: 6 },
    { x: 8, y: 50, delay: 2.6, size: 4 },
];
// globo espelhado desenhado em CSS: grade de pastilhas sobre gradiente; mask = quanto já acendeu
const MIRROR_GRID = (px) => `linear-gradient(90deg,#05060A ${px * 0.17}px,transparent ${px * 0.17}px) center/${px}px ${px}px,linear-gradient(180deg,#05060A ${px * 0.17}px,transparent ${px * 0.17}px) center/${px}px ${px}px`;
// Selo Cancio Club é um ativo estático (selo-cancio-club.png, 1080x1080, PNG com fundo próprio
// já incluso — a marca completa com bola + "CANCIO CLUB"), publicado junto com o index.html no
// Netlify. Não é desenhado no Canvas em tempo de execução: é mais leve e o navegador só
// baixa/exibe uma imagem, sem gastar tempo de CPU redesenhando a bola toda vez.
// Baixar/compartilhar usa SEMPRE o PNG transparente (2160×2160) — é o adesivo. Nunca converter p/ JPG/WebP.
// O de fundo preto (selo-cancio-club.png) fica como fallback se o transparente falhar.
const SELO_URL = "selo-cancio-club-transparente.png?v=15";
const SELO_FALLBACK_URL = "selo-cancio-club.png?v=15";
// versão só-a-bola, fundo transparente, sem o texto "CANCIO CLUB" — usada como selo decorativo
// dentro dos cards de compartilhamento (a marca com texto completo fica só no LogoCard)
const SEAL_MARK_URL = BALL_URL;
// vitrine de recordes — motivo pra voltar e conferir, não só ser surpreendido na hora da comemoração
const DIARY_EFFORT_LABELS = { facil: "Fácil", medida: "Na medida", destruidor: "Destruidor", descanso: "Descanso" };
const CALENDAR_WEEKDAY_SHORT = ["S", "T", "Q", "Q", "S", "S", "D"];
// ícones minimalistas em linha (1px, sem preenchimento) pros empty states — nada de emoji nem
// ilustração pesada, só um traço fino que combina com o resto da UI mono/silver
const EMPTY_ICON_PATHS = {
    rest: (p) => React.createElement("path", { d: "M20 6a10 10 0 1 0 6 18 8 8 0 0 1-6-18z", ...p }),
    dumbbell: (p) => React.createElement(React.Fragment, null,
        React.createElement("rect", { x: 3, y: 12, width: 5, height: 8, rx: 1.5, ...p }),
        React.createElement("rect", { x: 24, y: 12, width: 5, height: 8, rx: 1.5, ...p }),
        React.createElement("line", { x1: 8, y1: 16, x2: 24, y2: 16, ...p })),
    personPlus: (p) => React.createElement(React.Fragment, null,
        React.createElement("circle", { cx: 12, cy: 10, r: 5, ...p }),
        React.createElement("path", { d: "M3 27c0-6.5 4-11 9-11s9 4.5 9 11", ...p }),
        React.createElement("line", { x1: 25, y1: 8, x2: 25, y2: 16, ...p }),
        React.createElement("line", { x1: 21, y1: 12, x2: 29, y2: 12, ...p })),
    grid: (p) => React.createElement(React.Fragment, null,
        React.createElement("rect", { x: 5, y: 5, width: 9, height: 9, rx: 1.5, ...p }),
        React.createElement("rect", { x: 18, y: 5, width: 9, height: 9, rx: 1.5, ...p }),
        React.createElement("rect", { x: 5, y: 18, width: 9, height: 9, rx: 1.5, ...p }),
        React.createElement("rect", { x: 18, y: 18, width: 9, height: 9, rx: 1.5, ...p })),
    message: (p) => React.createElement("path", { d: "M6 8h20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H14l-6 5v-5H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z", ...p }),
    calendar: (p) => React.createElement(React.Fragment, null,
        React.createElement("rect", { x: 5, y: 7, width: 22, height: 20, rx: 2, ...p }),
        React.createElement("line", { x1: 5, y1: 13, x2: 27, y2: 13, ...p }),
        React.createElement("line", { x1: 10, y1: 4, x2: 10, y2: 9, ...p }),
        React.createElement("line", { x1: 22, y1: 4, x2: 22, y2: 9, ...p })),
};
/* ============================== Assessment Inicial ============================== */
// formulário de anamnese/onboarding do aluno — mesma linguagem visual do resto do app
// (glassPanel, tokens C/F), mas com bordas sutis nos inputs em vez de fundo sólido e
// glow de foco, conforme o padrão "dark luxury" pedido para essa tela específica.
const ASSESSMENT_TEMPO_TREINO_OPTIONS = ["Nunca treinou", "Menos de 6 meses", "6 meses a 1 ano", "Mais de 1 ano", "Retornando agora"];
const ASSESSMENT_OBJETIVO_OPTIONS = ["Hipertrofia", "Redução de percentual de gordura", "Força/Condicionamento"];
const ASSESSMENT_DIAS_OPTIONS = [2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: String(n) }));
const ASSESSMENT_TEMPO_SESSAO_OPTIONS = [{ value: "45min", label: "45 min" }, { value: "60min", label: "60 min" }, { value: "90min", label: "+1 hora" }];
const ASSESSMENT_ESTRESSE_OPTIONS = ["Ruim", "Razoável", "Boa", "Excelente"].map((v) => ({ value: v, label: v }));
const assessmentLabelStyle = { fontFamily: F.body, fontWeight: 600, fontSize: 13, color: C.muted };
const ASSESSMENT_CSS = `
.cc-assess-choice:hover:not(.cc-assess-choice--active) { border-color:#3A404C; background:rgba(255,255,255,0.06); }
.cc-assess-choice:active { transform:scale(.94); }
@media (prefers-reduced-motion: reduce) { .cc-assess-choice:active { transform:none; } }
.cc-assess-submit:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 14px 30px rgba(184,180,255,0.32); }
.cc-assess-submit:active:not(:disabled) { transform:translateY(0); }
.cc-assess-input:hover { border-color:#3A404C; }
.cc-assess-spinner { width:16px; height:16px; border-radius:50%; border:2px solid rgba(10,10,12,0.35); border-top-color:#0A0A0C; animation: cc-boot-spin .7s linear infinite; flex-shrink:0; }
`;
const ASSESSMENT_TEMPO_SESSAO_LABELS = { "45min": "45 min", "60min": "60 min", "90min": "+1 hora" };
// design v4 (55a): rótulos legíveis — 11 px / 800 / #AEB7C6 (contraste 10:1 sobre o preto). #7D8698 (text4)
// fica só para estado inativo/feito; nunca em texto que precisa ser lido.
// A2 (dez/2026): rótulo condensado, 13 px, caixa alta
const KICKER = { fontFamily: F.display, fontSize: 13, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase", color: C.text3 };
// rótulo de coluna em grade de 3 (ALVO / ÚLTIMA / DESCANSO): 110% e 0.06em pra "EXERCÍCIOS" não encostar em "SÉRIES"
const COL_LABEL = { fontFamily: F.display, fontSize: 11, fontWeight: 800, fontStretch: "110%", letterSpacing: "0.06em", textTransform: "uppercase", whiteSpace: "nowrap", color: C.text3 };
export { KICKER, COL_LABEL, SILVER, PROGRESS, PILL_V3, SIL_URL, SIL_SMALL_URL, C, R, cardShadow, glassPanel, flatPanel, PILL_ON, PILL_OFF_SHADOW, F, EASE, DAYS, JS2KEY, MILESTONES, KIND_CYCLE, KIND_LABELS, NON_COUNTING_KINDS, TRAIN_PHRASES, REST_PHRASES, SHARE_PHRASES, GREET_MANHA, GREET_TARDE, GREET_NOITE, SESS_KEY, FEEDBACK_QUESTIONS, BALL_URL, SPARKLE_SPOTS, MIRROR_GRID, SELO_URL, SELO_FALLBACK_URL, SEAL_MARK_URL, DIARY_EFFORT_LABELS, CALENDAR_WEEKDAY_SHORT, EMPTY_ICON_PATHS, ASSESSMENT_TEMPO_TREINO_OPTIONS, ASSESSMENT_OBJETIVO_OPTIONS, ASSESSMENT_DIAS_OPTIONS, ASSESSMENT_TEMPO_SESSAO_OPTIONS, ASSESSMENT_ESTRESSE_OPTIONS, assessmentLabelStyle, ASSESSMENT_CSS, ASSESSMENT_TEMPO_SESSAO_LABELS };
