// Cancio Club — lembrete de pagamento (v99). A MESMA cópia fica em functions/student e functions/push:
// se mudar aqui, mude lá. Só JS puro, pra rodar igual no Deno e num teste.
//
// cfg = linha "billing" da tabela cancio: { on, pix, pixName, at }, gravada pelo professor em Mensalidades.
// O aluno só recebe o próprio valor, a data e a chave Pix. Anotação e histórico ficam com o professor.

const diffDays = (a, b) => Math.round((Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 864e5);

// o aluno avisou que pagou ESTA data? (recado com billPaid). "Não caiu", do professor, zera (claimNo)
function claimed(row) {
    const b = (row && row.billing) || {};
    return !!b.due && ((row && row.messages) || []).some((m) => m && !m.fromProf && m.billPaid === b.due && Date.parse(m.date) > (b.claimNo || 0));
}
// o que o aluno pode saber: só pagante com data combinada. v101: valor e data vão sempre (contagem de dias);
// o Pix só com o lembrete ligado (on)
function studentBill(row, cfg) {
    const b = (row && row.billing) || {};
    const on = !!(cfg && cfg.on);
    if (b.status !== "pagante" || !/^\d{4}-\d{2}-\d{2}$/.test(b.due || "")) return null;
    return { on, due: b.due, value: b.value || null, pix: (on && cfg.pix) || null, pixName: (on && cfg.pixName) || null, claimNo: b.claimNo || 0, claimed: claimed(row) };
}
// aviso no celular: 3 dias antes, no dia, 2 dias depois e então uma vez por semana, até 4 semanas.
// Sem valor no texto: ele aparece na tela bloqueada.
function billPush(bill, today) {
    if (!bill || !bill.on || bill.claimed) return null;
    const n = diffDays(bill.due, today);
    if (n === 3) return { title: "Seu pagamento é daqui a 3 dias", body: "Abra o app pra ver o valor e o Pix." };
    if (n === 0) return { title: "Seu pagamento é hoje", body: "Abra o app pra ver o valor e o Pix." };
    if (n === -2 || (n < 0 && n >= -28 && n % 7 === 0)) return { title: "Seu pagamento está em aberto", body: "Se já pagou, avise pelo app. Se precisar mudar a data, fale com o professor." };
    return null;
}

export { claimed, studentBill, billPush, diffDays };
