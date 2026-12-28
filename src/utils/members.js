// Número de membro (27/nov, pedido do professor):
// - João Pedro Cancio é o FUNDADOR, nº 0000.
// - Ana Bia é a PRIMEIRA-DAMA: título no lugar do número.
// - 0001 a 0005 ficam para os 5 membros fundadores (os próximos alunos a entrar).
// - Quem já tinha número na regra antiga (por ordem de entrada) vai para 0006 em diante, na mesma ordem.
// REV marca quem já está na regra nova, para a renumeração rodar uma vez só por aluno.
const REV = 2;
const FOUNDER_MIN = 1, FOUNDER_MAX = 5;
const norm = (s) => (s || "").trim().toLowerCase().normalize("NFC");
const FIXED = { "joão pedro cancio": 0 };
const TITLES = { "joão pedro cancio": "Fundador", "ana bia": "Primeira-dama" };
const NO_NUMBER = new Set(["ana bia"]);

// devolve { [id]: número | null } para quem precisa mudar (null = sem número). Quem aparece aqui recebe memberNoRev = REV.
function assignMemberNumbers(students) {
    const out = {};
    const current = students.filter((s) => s.memberNoRev === REV && Number.isInteger(s.memberNo));
    const used = new Set(current.map((s) => s.memberNo));
    Object.values(FIXED).forEach((n) => used.add(n));
    const take = (from) => { let n = from; while (used.has(n)) n++; used.add(n); return n; };
    const entry = (a, b) => { const da = a.s.startDate || "9999", db = b.s.startDate || "9999"; return da < db ? -1 : da > db ? 1 : a.i - b.i; };
    const all = students.map((s, i) => ({ s, i }));
    // 1. títulos e números fixos
    all.forEach(({ s }) => {
        const k = norm(s.name);
        if (NO_NUMBER.has(k)) { if (s.memberNoRev !== REV || s.memberNo != null) out[s.id] = null; return; }
        const f = FIXED[k];
        if (f != null && (s.memberNoRev !== REV || s.memberNo !== f) && !students.some((o) => o.id !== s.id && o.memberNoRev === REV && o.memberNo === f)) out[s.id] = f;
    });
    const pending = (s) => !(s.id in out) && !NO_NUMBER.has(norm(s.name)) && FIXED[norm(s.name)] == null;
    // 2. regra antiga: mantém a ordem de antes, a partir do 0006
    all.filter(({ s }) => pending(s) && s.memberNoRev !== REV && Number.isInteger(s.memberNo))
        .sort((a, b) => a.s.memberNo - b.s.memberNo || entry(a, b))
        .forEach(({ s }) => { out[s.id] = take(FOUNDER_MAX + 1); });
    // 3. sem número: o menor livre a partir do 0001 (os 5 primeiros são os fundadores)
    all.filter(({ s }) => pending(s) && !Number.isInteger(s.memberNo)).sort(entry)
        .forEach(({ s }) => { out[s.id] = take(FOUNDER_MIN); });
    return out;
}

// quem entra depois desta data só é fundador se o professor puser a etiqueta (v98)
const FOUNDER_UNTIL = "2026-12-31";
const hasFixedTitle = (s) => !!TITLES[norm(s && s.name)];
// "Fundador" | "Primeira-dama" | "Membro fundador" | "Membro". A etiqueta do professor (memberTitle) manda no número.
function memberKind(s) {
    const t = TITLES[norm(s && s.name)];
    if (t) return t;
    if (s && s.memberTitle) return s.memberTitle === "fundador" ? "Membro fundador" : "Membro";
    if (s && String(s.memberSince || "").slice(0, 10) > FOUNDER_UNTIL) return "Membro";
    const n = s && s.memberNo;
    return Number.isInteger(n) && n >= FOUNDER_MIN && n <= FOUNDER_MAX ? "Membro fundador" : "Membro";
}
const fmtMemberNo = (n) => (Number.isInteger(n) ? String(n).padStart(4, "0") : "—");
// linha curta: "Fundador · nº 0000", "Primeira-dama", "Membro fundador nº 0003", "Membro nº 0007"
function memberLine(s) {
    const kind = memberKind(s), has = Number.isInteger(s && s.memberNo);
    if (!has) return kind;
    return TITLES[norm(s.name)] ? `${kind} · nº ${fmtMemberNo(s.memberNo)}` : `${kind} nº ${fmtMemberNo(s.memberNo)}`;
}
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const fmtSince = (iso) => { if (!iso) return "—"; const [y, m] = String(iso).slice(0, 10).split("-").map(Number); return y && m ? `${MO[m - 1]} ${y}` : "—"; };

export { assignMemberNumbers, fmtMemberNo, fmtSince, hasFixedTitle, memberKind, memberLine, REV as MEMBER_REV };
