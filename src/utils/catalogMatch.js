// Sugestão de vínculo ao catálogo pelo NOME do exercício da ficha (redesign estético 4, item 8:
// "CONTA NO VOLUME COMO" com sugestão de um toque, em vez de navegar grupo -> exercício sempre).
// Comparação simples por sobreposição de palavras — sem dependência externa, dá conta dos nomes
// do catálogo ("Supino inclinado com halteres") baterem com variações como o aluno/professor
// escreve na ficha ("Supino inclinado halter").
function normalize(str) {
    return String(str || "")
        .normalize("NFD").replace(/[̀-ͯ]/g, "") // remove acentos
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ");
}

// palavras curtas (de, com, e, a...) não ajudam a desambiguar e só introduzem ruído
const STOPWORDS = new Set(["de", "da", "do", "com", "e", "a", "o", "em", "na", "no", "pra", "para"]);

function tokenize(str) {
    return normalize(str).split(/\s+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function jaccard(a, b) {
    if (!a.size || !b.size) return 0;
    let inter = 0;
    a.forEach((t) => { if (b.has(t)) inter++; });
    const union = a.size + b.size - inter;
    return union ? inter / union : 0;
}

// v97: nomes que a comparação por palavras erra. `sure`: o nome não deixa dúvida, então vale até por cima de
// um vínculo de outro grupo ("Flexão plantar" estava ligada à flexão de braço e somava peito).
const KNOWN = [
    { re: /(plantar|panturrilha|gemeos|solear).*(sentad|solear)|\bsolear\b|sentad.*(plantar|panturrilha)/, id: "pant_solear", sure: true },
    { re: /plantar|panturrilha|gemeos/, id: "pant_em_pe", sure: true },
    { re: /\bpull ?down\b/, id: "cost_pulldown", sure: true },
    { re: /bulgar/, id: "glut_bulgaro" },
    { re: /\bagachamento\b/, id: "quad_agachamento_livre" },
    { re: /terra romeno|\brdl\b/, id: "glut_rdl" },
    { re: /levantamento terra|\bdeadlift\b/, id: "glut_levantamento_terra" },
    { re: /\bbarra fixa\b/, id: "cost_barra_pronada" },
    { re: /abducao de ombro/, id: "omb_elevacao_lateral" },
];
const knownMatch = (name) => { const n = normalize(name).replace(/\s+/g, " ").trim(); return KNOWN.find((k) => k.re.test(n)) || null; };
// a entrada do catálogo que vale pra um exercício da ficha: o vínculo feito à mão; sem vínculo (ou com um
// claramente errado), o nome conhecido. Não mexe no dado: só na hora de calcular e mostrar.
function resolveCatalog(ex, catalog) {
    if (!ex || !catalog) return null;
    const linked = ex.catalogId ? catalog[ex.catalogId] || null : null, k = knownMatch(ex.name), known = k ? catalog[k.id] || null : null;
    if (linked) return known && k.sure && known.grupo !== linked.grupo ? known : linked;
    return known;
}
// palavras de movimento/equipamento: sozinhas não dizem qual é o exercício
const WEAK = new Set(["flexao", "extensao", "elevacao", "abducao", "aducao", "cadeira", "maquina", "polia", "barra", "banco", "halter", "halteres", "smith", "unilateral"]);

// Retorna a entrada do catálogo com nome mais parecido, ou null se nada bate o suficiente pra
// sugerir com confiança (melhor deixar sem sugestão do que vincular errado).
function suggestCatalogMatch(exerciseName, catalog) {
    const k = knownMatch(exerciseName);
    if (k && catalog && catalog[k.id]) return catalog[k.id];
    const nameTokens = new Set(tokenize(exerciseName));
    if (!nameTokens.size) return null;
    let best = null;
    let bestScore = 0;
    Object.values(catalog || {}).forEach((entry) => {
        const entryTokens = new Set(tokenize(entry.nome));
        if (![...nameTokens].some((t) => entryTokens.has(t) && !WEAK.has(t))) return;
        const score = jaccard(nameTokens, entryTokens);
        if (score > bestScore) { bestScore = score; best = entry; }
    });
    if (!best || bestScore < 0.3) return null;
    return best;
}

export { suggestCatalogMatch, resolveCatalog, tokenize, normalize };
