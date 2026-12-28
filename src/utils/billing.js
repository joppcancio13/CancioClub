import { isoOf, todayISO } from "./date";

// Mensalidades (v98) — só do professor. Cada aluno tem `billing` na ficha:
// { status: "pagante" | "cortesia" | "pausado", value, due, note, at, payments: [{ id, date, value, prevDue, due }] }
// `due` é a data combinada com aquele aluno (não existe vencimento padrão). Na cortesia, é quando rever.
// v99: com o lembrete ligado, o aluno pagante recebe só valor, data e Pix (functions/student/bill.js).
// O servidor tira `billing` do que vai pro celular do aluno (merge.js, publicStudentView).
const SITS = [["pagante", "Pagante"], ["cortesia", "Cortesia"], ["pausado", "Pausado"]];
const sitLabel = (k) => (SITS.find((x) => x[0] === k) || [])[1] || "Sem etiqueta";
const MO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MOL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const at12 = (iso) => new Date(iso + "T12:00:00");
const fmtDay = (iso) => { const [y, m, d] = iso.split("-").map(Number); return d + " " + MO[m - 1] + (y !== new Date().getFullYear() ? " " + y : ""); };
const dayLong = (iso) => { const [, m, d] = iso.split("-").map(Number); return (d === 1 ? "1º" : d) + " de " + MOL[m - 1]; };
const brl = (v) => "R$ " + (Math.round((Number(v) || 0) * 100) / 100).toLocaleString("pt-BR", { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 });
// "1.200,50", "150" ou "150.5" -> número; vazio ou sem sentido -> null
const parseBrl = (s) => { let t = String(s == null ? "" : s).replace(/[^\d.,]/g, ""); if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); const n = parseFloat(t); return n > 0 ? Math.round(n * 100) / 100 : null; };
const addDays = (iso, n) => { const d = at12(iso); d.setDate(d.getDate() + n); return isoOf(d); };
// soma meses sem pular o mês curto: 31 jan + 1 mês = 28 fev
const addMonths = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); const last = new Date(y, m - 1 + n + 1, 0, 12).getDate(); return isoOf(new Date(y, m - 1 + n, Math.min(d, last), 12)); };
const diffDays = (a, b) => Math.round((at12(a) - at12(b)) / 864e5);
const inDays = (n) => (n === 0 ? "hoje" : n === 1 ? "amanhã" : n === -1 ? "há 1 dia" : n < 0 ? "há " + -n + " dias" : "em " + n + " dias");

