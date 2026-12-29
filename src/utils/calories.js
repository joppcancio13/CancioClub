// Cancio Club — estimativa de calorias (16/dez).
//
// Tudo aqui é ESTIMATIVA (erro típico de 20–30%, como qualquer relógio/app) e mostra só GASTO — o app
// não diz quanto comer (isso é do nutricionista).
//
// - Treino de força: METs do Compendium of Physical Activities (musculação 3,5 leve · 5,0 moderada ·
//   6,0 vigorosa). A faixa sai da densidade do treino (séries por minuto — quanto mais descanso, menor)
//   e do "como foi" que o aluno marcou. kcal = MET × 3,5 × kg ÷ 200 × minutos (tempo total, descanso junto).
// - Corrida/caminhada/esteira com km e tempo: equações do ACSM pela velocidade (bem mais precisas que
//   uma média). Bike, ergométrica e elíptico: METs do Compendium pela velocidade ou pelo esforço.
// - Gasto em repouso: Mifflin-St Jeor (peso, altura, idade, sexo). Sem sexo ou idade, fica de fora.

import { typeOf } from "./cardioStats";

const num = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const round5 = (v) => Math.max(0, Math.round(v / 5) * 5);

// peso mais recente (última reavaliação com peso; senão a anamnese), altura, idade e sexo
function bodyOf(student) {
    if (!student) return null;
    const a = student.assessment || {};
    const re = [...(student.reassessments || [])].reverse().find((r) => r && num(r.peso));
    let kg = num(re && re.peso) || num(a.peso);
    if (kg && (kg < 25 || kg > 300)) kg = null;
    let cm = num(a.altura);
    if (cm && cm < 3) cm = cm * 100; // "1,75"
    if (cm && (cm < 100 || cm > 250)) cm = null;
    let age = num(a.idade);
    if (!age && a.nascimento) { const b = new Date(a.nascimento); if (!isNaN(b)) { const t = new Date(); age = t.getFullYear() - b.getFullYear() - (t < new Date(t.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0); } }
    if (age && (age < 10 || age > 100)) age = null;
    const s = String(a.sexo || "").toLowerCase();
    const sex = s.startsWith("m") ? "M" : s.startsWith("f") ? "F" : null;
    return kg ? { kg, cm, age, sex } : null;
}

// gasto em repouso por dia (Mifflin-St Jeor); null sem altura, idade ou sexo
function restingKcal(body) {
    if (!body || !body.kg || !body.cm || !body.age || !body.sex) return null;
    return round5(10 * body.kg + 6.25 * body.cm - 5 * body.age + (body.sex === "M" ? 5 : -161));
}

const metKcal = (met, kg, min) => (met * 3.5 * kg / 200) * min;

// treino de força. sets: séries válidas (sem aquecimento/reconhecimento); effort: facil | medida | destruidor
const STRENGTH = [3.5, 5.0, 6.0];
function strengthKcal({ kg, durationSec, sets, effort }) {
    if (!kg || !durationSec || effort === "descanso") return null;
    const min = Math.min(150, durationSec / 60); // cronômetro esquecido aberto não vira 4 horas de treino
    if (min < 5) return null;
    let lvl;
    if (sets > 0) { const d = sets / min; lvl = d < 0.25 ? 0 : d < 0.4 ? 1 : 2; }
    else lvl = 1;
    if (effort === "facil") lvl -= 1;
    if (effort === "destruidor") lvl += 1;
    if (!(sets > 0) && !effort) lvl = 1;
    return round5(metKcal(STRENGTH[Math.max(0, Math.min(2, lvl))], kg, min));
}

// cardio (entrada do cardioLog). effort: leve | moderado | forte
const BY_EFFORT = {
    ergometrica: [4.8, 6.8, 8.8], bike: [4.8, 6.8, 8.8], eliptico: [4.0, 5.0, 6.5],
    esteira: [4.3, 8.0, 10.0], corrida: [8.0, 9.8, 11.5], caminhada: [3.0, 3.5, 4.3],
    // v103: METs aproximados do Compendium (máquina de escada em ritmo normal: 9)
    escada: [6.0, 9.0, 10.5], remo: [4.8, 7.0, 8.5], corda: [8.8, 11.8, 12.3], natacao: [5.3, 5.8, 9.8],
    volei: [3.0, 4.0, 6.0], futebol: [7.0, 8.0, 10.0], luta: [5.3, 7.8, 10.3], danca: [5.0, 6.5, 7.3],
    outro: [3.5, 5.0, 7.0],
};
function cardioKcal(e, kg) {
    if (!e || !kg) return null;
    const sec = Number(e.durationSec) || (Number(e.minutes) || 0) * 60;
    if (sec < 60) return null;
    const min = Math.min(300, sec / 60);
    const km = num(e.km) || 0;
    const t = typeOf(e) || "outro";
    const kmh = km ? km / (sec / 3600) : 0;
    if (km && kmh > 1.5 && kmh < 30 && (t === "corrida" || t === "caminhada" || t === "esteira")) {
        // ACSM (sem inclinação): caminhada VO2 = 0,1·v + 3,5 · corrida VO2 = 0,2·v + 3,5 (v em m/min)
        const v = kmh * 1000 / 60;
        const run = t === "corrida" ? kmh >= 6.5 : kmh >= 7.5;
        const vo2 = (run ? 0.2 : 0.1) * v + 3.5;
        return round5(vo2 * kg / 1000 * 5 * min);
    }
    if (km && t === "bike" && kmh > 5 && kmh < 60) {
        const met = kmh < 16 ? 4.0 : kmh < 19 ? 6.8 : kmh < 22.5 ? 8.0 : kmh < 25.7 ? 10.0 : 12.0;
        return round5(metKcal(met, kg, min));
    }
    const tab = BY_EFFORT[t] || BY_EFFORT.outro;
    const i = e.effort === "leve" ? 0 : e.effort === "forte" ? 2 : 1;
    return round5(metKcal(tab[i], kg, min));
}

// "~320 kcal"
const fmtKcal = (k) => (k ? "~" + Math.round(k).toLocaleString("pt-BR") + " kcal" : null);

// calorias de um dia do diário (buildDiary): a guardada no treino, senão a estimativa; + cardio do dia
function diaryKcal(entry, kg) {
    if (!entry) return null;
    let k = 0;
    if (!entry.cardioOnly && entry.effort !== "descanso") {
        const sets = (entry.exercises || []).reduce((n, x) => n + (x.sets || 0), 0);
        k += Number(entry.kcal) || strengthKcal({ kg, durationSec: entry.durationSec, sets, effort: entry.effort }) || 0;
    }
    (entry.cardio || []).forEach((c) => { k += Number(c.kcal) || cardioKcal(c, kg) || 0; });
    return k ? round5(k) : null;
}

// resumo pro Perfil / ficha: hoje, semana (segunda a domingo) e repouso
function kcalSummary(diary, body, today) {
    const kg = body && body.kg;
    if (!kg) return null;
    const d = new Date(String(today) + "T12:00:00"); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow);
    const mon = d.toISOString().slice(0, 10);
    let week = 0, todayK = 0, days = 0;
    // o buildDiary já põe o total do dia em e.kcal (treino + cardio) — não recalcula em cima dele
    (diary || []).forEach((e) => { if (e.date < mon || e.date > today) return; const k = Number(e.kcal) || 0; if (k) { week += k; days += 1; } if (e.date === today) todayK += k; });
    const rest = restingKcal(body);
    return { kg, week: round5(week), days, today: round5(todayK), rest, todayTotal: rest ? round5(rest * 1.2 + todayK) : null };
}

export { bodyOf, restingKcal, strengthKcal, cardioKcal, diaryKcal, kcalSummary, fmtKcal };