// em que pé está cada aluno: g = grupo da tela Mensalidades
function billInfo(student, today = todayISO()) {
    const b = (student && student.billing) || {}, val = b.value ? brl(b.value) : null;
    if (b.status === "cortesia") { const n = b.due ? diffDays(b.due, today) : null; return n != null && n <= 0 ? { g: "rever", line: "Cortesia pra rever", sub: "Combinado pra " + fmtDay(b.due), alert: true } : { g: "cortesia", line: "Cortesia", sub: b.due ? "Rever em " + fmtDay(b.due) : "Não paga" }; }
    if (b.status === "pausado") return { g: "pausado", line: "Pausado", sub: "Sem cobrança por enquanto" };
    if (b.status !== "pagante") return { g: "sem", line: "Sem etiqueta", sub: "Escolha pagante, cortesia ou pausado" };
    if (!b.due) return { g: "semdata", line: val ? val + ", sem data" : "Sem data", sub: "Falta combinar o dia", alert: true };
    if (student.billClaim) return { g: "disse", line: (val ? val + ", " : "") + "disse que pagou em " + fmtDay(student.billClaim), sub: "Confira se caiu", alert: true };
    const n = diffDays(b.due, today);
    if (n < 0) return { g: "atrasado", days: -n, line: (val ? val + ", " : "") + "venceu " + inDays(n), sub: "Combinado pra " + fmtDay(b.due), alert: true };
    return { g: n <= 7 ? "logo" : "emdia", days: n, line: (val ? val + ", " : "") + (n === 0 ? "vence hoje" : n <= 7 ? "vence " + inDays(n) : "próximo em " + fmtDay(b.due)), sub: n <= 7 ? "Combinado pra " + fmtDay(b.due) : null };
}
// dia em que o aluno avisou que pagou a data em aberto (recado com billPaid); "Não caiu" zera (claimNo)
function claimDay(student, messages) {
    const b = (student && student.billing) || {}; if (b.status !== "pagante" || !b.due) return null;
    const m = (messages || []).filter((x) => x.studentId === student.id && !x.fromProf && x.billPaid === b.due && Date.parse(x.date) > (b.claimNo || 0)).pop();
    return m ? isoOf(new Date(m.date)) : null;
}
const withClaims = (students, messages) => (students || []).map((s) => { const c = claimDay(s, messages); return c ? { ...s, billClaim: c } : s; });
// o que o aluno vê no Hoje: a contagem o tempo todo (v100); near = última semana em diante, com destaque (v102)
function billMoment(bill, today = todayISO()) {
    if (!bill || !bill.due) return { show: false };
    const n = diffDays(bill.due, today), v = bill.value ? brl(bill.value) + ", " : "", day = dayLong(bill.due);
    if (bill.claimed) return { show: true, late: false, near: true, title: "Pagamento avisado", sub: "Falta só o professor confirmar." };
    // v101: com o lembrete desligado (on: false) é só a contagem; depois da data, quem fala é o professor
    if (n < 0 && bill.on === false) return { show: false, sub: v + "combinado pra " + day };
    if (n < 0) return { show: true, late: true, near: true, title: "Renovação em aberto", sub: v + "combinado pra " + day };
    return { show: true, late: false, near: n <= 7, days: n, title: n === 0 ? "Seu plano renova hoje" : n === 1 ? "Falta 1 dia pra renovar" : "Faltam " + n + " dias pra renovar", sub: v + (n === 0 ? "combinado pra hoje" : day) };
}
const paidText = (bill) => "Já fiz o pagamento" + (bill.value ? " de " + brl(bill.value) : "") + ", combinado pra " + dayLong(bill.due) + ".";
// grava o pagamento e já deixa a próxima data combinada
function withPayment(b, { id, date, value, due }) {
    return { ...b, status: "pagante", value: b.value || value || null, due: due || null, at: Date.now(), payments: [...(b.payments || []), { id, date, value: value || null, prevDue: b.due || null, due: due || null }] };
}
// apaga um pagamento lançado errado; se for o último, a data volta pra que estava combinada antes
function withoutPayment(b, id) {
    const list = b.payments || [], p = list.find((x) => x.id === id); if (!p) return b;
    return { ...b, at: Date.now(), due: list[list.length - 1].id === id && (b.due || null) === (p.due || null) ? p.prevDue || null : b.due || null, payments: list.filter((x) => x.id !== id) };
}
// resumo de um mês ("2027-01"): o que entrou e o que ainda está combinado até o fim dele (atrasados incluídos)
function monthMoney(students, ym) {
    let got = 0, open = 0, noValue = 0; const items = [];
    (students || []).forEach((s) => {
        const b = s.billing || {};
        (b.payments || []).forEach((p) => { if (p.date.slice(0, 7) === ym) { got += p.value || 0; items.push({ s, p }); } });
        if (b.status === "pagante" && b.due && b.due.slice(0, 7) <= ym) { if (b.value) open += b.value; else noValue++; }
    });
    return { got, open, noValue, items: items.sort((a, b) => (a.p.date < b.p.date ? 1 : -1)) };
}
// texto pronto do lembrete; o professor lê, ajusta e envia
function remindText(student, today = todayISO()) {
    const b = student.billing || {}, first = String(student.name || "").trim().split(/\s+/)[0], v = b.value ? " de " + brl(b.value) : "";
    if (!b.due) return "Oi " + first + ", tudo bem? Bora combinar o melhor dia pra você fazer o pagamento?";
    const n = diffDays(b.due, today);
    if (n < 0) return "Oi " + first + ", tudo bem? O pagamento" + v + " que a gente combinou pra " + dayLong(b.due) + " ainda tá em aberto aqui. Se precisar mudar a data, me fala que a gente ajusta.";
    return "Oi " + first + ", tudo bem? Passando pra lembrar do pagamento" + v + " que a gente combinou pra " + (n === 0 ? "hoje" : n === 1 ? "amanhã" : dayLong(b.due)) + ". Qualquer coisa me fala.";
}
// linha curta pra tela Mais e pra lista de alunos
function billSummary(students, today = todayISO()) {
    const n = {}; (students || []).forEach((s) => { const g = billInfo(s, today).g; n[g] = (n[g] || 0) + 1; });
    const parts = [n.disse && n.disse + (n.disse === 1 ? " disse que pagou" : " disseram que pagaram"), n.atrasado && n.atrasado + (n.atrasado === 1 ? " atrasado" : " atrasados"), n.logo && n.logo + (n.logo === 1 ? " vence em até 7 dias" : " vencem em até 7 dias"), n.semdata && n.semdata + " sem data", n.rever && n.rever + (n.rever === 1 ? " cortesia pra rever" : " cortesias pra rever")].filter(Boolean);
    return { n, urgent: parts.join(", "), late: (n.atrasado || 0) + (n.disse || 0) };
}

export { claimDay, withClaims, billMoment, paidText, dayLong, SITS, sitLabel, MOL, fmtDay, brl, parseBrl, addDays, addMonths, diffDays, billInfo, withPayment, withoutPayment, monthMoney, remindText, billSummary };
