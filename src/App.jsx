import React, { useState, useEffect } from "react";
import { PSEModal } from "./components/professor/PSEModal";
import { LogoCard } from "./components/share/LogoCard";
import { AddButton } from "./components/shared/AddButton";
import { Celebration } from "./components/shared/Celebration";
import { RecordCelebration } from "./components/shared/RecordCelebration";
import { computeDayRecords } from "./utils/records";
import { FeedbackModal } from "./components/shared/FeedbackModal";
import { Field } from "./components/shared/FormFields";
import { MirrorGlobe } from "./components/shared/MirrorGlobe";
import { Pill } from "./components/shared/Pill";
import { PremiumEmptyState } from "./components/shared/PremiumEmptyState";
import { SkeletonCard } from "./components/shared/SkeletonCard";
import { Sparkles } from "./components/shared/Sparkles";
import { DayTabs } from "./components/student/DayTabs";
import { WorkoutV3 } from "./components/student/WorkoutV3";
import { WorkoutInline } from "./components/student/WorkoutInline";
import { HojeV3 } from "./components/student/HojeV3";
import { OwnWorkoutBuilder, MyWorkouts } from "./components/student/OwnWorkoutBuilder";
import { isOwnKey, ownItems, mergeOwnMeta, togetherDone } from "./utils/ownWorkouts";
import { TabBarV3 } from "./components/student/TabBarV3";
import { UndoPill } from "./components/shared/UndoPill";
import { RestDayV3 } from "./components/student/RestDayV3";
import { BackButton } from "./components/shared/BackButton";
import { Icon, Caret } from "./components/shared/Icon";
import { PersonAvatar } from "./components/shared/PersonAvatar";
import { QuickRepliesV3, repliesOf } from "./components/professor/QuickRepliesV3";
import { WeekSummary, weekSummary } from "./components/student/WeekSummary";
import { MonthRecap, monthSummary, lastMonthOf } from "./components/student/MonthRecap";
import { pushEvent } from "./utils/push";
import { DemoPill, DemoEntry } from "./components/professor/DemoPill";
import { buildDemo } from "./utils/demoData";
import { rendSummary } from "./utils/rendimento";
import { StudentMessages, ChatHead } from "./components/student/StudentMessages";
import { Reassessment, ReassessmentHistory, reassessDue, nextReassess, reassessInfo } from "./components/student/Reassessment";
import { billInfo, billSummary, remindText, withClaims, billMoment, paidText } from "./utils/billing";
import { BillCard, BillPaySheet } from "./components/student/PagamentoV3";
import { ActivateCard } from "./components/student/AtivarV3";
import { assignMemberNumbers, fmtSince, memberKind, MEMBER_REV } from "./utils/members";
import { ccConfirm, ccAlert } from "./utils/confirm";
import { restrictionFor } from "./utils/restrictions";
// impressão da ficha só do professor: o módulo (que puxa as perguntas da anamnese) vem sob demanda
const printStudent = (...a) => import("./utils/printStudent").then((m) => m.printStudent(...a));
import { askNotify, canNotify, notify, setBadge } from "./utils/notify";
import { setActiveSet } from "./hooks/useActiveSet";
import { LS_KEY, flushAllPendingSaves, loadData, saveLocal, throttle } from "./hooks/useLocalData";
import { callStudentApi, deleteStudentFromCloud, saveGlobalToCloud, saveStudentToCloud, sb } from "./lib/supabaseClient";
import { useDataStore } from "./stores/useDataStore";
import { BALL_URL, SIL_URL, C, DAYS, EASE, F, JS2KEY, MIRROR_GRID, NON_COUNTING_KINDS, PILL_ON, REST_PHRASES, SESS_KEY, TRAIN_PHRASES, flatPanel, glassPanel } from "./styles/tokens";
import { mapAnamneseToFicha } from "./utils/assessment";
import { playDisco, playFinishChime } from "./utils/audio";
import { fmtDate, fmtDateTime, fmtDur, fmtVolume, isThisWeek, isoOf, parseWeeklyTarget, todayISO } from "./utils/date";
import { guessType, amountTxt } from "./utils/gps";
import { cardioList, newRecords, totals as cardioTotals, kmOf as cardioKm } from "./utils/cardioStats";
import { bodyOf, strengthKcal, cardioKcal, kcalSummary, fmtKcal } from "./utils/calories";
import { evalGoal, goalCtx as buildGoalCtx, goalShareData, startValueFor, titleOf } from "./utils/goals";
import { feelOf, feelText, feelDone, challengesOf, badgesOf, mondayOf as weekMonday, addDays as addDaysW } from "./utils/weekly";
import { mergeCloudRows, mergeLocalActivityInto, mergeWorkoutsForStudent, splitGlobalForCloud, splitStudentForCloud, mergeTombstones, removedSet } from "./utils/merge";
import { genCode, greeting, haptic, noop, pickDailyPhrase, uid, uidShort } from "./utils/misc";
import { seed } from "./utils/seedData";
import { flatOf, pastOf, phaseAt, phasesOf, viewWeek, viewNames, viewCardio } from "./utils/period";
import { addPhase, clean, editPhase, endPhases, ensureForms, groupIds, planOnly, removePhase, splitList, tagged } from "./utils/cycles";
import { computeStreak, lastCheckinLabel, streakTier, trainingWds } from "./utils/streak";
import { buildDiary, computeRecords, daySummary, defaultSetPlan, emptyWeek, sortedHistory, workingProgress } from "./utils/workout";
import { buildWeeklyVolumeReport, plannedGroupVolume, allWeekExercises } from "./utils/volumeCalculator";
import { lazyNamed, preloadWhenIdle } from "./utils/lazyNamed";
// telas carregadas sob demanda (frente 3, 18/nov): o professor e o aluno só baixam o que usam
const L_CardioSection = () => import("./components/professor/CardioSection");
const CardioSection = lazyNamed(L_CardioSection, "CardioSection");
const L_DadosV3 = () => import("./components/professor/DadosV3");
const DadosV3 = lazyNamed(L_DadosV3, "DadosV3");
const L_RecoverySection = () => import("./components/professor/RecoverySection");
const RecoverySection = lazyNamed(L_RecoverySection, "RecoverySection");
const L_BibliotecaV3 = () => import("./components/professor/BibliotecaV3");
const BibliotecaV3 = lazyNamed(L_BibliotecaV3, "BibliotecaV3");
const L_BulkLinkSheet = () => import("./components/professor/BulkLinkSheet");
const BulkLinkSheet = lazyNamed(L_BulkLinkSheet, "BulkLinkSheet");
const L_VolumeDashboard = () => import("./components/professor/VolumeDashboard");
const VolumeDashboard = lazyNamed(L_VolumeDashboard, "VolumeDashboard");
const L_SerieExport = () => import("./components/share/SerieExport");
const SerieExport = lazyNamed(L_SerieExport, "SerieExport");
const L_CatalogPicker = () => import("./components/shared/CatalogPicker");
const CatalogPicker = lazyNamed(L_CatalogPicker, "CatalogPicker");
const L_ExerciseCard = () => import("./components/student/ExerciseCard");
const ExerciseCard = lazyNamed(L_ExerciseCard, "ExerciseCard");
const L_AlunosV3 = () => import("./components/professor/AlunosV3");
const AlunosV3 = lazyNamed(L_AlunosV3, "AlunosV3");
const L_FichaV3 = () => import("./components/professor/FichaV3");
const FichaV3 = lazyNamed(L_FichaV3, "FichaV3");
const EditVolumeBlock = lazyNamed(L_FichaV3, "EditVolumeBlock");
const L_ExerciseSheet = () => import("./components/professor/ExerciseSheet");
const ExerciseSheet = lazyNamed(L_ExerciseSheet, "ExerciseSheet");
const L_CreateExercise = () => import("./components/professor/CreateExercise");
const CreateExercise = lazyNamed(L_CreateExercise, "CreateExercise");
const L_ExercisePageV3 = () => import("./components/professor/ExercisePageV3");
const ExercisePageV3 = lazyNamed(L_ExercisePageV3, "ExercisePageV3");
const L_EditExerciseList = () => import("./components/professor/EditExerciseList");
const EditExerciseList = lazyNamed(L_EditExerciseList, "EditExerciseList");
const L_AulaRestV3 = () => import("./components/professor/AulaRestV3");
const AulaRestV3 = lazyNamed(L_AulaRestV3, "AulaRestV3");
const L_MensV3 = () => import("./components/professor/MensalidadesV3");
const MensalidadesV3 = lazyNamed(L_MensV3, "MensalidadesV3");
const BillingFlow = lazyNamed(L_MensV3, "BillingFlow");
const L_MaisV3 = () => import("./components/professor/MaisV3");
const MaisV3 = lazyNamed(L_MaisV3, "MaisV3");
const L_DayToolsV3 = () => import("./components/professor/DayToolsV3");
const DayToolsV3 = lazyNamed(L_DayToolsV3, "DayToolsV3");
const VolumeFold = lazyNamed(L_DayToolsV3, "VolumeFold");
const L_RendimentoV3 = () => import("./components/professor/RendimentoV3");
const RendimentoV3 = lazyNamed(L_RendimentoV3, "RendimentoV3");
const L_AulaV3 = () => import("./components/professor/AulaV3");
const AulaV3 = lazyNamed(L_AulaV3, "AulaV3");
const L_ProfInbox = () => import("./components/professor/ProfInbox");
const ProfInbox = lazyNamed(L_ProfInbox, "ProfInbox");
const L_AssessmentInicial = () => import("./components/assessment/AssessmentInicial");
const AssessmentInicial = lazyNamed(L_AssessmentInicial, "AssessmentInicial");
const L_Disclaimer = () => import("./components/shared/Disclaimer");
const Disclaimer = lazyNamed(L_Disclaimer, "Disclaimer");
const L_DayEntryScreen = () => import("./components/student/DayEntryScreen");
const DayEntryScreen = lazyNamed(L_DayEntryScreen, "DayEntryScreen");
const L_FimV3 = () => import("./components/student/FimV3");
const FimV3 = lazyNamed(L_FimV3, "FimV3");
const L_ForgotCode = () => import("./components/student/ForgotCode");
const ForgotCode = lazyNamed(L_ForgotCode, "ForgotCode");
const L_CardioV3 = () => import("./components/student/CardioV3");
const CardioV3 = lazyNamed(L_CardioV3, "CardioV3");
const L_AvisosV3 = () => import("./components/shared/AvisosV3");
const AvisosV3 = lazyNamed(L_AvisosV3, "AvisosV3");
const L_MyData = () => import("./components/student/MyData");
const MyData = lazyNamed(L_MyData, "MyData");
const L_MemberCard = () => import("./components/student/MemberCard");
const MemberCard = lazyNamed(L_MemberCard, "MemberCard");
const L_StudentProfile = () => import("./components/student/StudentProfile");
const StudentProfile = lazyNamed(L_StudentProfile, "StudentProfile");
const TogetherV3 = lazyNamed(() => import("./components/student/TogetherV3"), "TogetherV3"); // v93
// v93: "treinos juntos" = dias com pelo menos um parceiro (treino em grupo conta uma vez)
const togetherDays = (list) => [...new Set((list || []).map((e) => e.date))].sort();
const L_DiaryCalendar = () => import("./components/student/DiaryCalendar");
const DiaryCalendar = lazyNamed(L_DiaryCalendar, "DiaryCalendar");
const PROF_SCREENS = [MensalidadesV3, CardioSection, DadosV3, RecoverySection, BibliotecaV3, BulkLinkSheet, VolumeDashboard, SerieExport, CatalogPicker, ExerciseCard, AlunosV3, FichaV3, EditVolumeBlock, ExerciseSheet, CreateExercise, ExercisePageV3, EditExerciseList, AulaRestV3, MaisV3, DayToolsV3, VolumeFold, RendimentoV3, AulaV3, ProfInbox];
const L_CardioHistory = () => import("./components/cardio/CardioHistory");
const CardioHistory = lazyNamed(L_CardioHistory, "CardioHistory");
const L_GoalsV3 = () => import("./components/student/GoalsV3");
const GoalCelebrate = lazyNamed(L_GoalsV3, "GoalCelebrate");
const ProfGoals = lazyNamed(L_GoalsV3, "ProfGoals");
const L_CardioLive = () => import("./components/cardio/CardioLive");
const CardioLive = lazyNamed(L_CardioLive, "CardioLive");
const L_WelcomeV3 = () => import("./components/student/WelcomeV3");
const WelcomeV3 = lazyNamed(L_WelcomeV3, "WelcomeV3");
const ALUNO_SCREENS = [GoalCelebrate, CardioLive, CardioHistory, WelcomeV3, AssessmentInicial, Disclaimer, DayEntryScreen, FimV3, ForgotCode, CardioV3, AvisosV3, MyData, MemberCard, StudentProfile, DiaryCalendar, TogetherV3];

// 652 linhas de desenho em canvas, só usadas quando o aluno termina um treino e vê a tela de
// compartilhar — React.lazy adia esse download pro momento real de uso, não pro boot do app.
const ShareCard = React.lazy(() => import("./components/share/ShareCard").then((m) => ({ default: m.ShareCard })));

/* ------------------------------ app ------------------------------ */
function CancioClub() {
    const data = useDataStore((s) => s.data);
    const setData = useDataStore((s) => s.setData);
    const ready = useDataStore((s) => s.ready);
    const setReady = useDataStore((s) => s.setReady);
    const [role, setRole] = useState(() => { try { return localStorage.getItem("cancio:lastRole") === "prof" ? "prof" : "aluno"; } catch (e) { return "aluno"; } });
    const [profTab, setProfTab] = useState("alunos");
    const [inboxFocus, setInboxFocus] = useState(null);
    const [profView, setProfView] = useState("home");
    const [fichaTab, setFichaTab] = useState("treino");
    const [rendEx, setRendEx] = useState(null);
    const [noteDraft, setNoteDraft] = useState("");
    const [serieOpen, setSerieOpen] = useState(false);
    const [profUnlocked, setProfUnlocked] = useState(false);
    const [profKeyInput, setProfKeyInput] = useState("");
    const [profKeyErr, setProfKeyErr] = useState("");
    const [fichaOpen, setFichaOpen] = useState(false);
    const [histOpen, setHistOpen] = useState(false);
    const [archLabel, setArchLabel] = useState("");
    const [alunoId, setAlunoId] = useState(null);
    const [codeInput, setCodeInput] = useState("");
    const [codeErr, setCodeErr] = useState(false);
    const [day, setDay] = useState(JS2KEY[new Date().getDay()]);
    const [expanded, setExpanded] = useState(null);
    const toggleExpanded = React.useCallback((id) => setExpanded((p) => (p === id ? null : id)), []);
    const [adding, setAdding] = useState(false);
    const [undo, setUndo] = useState(null); // design v4 (33b): { label, before, sids, global, at } — a pílula das abas vira Desfazer por 8 s
    const [exSheet, setExSheet] = useState(null);
    const [creating, setCreating] = useState(null);
    const [weekOpen, setWeekOpen] = useState(false);
    const [avisosOpen, setAvisosOpen] = useState(false); // design v4 (34a): Perfil › Avisos do aluno // design v4 (47b): Resumo da semana do aluno
    const [openExId, setOpenExId] = useState(null); // design v4 (42b): exercício aberto em página própria // design v4 (40b): "Criar do zero" em dois passos
    // demonstração (design v4, 32b): troca os dados por alunos fictícios (isSeed: nunca salvos) e guarda os
    // de verdade pra voltar no Sair; enquanto isso a busca na nuvem fica parada
    const [demo, setDemo] = useState(false);
    const demoRealRef = React.useRef(null);
    const enterDemo = () => { demoRealRef.current = useDataStore.getState().data; setUndo(null); setData(() => buildDemo()); setDemo(true); setProfTab("alunos"); setProfView("home"); setLiveStudentId(null); window.scrollTo(0, 0); };
    const exitDemo = () => { const real = demoRealRef.current; demoRealRef.current = null; setUndo(null); setDemo(false); if (real) setData(() => real); setProfTab("painel"); setProfView("home"); setLiveStudentId(null); window.scrollTo(0, 0); }; // design v3, gavetas do Editar ficha: { mode: "add" } | { mode: "swap", ex }
    useEffect(() => { if (role !== "prof" && demoRealRef.current) exitDemo(); }, [role]); // sair do professor também sai da demonstração
    // depois que a tela abriu, baixa em segundo plano as telas que esse papel vai usar (frente 3)
    useEffect(() => { preloadWhenIdle(role === "prof" ? PROF_SCREENS.concat(ALUNO_SCREENS) : ALUNO_SCREENS); }, [role]);
    // swipe horizontal troca o dia — só dispara se o gesto for bem mais horizontal que vertical,
    // pra não atrapalhar a rolagem normal da lista
    const swipeStart = React.useRef(null);
    const onDaySwipeStart = (e) => { swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
    const onDaySwipeEnd = (e) => {
        if (!swipeStart.current)
            return;
        const dx = e.changedTouches[0].clientX - swipeStart.current.x;
        const dy = e.changedTouches[0].clientY - swipeStart.current.y;
        swipeStart.current = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            const idx = DAYS.findIndex((d) => d.key === day);
            if (dx < 0 && idx < DAYS.length - 1) {
                setDay(DAYS[idx + 1].key);
                setExpanded(null);
            }
            else if (dx > 0 && idx > 0) {
                setDay(DAYS[idx - 1].key);
                setExpanded(null);
            }
        }
    };
    const [profViewMode, setProfViewMode] = useState("edit"); // "edit" | "aula" — modo edição de ficha vs. modo aula (personal registra pelo próprio celular)
    const [pickTpl, setPickTpl] = useState(false);
    const [savingTpl, setSavingTpl] = useState(false);
    const [tplName, setTplName] = useState("");
    const [nStudent, setNStudent] = useState("");
    const [addStudentOpen, setAddStudentOpen] = useState(false);
    const [bulkLinkOpen, setBulkLinkOpen] = useState(false);
    const [studentSearch, setStudentSearch] = useState("");
    const [form, setForm] = useState({ name: "", sets: "3", reps: "10", load: "", rest: "", note: "", url: "", catalogId: "" });
    const [pickLib, setPickLib] = useState(false);
    const [libFilter, setLibFilter] = useState("");
    const [celebration, setCelebration] = useState(null);
    const [recordCel, setRecordCel] = useState(null);
    // Trava da comemoração de recorde: o campo de carga salva sozinho a cada toque no +/- e a cada
    // 800ms de digitação (auto-save), sempre comparando com o melhor histórico. Sem essa trava, ajustar
    // o peso aos poucos (20 -> 21 -> 22 -> 23) reabre a animação em TELA CHEIA a cada toque, porque cada
    // valor novo já é "recorde" em relação ao histórico — o que trava o aluno numa sequência infinita de
    // comemorações e nunca deixa alcançar o botão "Finalizar treino" embaixo. Só comemora uma vez por
    // exercício por dia; some sozinha quando o dia muda (é só um Set em memória, não precisa persistir).
    const celebratedRef = React.useRef(new Set());
    // trava contra ressurreição: se um removeStudent já rodou pra esse id, nenhum sync em voo (que
    // capturou um `next` de ANTES da remoção, num closure antigo) pode mais recriar a linha dele na
    // nuvem — sem isso, deletar e a nuvem "trazer de volta" segundos depois é uma corrida real, não
    // acidente raro: syncStudentToCloud e o merge de fetchAllStudentsAfterAuth checam este Set.
    const deletedStudentIdsRef = React.useRef(new Set());
    const [workoutStart, setWorkoutStart] = useState(null); // marcado sozinho na 1ª série do dia — sem botão, sem cronômetro visível
    const [pseModal, setPseModal] = useState(null);
    const [fimOpen, setFimOpen] = useState(false); // tela Fim do treino (FimV3), só pro aluno
    const [cardioForm, setCardioForm] = useState({ activity: "", minutes: "" });
    const [feedbackModal, setFeedbackModal] = useState(null);
    const [shareCard, setShareCard] = useState(null);
    const [logoCard, setLogoCard] = useState(false);
    const [myDataOpen, setMyDataOpen] = useState(false);
    const [memberCardOpen, setMemberCardOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [profileKey, setProfileKey] = useState(0);
    const [profileStart, setProfileStart] = useState(null); // abrir o Perfil direto numa tela (ex.: a meta, pelo Hoje)
    const [goalCel, setGoalCel] = useState(null); // comemoração de marco da meta
    const [reassessOpen, setReassessOpen] = useState(false);
    const [advOpen, setAdvOpen] = useState(false);
    const [notifPerm, setNotifPerm] = useState(() => (canNotify() ? Notification.permission : "unsupported"));
    // recados que chegam pra quem está logado: badge no ícone + aviso do sistema se o app estiver em 2º plano
    const seenMsgRef = React.useRef(null);
    useEffect(() => {
        const all = (data && data.messages) || [];
        const incoming = all.filter((m) => (role === "aluno" ? m.studentId === alunoId && m.fromProf : !m.fromProf));
        setBadge(incoming.filter((m) => !m.read).length);
        const ids = new Set(incoming.map((m) => m.id));
        if (seenMsgRef.current) {
            const fresh = incoming.filter((m) => !seenMsgRef.current.has(m.id) && !m.read);
            if (fresh.length) { const m = fresh[fresh.length - 1]; const st = (data.students || []).find((x) => x.id === m.studentId); notify(role === "aluno" ? "Recado do professor" : "Recado de " + (st ? st.name.split(" ")[0] : "aluno"), m.text); }
        }
        seenMsgRef.current = ids;
    }, [data && data.messages, role, alunoId]);
    const notifButton = notifPerm === "default" && React.createElement("button", { onClick: async () => setNotifPerm(await askNotify()), style: { minHeight: 48, width: "100%", marginBottom: 16, borderRadius: 10, border: "none", background: "transparent", boxShadow: `inset 0 0 0 1px ${C.line2}`, color: C.silver, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, cursor: "pointer" } }, "Ativar avisos de recado no celular");
    const [assessmentJustDone, setAssessmentJustDone] = useState(false);
    const [monthOpen, setMonthOpen] = useState(null); // frente 4: retrospectiva do mês { year, month }
    const [welcomeOpen, setWelcomeOpen] = useState(false); // frente 4: boas-vindas com a carteirinha, logo depois da anamnese
    const [alunoTab, setAlunoTab] = useState("hoje"); // design v3: "hoje" | "treino" | "recados" | "diario" (Perfil abre o StudentProfile)
    // abas escondidas com o treino em andamento (DECISOES.md, 4); voltam ao rolar pra cima
    const [tabsPeek, setTabsPeek] = useState(false);
    useEffect(() => {
        let last = window.scrollY;
        const onScroll = () => { const y = window.scrollY; setTabsPeek(y < 80); last = y; };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);
    const [dayEntryOpen, setDayEntryOpen] = useState(false);
    const [diaryMonth, setDiaryMonth] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
    const changeDiaryMonth = (dir) => setDiaryMonth((m) => { let month = m.month + dir, year = m.year; if (month < 0) {
        month = 11;
        year -= 1;
    }
    else if (month > 11) {
        month = 0;
        year += 1;
    } return { year, month }; });
    const [loadingRoster, setLoadingRoster] = useState(false);
    const [rosterError, setRosterError] = useState(false); // design v4 (55a): estado de erro quando a lista não carrega
    const [rosterLoaded, setRosterLoaded] = useState(false); // true = fetchAllStudentsAfterAuth já trouxe a lista da nuvem nesta abertura
    // design v3 (fase 4a): aluno "ao vivo" aberto pelo professor, e o relógio que atualiza os minutos e o "na pista"
    const [liveStudentId, setLiveStudentId] = useState(null);
    const [liveNow, setLiveNow] = useState(() => Date.now());
    // volume planejado no momento em que a edição da ficha abriu — base do "+3 / −0,6" no bloco de volume
    const editBaselineRef = React.useRef(null);
    const cloudSynced = useDataStore((s) => s.cloudSynced); // true = última gravação chegou na nuvem; false = só ficou salva localmente por enquanto
    const setCloudSynced = useDataStore((s) => s.setCloudSynced);
    // salvamento no treino (design v4, 35b): até quando os dados chegaram na nuvem, se há envio em andamento e se há rede
    const [syncedAt, setSyncedAt] = useState(() => (useDataStore.getState().cloudSynced === false ? 0 : Date.now()));
    const [syncing, setSyncing] = useState(false);
    const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine !== false));
    useEffect(() => { const on = () => setOnline(true), off = () => setOnline(false); window.addEventListener("online", on); window.addEventListener("offline", off); return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); }; }, []);
    const localFull = useDataStore((s) => s.localFull); // true = localStorage estourou a cota (ver saveLocal) — rede de segurança offline caiu
    const setLocalFull = useDataStore((s) => s.setLocalFull);
    const [profMenuOpen, setProfMenuOpen] = useState(false);
    const [typingActive, setTypingActive] = useState(false);
    useEffect(() => {
        const isField = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
        const onFocusIn = (e) => { if (isField(e.target)) setTypingActive(true); };
        const onFocusOut = (e) => { if (isField(e.target)) setTimeout(() => { const a = document.activeElement; if (!isField(a)) setTypingActive(false); }, 60); };
        document.addEventListener("focusin", onFocusIn);
        document.addEventListener("focusout", onFocusOut);
        return () => { document.removeEventListener("focusin", onFocusIn); document.removeEventListener("focusout", onFocusOut); };
    }, []);
    const [loadTick, setLoadTick] = useState(0);
    useEffect(() => {
        (async () => {
            setReady(false);
            // se a nuvem responder depois (em segundo plano) com algo mais novo que o local, atualiza a tela sozinho
            window.__cancioCloudNewer = (cloud) => setData(cloud);
            const d = await loadData(); // sempre volta na hora — é o localStorage, nunca espera rede
            setData(d || seed());
            setReady(true);
        })();
    }, [loadTick]);
    // O salvamento local continua automático (rede de segurança offline-first do Sprint 7 — nada
    // a ver com o problema de race condition, que era especificamente sobre a NUVEM ser um único
    // registro compartilhado). A nuvem agora é 100% imperativa: cada função que muda algo já chama
    // syncGlobalToCloud/syncStudentToCloud sozinha, no momento exato da mudança — não existe mais
    // um efeito genérico observando `data` inteiro pra decidir o que sincronizar.
    // throttle real (não debounce) no salvamento local: teto de 1 escrita/1.2s mesmo sob mutação
    // contínua (ex.: auto-save de carga/reps a cada 800ms), sem atrasar indefinidamente o pior caso
    const throttledSaveLocalRef = React.useRef(null);
    if (!throttledSaveLocalRef.current) {
        throttledSaveLocalRef.current = throttle((d) => { const r = saveLocal(d); setLocalFull(!r.ok); }, 1200);
    }
    useEffect(() => {
        if (!ready || !data)
            return;
        if (data.isSeed)
            return; // Trava Mestra: dado de exemplo nunca é persistido, nem local nem na nuvem
        throttledSaveLocalRef.current(data);
    }, [data, ready]);
    const students = data?.students || [];
    const templates = data?.templates || [];
    const messages = data?.messages || [];
    const library = data?.library || [];
    const soundOn = data ? data.soundOn !== false : true;
    const profId = data?.activeStudentId;
    // ao entrar na edição da ficha (ou trocar de aluno), guarda o volume planejado como base do "+3 / −0,6"
    useEffect(() => { editBaselineRef.current = fichaTab === "treino" && data && profId ? plannedGroupVolume((data.workouts && data.workouts[profId]) || {}).values : null; }, [fichaTab, profId]);
    // salvamento agora é imperativo e granular — cada função avisa explicitamente o que mudou,
    // em vez de um efeito genérico observar `data` inteiro e decidir sozinho o que sincronizar
    // useCallback aqui não é só micro-otimização: são a base de que addLoad/updateExercise/etc.
    // dependem — sem serem estáveis, nenhum React.memo nos cards de exercício segura nada.
    // Trava dos dados de exemplo: a checagem de isSeed em saveGlobalToCloud nunca disparava, porque
    // splitGlobalForCloud não leva o isSeed adiante — e a biblioteca e os modelos de exemplo foram
    // parar na linha global da nuvem. A checagem agora é aqui, antes de montar o payload.
    const syncGlobalToCloud = React.useCallback((next) => { if (next && next.isSeed) return; saveGlobalToCloud(splitGlobalForCloud(next)).then((ok) => setCloudSynced(ok !== false)); }, []);
    const syncStudentToCloud = React.useCallback((next, sid) => {
        if (next && next.isSeed)
            return; // dados de exemplo nunca vão pra nuvem (o caminho do aluno, pela Edge Function, não checava)
        if (deletedStudentIdsRef.current.has(sid))
            return; // aluno removido — não deixa um sync atrasado (snapshot de antes da remoção) recriar a linha
        let student = (next.students || []).find((s) => s.id === sid);
        if (!student)
            return;
        if (role === "prof") {
            const idsOf = (wk) => { const o = new Set(); Object.values(wk || {}).forEach((l) => Array.isArray(l) && l.forEach((e) => e && e.id && o.add(e.id))); return o; };
            const before = idsOf((((useDataStore.getState().data || {}).workouts) || {})[sid]);
            const now = idsOf((next.workouts || {})[sid]);
            const tomb = { ...(student.removedEx || {}) }; let changed = false; const t = Date.now();
            before.forEach((id) => { if (!now.has(id) && !(tomb[id] > 0)) { tomb[id] = t; changed = true; } });
            now.forEach((id) => { if (tomb[id] > 0) { tomb[id] = -t; changed = true; } });
            Object.keys(tomb).forEach((id) => { if (t - Math.abs(tomb[id]) > 120 * 864e5) { delete tomb[id]; changed = true; } }); // marca velha (120 dias) sai
            if (changed) { student = { ...student, removedEx: tomb }; next.students = next.students.map((x) => (x.id === sid ? student : x)); }
        }
        const payload = splitStudentForCloud(next, student);
        // aluno nunca autentica -> grava só através da Edge Function, que confere o código antes de
        // tocar no banco. professor autentica de verdade -> continua indo direto pra tabela (RLS cobre).
        const p = role === "aluno"
            ? callStudentApi("sync", { code: student.code, data: payload }).then(() => true).catch((e) => { console.error("Cancio: falha ao sincronizar aluno (edge function):", e); return false; })
            : saveStudentToCloud(payload, next.isSeed);
        const started = Date.now(); setSyncing(true);
        p.then((ok) => { setCloudSynced(ok !== false); setSyncing(false); if (ok !== false) setSyncedAt((t) => Math.max(t, started)); });
    }, [role]);
    // Auto-Sync Agressivo: se o aluno anotou carga e fechou o app / perdeu sinal antes do
    // syncStudentToCloud imperativo terminar, o dado fica só no localStorage (cloudSynced=false).
    // Aqui a gente fica de olho pra reagir assim que a rede ou a tela voltarem, sem esperar o
    // aluno mexer em mais nada — sem isso, a pendência só sairia do aparelho na próxima vez
    // que algo mudasse de novo, o que pode nunca acontecer se ele não voltar a treinar.
    useEffect(() => {
        const forceSync = () => { if (!cloudSynced && role === "aluno" && alunoId && data)
            syncStudentToCloud(data, alunoId); };
        const onVisible = () => { if (document.visibilityState === "visible")
            forceSync(); };
        window.addEventListener("online", forceSync);
        document.addEventListener("visibilitychange", onVisible);
        return () => { window.removeEventListener("online", forceSync); document.removeEventListener("visibilitychange", onVisible); };
    }, [cloudSynced, role, alunoId, data]);
    // se o app for fechado/recarregado com uma edição de carga/reps ainda só local (dentro da
    // janela do debounce), descarrega tudo imediatamente antes de sair
    useEffect(() => {
        const onUnload = () => flushAllPendingSaves();
        window.addEventListener("beforeunload", onUnload);
        window.addEventListener("pagehide", onUnload);
        return () => { window.removeEventListener("beforeunload", onUnload); window.removeEventListener("pagehide", onUnload); };
    }, []);
    // sessão do professor persistida: se já tiver uma sessão válida do login anterior, pula a
    // tela de senha direto (evita digitar de novo toda vez que reabrir o app)
    useEffect(() => {
        if (!sb)
            return;
        (async () => {
            try {
                const { data: sessionData } = await sb.auth.getSession();
                if (sessionData && sessionData.session) {
                    setProfUnlocked(true);
                    fetchAllStudentsAfterAuth();
                }
            }
            catch (e) {
                console.error("Cancio: falha ao restaurar sessão do professor:", e);
            }
        })();
    }, []);
    // REMOVIDO: efeito de sincronização automática no boot (disparava toda vez que alunoId mudava,
    // inclusive só abrindo o app pra espiar o treino do dia, criando sessões fantasmas vazias no
    // painel do professor). Os únicos gatilhos de envio pra nuvem agora são ações reais do aluno:
    // registrar carga/reps (addLoad, chamado pelo PressStep) e finalizar o treino (finalizeWorkout).
    // O reengate de conexão (useEffect logo acima, "online") continua — esse só tenta de novo uma
    // sincronização que já tinha sido de fato disparada por uma ação e falhou por falta de internet.
    const setActive = (id) => setData((p) => { const next = { ...p, activeStudentId: id }; syncGlobalToCloud(next); return next; });
    const toggleSound = () => setData((p) => { const next = { ...p, soundOn: !(p.soundOn !== false) }; syncGlobalToCloud(next); return next; });
    const addStudent = () => { const name = nStudent.trim(); if (!name)
        return; const id = uid(); let code = genCode(); const taken = new Set(students.map((s) => s.code)); while (taken.has(code))
        code = genCode(); setData((p) => { const next = { ...p, activeStudentId: id, students: [...p.students, { id, name, code }], workouts: { ...p.workouts, [id]: emptyWeek() }, checkins: { ...(p.checkins || {}), [id]: [] } }; syncGlobalToCloud(next); syncStudentToCloud(next, id); return next; }); setNStudent(""); };
    const removeStudent = (id) => { deletedStudentIdsRef.current.add(id); setData((p) => { const st = p.students.filter((s) => s.id !== id); const w = { ...p.workouts }; delete w[id]; const ch = { ...(p.checkins || {}) }; delete ch[id]; const ar = { ...(p.archives || {}) }; delete ar[id]; const msgs = (p.messages || []).filter((m) => m.studentId !== id); const active = p.activeStudentId === id ? (st[0]?.id ?? null) : p.activeStudentId; const next = { ...p, students: st, workouts: w, checkins: ch, archives: ar, messages: msgs, activeStudentId: active }; syncGlobalToCloud(next); deleteStudentFromCloud(id); return next; }); };
    const updateStudent = (id, patch) => setData((p) => { const next = { ...p, students: p.students.map((s) => (s.id === id ? { ...s, ...patch } : s)) }; syncStudentToCloud(next, id); return next; });
    // periodização (v105): muda `per` no cadastro; `at` diz qual aparelho tem a versão mais nova
    const withPer = (p, sid, per) => ({ ...p, students: p.students.map((x) => (x.id === sid ? { ...x, per: { ...per, at: Date.now() } } : x)) });
    const perOf = (p, sid) => ((p.students || []).find((x) => x.id === sid) || {}).per || null;
    // fase em que a edição cai: a que o professor abriu na ficha; senão, a de hoje
    const pidOf = (p, sid) => editPhase(perOf(p, sid), todayISO(), phPickRef.current && phPickRef.current.sid === sid ? phPickRef.current.id : null);
    // nomes dos dias ("dayNames") e dias de cardio ("cardio"): cada fase tem os seus
    const patchDays = (p, sid, what, fn) => {
        const per = perOf(p, sid), pid = pidOf(p, sid), f = what === "cardio" ? "cardio" : "names", ph = pid && per.phases.find((x) => x.id === pid);
        if (ph && ph[f]) return withPer(p, sid, { ...per, phases: per.phases.map((x) => (x.id === pid ? { ...x, [f]: fn({ ...x[f] }) } : x)) });
        return { ...p, [what]: { ...(p[what] || {}), [sid]: fn({ ...((p[what] || {})[sid] || {}) }) } };
    };
    const updateDayName = (sid, dk, name) => setData((p) => { const next = patchDays(p, sid, "dayNames", (sd) => { if (name) sd[dk] = name; else delete sd[dk]; return sd; }); syncStudentToCloud(next, sid); return next; });
    const toggleCardio = (sid, dk) => setData((p) => { const next = patchDays(p, sid, "cardio", (sc) => { if (sc[dk]) delete sc[dk]; else sc[dk] = true; return sc; }); syncStudentToCloud(next, sid); return next; });
    const setCardioPlan = (sid, dk, patch) => setData((p) => { const next = patchDays(p, sid, "cardio", (sc) => { sc[dk] = { ...(sc[dk] && typeof sc[dk] === "object" ? sc[dk] : {}), ...patch }; return sc; }); syncStudentToCloud(next, sid); return next; });
    // troca a lista de UM dia na fase editada; o que é de outra fase (ou já saiu e guarda histórico) fica
    const setDayList = (p, sid, w, dk, fn) => { const per = perOf(p, sid), pid = pidOf(p, sid), [mine, rest] = splitList(per, w[dk], pid); w[dk] = [...fn(mine).map((e) => (per ? tagged(e, pid) : e)), ...rest]; };
    // cardio com GPS (15/dez): { type, planned, fromPlan } — reabre sozinho se havia atividade gravando
    const [cardioLive, setCardioLive] = useState(() => { try { const v = JSON.parse(localStorage.getItem("cancio:cardioLive") || "null"); return v ? { type: v.type, resume: true } : null; } catch (e) { return null; } });
    const [cardioHistOpen, setCardioHistOpen] = useState(false); // área de cardio (etapa 2)
    const [billSheet, setBillSheet] = useState(null); // mensalidade (v98): { id, start: "edit" | "pay" }
    const [inboxDraft, setInboxDraft] = useState(null); // { id, text }: lembrete pronto na conversa
    useEffect(() => { if (profTab !== "recados") setInboxDraft(null); }, [profTab]);
    const [profReavOpen, setProfReavOpen] = useState(false); // reavaliação feita pelo professor (v97)
    const [profGoalsOpen, setProfGoalsOpen] = useState(false); // metas do aluno vistas pelo professor (16/dez)
    const [profCardioOpen, setProfCardioOpen] = useState(false); // cardio do aluno visto pelo professor (etapa 3)
    const [cardioAuto, setCardioAuto] = useState(false); // "Começar cardio" no Hoje já liga o cronômetro
    const addLibrary = (name, url, tag, catalogId) => setData((p) => { const next = { ...p, library: [...(p.library || []), { id: uid(), name, url: url || "", tag: tag || "", ...(catalogId ? { catalogId } : {}) }] }; syncGlobalToCloud(next); return next; });
    // Biblioteca (18/nov): ligar um nome ao catálogo do volume vale pra biblioteca e pra todas as fichas com esse nome
    const linkCatalogByName = (name, catalogId, lib) => setData((p) => {
        const nn = String(name || "").trim().toLowerCase();
        const workouts = { ...(p.workouts || {}) }; const changed = [];
        Object.keys(workouts).forEach((sid) => {
            let hit = false; const wk = {};
            Object.entries(workouts[sid] || {}).forEach(([dk, list]) => { wk[dk] = (list || []).map((e) => { if (String(e.name || "").trim().toLowerCase() !== nn || e.catalogId === catalogId) return e; hit = true; const { catalogId: _old, ...rest } = e; return catalogId ? { ...rest, catalogId } : rest; }); });
            if (hit) { workouts[sid] = wk; changed.push(sid); }
        });
        const library = lib ? (p.library || []).map((e) => (e.id === lib.id ? { ...e, catalogId } : e)) : p.library;
        const next = { ...p, workouts, library };
        if (lib) syncGlobalToCloud(next);
        changed.forEach((sid) => syncStudentToCloud(next, sid));
        return next;
    });
    const updateLibrary = (id, patch) => setData((p) => { const next = { ...p, library: (p.library || []).map((e) => (e.id === id ? { ...e, ...patch } : e)) }; syncGlobalToCloud(next); return next; });
    const removeLibrary = (id) => setData((p) => { const next = { ...p, library: (p.library || []).filter((e) => e.id !== id) }; syncGlobalToCloud(next); return next; });
    const focusId = role === "prof" ? profId : alunoId;
    // antes recalculavam em TODO render (inclusive digitação num campo sem relação nenhuma com
    // treino) — computeRecords/buildDiary varrem o histórico inteiro do aluno, então memoizar por
    // [data, focusId] evita esse custo sempre que a causa do render não foi uma mudança de dado
    // periodização (v105): `vd` é o mesmo `data` com a ficha que vale HOJE (a fase da divisão e a semana do
    // ciclo). `weekAll` é a ficha inteira, com o histórico de todas as fases e variações: é dela que saem
    // recorde, evolução, diário e resumos. Quem não tem periodização recebe os mesmos objetos de sempre.
    const [phView, setPhView] = useState(null); // { sid, id }: fase que o professor está editando
    const hojeISO = todayISO();
    const vd = React.useMemo(() => {
        const ps = ((data && data.students) || []).filter((x) => x.per); if (!ps.length) return data;
        const o = { ...data, workouts: { ...data.workouts }, dayNames: { ...data.dayNames }, cardio: { ...data.cardio } };
        ps.forEach((x) => { o.workouts[x.id] = viewWeek(x.per, (data.workouts || {})[x.id] || emptyWeek(), hojeISO); o.dayNames[x.id] = viewNames(x.per, (data.dayNames || {})[x.id], hojeISO); o.cardio[x.id] = viewCardio(x.per, (data.cardio || {})[x.id], hojeISO); });
        return o;
    }, [data, hojeISO]);
    const focusPer = (((data && data.students) || []).find((x) => x.id === focusId) || {}).per || null;
    const phPick = role === "prof" && profView === "aluno" && fichaTab === "treino" && profViewMode === "edit" && phView && phView.sid === profId && (phasesOf(focusPer) || []).some((x) => x.id === phView.id) ? phView.id : null;
    const phPickRef = React.useRef(null); phPickRef.current = phPick ? { sid: profId, id: phPick } : null;
    const weekAll = React.useMemo(() => (data?.workouts && data.workouts[focusId]) || emptyWeek(), [data, focusId]);
    const week = React.useMemo(() => (phPick ? viewWeek(focusPer, weekAll, hojeISO, phPick) : (vd?.workouts && vd.workouts[focusId]) || emptyWeek()), [vd, weekAll, focusId, phPick, hojeISO]);
    const focusNames = phPick ? viewNames(focusPer, (data.dayNames || {})[focusId], hojeISO, phPick) : (vd?.dayNames && vd.dayNames[focusId]) || {};
    // dias de treino de uma pessoa; com fases, a sequência usa os dias da fase de cada data
    const wdsOf = (d, sid) => {
        const st = ((d && d.students) || []).find((x) => x.id === sid), per = st && st.per, raw = ((d && d.workouts) || {})[sid] || emptyWeek(), cd = ((d && d.cardio) || {})[sid];
        const at = (dt) => trainingWds(viewWeek(per && { ...per, cycles: [] }, raw, dt), viewCardio(per, cd, dt));
        const t = at(hojeISO); if (phasesOf(per)) { const memo = {}; t.on = (dt) => { const k = phaseAt(per, dt).phase.id; return memo[k] || (memo[k] = at(dt)); }; } return t;
    };
    const records = React.useMemo(() => computeRecords(weekAll), [weekAll]);
    const diary = React.useMemo(() => buildDiary(data, focusId), [data, focusId]);
    const list = week[day] || [];
    // `day` escolhe QUAL lista de exercícios usar (o treino sugerido pro dia, definido pelo
    // professor) — mas o registro em si (série, check-in, volume, sessão) sempre cai na data real
    // de hoje, não numa data "teórica" do dia da semana escolhido. Se o treino de terça acaba sendo
    // feito numa quinta, grava na quinta mesmo. Por isso dayDate é sempre todayISO(), não
    // dateForWeekday(day) — o nome ficou do jeito que já é usado em cascata (ExerciseCard,
    // finalizeWorkout, checkInTodayFor, addCardio, toggleRecovery, hasSetOnDay/...).
    const dayDate = todayISO();
    const dayFull = (DAYS.find((d) => d.key === day) || { full: "Livre" }).full; // v92: "livre" = treino montado pelo aluno
    const cardioFocus = (phPick ? viewCardio(focusPer, (data.cardio || {})[focusId], hojeISO, phPick) : vd?.cardio && vd.cardio[focusId]) || {};
    const dayName = focusNames[day] || "";
    const cardioOn = !!cardioFocus[day];
    const focusCheckins = (data?.checkins && data.checkins[focusId]) || [];
    const checkinSet = new Set(focusCheckins);
    const trainingWeekdays = wdsOf(data, focusId);
    const streak = computeStreak(trainingWeekdays, checkinSet);
    const freqTotal = focusCheckins.length;
    const freqWeek = focusCheckins.filter(isThisWeek).length;
    const bestStreak = Math.max((data?.bestStreak && data.bestStreak[focusId]) || 0, streak);
    // a cor/"patente" das celebrações e do ShareCard vem do total de treinos (freqTotal), não mais
    // da sequência de dias seguidos — um número que só sobe, nunca "quebra" (ver streakTier)
    const tier = streakTier(freqTotal);
    const todayKey = JS2KEY[new Date().getDay()];
    const todayIsTraining = (week[todayKey] || []).length > 0;
    const focusSessions = (data?.sessions && data.sessions[focusId]) || [];
    // checkinSet.has(dayDate) sozinho não serve mais: dayDate é sempre hoje, então isso ficaria
    // true pra TODOS os dias assim que qualquer um fosse finalizado hoje — escolher outro treino
    // pra fazer em seguida no mesmo dia já aparecia como "concluído" sem nada registrado nele.
    // sessions guarda {date, day} por registro — confere se ESSE slot específico (o `day` da aba
    // aberta) já foi finalizado hoje, não só se algum foi.
    const dayDone = focusSessions.some((s) => s.date === dayDate && s.day === day);
    const todayDayName = (vd?.dayNames && vd.dayNames[focusId] && vd.dayNames[focusId][todayKey]) || "";
    const todayCardioOn = !!cardioFocus[todayKey];
    const greetWord = greeting(focusId, todayIsTraining);
    const greetLine = pickDailyPhrase(todayIsTraining ? TRAIN_PHRASES : REST_PHRASES, todayISO() + focusId);
    // mapa de calor da semana atual (segunda a domingo) — visão rápida do esforço da semana
    const weekHeatDates = (() => {
        const now = new Date();
        const dow = now.getDay();
        const mondayOffset = dow === 0 ? -6 : 1 - dow;
        const monday = new Date(now);
        monday.setHours(0, 0, 0, 0);
        monday.setDate(monday.getDate() + mondayOffset);
        return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(d.getDate() + i); return isoOf(d); });
    })();
    const heatDayStatus = (dt) => {
        const hasActivity = checkinSet.has(dt) || focusCardioLog.some((c) => c.date === dt) || !!(focusRecoveryLog[dt] && (focusRecoveryLog[dt].hydration || focusRecoveryLog[dt].sleep || focusRecoveryLog[dt].mobility));
        if (hasActivity)
            return "done";
        if (dt > todayISO())
            return "future";
        if (dt === todayISO())
            return "today";
        return "missed";
    };
    // Salva-Vidas: 3 por mês, pra "perdoar" um dia perdido sem zerar a sequência de verdade
    const curMonth = todayISO().slice(0, 7); // mês no fuso do aparelho (toISOString é UTC: virava o mês às 21h no último dia)
    const freezeInfo = (data?.freezes && data.freezes[focusId] && data.freezes[focusId].month === curMonth) ? data.freezes[focusId] : { month: curMonth, used: 0 };
    const freezesLeft = Math.max(0, 3 - freezeInfo.used);
    const studentStats = (sid) => { const wk = (vd.workouts && vd.workouts[sid]) || emptyWeek(); const ch = (data.checkins && data.checkins[sid]) || []; const twd = wdsOf(data, sid); return { streak: computeStreak(twd, new Set(ch)), week: ch.filter(isThisWeek).length, total: ch.length, last: lastCheckinLabel(ch) }; };
    const lastEffortFor = (sid) => { const sess = (data.sessions && data.sessions[sid]) || []; const withEffort = sess.filter((x) => x.effort); return withEffort.length ? withEffort[withEffort.length - 1].effort : null; };
    const todayKeyGlobal = JS2KEY[new Date().getDay()];
    const todayRoster = students.map((s) => {
        const wk = (vd.workouts && vd.workouts[s.id]) || emptyWeek();
        const todaysList = wk[todayKeyGlobal] || [];
        const cardioMarked = !!(vd.cardio && vd.cardio[s.id] && vd.cardio[s.id][todayKeyGlobal]);
        if (todaysList.length === 0 && !cardioMarked)
            return null;
        const dn = (vd.dayNames && vd.dayNames[s.id] && vd.dayNames[s.id][todayKeyGlobal]) || (todaysList.length ? `${todaysList.length} exercício${todaysList.length > 1 ? "s" : ""}` : "Cardio");
        const done = ((data.checkins && data.checkins[s.id]) || []).includes(todayISO());
        return { id: s.id, name: s.name, workoutName: dn, done, effort: lastEffortFor(s.id), clinicalAlert: s.clinicalAlert };
    }).filter(Boolean);
    const unread = messages.filter((m) => !m.read && !m.fromProf).length;
    const archives = (data?.archives && data.archives[profId]) || [];
    // mesma lógica do dayDone: casa por (date, day) pra achar a sessão DESSE slot hoje, não a
    // última sessão de qualquer slot hoje
    const daySession = focusSessions.filter((s) => s.date === dayDate && s.day === day).slice(-1)[0];
    const lastProfSession = (((data?.sessions && data.sessions[profId]) || [])).slice(-1)[0];
    const profSessions = (data?.sessions && data.sessions[profId]) || [];
    const focusCardioLog = (data?.cardioLog && data.cardioLog[focusId]) || [];
    // os quatro abaixo eram todos `=== todayISO()`: certo pra aba de hoje, mas isso é o que fazia o
    // app "não contar" nada registrado numa aba de outro dia (ver dayDate) — sets ficavam gravados
    // certinho, só não apareciam pra ninguém, inclusive pro próprio botão de finalizar.
    const dayCardioEntries = focusCardioLog.filter((c) => c.date === dayDate);
    const hasCardioOnDay = dayCardioEntries.length > 0;
    const hasSetOnDay = list.some((ex) => sortedHistory(ex.history).some((h) => h.date === dayDate));
    const focusRecoveryLog = (data?.recoveryLog && data.recoveryLog[focusId]) || {};
    const dayRecovery = focusRecoveryLog[dayDate] || { hydration: false, sleep: false, mobility: false };
    const hasRecoveryOnDay = !!(dayRecovery.hydration || dayRecovery.sleep || dayRecovery.mobility);
    const hasLoggedSomething = hasSetOnDay || hasCardioOnDay || hasRecoveryOnDay;
    // treino em andamento na aba Treino -> abas escondidas, a não ser que o aluno role pra cima (tabsPeek)
    const tabsHidden = role === "aluno" && alunoTab === "treino" && list.length > 0 && hasSetOnDay && !dayDone && !tabsPeek;
    const isRestDay = list.length === 0 && !hasCardioOnDay && hasRecoveryOnDay;
    const buildWeeklySummary = () => {
        let weeklyVolume = 0;
        DAYS.forEach((d) => {
            (weekAll[d.key] || []).forEach((ex) => {
                ex.history.forEach((h) => {
                    if (isThisWeek(h.date))
                        weeklyVolume += daySummary(h).volume;
                });
            });
        });
        const weeklyTimeSec = focusSessions.filter((s) => isThisWeek(s.date) && s.durationSec).reduce((acc, s) => acc + s.durationSec, 0);
        const hours = Math.floor(weeklyTimeSec / 3600);
        const mins = Math.round((weeklyTimeSec % 3600) / 60);
        const timeStr = hours > 0 ? `${hours}h ${mins}m` : `${mins} min`;
        const sess7 = ((data.sessions && data.sessions[focusId]) || []).filter((x) => isThisWeek(x.date));
        const dnW = (vd.dayNames && vd.dayNames[focusId]) || {};
        // v89: cada linha é o dia do calendário em que o treino foi FEITO (antes era o dia da ficha: o treino
        // de segunda feito na quinta aparecia na linha da segunda)
        const monW = new Date(); monW.setHours(12, 0, 0, 0); monW.setDate(monW.getDate() - ((monW.getDay() + 6) % 7));
        const wkName = (k) => dnW[k] || "Treino de " + String((DAYS.find((d) => d.key === k) || {}).full || "").toLowerCase();
        const weekDays = DAYS.map((d, i) => {
            const dt = new Date(monW); dt.setDate(monW.getDate() + i); const iso = isoOf(dt);
            const ses = sess7.filter((x) => x.date === iso && x.effort !== "descanso");
            const sets = ses.reduce((n, se) => n + (weekAll[se.day] || []).reduce((m, e) => { const h = (e.history || []).find((hh) => hh.date === se.date); return m + (h && h.entries ? h.entries.filter((en) => !NON_COUNTING_KINDS.has(en.kind)).length : 0); }, 0), 0);
            return { short: d.short.toUpperCase(), name: ses.length ? [...new Set(ses.map((se) => wkName(se.day)))].join(" + ") : null, sets };
        });
        setShareCard({ isWeeklySummary: true, name: focusStudent.name, freqWeek, streak, tint: tier.tint, dateLabel: "Nesta semana", weeklyVolume, weeklyTime: timeStr, weekDays, weeklyTarget: parseWeeklyTarget(focusStudent && focusStudent.freqWeekly) });
    };
    const addExercise = () => { const name = form.name.trim(); if (!name || !focusId)
        return; const loadN = parseFloat(String(form.load).replace(",", ".")); const restN = parseInt(form.rest); const ex = { id: uid(), name, sets: parseInt(form.sets) || 1, reps: form.reps || "1", rest: isNaN(restN) ? undefined : restN, note: form.note.trim() || undefined, url: form.url.trim() || undefined, catalogId: form.catalogId || undefined, setPlan: defaultSetPlan(form.sets, form.reps), history: isNaN(loadN) ? [] : [{ date: dayDate, load: loadN }] }; setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; setDayList(p, focusId, w, day, (l) => [...l, ex]); const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }); setForm({ name: "", sets: "3", reps: "10", load: "", rest: "", note: "", url: "", catalogId: "" }); setAdding(false); setPickLib(false); setExpanded(ex.id); };
    // marca o início do treino sozinho, na 1ª série do dia — sem botão, sem cronômetro visível (só guarda o horário pra calcular a duração depois)
    const markWorkoutStarted = React.useCallback(() => {
        if (workoutStart && workoutStart.studentId === focusId && workoutStart.date === todayISO())
            return;
        // correção 18/nov: com o app fechado e aberto de novo, o início guardado não era lido e a próxima
        // série marcava um início novo — o tempo do treino ficava só do retorno até o fim
        try { const sv = JSON.parse(localStorage.getItem(SESS_KEY) || "null"); if (sv && sv.studentId === focusId && sv.date === todayISO()) { setWorkoutStart(sv); return; } } catch (e) { }
        const s = { studentId: focusId, date: todayISO(), startedAt: Date.now() };
        setWorkoutStart(s);
        try {
            localStorage.setItem(SESS_KEY, JSON.stringify(s));
        }
        catch (e) { }
    }, [workoutStart, focusId]);
    // série pulada (design v4, 36b): vai numa lista à parte do dia (`skipped`), fora de `entries` —
    // assim volume, recordes, cards e rendimento continuam contando só o que foi feito
    const skipSetFor = React.useCallback((exId, setId, date) => {
        if (role === "aluno") markWorkoutStarted();
        setData((p) => {
            const w = { ...p.workouts[focusId] };
            w[day] = (w[day] || []).map((e) => {
                if (e.id !== exId) return e;
                const hist = (e.history || []).map((h) => ({ ...h }));
                let idx = hist.findIndex((h) => h.date === date && Array.isArray(h.entries));
                if (idx < 0) { hist.push({ date, entries: [] }); idx = hist.length - 1; }
                hist[idx].skipped = Array.from(new Set([...(hist[idx].skipped || []), setId]));
                return { ...e, history: hist };
            });
            const next = { ...p, workouts: { ...p.workouts, [focusId]: w } };
            syncStudentToCloud(next, focusId);
            return next;
        });
    }, [focusId, day, role, syncStudentToCloud]);
    const addLoad = React.useCallback((exId, entry) => {
        if (role === "aluno")
            markWorkoutStarted();
        let cel = null;
        setData((p) => {
            const w = { ...p.workouts[focusId] };
            w[day] = w[day].map((e) => {
                if (e.id !== exId)
                    return e;
                const hist = e.history.map((h) => ({ ...h, entries: h.entries ? [...h.entries] : h.entries }));
                const idx = hist.findIndex((h) => h.date === entry.date && Array.isArray(h.entries));
                const priorSummaries = hist.filter((_, k) => k !== idx).map(daySummary);
                const priorLoads = priorSummaries.map((s) => s.load).filter((v) => typeof v === "number");
                const maxLoad = priorLoads.length ? Math.max(...priorLoads) : null;
                const priorReps = priorSummaries.map((s) => s.reps).filter((v) => typeof v === "number");
                const maxReps = priorReps.length ? Math.max(...priorReps) : null;
                const todayEntry = idx >= 0 ? hist[idx] : { date: entry.date, entries: [] };
                const setIdx = todayEntry.entries.findIndex((se) => se.setId === entry.setId);
                // at: quando a série foi gravada — nas mesclas (app e Edge Function) a edição mais nova vence
                const newSetEntry = { setId: entry.setId, kind: entry.kind, targetReps: entry.targetReps, load: entry.load, reps: entry.reps, at: Date.now() };
                if (setIdx >= 0)
                    todayEntry.entries[setIdx] = newSetEntry;
                else
                    todayEntry.entries.push(newSetEntry);
                if (idx >= 0)
                    hist[idx] = todayEntry;
                else
                    hist.push(todayEntry);
                const celKey = `${exId}|${entry.date}`;
                if (entry.checkPR && !NON_COUNTING_KINDS.has(entry.kind) && !celebratedRef.current.has(celKey)) {
                    if (maxLoad != null && entry.load > maxLoad) {
                        cel = { kind: "load", name: e.name, value: `${entry.load} kg` };
                        celebratedRef.current.add(celKey);
                    }
                    else if (typeof entry.reps === "number" && maxReps != null && entry.reps > maxReps) {
                        cel = { kind: "reps", name: e.name, value: `${entry.reps} reps` };
                        celebratedRef.current.add(celKey);
                    }
                }
                return { ...e, history: sortedHistory(hist) };
            });
            const next = { ...p, workouts: { ...p.workouts, [focusId]: w } };
            syncStudentToCloud(next, focusId);
            return next;
        });
        // 9c: recorde não é mais celebrado no meio do treino (um toque errado na carga virava "recorde").
        // A decisão acontece em finishWorkout via computeDayRecords.
        void cel;
    }, [role, focusId, day, syncStudentToCloud, soundOn, markWorkoutStarted]);
    // nota do aluno específica daquele exercício naquele dia — some junto com o registro de séries, o professor vê no histórico
    const updateExerciseNote = React.useCallback((exId, dateStr, note) => {
        setData((p) => {
            const w = { ...p.workouts[focusId] };
            w[day] = w[day].map((e) => {
                if (e.id !== exId)
                    return e;
                const hist = e.history.map((h) => ({ ...h }));
                const idx = hist.findIndex((h) => h.date === dateStr && Array.isArray(h.entries));
                if (idx >= 0)
                    hist[idx] = { ...hist[idx], studentNote: note };
                else
                    hist.push({ date: dateStr, entries: [], studentNote: note });
                return { ...e, history: sortedHistory(hist) };
            });
            const next = { ...p, workouts: { ...p.workouts, [focusId]: w } };
            syncStudentToCloud(next, focusId);
            return next;
        });
    }, [focusId, day, syncStudentToCloud]);
    // Modo aula (design v3): anotações de técnica do professor no dia do exercício — vão pro histórico
    // do aluno (campo techNotes, separado da nota do próprio aluno)
    const updateTechNotes = React.useCallback((exId, dateStr, notes) => {
        setData((p) => {
            const w = { ...p.workouts[focusId] };
            w[day] = (w[day] || []).map((e) => {
                if (e.id !== exId) return e;
                const hist = (e.history || []).map((h) => ({ ...h }));
                const idx = hist.findIndex((h) => h.date === dateStr && Array.isArray(h.entries));
                if (idx >= 0) hist[idx] = { ...hist[idx], techNotes: notes };
                else hist.push({ date: dateStr, entries: [], techNotes: notes });
                return { ...e, history: sortedHistory(hist) };
            });
            const next = { ...p, workouts: { ...p.workouts, [focusId]: w } };
            syncStudentToCloud(next, focusId);
            return next;
        });
    }, [focusId, day, syncStudentToCloud]);
    // gavetas do Editar ficha (design v3): pôr da biblioteca/catálogo, trocar mantendo a prescrição e
    // tirar — o exercício que sai com histórico vai pras fases arquivadas, pra não perder os registros
    // `olds`: o exercício que sai, com as variações do ciclo dele (se tiver); as marcas da periodização não vão junto
    const archiveRetired = (p, sid, exDay, olds, label) => { const l = olds.filter((e) => (e.history || []).length).map((e) => { const { ph, cyc, of, form, hid, ...x } = clean(e); return JSON.parse(JSON.stringify(x)); }); return l.length ? { ...(p.archives || {}), [sid]: [...(((p.archives || {})[sid]) || []), { id: uid(), label, date: new Date().toISOString(), week: { [exDay]: l } }] } : p.archives; };
    const addExerciseFrom = (o) => { if (!focusId) return; const ex = { id: uid(), name: o.name, sets: parseInt(o.sets) || 3, reps: o.reps || "10", rest: o.rest, note: o.note, url: o.url, catalogId: o.catalogId, setPlan: (o.setPlan && o.setPlan.length ? o.setPlan : defaultSetPlan(o.sets || 3, o.reps || "10")).map((x) => ({ ...x, id: uidShort() })), history: [] }; setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; setDayList(p, focusId, w, day, (l) => [...l, ex]); const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }); setExSheet(null); };
    const swapExercise = (old, entry) => { if (!focusId) return; const lib = (data.library || []).find((l) => l.name.trim().toLowerCase() === entry.nome.trim().toLowerCase()); const nu = { id: uid(), name: entry.nome, sets: old.sets, reps: old.reps, rest: old.rest, catalogId: entry.id, url: lib && lib.url ? lib.url : undefined, setPlan: (old.setPlan || []).map((x) => ({ ...x, id: uidShort() })), history: [] }; setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; const gi = groupIds(w[day], old.id), outs = (w[day] || []).filter((e) => gi.has(e.id)); setDayList(p, focusId, w, day, (l) => l.filter((e) => !gi.has(e.id) || !e.of).map((e) => (gi.has(e.id) ? nu : e))); const next = { ...p, workouts: { ...p.workouts, [focusId]: w }, archives: archiveRetired(p, focusId, day, outs, "Trocado: " + old.name + " → " + entry.nome) }; syncStudentToCloud(next, focusId); return next; }); setExSheet(null); setExpanded(null); };
    const retireExercise = (old) => { if (!focusId) return; setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; const gi = groupIds(w[day], old.id), outs = (w[day] || []).filter((e) => gi.has(e.id)); w[day] = (w[day] || []).filter((e) => !gi.has(e.id)); const next = { ...p, workouts: { ...p.workouts, [focusId]: w }, archives: archiveRetired(p, focusId, day, outs, "Saiu da ficha: " + old.name) }; syncStudentToCloud(next, focusId); return next; }); setExSheet(null); setExpanded(null); };
    // "Trocar treino" do dia (Editar ficha): troca a lista inteira; o que sai com registros vai pras fases arquivadas
    const replaceDayWith = (exs, name) => { if (!focusId) return; const fresh = (exs || []).map((e) => ({ id: uid(), name: e.name, sets: e.sets, reps: e.reps, rest: e.rest, note: e.note, url: e.url, catalogId: e.catalogId, setPlan: (e.setPlan && e.setPlan.length ? e.setPlan : defaultSetPlan(e.sets, e.reps)).map((x) => ({ ...x, id: uidShort() })), history: [] })); setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; let old = []; setDayList(p, focusId, w, day, (l) => { old = l; return fresh; }); const arch = archiveRetired(p, focusId, day, old, "Antes da troca: " + ((DAYS.find((d) => d.key === day) || {}).full || day)); const next = patchDays({ ...p, workouts: { ...p.workouts, [focusId]: w }, archives: arch }, focusId, "dayNames", (sd) => { if (name) sd[day] = name; else if (name === null) delete sd[day]; return sd; }); syncStudentToCloud(next, focusId); return next; }); setExpanded(null); };
    const swapDayWith = (k) => { if (!focusId || k === day) return; setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; let a = [], b = []; setDayList(p, focusId, w, k, (l) => { b = l; return []; }); setDayList(p, focusId, w, day, (l) => { a = l; return b; }); setDayList(p, focusId, w, k, () => a); const flip = (o) => { const x = o[day], y = o[k]; if (y) o[day] = y; else delete o[day]; if (x) o[k] = x; else delete o[k]; return o; }; const next = patchDays(patchDays({ ...p, workouts: { ...p.workouts, [focusId]: w } }, focusId, "dayNames", flip), focusId, "cardio", flip); syncStudentToCloud(next, focusId); return next; }); setExpanded(null); };
    const saveDayTemplateNamed = (name, level) => { const exs = (week[day] || []).map((e) => ({ name: e.name, sets: e.sets, reps: e.reps, rest: e.rest, note: e.note, url: e.url, catalogId: e.catalogId, setPlan: e.setPlan })); if (!name || !exs.length) return; setData((p) => { const next = { ...p, templates: [...(p.templates || []), { id: uid(), name, level, exercises: exs }] }; syncGlobalToCloud(next); return next; }); };
    // Desfazer (design v4, 33b): guarda o estado de antes e, ao desfazer, devolve SÓ o que a ação mexe
    // (o aluno afetado e/ou modelos e biblioteca) — o resto que chegou nesses 8 s fica
    const withUndo = (label, sids, global, fn) => { const before = useDataStore.getState().data; fn(); setUndo({ label, before, sids: sids || [], global: !!global, at: Date.now() }); };
    const doUndo = () => { const u = undo; if (!u) return; setUndo(null); const b = u.before; setData((p) => { let next = { ...p }; u.sids.forEach((sid) => { ["workouts", "dayNames", "cardio", "archives"].forEach((k) => { const m = { ...(next[k] || {}) }; if (b[k] && b[k][sid] !== undefined) m[sid] = b[k][sid]; else delete m[sid]; next[k] = m; }); }); if (u.sids.length) next.students = (next.students || []).map((st) => (u.sids.includes(st.id) ? ((b.students || []).find((x) => x.id === st.id) || st) : st)); if (u.global) { next.templates = b.templates; next.library = b.library; } u.sids.forEach((sid) => syncStudentToCloud(next, sid)); if (u.global) syncGlobalToCloud(next); return next; }); };
    useEffect(() => { setUndo(null); }, [profTab, profView, fichaTab, profId, role]);
    const dayFullOf = (k) => (DAYS.find((d) => d.key === k) || {}).full || k;
    const removeExerciseU = (exId) => { const ex = (week[day] || []).find((e) => e.id === exId); withUndo((ex ? ex.name : "Exercício") + " saiu da ficha", [focusId], false, () => removeExercise(exId)); };
    // lote (design v4, 49a): aplicar modelo em vários alunos (novo dia ou substituindo um dia) ou copiar a
    // ficha de um aluno para os marcados. O que sai com registros vai pras fases arquivadas; tudo com Desfazer.
    const freshEx = (e) => ({ id: uid(), name: e.name, sets: e.sets, reps: e.reps, rest: e.rest, note: e.note, url: e.url, catalogId: e.catalogId, setPlan: (e.setPlan && e.setPlan.length ? e.setPlan : defaultSetPlan(e.sets, e.reps)).map((x) => ({ ...x, id: uidShort() })), history: [] });
    const runBatch = (b) => {
        const sids = b.sids || []; if (!sids.length) return;
        const label = sids.length + (sids.length === 1 ? " ficha mudou" : " fichas mudaram");
        withUndo(label, sids, false, () => setData((p) => {
            const tpl = b.kind === "model" ? (p.templates || []).find((t) => t.id === b.tplId) : null, today = todayISO();
            const fromPer = b.kind === "copy" ? perOf(p, b.fromSid) : null;
            const src = b.kind === "copy" ? viewWeek(fromPer, (p.workouts || {})[b.fromSid] || emptyWeek(), today) : null;
            const srcName = b.kind === "copy" ? ((p.students || []).find((x) => x.id === b.fromSid) || {}).name : "";
            if (b.kind === "model" && !tpl) return p;
            let next = p;
            sids.forEach((sid) => {
                const w = { ...((next.workouts || {})[sid] || emptyWeek()) }, gone = {};
                const keep = (lbl) => { Object.keys(gone).forEach((k) => { gone[k] = gone[k].filter((e) => (e.history || []).length).map((e) => { const { ph, cyc, of, form, ...x } = e; return JSON.parse(JSON.stringify(x)); }); if (!gone[k].length) delete gone[k]; }); if (Object.keys(gone).length) next = { ...next, archives: { ...(next.archives || {}), [sid]: [...(((next.archives || {})[sid]) || []), { id: uid(), label: lbl, date: new Date().toISOString(), week: gone }] } }; };
                const swap = (dk, fresh) => setDayList(next, sid, w, dk, (l) => { gone[dk] = l; return fresh; });
                if (b.kind === "model") {
                    const vis = viewWeek(perOf(next, sid), w, today), cd = viewCardio(perOf(next, sid), (next.cardio || {})[sid], today);
                    const dk = b.mode === "sub" ? b.dayKey : (DAYS.find((d) => !(vis[d.key] || []).length && !cd[d.key]) || {}).key || b.dayKey;
                    swap(dk, tpl.exercises.map(freshEx)); if (b.mode === "sub") keep("Antes de " + tpl.name);
                    next = patchDays({ ...next, workouts: { ...next.workouts, [sid]: w } }, sid, "dayNames", (dn) => ({ ...dn, [dk]: tpl.name }));
                } else {
                    DAYS.forEach((d) => swap(d.key, (src[d.key] || []).map(freshEx))); keep("Antes da cópia da ficha de " + srcName);
                    next = patchDays({ ...next, workouts: { ...next.workouts, [sid]: w } }, sid, "dayNames", () => ({ ...viewNames(fromPer, (p.dayNames || {})[b.fromSid], today) }));
                    next = patchDays(next, sid, "cardio", () => JSON.parse(JSON.stringify(viewCardio(fromPer, (p.cardio || {})[b.fromSid], today))));
                }
            });
            sids.forEach((sid) => syncStudentToCloud(next, sid));
            return next;
        }));
    };
    // reordenar arrastando (42b) e duplicar exercício (com Desfazer)
    const reorderDay = (from, to) => { if (!focusId || from === to) return; setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; setDayList(p, focusId, w, day, (l) => { const heads = l.filter((e) => !e.of), [m] = heads.splice(from, 1); heads.splice(to, 0, m); return [...heads.flatMap((h) => [h, ...l.filter((e) => e.of === h.id)]), ...l.filter((e) => e.of && !heads.some((h) => h.id === e.of))]; }); const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }); };
    const duplicateExercise = (ex) => withUndo(ex.name + " duplicado", [focusId], false, () => setData((p) => { const w = { ...(p.workouts[focusId] || emptyWeek()) }; const arr = [...(w[day] || [])]; const i = arr.findIndex((e) => e.id === ex.id); const { cyc, of, form, ...src } = clean(ex); const copy = { ...JSON.parse(JSON.stringify(src)), id: uid(), history: [], setPlan: (ex.setPlan || []).map((x) => ({ ...x, id: uidShort() })) }; arr.splice(i + 1, 0, copy); w[day] = arr; const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }));
    useEffect(() => { setOpenExId(null); }, [day, profTab, profView, fichaTab, profId]);
    // "Sua ficha mudou" (34a): ao sair do Editar ficha, se a ficha daquele aluno mudou, avisa o aluno uma vez
    useEffect(() => {
        if (role !== "aluno" || !alunoId || (workoutStart && workoutStart.studentId === alunoId && workoutStart.date === todayISO())) return;
        try { const sv = JSON.parse(localStorage.getItem(SESS_KEY) || "null"); if (sv && sv.studentId === alunoId && sv.date === todayISO()) setWorkoutStart(sv); } catch (e) { }
    }, [role, alunoId]);
    const fichaSnapRef = React.useRef(null);
    useEffect(() => {
        const prev = fichaSnapRef.current;
        const editing = role === "prof" && profView === "aluno" && fichaTab === "treino" && profViewMode === "edit" && !!profId;
        if (prev && (!editing || prev.sid !== profId)) {
            const now = JSON.stringify((((useDataStore.getState().data || {}).workouts) || {})[prev.sid] || {});
            if (now !== prev.snap && !demoRealRef.current) pushEvent("prof", { type: "ficha", studentId: prev.sid, text: "O professor atualizou o seu treino.", day: prev.day });
            fichaSnapRef.current = null;
        }
        if (editing && !fichaSnapRef.current) fichaSnapRef.current = { sid: profId, day, snap: JSON.stringify(((data && data.workouts) || {})[profId] || {}) };
    }, [role, profView, fichaTab, profViewMode, profId]);
    // abrir pelo aviso (34a): ?abrir=recados|treino|hoje|semana|alunos|ficha[&aluno=id][&dia=k]
    const deepLinkRef = React.useRef(null);
    useEffect(() => { try { const q = new URLSearchParams(window.location.search); if (q.get("abrir")) { deepLinkRef.current = { abrir: q.get("abrir"), aluno: q.get("aluno"), dia: q.get("dia") }; window.history.replaceState(null, "", window.location.pathname); } } catch (e) { } }, []);
    useEffect(() => {
        const onMsg = (e) => { if (e.data && e.data.type === "cancio-abrir" && e.data.url) { try { const q = new URL(e.data.url).searchParams; deepLinkRef.current = { abrir: q.get("abrir"), aluno: q.get("aluno"), dia: q.get("dia") }; setLiveNow(Date.now()); } catch (err) { } } };
        if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", onMsg);
        return () => { if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("message", onMsg); };
    }, []);
    useEffect(() => {
        const dl = deepLinkRef.current; if (!dl || !data) return;
        if (role === "aluno" && alunoStudent) {
            deepLinkRef.current = null; setProfileOpen(false);
            if (dl.abrir === "recados") setAlunoTab("recados");
            else if (dl.abrir === "treino") { if (dl.dia) setDay(dl.dia); setAlunoTab("treino"); }
            else if (dl.abrir === "pagamento") { setAlunoTab("hoje"); setPayOpen(true); }
            else if (dl.abrir === "semana") { setAlunoTab("hoje"); setWeekOpen(true); }
            else setAlunoTab("hoje");
        } else if (role === "prof" && profUnlocked) {
            deepLinkRef.current = null;
            if (dl.abrir === "recados") { if (dl.aluno) { setInboxFocus(dl.aluno); markThreadRead(dl.aluno); } setProfTab("recados"); }
            else if (dl.abrir === "ficha" && dl.aluno) { setActive(dl.aluno); setProfTab("alunos"); setProfView("aluno"); setFichaTab("resumo"); }
            else { setProfTab("alunos"); setProfView("home"); }
        }
    });
    // cópia da ficha que vale hoje; com periodização, sem as marcas de ciclo e fase
    const snapOf = (p, sid) => { const raw = (p.workouts && p.workouts[sid]) || emptyWeek(), per = perOf(p, sid); if (!per) return JSON.parse(JSON.stringify(raw)); const v = viewWeek({ ...per, cycles: [] }, raw, todayISO()), o = emptyWeek(); DAYS.forEach((d) => { o[d.key] = (v[d.key] || []).map((e) => { const { ph, cyc, ...x } = clean(e); return JSON.parse(JSON.stringify(x)); }); }); return o; };
    const archivePhaseU = () => { const lbl = "Fase até " + fmtDate(todayISO()); withUndo("Fase guardada, " + lbl, [profId], false, () => setData((p) => { const snap = snapOf(p, profId); const next = { ...p, archives: { ...(p.archives || {}), [profId]: [...(((p.archives || {})[profId]) || []), { id: uid(), label: lbl, date: new Date().toISOString(), week: snap }] } }; syncStudentToCloud(next, profId); return next; })); };
    const restoreArchiveU = (arc) => withUndo("Fase restaurada, " + arc.label, [profId], false, () => setData((p) => { const wk = JSON.parse(JSON.stringify(arc.week)); DAYS.forEach((d) => (wk[d.key] || []).forEach((e) => { e.id = uid(); })); const current = snapOf(p, profId); const backup = { id: uid(), label: "Antes de restaurar " + arc.label, date: new Date().toISOString(), week: current }; let nw = { ...emptyWeek(), ...wk }; if (perOf(p, profId)) { nw = { ...((p.workouts || {})[profId] || emptyWeek()) }; DAYS.forEach((d) => setDayList(p, profId, nw, d.key, () => wk[d.key] || [])); } const next = { ...p, workouts: { ...p.workouts, [profId]: nw }, archives: { ...(p.archives || {}), [profId]: [...(((p.archives || {})[profId]) || []), backup] } }; syncStudentToCloud(next, profId); return next; }));
    const deleteArchiveU = (id) => { const arc = ((data.archives || {})[profId] || []).find((a) => a.id === id); withUndo((arc ? arc.label : "Fase") + " apagada", [profId], false, () => setData((p) => { const next = { ...p, archives: { ...(p.archives || {}), [profId]: (((p.archives || {})[profId]) || []).filter((a) => a.id !== id) } }; syncStudentToCloud(next, profId); return next; })); };
    // ciclo do exercício (v105): `ex` é o que está na tela (pode ser a variação da semana)
    const saveCycle = (ex, cyc, isNew) => withUndo((isNew ? "Ciclo começou: " : "Ciclo atualizado: ") + cyc.name, [profId], false, () => setData((p) => {
        const mainId = ex.wk ? ex.wk.mainId : ex.id, per = perOf(p, profId) || {}, w = { ...(p.workouts[profId] || emptyWeek()) };
        w[day] = (w[day] || []).map((e) => (e.id === mainId ? { ...e, cyc: cyc.id } : e));
        const live = new Set(flatOf(w).map((e) => e.cyc).filter(Boolean));
        const next = withPer({ ...p, workouts: { ...p.workouts, [profId]: ensureForms(w, cyc) } }, profId, { ...per, cycles: [...(per.cycles || []).filter((c) => c.id !== cyc.id && live.has(c.id)), cyc] });
        syncStudentToCloud(next, profId); return next;
    }));
    const endCycle = (ex) => withUndo("Ciclo encerrado", [profId], false, () => setData((p) => {
        const id = ex.wk.cycId, per = perOf(p, profId) || {}, w = { ...(p.workouts[profId] || emptyWeek()) };
        DAYS.forEach((d) => { if ((w[d.key] || []).some((e) => e.cyc === id)) w[d.key] = w[d.key].map((e) => { if (e.cyc !== id) return e; const { cyc, ...x } = e; return x; }); });
        const next = withPer({ ...p, workouts: { ...p.workouts, [profId]: w } }, profId, { ...per, cycles: (per.cycles || []).filter((c) => c.id !== id) });
        syncStudentToCloud(next, profId); return next;
    }));
    // fases da divisão (v105). op: { t: "meta", phases, phaseStart } | { t: "add", … } | { t: "remove", id } | { t: "end" }
    const phaseOp = (op) => {
        const lbl = { meta: "Fases atualizadas", add: "Fase criada: " + op.name, remove: "Fase apagada", end: "Fases encerradas" }[op.t]; const newId = { v: null };
        withUndo(lbl, [profId], false, () => setData((p) => {
            const per = perOf(p, profId) || {}, raw = (p.workouts || {})[profId] || emptyWeek(), date = todayISO(), ctx = { per, week: raw, names: (p.dayNames || {})[profId], cardio: (p.cardio || {})[profId], date };
            const arch = (l) => (l.length ? { archives: { ...(p.archives || {}), [profId]: [...(((p.archives || {})[profId]) || []), ...l] } } : {});
            let next = p;
            if (op.t === "meta") next = withPer(p, profId, { ...per, phases: op.phases, phaseStart: op.phaseStart });
            if (op.t === "add") { const per0 = phasesOf(per) ? per : { ...per, phases: [{ id: "base", name: op.firstName || "Fase 1", weeks: op.firstWeeks || 4 }], phaseStart: op.phaseStart }; const r = addPhase({ ...ctx, per: per0, from: editPhase(per0, date, phPickRef.current && phPickRef.current.id), kind: op.kind, name: op.name, weeks: op.weeks }); newId.v = r.id; next = withPer({ ...p, workouts: { ...p.workouts, [profId]: r.week } }, profId, r.per); }
            if (op.t === "remove") { const r = removePhase({ ...ctx, id: op.id }); next = withPer({ ...p, workouts: { ...p.workouts, [profId]: r.week }, ...arch(r.arc ? [r.arc] : []) }, profId, r.per); }
            if (op.t === "end") { const r = endPhases(ctx); next = withPer({ ...p, workouts: { ...p.workouts, [profId]: r.week }, dayNames: { ...(p.dayNames || {}), [profId]: r.names }, cardio: { ...(p.cardio || {}), [profId]: r.cardio }, ...arch(r.arcs) }, profId, r.per); }
            syncStudentToCloud(next, profId); return next;
        }));
        setPhView(op.t === "add" && newId.v ? { sid: profId, id: newId.v } : op.t === "meta" ? phView : null);
    };
    const openSwap = React.useCallback((ex) => setExSheet({ mode: "swap", ex }), []);
    const removeExercise = React.useCallback((exId) => setData((p) => { const w = { ...p.workouts[focusId] }; const gi = groupIds(w[day], exId); w[day] = w[day].filter((e) => !gi.has(e.id)); const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }), [focusId, day, syncStudentToCloud]);
    const updateExercise = React.useCallback((exId, patch) => setData((p) => { const w = { ...p.workouts[focusId] }; w[day] = w[day].map((e) => (e.id === exId ? { ...e, ...patch } : e)); const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }), [focusId, day, syncStudentToCloud]);
    // vínculo em lote da aba Volume (redesign estético 4, item 9): mexe num exercício de QUALQUER
    // dia da semana do aluno que o professor está vendo, não só no dia aberto no momento — por
    // isso recebe o `day` por parâmetro em vez de usar o `day` do estado (que é só o dia na tela).
    const patchExerciseInDay = React.useCallback((studentId, exDay, exId, patch) => setData((p) => { const w = { ...p.workouts[studentId] }; w[exDay] = (w[exDay] || []).map((e) => (e.id === exId ? { ...e, ...patch } : e)); const next = { ...p, workouts: { ...p.workouts, [studentId]: w } }; syncStudentToCloud(next, studentId); return next; }), [syncStudentToCloud]);
    const applyBulkCatalogLinks = React.useCallback((studentId, links) => setData((p) => {
        const w = { ...p.workouts[studentId] };
        const byDay = {};
        links.forEach((l) => { (byDay[l.day] = byDay[l.day] || []).push(l); });
        Object.keys(byDay).forEach((d) => { w[d] = (w[d] || []).map((e) => { const l = byDay[d].find((x) => x.id === e.id); return l ? { ...e, catalogId: l.catalogId } : e; }); });
        const next = { ...p, workouts: { ...p.workouts, [studentId]: w } };
        syncStudentToCloud(next, studentId);
        return next;
    }), [syncStudentToCloud]);
    const deleteRecord = React.useCallback((exId, historyItem) => setData((p) => { const w = { ...p.workouts[focusId] }; w[day] = w[day].map((e) => (e.id === exId ? { ...e, history: e.history.filter((x) => x !== historyItem) } : e)); const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }), [focusId, day, syncStudentToCloud]);
    const moveExercise = React.useCallback((exId, dir) => setData((p) => { const w = { ...p.workouts[focusId] }; const arr = [...(w[day] || [])]; const i = arr.findIndex((e) => e.id === exId); const j = i + dir; if (i < 0 || j < 0 || j >= arr.length)
        return p; [arr[i], arr[j]] = [arr[j], arr[i]]; w[day] = arr; const next = { ...p, workouts: { ...p.workouts, [focusId]: w } }; syncStudentToCloud(next, focusId); return next; }), [focusId, day, syncStudentToCloud]);
    const applyTemplate = (tpl, targetDay, sid = profId) => { setData((p) => { const w = { ...(p.workouts[sid] || emptyWeek()) }; const adds = tpl.exercises.map((e) => ({ id: uid(), name: e.name, sets: e.sets, reps: e.reps, rest: e.rest, note: e.note, url: e.url, setPlan: (e.setPlan && e.setPlan.length ? e.setPlan : defaultSetPlan(e.sets, e.reps)).map((s) => ({ ...s, id: uidShort() })), history: [] })); setDayList(p, sid, w, targetDay, (l) => [...l, ...adds]); const next = patchDays({ ...p, workouts: { ...p.workouts, [sid]: w } }, sid, "dayNames", (sd) => ({ ...sd, [targetDay]: tpl.name })); syncStudentToCloud(next, sid); return next; }); };
    const addTemplate = (name, exs, level) => setData((p) => { const next = { ...p, templates: [...(p.templates || []), { id: uid(), name, level, exercises: exs }] }; syncGlobalToCloud(next); return next; });
    const updateTemplate = (id, name, exs, level) => setData((p) => { const next = { ...p, templates: (p.templates || []).map((t) => (t.id === id ? { ...t, name, level: level || t.level, exercises: exs } : t)) }; syncGlobalToCloud(next); return next; });
    // v94: treino que o aluno sugeriu como modelo — aparece nos Modelos até o professor salvar ou descartar
    const tplSeen = (data && data.tplSeen) || {};
    const tplSuggestions = role === "prof" && data ? students.flatMap((st) => { const wk = (vd.workouts || {})[st.id] || {}; return ownItems(wk, (vd.dayNames || {})[st.id], st.ownWk).filter((o) => o.sug && !tplSeen[st.id + ":" + o.key + ":" + o.sug]).map((o) => ({ id: st.id + ":" + o.key + ":" + o.sug, sid: st.id, studentName: String(st.name || "").trim().split(/\s+/)[0], name: o.name, exercises: (wk[o.key] || []).map((e) => ({ name: e.name, sets: e.sets, reps: e.reps, rest: e.rest, catalogId: e.catalogId, setPlan: e.setPlan })) })); }) : [];
    const seeSuggestion = (sg) => setData((p) => { const next = { ...p, tplSeen: { ...(p.tplSeen || {}), [sg.id]: Date.now() } }; syncGlobalToCloud(next); return next; });
    const deleteTemplate = (id) => setData((p) => { const next = { ...p, templates: (p.templates || []).filter((t) => t.id !== id) }; syncGlobalToCloud(next); return next; });
    const archiveWorkout = () => { const label = archLabel.trim() || `Treino ${fmtDate(todayISO())}`; const snap = JSON.parse(JSON.stringify((vd.workouts && vd.workouts[profId]) || emptyWeek())); setData((p) => { const next = { ...p, archives: { ...(p.archives || {}), [profId]: [...(((p.archives || {})[profId]) || []), { id: uid(), label, date: new Date().toISOString(), week: snap }] } }; syncStudentToCloud(next, profId); return next; }); setArchLabel(""); };
    // Restaurar troca a semana inteira do aluno (com o histórico atual). Antes era um toque só, sem
    // confirmação, colado no "×". Agora confirma E arquiva a ficha atual antes de trocar — assim
    // restaurar por engano dá pra desfazer restaurando o arquivo "Antes de restaurar…".
    const restoreArchive = async (arc) => {
        if (!(await ccConfirm(`A ficha atual vai ser trocada por "${arc.label}". Ela fica guardada como uma fase arquivada, pra você poder voltar.`, { title: "Restaurar esta fase?", ok: "Restaurar" })))
            return;
        const wk = JSON.parse(JSON.stringify(arc.week)); DAYS.forEach((d) => (wk[d.key] || []).forEach((e) => { e.id = uid(); }));
        setData((p) => {
            const current = JSON.parse(JSON.stringify((p.workouts && p.workouts[profId]) || emptyWeek()));
            const backup = { id: uid(), label: `Antes de restaurar "${arc.label}" (${fmtDate(todayISO())})`, date: new Date().toISOString(), week: current };
            const next = { ...p, workouts: { ...p.workouts, [profId]: wk }, archives: { ...(p.archives || {}), [profId]: [...(((p.archives || {})[profId]) || []), backup] } };
            syncStudentToCloud(next, profId); return next;
        });
    };
    const deleteArchive = async (id) => {
        const arc = ((data.archives || {})[profId] || []).find((a) => a.id === id);
        if (!(await ccConfirm(`"${arc ? arc.label : "Esta fase"}" vai ser apagada. Não pode ser desfeito.`, { title: "Apagar esta fase?", ok: "Apagar", danger: true })))
            return;
        setData((p) => { const next = { ...p, archives: { ...(p.archives || {}), [profId]: (((p.archives || {})[profId]) || []).filter((a) => a.id !== id) } }; syncStudentToCloud(next, profId); return next; });
    };
    // sessão finalizada por engano (ex.: aluno abriu o treino de outro dia e tocou em finalizar).
    // Sai da lista e ganha uma marca em removedSessions, pra cópia do celular do aluno não trazer de
    // volta. O check-in do dia e as séries registradas ficam como estão.
    const removeSession = async (sess) => {
        const sid = profId;
        if (!sid || !sess) return;
        if (!(await ccConfirm("A sessão de " + fmtDate(sess.date) + " sai do histórico e da contagem de treinos. As séries anotadas continuam.", { title: "Apagar esta sessão?", ok: "Apagar", danger: true })))
            return;
        setData((p) => {
            const sessions = { ...(p.sessions || {}), [sid]: (((p.sessions || {})[sid]) || []).filter((x) => x.id !== sess.id) };
            const students = (p.students || []).map((s) => (s.id === sid ? { ...s, removedSessions: { ...(s.removedSessions || {}), [sess.id]: Date.now() } } : s));
            const next = { ...p, sessions, students };
            syncStudentToCloud(next, sid);
            return next;
        });
    };
    // nome ficou de antes de aceitar uma data explícita — hoje também cobre o check-in de um dia
    // atrasado (ver dayDate), não só "hoje" no sentido literal
    const checkInTodayFor = (p, sid, dt) => {
        const t = dt || todayISO();
        const cur = (p.checkins && p.checkins[sid]) || [];
        const checkins = cur.includes(t) ? cur : [...cur, t];
        const twd = wdsOf(p, sid);
        const ns = computeStreak(twd, new Set(checkins));
        const nb = Math.max((p.bestStreak && p.bestStreak[sid]) || 0, ns);
        return { checkins: { ...(p.checkins || {}), [sid]: checkins }, bestStreak: { ...(p.bestStreak || {}), [sid]: nb } };
    };
    const addCardio = (activity, minutes) => {
        const act = activity.trim();
        const min = parseInt(minutes);
        if (!act || isNaN(min) || min <= 0)
            return;
        markWorkoutStarted();
        setData((p) => { const cl = { ...(p.cardioLog || {}) }; const list = [...(cl[focusId] || [])]; list.push({ id: uid(), date: dayDate, activity: act, minutes: min }); cl[focusId] = list; const next = { ...p, cardioLog: cl }; syncStudentToCloud(next, focusId); return next; });
        setCardioForm({ activity: "", minutes: "" });
    };
    // 16/dez: calorias estimadas guardadas na atividade (o número não muda se o peso mudar depois)
    const withKcal = (e) => { if (!e || e.kcal) return e; const k = cardioKcal(e, (bodyOf(focusStudent) || {}).kg); return k ? { ...e, kcal: k } : e; };
    const finishCardio = ({ activity, minutes, km, effort, ...extra }) => {
        markWorkoutStarted();
        setData((p) => { const cl = { ...(p.cardioLog || {}) }; const lst = [...(cl[focusId] || [])]; lst.push(withKcal({ ...extra, id: uid(), date: dayDate, day, activity, minutes, km, effort })); cl[focusId] = lst; const next = { ...p, cardioLog: cl }; syncStudentToCloud(next, focusId); return next; });
        finalizeWorkout({ leve: "facil", moderado: "medida", forte: "destruidor" }[effort] || null, { silent: true, dayKey: day });
        setCardioAuto(false);
        if (role === "prof") { setProfViewMode("edit"); setFichaTab("resumo"); } else setAlunoTab("hoje");
        window.scrollTo(0, 0);
    };
    // cardio com GPS salvo: o do dia de cardio da ficha fecha o dia como o cronômetro; o livre (pela tela
    // Hoje) só entra no histórico de cardio. "Salvar e compartilhar" abre o card do cardio.
    // foto do painel (16/dez): vai pro Storage pela função do aluno e a atividade guarda só o link.
    // Sem internet (ou na demonstração), a atividade é salva sem a foto — nunca a imagem inteira no cadastro.
    const saveCardioLive = async (entry0, share) => {
        let entry = entry0;
        if (entry.photo && String(entry.photo).startsWith("data:")) {
            const { photo, ...rest } = entry; entry = rest;
            setCardioLive(null);
            const st = (data.students || []).find((s) => s.id === focusId);
            if (data.isSeed) entry = { ...rest, photo };
            else if (st && st.code) {
                try { const r = await callStudentApi("cardioPhoto", { code: st.code, image: photo }); if (r && r.url) entry = { ...rest, photo: r.url }; }
                catch (e) { console.error("Cancio: foto do painel não subiu:", e); }
                if (!entry.photo) window.alert("Sem conexão: a atividade foi salva, mas sem a foto do painel.");
            }
        }
        const live = cardioLive; setCardioLive(null);
        if (live && live.fromPlan) finishCardio(entry);
        else setData((p) => { const cl = { ...(p.cardioLog || {}) }; const lst = [...(cl[focusId] || [])]; lst.push(withKcal({ ...entry, id: uid() })); cl[focusId] = lst; const next = { ...p, cardioLog: cl }; syncStudentToCloud(next, focusId); return next; });
        if (share && focusStudent) setShareCard({ isCardio: true, name: focusStudent.name, targetDate: entry.date, cardio: withKcal(entry), records: newRecords(entry, cardioList(data, focusId).filter((x) => x.date <= entry.date)) });
    };
    // card de uma atividade já salva (histórico, Diário): recorde = o que ela bateu sobre as anteriores
    const shareCardioEntry = (e) => {
        if (!e || !focusStudent) return;
        const all = cardioList(data, focusId); const idx = all.findIndex((x) => x.id === e.id);
        setShareCard({ isCardio: true, name: focusStudent.name, targetDate: e.date, cardio: withKcal(e), records: newRecords(e, idx >= 0 ? all.slice(idx + 1) : all) });
    };
    // apagar uma atividade: sai da lista e ganha uma marca (removedCardio), pra cópia de outro aparelho
    // não trazer de volta — a função do aluno soma as marcas dos dois lados
    const deleteCardio = (id) => {
        setData((p) => {
            const t = Date.now();
            const students = (p.students || []).map((s) => (s.id === focusId ? { ...s, removedCardio: { ...(s.removedCardio || {}), [id]: t } } : s));
            const cl = { ...(p.cardioLog || {}) }; cl[focusId] = (cl[focusId] || []).filter((x) => x.id !== id);
            const next = { ...p, students, cardioLog: cl }; syncStudentToCloud(next, focusId); return next;
        });
    };
    const guessCardioType = (txt) => { const t = guessType(txt); return t === "bike" ? "ergometrica" : t === "outro" ? "corrida" : t; };
    // recuperação ativa (dias sem treino de força): 3 marcações simples do dia, guardadas por data — igual ao espírito do cardioLog
    const toggleRecovery = (key) => {
        markWorkoutStarted();
        setData((p) => {
            const rl = { ...(p.recoveryLog || {}) };
            const forId = { ...(rl[focusId] || {}) };
            const today = { ...(forId[dayDate] || { hydration: false, sleep: false, mobility: false }) };
            today[key] = !today[key];
            forId[dayDate] = today;
            rl[focusId] = forId;
            const next = { ...p, recoveryLog: rl };
            syncStudentToCloud(next, focusId);
            return next;
        });
    };
    // Salva-Vidas: "perdoa" o dia perdido injetando o check-in de ontem, sem exceder 3 por mês
    const useFreeze = () => {
        if (freezesLeft <= 0)
            return;
        const y = new Date();
        y.setDate(y.getDate() - 1);
        const yIso = isoOf(y);
        setData((p) => {
            const fz = { ...(p.freezes || {}) };
            const cur = (fz[focusId] && fz[focusId].month === curMonth) ? fz[focusId] : { month: curMonth, used: 0 };
            fz[focusId] = { month: curMonth, used: cur.used + 1 };
            const ch = { ...(p.checkins || {}) };
            const list = ch[focusId] || [];
            if (!list.includes(yIso))
                ch[focusId] = [...list, yIso];
            const next = { ...p, freezes: fz, checkins: ch };
            syncStudentToCloud(next, focusId);
            return next;
        });
    };
    const finalizeWorkout = (effort, opts = {}) => {
        try { Object.keys(sessionStorage).filter((k) => k.indexOf("cancio:rt:") === 0).forEach((k) => sessionStorage.removeItem(k)); } catch (e) { }
        setActiveSet(null);
        const sid = uid();
        const isRest = effort === "descanso";
        // o cronômetro de sessão (workoutStart) mede tempo real de telefone na mão — só faz sentido
        // como "duração do treino" quando o dia sendo finalizado é hoje mesmo. Registrando um treino
        // atrasado (dayDate de outro dia), o tempo decorrido é só "quanto levei digitando agora", e
        // mostrar isso como duração do treino é o que parecia "bugado, tipo em segundos".
        const isToday = dayDate === todayISO();
        const firstSetAt = list.reduce((m, e) => { const h = (e.history || []).find((x) => x.date === dayDate && Array.isArray(x.entries)); return h ? h.entries.reduce((mm, en) => (typeof en.at === "number" && en.at < mm ? en.at : mm), m) : m; }, Infinity);
        const savedStart = workoutStart && workoutStart.studentId === focusId && workoutStart.date === todayISO() ? workoutStart.startedAt : Infinity;
        const startAt = Math.min(savedStart, firstSetAt);
        const durationSec = isToday && Number.isFinite(startAt) ? Math.max(1, Math.round((Date.now() - startAt) / 1000)) : null;
        const sWorkoutName = dayName || "Treino de " + dayFull.toLowerCase();
        const sStreak = computeStreak(trainingWeekdays, new Set([...focusCheckins, dayDate]));
        // daySummary já lida com os dois formatos de histórico (achatado antigo / entries novo) —
        // acessar h.entries direto quebra em qualquer registro que ainda esteja no formato antigo.
        // Filtra por dayDate (o dia sendo finalizado), não por hoje — senão um treino atrasado fecha
        // mostrando 0kg porque procurou o volume na data errada.
        const totalVolume = list.reduce((sum, e) => {
            const h = (e.history || []).find((hh) => hh.date === dayDate);
            if (!h)
                return sum;
            return sum + daySummary(h).volume;
        }, 0);
        const setsDone = list.reduce((n, e) => { const h = (e.history || []).find((hh) => hh.date === dayDate); return n + (h && h.entries ? h.entries.filter((en) => !NON_COUNTING_KINDS.has(en.kind)).length : 0); }, 0);
        const weeklyTargetF = parseWeeklyTarget(focusStudent && focusStudent.freqWeekly);
        const kcalS = isRest ? null : strengthKcal({ kg: (bodyOf(focusStudent) || {}).kg, durationSec, sets: setsDone, effort }); // 16/dez: estimativa
        setData((p) => {
            const sess = { ...(p.sessions || {}) };
            sess[focusId] = [...(sess[focusId] || []), { id: sid, date: dayDate, day: opts.dayKey || day, durationSec, effort, ...(kcalS ? { kcal: kcalS } : {}) }];
            const next = { ...p, sessions: sess, ...checkInTodayFor(p, focusId, dayDate) };
            syncStudentToCloud(next, focusId);
            return next;
        });
        setWorkoutStart(null);
        try {
            localStorage.removeItem(SESS_KEY);
        }
        catch (e) { }
        setPseModal(null);
        const shareData = { kcal: kcalS, name: focusStudent.name, workoutName: sWorkoutName, durationLabel: durationSec ? fmtDur(durationSec) : "—", dateLabel: fmtDate(dayDate), targetDate: dayDate, streak: sStreak, tint: tier.tint, isRestDay: isRest, exercises: list.map((e) => ({ id: e.id, name: e.name, history: e.history, ...(e.past ? { past: e.past } : {}), sets: e.sets, setPlan: e.setPlan })) };
        // aluno terminou → aviso pro professor (34a)
        if (role === "aluno" && !isRest && focusStudent && focusStudent.code) { const sets = list.reduce((n, e) => n + (((e.history || []).find((h) => h.date === dayDate) || {}).entries || []).length, 0); pushEvent("student", { code: focusStudent.code, type: "fim", text: [sWorkoutName, sets ? sets + (sets === 1 ? " série" : " séries") : null, durationSec ? fmtDur(durationSec) : null].filter(Boolean).join(", ") }); }
        // v94: treino junto conta quando termina o treino — o professor recebe o recado aqui
        if (role === "aluno" && !isRest && focusStudent) { const tj = (focusStudent.together || []).filter((e) => e.date === dayDate), before = messages.some((m) => m.studentId === focusId && !m.fromProf && String(m.text).indexOf("Treinei junto com") === 0 && new Date(m.date).toDateString() === new Date().toDateString()); /* v97: um recado por dia, mesmo que o treino junto seja o segundo do dia */ if (tj.length && !before) { const ppl = focusStudent.togetherPeople || {}; const nms = [...new Set(tj.map((e) => (ppl[e.withId] || {}).name || e.withName))]; setTimeout(() => sendMessage("Treinei junto com " + nms.join(" e ") + " hoje" + (sWorkoutName ? ": " + sWorkoutName : "") + ".", focusId), 0); } }
        // design v3: a tela Fim (FimV3) já mostrou o resumo — salva e devolve os dados do card, sem comemoração
        if (opts.silent) return shareData;
        if (isRest) {
            setCelebration({ title: "PISTA FECHADA", subtitle: "DIA DE RECUPERAÇÃO", stats: [[String(freqWeek + 1), "treinos na semana"], [String(sStreak || 0), "dias seguidos"]], weekDone: Math.min(freqWeek + 1, weeklyTargetF || 0), weekTarget: weeklyTargetF || 0, sound: soundOn ? playFinishChime : null, then: () => setShareCard(shareData) });
        }
        else {
            const records = computeDayRecords(list, dayDate);
            if (records.length) {
                haptic("record");
                setRecordCel({ records, sound: soundOn ? playDisco : null, shareData: { ...shareData, records } });
                return;
            }
            setCelebration({ title: (sWorkoutName || "Treino").toUpperCase(), subtitle: "TREINO CONCLUÍDO", stats: [durationSec ? [fmtDur(durationSec), "tempo"] : null, [String(setsDone), "séries"], totalVolume > 0 ? [Math.round(totalVolume).toLocaleString("pt-BR"), "kg levantados"] : null].filter(Boolean), sets: setsDone, weekDone: Math.min(freqWeek + 1, weeklyTargetF || 0), weekTarget: weeklyTargetF || 0, sound: soundOn ? playFinishChime : null, then: () => setShareCard(shareData) });
        }
    };
    const submitFeedback = (sid, text) => setData((p) => { const sess = { ...(p.sessions || {}) }; sess[focusId] = (sess[focusId] || []).map((s) => (s.id === sid ? { ...s, feedback: text } : s)); const next = { ...p, sessions: sess }; syncStudentToCloud(next, focusId); return next; });
    // aluno manda recado → aviso pro professor ("Sentiu dor" toca mesmo no silêncio)
    const notifyStudentMsg = (text) => { if (role !== "aluno" || !alunoStudent) return; pushEvent("student", { code: alunoStudent.code, type: /senti dor|\bdor\b|doeu|doendo/i.test(text) ? "dor" : "recado", text }); };
    const sendMessage = (text, sid, extra) => { notifyStudentMsg(text); return sendMessageRaw(text, sid, extra); };
    const sendMessageRaw = (text, sid, extra) => setData((p) => { const next = { ...p, messages: [...(p.messages || []), { ...(extra || {}), id: uid(), studentId: sid || focusId, text, date: new Date().toISOString(), read: false }] }; syncStudentToCloud(next, sid || focusId); return next; });
    const replyMessage = (text, sid, extra) => { if (!demoRealRef.current) pushEvent("prof", { type: "resposta", studentId: sid, text }); return replyMessageRaw(text, sid, extra); };
    const replyMessageRaw = (text, sid, extra) => setData((p) => { const next = { ...p, messages: [...(p.messages || []), { ...(extra || {}), id: uid(), studentId: sid, fromProf: true, text, date: new Date().toISOString(), read: false }] }; syncStudentToCloud(next, sid); return next; });
    const markThreadRead = (sid) => setData((p) => { const next = { ...p, messages: (p.messages || []).map((m) => (m.studentId === sid && !m.fromProf ? { ...m, read: true } : m)) }; syncStudentToCloud(next, sid); return next; });
    const markProfRead = (sid) => setData((p) => { const next = { ...p, messages: (p.messages || []).map((m) => (m.studentId === sid && m.fromProf && !m.read ? { ...m, read: true } : m)) }; syncStudentToCloud(next, sid); return next; });
    const markRead = (id) => setData((p) => { const msg = (p.messages || []).find((m) => m.id === id); const next = { ...p, messages: (p.messages || []).map((m) => (m.id === id ? { ...m, read: true } : m)) }; if (msg)
        syncStudentToCloud(next, msg.studentId); return next; });
    const exportData = () => { try {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `cancio-backup-${todayISO()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    catch (e) { } };
    const importData = (file) => {
        if (!file)
            return;
        const r = new FileReader();
        r.onload = async () => {
            try {
                const d = JSON.parse(r.result);
                const valid = d && Array.isArray(d.students) && d.students.every((s) => s && typeof s.id === "string" && typeof s.name === "string");
                if (!valid) {
                    ccAlert("Arquivo de backup inválido — não foi possível restaurar.");
                    return;
                }
                // alunos que estão na nuvem mas não no backup: antes ficavam lá e voltavam no próximo
                // login do professor. Agora entram na confirmação e são apagados junto.
                const keepIds = new Set(d.students.map((s) => "student_" + s.id));
                let extraIds = [];
                if (sb) {
                    try {
                        const { data: rows, error } = await sb.from("cancio").select("id").like("id", "student_%");
                        if (error) throw error;
                        extraIds = (rows || []).map((row) => row.id).filter((id) => !keepIds.has(id)).map((id) => id.slice("student_".length));
                    }
                    catch (e) {
                        console.error("Cancio: não deu pra listar os alunos da nuvem antes de restaurar:", e);
                    }
                }
                const extraMsg = extraIds.length ? ` ${extraIds.length} aluno${extraIds.length === 1 ? "" : "s"} que não ${extraIds.length === 1 ? "está" : "estão"} no backup ${extraIds.length === 1 ? "será apagado" : "serão apagados"} da nuvem.` : "";
                // restaurar substitui TODOS os dados atuais (local e nuvem) — irreversível, por isso confirma antes
                if (!(await ccConfirm(`Isso vai substituir todos os dados atuais por este backup (${d.students.length} aluno${d.students.length === 1 ? "" : "s"}).${extraMsg} Não pode ser desfeito.`, { title: "Restaurar backup?", ok: "Substituir dados", danger: true })))
                    return;
                delete d.isSeed;
                setData(d);
                saveGlobalToCloud(splitGlobalForCloud(d));
                d.students.forEach((s) => saveStudentToCloud(splitStudentForCloud(d, s)));
                extraIds.forEach((id) => { deletedStudentIdsRef.current.add(id); deleteStudentFromCloud(id); });
            }
            catch (e) {
                console.error("Cancio: falha ao importar backup:", e);
                ccAlert("Não foi possível ler este arquivo como backup do Cancio Club.");
            }
        };
        r.readAsText(file);
    };
    // Restaurar 1 aluno específico (diferente de "Importar", que troca TUDO): lê um backup antigo,
    // mostra quem tem lá dentro, e junta só o aluno escolhido nos dados atuais — sem mexer em mais
    // ninguém. Existe porque "remover aluno" apaga na hora, sem confirmação, e é fácil de apertar
    // sem querer (o botão fica colado nos de "ficha"/"histórico").
    const [restorePicker, setRestorePicker] = useState(null); // { backup, candidates } | null
    const pickRestoreFile = (file) => {
        if (!file)
            return;
        const r = new FileReader();
        r.onload = async () => {
            try {
                const d = JSON.parse(r.result);
                if (!d || !Array.isArray(d.students) || !d.students.length) {
                    ccAlert("Esse arquivo não tem nenhum aluno pra restaurar.");
                    return;
                }
                setRestorePicker({ backup: d, candidates: d.students });
            }
            catch (e) {
                ccAlert("Não foi possível ler este arquivo como backup do Cancio Club.");
            }
        };
        r.readAsText(file);
    };
    const restoreStudentFromBackup = (oldId) => {
        const backup = restorePicker && restorePicker.backup;
        const src = backup && (backup.students || []).find((s) => s.id === oldId);
        if (!src)
            return;
        const newId = uid();
        const taken = new Set(students.map((s) => s.code));
        let code = src.code;
        const codeChanged = !code || taken.has(code);
        if (codeChanged) {
            code = genCode();
            while (taken.has(code))
                code = genCode();
        }
        const restored = { ...src, id: newId, code };
        setData((p) => {
            const next = {
                ...p,
                students: [...p.students, restored],
                checkins: { ...(p.checkins || {}), [newId]: (backup.checkins && backup.checkins[oldId]) || [] },
                bestStreak: { ...(p.bestStreak || {}), [newId]: (backup.bestStreak && backup.bestStreak[oldId]) || 0 },
                archives: { ...(p.archives || {}), [newId]: (backup.archives && backup.archives[oldId]) || [] },
                sessions: { ...(p.sessions || {}), [newId]: (backup.sessions && backup.sessions[oldId]) || [] },
                dayNames: { ...(p.dayNames || {}), [newId]: (backup.dayNames && backup.dayNames[oldId]) || {} },
                cardio: { ...(p.cardio || {}), [newId]: (backup.cardio && backup.cardio[oldId]) || {} },
                cardioLog: { ...(p.cardioLog || {}), [newId]: (backup.cardioLog && backup.cardioLog[oldId]) || [] },
                recoveryLog: { ...(p.recoveryLog || {}), [newId]: (backup.recoveryLog && backup.recoveryLog[oldId]) || {} },
                freezes: { ...(p.freezes || {}), [newId]: (backup.freezes && backup.freezes[oldId]) || { month: "", used: 0 } },
                workouts: { ...(p.workouts || {}), [newId]: (backup.workouts && backup.workouts[oldId]) || emptyWeek() },
                messages: [...(p.messages || []), ...((backup.messages || []).filter((m) => m.studentId === oldId).map((m) => ({ ...m, studentId: newId })))],
            };
            syncGlobalToCloud(next);
            syncStudentToCloud(next, newId);
            return next;
        });
        setRestorePicker(null);
        ccAlert(codeChanged ? `${src.name} restaurado(a) com um novo código: ${code} (o código antigo já estava em uso por outro aluno).` : `${src.name} restaurado(a) com o código original: ${code}.`);
    };
    const [loginBusy, setLoginBusy] = useState(false);
    // funde os dados de UM aluno vindos da nuvem no estado — usado tanto no login instantâneo
    // (checagem silenciosa em segundo plano) quanto no fallback de busca por código
    const mergeFoundStudentInto = (prev, found) => {
        // aparelho que só tinha os dados de EXEMPLO: o aluno real entra numa base vazia. Antes ele
        // entrava junto com a "Exemplo, Maria" e o dado inteiro continuava marcado isSeed — por isso
        // nada do aluno era salvo no aparelho (sem rede de segurança offline).
        const p = prev && prev.isSeed ? { students: [], checkins: {}, bestStreak: {}, archives: {}, sessions: {}, dayNames: {}, cardio: {}, cardioLog: {}, recoveryLog: {}, freezes: {}, workouts: {}, messages: [], library: [], templates: [], soundOn: prev.soundOn !== false, activeStudentId: found.id } : prev;
        const others = (p.students || []).filter((x) => x.id !== found.id);
        // `found` é o payload completo salvo na nuvem (splitStudentForCloud): os campos "de perfil"
        // do aluno (name, goal, assessment, assessmentAt, e qualquer campo novo que a ficha ganhe no
        // futuro) espalhados no mesmo nível que as coleções agregadas (checkins, workouts...). Antes
        // isso era reconstruído com uma lista fixa de campos permitidos — que nunca foi atualizada
        // quando `assessment`/`assessmentAt` foram adicionados, então TODA vez que esse merge rodava
        // (o que é frequente: dispara no login do aluno sempre que a nuvem parece "mais nova" que o
        // registro local) a anamnese que o aluno tinha acabado de responder sumia do aparelho dele,
        // fazendo o gate reabrir. Em vez de manter essa lista à mão, espalha tudo e só tira de propósito
        // o que não pode ir pro aparelho do aluno (clinicalAlert, privado) e as coleções agregadas
        // (que já são tratadas nas linhas abaixo, com formato próprio).
        const { checkins, bestStreak, archives, sessions, dayNames, cardio, cardioLog, recoveryLog, freezes, workouts, messages, updatedAt, clinicalAlert, billing, ...studentFields } = found;
        // v93: treino junto — o que já está no aparelho (vindo do servidor, assinado) soma com a nuvem
        const mineSt = (p.students || []).find((x) => x.id === found.id);
        if (mineSt && Array.isArray(mineSt.together) && mineSt.together.length) {
            const have = new Set((studentFields.together || []).map((e) => e.id));
            studentFields.together = [...(studentFields.together || []), ...mineSt.together.filter((e) => !have.has(e.id))];
            studentFields.togetherPeople = { ...(mineSt.togetherPeople || {}), ...(studentFields.togetherPeople || {}) };
        }
        if (mineSt && mineSt.ownWk) studentFields.ownWk = mergeOwnMeta(studentFields.ownWk, mineSt.ownWk); // v94: Meus treinos
        const ownNames = Object.fromEntries(Object.entries((p.dayNames || {})[found.id] || {}).filter(([k]) => isOwnKey(k)));
        return {
            ...p,
            students: [...others, studentFields],
            checkins: { ...(p.checkins || {}), [found.id]: found.checkins || [] },
            bestStreak: { ...(p.bestStreak || {}), [found.id]: found.bestStreak || 0 },
            archives: { ...(p.archives || {}), [found.id]: found.archives || [] },
            sessions: { ...(p.sessions || {}), [found.id]: found.sessions || [] },
            dayNames: { ...(p.dayNames || {}), [found.id]: { ...ownNames, ...(found.dayNames || {}) } },
            cardio: { ...(p.cardio || {}), [found.id]: found.cardio || {} },
            cardioLog: { ...(p.cardioLog || {}), [found.id]: found.cardioLog || [] },
            recoveryLog: { ...(p.recoveryLog || {}), [found.id]: found.recoveryLog || {} },
            freezes: { ...(p.freezes || {}), [found.id]: found.freezes || { month: "", used: 0 } },
            // mesmo raciocínio do Problema 2 (fetchAllStudentsAfterAuth): treino nunca escolhe um lado
            // só. Sem isso, um set registrado localmente segundos antes desse merge rodar podia ser
            // apagado por uma foto da nuvem que ainda não tinha recebido aquele set.
            workouts: { ...(p.workouts || {}), [found.id]: mergeWorkoutsForStudent((p.workouts && p.workouts[found.id]) || {}, found.workouts || {}, removedSet(found.removedEx)) },
            messages: [...(p.messages || []).filter((m) => m.studentId !== found.id), ...(found.messages || [])],
        };
    };
    const doLogin = async () => {
        const code = codeInput.trim();
        if (!code)
            return;
        // primeiro tenta local — instantâneo e funciona offline, cobre o caso comum de "já uso esse aparelho"
        let s = students.find((x) => (x.code || "") === code);
        if (s && sb) {
            // achou local -> login não espera nada. Em paralelo, sem travar a tela, confere se a nuvem
            // tem algo mais novo desse aluno vindo de OUTRO aparelho (ex.: treinou no celular dele, e
            // este aqui é um tablet da academia usado antes) — só atualiza se a nuvem for de fato mais nova.
            (async () => {
                try {
                    const { data: found, prof } = await callStudentApi("login", { code });
                    if (prof && prof.photo !== undefined) setData((p) => (p.profPhoto === prof.photo ? p : { ...p, profPhoto: prof.photo }));
                    // só se for o MESMO aluno (mesmo id): a aluna de exemplo usa o código 1234, que pode
                    // coincidir com o de um aluno real na nuvem — aí não é atualização, é outra pessoa
                    if (found && found.id === s.id)
                        setData((p) => ((found.updatedAt || 0) > (p.updatedAt || 0) ? mergeFoundStudentInto(p, found) : p));
                }
                catch (e) {
                    console.error("Cancio: falha ao conferir sincronização do aluno:", e);
                }
            })();
        }
        if (!s && sb) {
            // não achou local -> busca só ESSE aluno específico na nuvem pelo código (nunca baixa a lista inteira)
            setLoginBusy(true);
            try {
                const { data: found, prof } = await callStudentApi("login", { code });
                if (found) {
                    setData((p) => { const n = mergeFoundStudentInto(p, found); return prof && prof.photo !== undefined ? { ...n, profPhoto: prof.photo } : n; });
                    s = { id: found.id, code: found.code };
                }
            }
            catch (e) {
                console.error("Cancio: falha ao buscar aluno pelo código:", e);
            }
            setLoginBusy(false);
        }
        if (s) {
            setAlunoId(s.id);
            setCodeInput("");
            setCodeErr(false);
            setDay(JS2KEY[new Date().getDay()]);
            setExpanded(null);
            try {
                const raw = localStorage.getItem(SESS_KEY);
                if (raw) {
                    const sv = JSON.parse(raw);
                    if (sv && sv.studentId === s.id && sv.date === todayISO())
                        setWorkoutStart(sv);
                }
            }
            catch (e) { }
        }
        else
            setCodeErr(true);
    };
    const logout = () => { setAlunoId(null); setExpanded(null); setAlunoTab("hoje"); setProfileOpen(false); };
    // AUTENTICAÇÃO REAL DO SUPABASE — a senha é verificada de verdade pelo Supabase Auth (nunca
    // gravada no código; só o e-mail da conta única de professor é fixo).
    const fetchAllStudentsAfterAuth = async (quiet) => {
        if (demoRealRef.current) return; // demonstração: nada vem da nuvem
        if (!quiet) { setLoadingRoster(true); setRosterError(false); } // quiet: a atualização de 30 s do "na pista" não mostra carregando
        try {
            // a linha "global" (biblioteca, modelos...) vem junto: num aparelho que só tinha os dados de
            // exemplo, é ela que substitui a biblioteca/modelos de exemplo (ver `local` logo abaixo)
            const { data: allRows, error } = await sb.from("cancio").select("*").or("id.eq.global,id.like.student_%");
            if (error)
                throw error;
            // ignora qualquer linha de aluno já removido por aqui — cobre o caso raro de a busca rodar
            // antes do DELETE se propagar de verdade na nuvem (mesma trava de syncStudentToCloud)
            const rows = (allRows || []).filter((r) => !(r.data && deletedStudentIdsRef.current.has(r.data.id)));
            if (rows && rows.length > 0) {
                const cloud = mergeCloudRows(rows);
                setData((p) => {
                    // Dados de EXEMPLO (aparelho sem nada salvo: "Exemplo, Maria", biblioteca de exemplo)
                    // nunca entram na mescla. Antes a aluna de exemplo virava "aluno criado aqui e ainda
                    // não sincronizado" e era GRAVADA na nuvem, porque o objeto mesclado perdia o isSeed.
                    const local = p && !p.isSeed ? p : {};
                    const cloudIds = new Set(cloud.students.map((s) => s.id));
                    const localOnly = (local.students || []).filter((s) => !cloudIds.has(s.id)); // preserva aluno recém-criado que ainda não sincronizou
                    // Aluno que existe nos dois lados: a nuvem é a base (cadastro, fases, nomes de dia...).
                    // Antes, um updatedAt GLOBAL deste aparelho (qualquer mudança, de qualquer aluno) era
                    // comparado com o updatedAt de CADA aluno na nuvem — e a cópia local antiga "vencia",
                    // descartando check-ins/sessões que o aluno registrou no celular dele. O que é registro
                    // de atividade (check-ins, sessões, cardio, recuperação, recados) agora é somado dos
                    // dois lados em mergeLocalActivityInto, nunca escolhido por timestamp.
                    // biblioteca/modelos/som: os deste aparelho continuam valendo (é onde o professor edita);
                    // só num aparelho com dados de exemplo é que vêm da linha global da nuvem
                    const g = p && !p.isSeed ? p : cloud;
                    const merged = { ...cloud, profKey: g.profKey, soundOn: g.soundOn, library: g.library, templates: g.templates, tplSeen: g.tplSeen, quickReplies: g.quickReplies, profPhoto: g.profPhoto, attnIgnored: g.attnIgnored, activeStudentId: local.activeStudentId || (cloud.students[0] && cloud.students[0].id), students: [...cloud.students, ...localOnly] };
                    const activityAdded = new Set();
                    cloud.students.forEach((s) => { if (mergeLocalActivityInto(merged, local, s.id)) activityAdded.add(s.id); });
                    localOnly.forEach((s) => {
                        merged.checkins[s.id] = (local.checkins && local.checkins[s.id]) || [];
                        merged.bestStreak[s.id] = (local.bestStreak && local.bestStreak[s.id]) || 0;
                        merged.archives[s.id] = (local.archives && local.archives[s.id]) || [];
                        merged.sessions[s.id] = (local.sessions && local.sessions[s.id]) || [];
                        merged.dayNames[s.id] = (local.dayNames && local.dayNames[s.id]) || {};
                        merged.cardio[s.id] = (local.cardio && local.cardio[s.id]) || {};
                        merged.cardioLog[s.id] = (local.cardioLog && local.cardioLog[s.id]) || [];
                        merged.recoveryLog[s.id] = (local.recoveryLog && local.recoveryLog[s.id]) || {};
                        merged.freezes[s.id] = (local.freezes && local.freezes[s.id]) || { month: "", used: 0 };
                        mergeLocalActivityInto(merged, local, s.id); // traz os recados locais desse aluno também
                    });
                    // treino nunca escolhe um lado só: mescla local+nuvem por dia/exercício/data/série pra
                    // TODO aluno, ganhando ou perdendo a corrida de metadado acima — dado de cadastro
                    // (nome, objetivo...) pode ser LWW sem problema, dado de treino não pode. Só reenvia
                    // pra nuvem quem de fato ganhou algo novo na mescla (evita 1 request por aluno do
                    // roster inteiro toda vez que o professor loga, quando quase sempre já está tudo igual).
                    const needsCloudSync = [];
                    merged.students = merged.students.map((s) => { const ls = (local.students || []).find((x) => x.id === s.id); const tomb = mergeTombstones(ls && ls.removedEx, s.removedEx); return Object.keys(tomb).length ? { ...s, removedEx: tomb } : s; });
                    // sessões apagadas pelo professor: soma as marcas dos dois lados e tira a sessão de vez
                    merged.students = merged.students.map((s) => {
                        const ls = (local.students || []).find((x) => x.id === s.id);
                        const tomb = mergeTombstones(ls && ls.removedSessions, s.removedSessions);
                        if (!Object.keys(tomb).length) return s;
                        const gone = removedSet(tomb);
                        if ((merged.sessions[s.id] || []).some((x) => gone.has(x.id))) merged.sessions[s.id] = merged.sessions[s.id].filter((x) => !gone.has(x.id));
                        const cloudSt = cloud.students.find((x) => x.id === s.id);
                        if (cloudSt && JSON.stringify(cloudSt.removedSessions || {}) !== JSON.stringify(tomb)) needsCloudSync.push(s.id);
                        return { ...s, removedSessions: tomb };
                    });
                    // mensalidade (v98): só o professor grava — entre este aparelho e a nuvem, vale a mudança mais nova
                    merged.students = merged.students.map((s) => {
                        const lb = ((local.students || []).find((x) => x.id === s.id) || {}).billing;
                        if (!lb || (lb.at || 0) <= ((s.billing || {}).at || 0)) return s;
                        needsCloudSync.push(s.id); return { ...s, billing: lb };
                    });
                    // periodização (v105): igual à mensalidade
                    merged.students = merged.students.map((s) => {
                        const lp = ((local.students || []).find((x) => x.id === s.id) || {}).per;
                        if (!lp || (lp.at || 0) <= ((s.per || {}).at || 0)) return s;
                        needsCloudSync.push(s.id); return { ...s, per: lp };
                    });
                    // cardio apagado pelo aluno: mesma ideia — soma as marcas e tira a atividade da lista
                    merged.students = merged.students.map((s) => {
                        const ls = (local.students || []).find((x) => x.id === s.id);
                        const tomb = mergeTombstones(ls && ls.removedCardio, s.removedCardio);
                        if (!Object.keys(tomb).length) return s;
                        const gone = removedSet(tomb);
                        if ((merged.cardioLog[s.id] || []).some((x) => gone.has(x.id))) merged.cardioLog[s.id] = merged.cardioLog[s.id].filter((x) => !gone.has(x.id));
                        const cloudSt = cloud.students.find((x) => x.id === s.id);
                        if (cloudSt && JSON.stringify(cloudSt.removedCardio || {}) !== JSON.stringify(tomb)) needsCloudSync.push(s.id);
                        return { ...s, removedCardio: tomb };
                    });
                    merged.students.forEach((s) => {
                        const cloudWk = cloud.workouts[s.id] || {};
                        const cloudSt = cloud.students.find((x) => x.id === s.id);
                        if (cloudSt && JSON.stringify(cloudSt.removedEx || {}) !== JSON.stringify(s.removedEx || {})) needsCloudSync.push(s.id);
                        const mergedWk = mergeWorkoutsForStudent((local.workouts && local.workouts[s.id]) || {}, cloudWk, removedSet(s.removedEx));
                        merged.workouts[s.id] = mergedWk;
                        if (activityAdded.has(s.id) || JSON.stringify(mergedWk) !== JSON.stringify(cloudWk))
                            needsCloudSync.push(s.id);
                    });
                    try {
                        localStorage.setItem(LS_KEY, JSON.stringify(merged));
                    }
                    catch (e) { }
                    needsCloudSync.forEach((sid) => syncStudentToCloud(merged, sid));
                    return merged;
                });
            }
            setRosterLoaded(true); // só agora a lista local reflete a nuvem — libera a numeração de membros
        }
        catch (e) {
            console.error("Cancio: falha ao buscar todos os alunos:", e);
            if (!quiet) setRosterError(true);
        }
        finally {
            setLoadingRoster(false);
        }
    };
    // "Na pista" a cada 30 s (DECISOES.md, 2): com o professor na tela de Alunos (ou Ao vivo) e o app
    // visível, busca os alunos de novo em silêncio; parado em segundo plano. Só leitura na nuvem.
    const fetchRosterRef = React.useRef(null);
    fetchRosterRef.current = fetchAllStudentsAfterAuth;
    useEffect(() => {
        if (role !== "prof" || !profUnlocked || !rosterLoaded || profTab !== "alunos" || profView !== "home") return;
        const tick = () => { if (document.visibilityState !== "visible") return; setLiveNow(Date.now()); fetchRosterRef.current && fetchRosterRef.current(true); };
        const id = setInterval(tick, 30000);
        const onVis = () => { if (document.visibilityState === "visible") tick(); };
        document.addEventListener("visibilitychange", onVis);
        return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
    }, [role, profUnlocked, rosterLoaded, profTab, profView]);
    const unlockProf = async () => {
        if (!sb)
            return;
        setLoginBusy(true);
        setProfKeyErr("");
        const { data: authData, error: authError } = await sb.auth.signInWithPassword({
            email: "joppcancio13@gmail.com",
            password: profKeyInput,
        });
        if (authError) {
            console.error("Cancio: falha no login do professor:", authError);
            setProfKeyErr(`Erro: ${authError.message || "acesso negado"}`);
            setLoginBusy(false);
            return;
        }
        setProfUnlocked(true);
        setProfKeyInput("");
        setProfKeyErr("");
        setLoginBusy(false);
        // só busca a lista inteira de alunos agora — depois que a senha já foi validada de verdade
        fetchAllStudentsAfterAuth();
    };
    // Sair do modo professor é o momento real de handoff num tablet/celular compartilhado da
    // academia: fetchAllStudentsAfterAuth pode ter baixado a ficha de VÁRIOS alunos (nome,
    // observações, alerta clínico) pro localStorage deste aparelho enquanto o professor estava
    // logado. Se isso continuar depois que ele solta o aparelho, o próximo aluno a entrar ali
    // poderia ler dado de outros alunos abrindo o console. Por isso zera o cache multi-aluno aqui —
    // não em switchRole, que também dispara sem nenhuma sessão de professor ter existido (aluno comum
    // só trocando de aba), onde apagar quebraria o login offline do próprio aluno.
    const lockProf = () => {
        sb && sb.auth.signOut();
        setProfUnlocked(false);
        setRosterLoaded(false);
        setProfKeyInput("");
        setProfKeyErr("");
        setData((p) => ({ ...p, students: [], checkins: {}, bestStreak: {}, archives: {}, sessions: {}, dayNames: {}, cardio: {}, cardioLog: {}, recoveryLog: {}, freezes: {}, workouts: {}, messages: [], activeStudentId: null }));
    };
    const switchRole = (r) => { if (r === "aluno")
        setProfUnlocked(false); setRole(r); try { localStorage.setItem("cancio:lastRole", r); } catch (e) { } setExpanded(null); setAdding(false); setPickTpl(false); setSavingTpl(false); };
    const profStudent = students.find((s) => s.id === profId);
    const alunoStudent = students.find((s) => s.id === alunoId);
    // pagamento (v99): o servidor diz se há algo a pagar (só pagante com data; o Pix só vem com o lembrete ligado).
    // Pergunta ao entrar e ao voltar pro app; sem internet, não mostra nada.
    const [billRaw, setBillRaw] = useState(null);
    const [payOpen, setPayOpen] = useState(false);
    const [alunoDraft, setAlunoDraft] = useState(null);
    const billCode = role === "aluno" && alunoStudent && !(data && data.isSeed) && !demoRealRef.current ? alunoStudent.code : null;
    useEffect(() => {
        if (!billCode) return;
        let live = true;
        const ask = () => { if (document.visibilityState === "visible") callStudentApi("bill", { code: billCode }).then((r) => { if (live) setBillRaw((r && r.bill) || null); }).catch(() => { }); };
        ask();
        document.addEventListener("visibilitychange", ask);
        return () => { live = false; document.removeEventListener("visibilitychange", ask); setBillRaw(null); setPayOpen(false); setAlunoDraft(null); };
    }, [billCode]);
    const myBill = billRaw && { ...billRaw, claimed: billRaw.claimed || ((data && data.messages) || []).some((m) => m.studentId === alunoId && !m.fromProf && m.billPaid === billRaw.due && Date.parse(m.date) > (billRaw.claimNo || 0)) };
    const alunoObs = alunoStudent && alunoStudent.obs ? alunoStudent.obs.split(/\n{2,}/).filter((p) => !/\(relatado pelo aluno\)/i.test(p)).join("\n\n").trim() : "";
    // número de membro por ordem de entrada: o professor numera quem ainda não tem e sincroniza com a ficha do aluno
    const numberedRef = React.useRef(false);
    // Só depois de rosterLoaded: profUnlocked vira true ANTES da lista da nuvem chegar (sessão
    // restaurada), e numerar com a lista antiga deste aparelho enviava a ficha velha inteira de cada
    // aluno pra nuvem, apagando treinos/check-ins registrados depois.
    useEffect(() => {
        if (role !== "prof" || !ready || !profUnlocked || !rosterLoaded || !students.length || numberedRef.current) return;
        let nums = {};
        try { nums = assignMemberNumbers(students); } catch (e) { console.error("Cancio: numeração", e); }
        numberedRef.current = true;
        const ids = Object.keys(nums);
        if (!ids.length) return;
        setData((p) => { const next = { ...p, students: p.students.map((st) => (st.id in nums ? { ...st, memberNo: nums[st.id], memberNoRev: MEMBER_REV, memberSince: st.memberSince || st.startDate || todayISO() } : st)) }; ids.forEach((id) => syncStudentToCloud(next, id)); return next; });
    }, [role, ready, profUnlocked, rosterLoaded, students]);
    const memberTrainedDays = React.useMemo(() => {
        const out = new Set(); if (!alunoId) return out;
        const ym = todayISO().slice(0, 7), wk = (data && data.workouts && data.workouts[alunoId]) || {};
        Object.values(wk).forEach((list) => (Array.isArray(list) ? list : []).forEach((ex) => (ex.history || []).forEach((h) => { if (h && typeof h.date === "string" && h.date.startsWith(ym) && (h.entries ? h.entries.length : true)) out.add(Number(h.date.slice(8, 10))); })));
        return out;
    }, [data, alunoId]);
    // dispara sozinho no domingo, uma vez por aluno por semana — antes dependia do aluno lembrar de
    // abrir o app E apertar "Gerar resumo da semana"; um flag em localStorage evita repetir a cada
    // vez que ele abre o app no mesmo domingo. Só pro aluno vendo o próprio resumo (não no modo aula
    // do professor, que está no meio de uma sessão com o aluno, e não antes dele aceitar o termo).
    useEffect(() => {
        if (role !== "aluno" || !alunoStudent || !alunoStudent.ackAt)
            return;
        if (todayKey !== "dom" || freqWeek === 0)
            return;
        const flagKey = `cancio:weeklySummarySeen:${alunoId}:${todayISO()}`;
        try {
            if (localStorage.getItem(flagKey))
                return;
            localStorage.setItem(flagKey, "1");
        }
        catch (e) { }
        buildWeeklySummary();
    }, [role, alunoId, alunoStudent && alunoStudent.ackAt, todayKey, freqWeek]);
    // tela cheia de entrada do dia (redesign estético 4, item 3): mostra sozinha na primeira
    // abertura do app no dia, uma vez por aluno por dia — depois disso só reaparece por ação
    // explícita ("trocar treino ›"). Só pro aluno já com o termo aceito e a ficha inicial feita.
    // design v3: a tela "Hoje" substituiu as duas aberturas automáticas que existiam aqui (a tela
    // cheia de entrada do dia e o perfil quando já treinou). A entrada do dia continua no "Trocar treino".
    const [hojeSwap, setHojeSwap] = useState(() => { try { return JSON.parse(localStorage.getItem("cancio:hoje") || "null"); } catch (e) { return null; } });
    const loggedToday = role === "aluno" ? [...DAYS.map((d) => d.key), ...Object.keys(week).filter(isOwnKey)].filter((k) => (weekAll[k] || []).some((ex) => (ex.history || []).some((h) => h.date === todayISO() && Array.isArray(h.entries) && h.entries.length))) : [];
    // v97: segundo treino no mesmo dia. Treino começado e não fechado manda; com tudo fechado, vale o que o
    // aluno escolheu DEPOIS do último fechado (swap.n = quantos treinos já tinha feito quando escolheu)
    const sessToday = role === "aluno" && alunoId ? ((data && data.sessions && data.sessions[alunoId]) || []).filter((x) => x.date === todayISO()) : [];
    const openToday = loggedToday.filter((k) => !sessToday.some((x) => x.day === k));
    const swapKey = hojeSwap && hojeSwap.date === todayISO() && hojeSwap.sid === alunoId && ((week[hojeSwap.key] || []).length || (cardioFocus && cardioFocus[hojeSwap.key])) ? hojeSwap.key : null;
    const lastDoneKey = (sessToday.filter((x) => (week[x.day] || []).length).slice(-1)[0] || {}).day;
    const hojeKey = openToday.length ? (openToday.includes(swapKey) ? swapKey : openToday[0])
        : swapKey && (!sessToday.length || (hojeSwap.n || 0) >= sessToday.length) ? swapKey
        : lastDoneKey || loggedToday[0] || swapKey || todayKey;
    const moreToday = sessToday.length > 0 && !sessToday.some((x) => x.day === hojeKey) && (openToday.includes(hojeKey) || (hojeKey === swapKey && (hojeSwap.n || 0) >= sessToday.length)); // outro treino depois de já ter fechado um hoje
    // v97: ao entrar, a aba Treino abre no treino de hoje de verdade (o começado ou o escolhido), não no dia da semana
    useEffect(() => { if (role === "aluno" && alunoStudent && hojeKey) setDay(hojeKey); }, [role, alunoId]);
    // v92: "Montar meu treino" — o treino do aluno vira um dia extra da ficha (vale direto; o professor recebe um recado)
    // v94: "Meus treinos" — vários, cada um com a chave "o_…" (ver utils/ownWorkouts.js); dá pra sugerir como modelo
    const [build, setBuild] = useState(null); // null, { key, mode: "save" | "junto" }
    const [myOpen, setMyOpen] = useState(false);
    const [juntoBuilt, setJuntoBuilt] = useState(null);
    const ownMeta = (alunoStudent && alunoStudent.ownWk) || {};
    const myItems = role === "aluno" && data ? ownItems(week, (vd.dayNames || {})[alunoId], ownMeta) : [];
    const goTrain = (k) => { swapHoje(k); setTimeout(() => { setDay(k); setExpanded(null); setCardioAuto(false); setAlunoTab("treino"); window.scrollTo(0, 0); }, 0); };
    // grava um treino do aluno; devolve a chave. tmp = cópia/treino só do treino junto (fora de Meus treinos)
    const writeOwnWorkout = (key, name, items, { tmp = false, suggest = false, from = "" } = {}) => {
        const now = Date.now(); let msg = null;
        setData((p) => {
            const w = { ...((p.workouts || {})[alunoId] || emptyWeek()) }; const old = w[key] || []; const byId = new Map(old.map((e) => [e.id, e]));
            const list = items.map((it) => {
                const o = it.id && byId.get(it.id);
                if (o) { const same = Number(o.sets) === it.sets && String(o.reps) === it.reps; return same && o.name === it.name ? o : { ...o, name: it.name, sets: it.sets, reps: it.reps, catalogId: it.catalogId, planAt: now, setPlan: defaultSetPlan(it.sets, it.reps).map((x) => ({ ...x, id: uidShort() })) }; }
                return { id: uid(), name: it.name, sets: it.sets, reps: it.reps, rest: it.rest || 90, catalogId: it.catalogId, own: true, planAt: now, setPlan: defaultSetPlan(it.sets, it.reps).map((x) => ({ ...x, id: uidShort() })), history: [] };
            });
            w[key] = list;
            const st0 = (p.students || []).find((x) => x.id === alunoId) || {}; const m0 = (st0.ownWk || {})[key] || {};
            const changed = old.length !== list.length || list.some((e, i) => !old[i] || old[i].id !== e.id || old[i].planAt !== e.planAt) || ((p.dayNames || {})[alunoId] || {})[key] !== name;
            const meta = { at: now, ...(tmp ? { tmp: true } : {}), ...(from ? { from } : {}), ...(suggest ? { sug: now } : m0.sug ? { sug: m0.sug } : {}) };
            const desc = name + " — " + list.map((e) => e.name + " " + e.sets + "×" + e.reps).join(", ") + ".";
            if (!tmp && suggest) msg = "Sugeri um treino meu como modelo (está nos seus Modelos): " + desc;
            else if (!tmp && changed) msg = (old.length ? "Atualizei um treino meu: " : "Montei um treino: ") + desc;
            const next = { ...p, workouts: { ...p.workouts, [alunoId]: w }, dayNames: { ...(p.dayNames || {}), [alunoId]: { ...((p.dayNames || {})[alunoId] || {}), [key]: name } },
                students: p.students.map((x) => (x.id === alunoId ? { ...x, ownWk: { ...(x.ownWk || {}), [key]: meta } } : x)) };
            syncStudentToCloud(next, alunoId); return next;
        });
        if (msg) setTimeout(() => sendMessage(msg, alunoId), 0);
        return key;
    };
    const saveOwnWorkout = (name, items, opts = {}) => {
        if (!alunoId || !build) return;
        const junto = build.mode === "junto";
        const key = build.key || "o_" + uidShort();
        writeOwnWorkout(key, name, items, { tmp: junto && !opts.keep, suggest: !junto && !!opts.suggest });
        setBuild(null);
        if (junto) { setJuntoBuilt({ key, name, n: items.length }); return; }
        if (opts.start) { setMyOpen(false); goTrain(key); }
    };
    const deleteOwnWorkout = () => {
        const key = build && build.key; if (!alunoId || !key) return;
        setData((p) => { const next = { ...p, students: p.students.map((x) => (x.id === alunoId ? { ...x, ownWk: { ...(x.ownWk || {}), [key]: { ...((x.ownWk || {})[key] || {}), del: true, at: Date.now() } } } : x)) }; syncStudentToCloud(next, alunoId); return next; });
        if (hojeSwap && hojeSwap.key === key) swapHoje(todayKey);
        setBuild(null);
    };
    const swapHoje = (k) => { const v = { date: todayISO(), sid: alunoId, key: k, n: sessToday.length }; setHojeSwap(v); try { localStorage.setItem("cancio:hoje", JSON.stringify(v)); } catch (e) { } setDay(k); setExpanded(null); };
    const todaySessionAluno = sessToday.filter((x) => x.day === hojeKey).slice(-1)[0] || sessToday.slice(-1)[0] || null;
    // compartilhar uma sessão registrada (hoje pela tela Hoje, ou qualquer dia pelo Diário) — mesmo card
    // do fim do treino, com a data e a sequência daquele dia
    // v89: dia com treino e cardio pergunta qual compartilhar (antes só saía o de força)
    const [shareChoice, setShareChoice] = useState(null);
    // v93: treinar junto — o servidor grava nas duas fichas; aqui só guarda o resultado e avisa o professor
    const [togetherOpen, setTogetherOpen] = useState(false);
    const todayWorkoutName = () => {
        const k = todaySessionAluno && !moreToday ? todaySessionAluno.day : hojeKey; if (!k) return "";
        const d = DAYS.find((x) => x.key === k);
        return ((vd.dayNames || {})[alunoId] || {})[k] || (d ? "Treino de " + d.full.toLowerCase() : "");
    };
    const juntoApi = (action, extra) => callStudentApi(action, { code: alunoStudent.code, ...extra });
    // v94: quem mostra o código escolhe o treino dos dois; o código leva a lista e o parceiro recebe uma cópia.
    // Conta no perfil quando cada um termina o treino (togetherDone).
    const dayLabel = (k) => (((data && vd.dayNames) || {})[alunoId] || {})[k] || ((DAYS.find((x) => x.key === k) || {}).full ? "Treino de " + DAYS.find((x) => x.key === k).full.toLowerCase() : "Treino");
    const juntoChoices = role === "aluno" && alunoId && data ? { today: (week[hojeKey] || []).length ? { key: hojeKey, name: dayLabel(hojeKey), n: week[hojeKey].length } : null, own: myItems.filter((o) => o.key !== hojeKey) } : {};
    // v97: cópias de treino junto de hoje entram em "Trocar treino" (não ficam em Meus treinos)
    const juntoToday = role === "aluno" && data ? ownItems(week, (vd.dayNames || {})[alunoId], ownMeta, { withTmp: true }).filter((o) => o.tmp && (o.key === hojeKey || (o.at && new Date(o.at).toDateString() === new Date().toDateString()))) : [];
    const [juntoLive, setJuntoLive] = useState(null); // código que ainda vale: { since, until }
    const juntoSeen = React.useRef(new Set());
    const startJunto = async (key) => {
        const list = (key && week[key]) || [];
        const plan = list.length ? { name: dayLabel(key), items: list.map((e) => ({ name: e.name, sets: Number(e.sets) || 3, reps: String(e.reps || "10"), rest: e.rest, catalogId: e.catalogId })) } : null;
        const r = await juntoApi("juntoStart", { workout: plan ? plan.name : todayWorkoutName(), date: todayISO(), plan });
        juntoSeen.current = new Set(); setJuntoLive({ since: r.exp - 10 * 60 * 1000, until: Date.now() + 10 * 60 * 1000 });
        return r;
    };
    const gotTogether = (items) => { items.forEach((x) => x && x.entry && juntoSeen.current.add(x.entry.id)); setData((p) => {
        const st = (p.students || []).find((x) => x.id === alunoId); if (!st) return p;
        const list = [...(st.together || [])], ppl = { ...(st.togetherPeople || {}) };
        items.forEach(({ entry, personId, person }) => { if (entry) { const i = list.findIndex((e) => e.id === entry.id); if (i < 0) list.push(entry); else list[i] = entry; } if (person && personId) ppl[personId] = person; });
        const next = { ...p, students: p.students.map((x) => (x.id === alunoId ? { ...x, together: list, togetherPeople: ppl } : x)) };
        syncStudentToCloud(next, alunoId); return next;
    }); };
    // quem mostrou o código e já foi treinar: segue perguntando quem entrou até o código vencer
    useEffect(() => {
        if (!juntoLive || togetherOpen || role !== "aluno" || !alunoStudent) return;
        let off = false, timer = null;
        const poll = () => { if (off) return; if (Date.now() > juntoLive.until) { setJuntoLive(null); return; }
            juntoApi("juntoStatus", { since: juntoLive.since }).then((s) => { if (off) return; const fresh = (s.entries || []).filter((g) => g && g.entry && !juntoSeen.current.has(g.entry.id)); if (fresh.length) { haptic("confirm"); gotTogether(fresh); } })
                .catch(() => {}).finally(() => { if (!off) timer = setTimeout(poll, 8000); }); };
        timer = setTimeout(poll, 3000);
        return () => { off = true; clearTimeout(timer); };
    }, [juntoLive, togetherOpen, role, alunoId]);
    const joinTogether = async (pin) => {
        const r = await juntoApi("juntoJoin", { pin, date: todayISO(), workout: todayWorkoutName() });
        const pl = r.plan;
        if (pl && Array.isArray(pl.items) && pl.items.length) {
            const key = "o_" + uidShort(), nm = String(pl.name || "Treino junto").slice(0, 40);
            writeOwnWorkout(key, nm, pl.items.map((it) => ({ name: String(it.name || "").slice(0, 60), sets: Math.max(1, Math.min(10, Number(it.sets) || 3)), reps: String(it.reps || "10").slice(0, 12), rest: Number(it.rest) || 90, catalogId: it.catalogId })), { tmp: true, from: (r.person && r.person.name) || "" });
            return { ...r, plan: { key, name: nm, n: pl.items.length } };
        }
        return { ...r, plan: null };
    };
    const alunoTogether = role === "aluno" && alunoStudent ? togetherDone(alunoStudent.together, (data.sessions || {})[alunoId], cardioList(data, alunoId)) : [];
    const alunoForProfile = React.useMemo(() => (alunoStudent ? { ...alunoStudent, together: alunoTogether } : alunoStudent), [alunoStudent, alunoTogether.length]);
    // o card do dia leva quem treinou junto naquela data (Hoje, fim do treino, Diário, cardio)
    const shareCardData = React.useMemo(() => {
        const sc = shareCard;
        if (!sc || role !== "aluno" || !alunoStudent || sc.isRestDay || sc.isWeeklySummary || sc.isRecord || sc.isMember || sc.isGoal) return sc;
        const d = sc.targetDate || (sc.cardio && sc.cardio.date), es = (alunoStudent.together || []).filter((e) => e.date === d);
        if (!d || !es.length) return sc;
        const ppl = alunoStudent.togetherPeople || {}, seen = new Set();
        const partners = es.filter((e) => !seen.has(e.withId) && seen.add(e.withId)).map((e) => ({ name: (ppl[e.withId] || {}).name || e.withName, photo: (ppl[e.withId] || {}).photo || null }));
        return { ...sc, together: { me: { name: String(alunoStudent.name || "").trim().split(/\s+/)[0], photo: alunoStudent.photo || null }, partners } };
    }, [shareCard, alunoStudent, role]);
    const shareSession = (s, only) => {
        if (!s || !alunoStudent) return;
        if (s.cardioOnly) { const c = [...(s.cardio || [])].sort((a, b) => cardioKm(b) - cardioKm(a))[0]; shareCardioEntry(c); return; }
        if (!only && s.effort !== "descanso") { const cs = cardioList(data, alunoId).filter((c) => c.date === s.date); if (cs.length) { setShareChoice({ s, cs }); return; } }
        const wk = (data.workouts && data.workouts[alunoId]) || {}; let lst = wk[s.day] || []; if (focusPer) { const v = viewWeek(focusPer, wk, s.date)[s.day] || [], ids = new Set(v.map((e) => e.id)); lst = [...v, ...lst.filter((e) => !ids.has(e.id) && (e.history || []).some((h) => h.date === s.date))]; }
        const dn = viewNames(focusPer, (data.dayNames || {})[alunoId], s.date)[s.day] || ((DAYS.find((d) => d.key === s.day) || {}).full ? "Treino de " + DAYS.find((d) => d.key === s.day).full.toLowerCase() : "Treino");
        const ch = (data.checkins && data.checkins[alunoId]) || [];
        const st = s.date === todayISO() ? streak : computeStreak(wdsOf(data, alunoId), new Set(ch), s.date);
        setShareCard({ kcal: s.kcalTreino, name: alunoStudent.name, workoutName: dn, durationLabel: s.durationSec ? fmtDur(s.durationSec) : "—", dateLabel: fmtDate(s.date), targetDate: s.date, streak: st, tint: tier.tint, isRestDay: s.effort === "descanso", exercises: lst.map((e) => ({ id: e.id, name: e.name, history: e.history, ...(e.past ? { past: e.past } : {}), sets: e.sets, setPlan: e.setPlan })) });
    };
    const shareTodaySession = () => shareSession(todaySessionAluno);
    // abrir a aba Recados conta como ler os recados do professor
    // transição entre abas (21/dez): o conteúdo entra deslizando do lado pra onde se foi; o que é fixo (abas, barras) não se mexe
    const tabRef = React.useRef({});
    useEffect(() => {
        const ORDER = { aluno: ["hoje", "diario", "treino", "recados"], prof: ["alunos", "modelos", "biblioteca", "recados", "painel", "avisos", "respostas", "mensalidades"] };
        const key = role === "prof" ? profTab + (profTab === "alunos" ? ":" + profView : "") : alunoTab;
        const prev = tabRef.current[role]; tabRef.current[role] = key;
        if (!prev || prev === key) return;
        try { if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) { }
        const list = ORDER[role] || [];
        const a = list.indexOf(String(prev).split(":")[0]), b = list.indexOf(String(key).split(":")[0]);
        const dir = a === b ? (String(key).endsWith(":home") ? -1 : 1) : b > a ? 1 : -1;
        requestAnimationFrame(() => {
            const v = document.querySelector(".cc-view"); if (!v || !v.animate) return;
            Array.from(v.children).forEach((c) => {
                if (c.tagName === "HEADER" || getComputedStyle(c).position === "fixed") return;
                try { c.animate([{ opacity: 0, transform: "translateX(" + dir * 28 + "px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }); } catch (e) { }
            });
        });
    }, [role, profTab, profView, alunoTab]);
    useEffect(() => { if (role === "aluno" && alunoId && alunoTab === "recados") markProfRead(alunoId); }, [role, alunoId, alunoTab]);
    // metas (16/dez): contexto de cálculo + comemoração quando passa de um marco (25/50/75/100%).
    // seen[periodo] guarda o maior marco já comemorado; meta sem seen (antiga) é marcada em silêncio.
    const goalCtxAluno = React.useMemo(() => (role === "aluno" && alunoId ? buildGoalCtx(data, alunoId, todayISO()) : null), [data, role, alunoId]);
    useEffect(() => {
        if (!goalCtxAluno || !alunoStudent) return;
        const goals = alunoStudent.goals || []; if (!goals.length) return;
        let changed = false, cel = null;
        const next = goals.map((g) => {
            const ev = evalGoal(g, goalCtxAluno), seen = (g.seen || {})[ev.period];
            if (seen === undefined || ev.level > seen) {
                changed = true;
                if (seen !== undefined && (!cel || ev.level > cel.level)) cel = { ev, level: ev.level };
                const keep = Object.keys(g.seen || {}).sort().slice(-2).reduce((o, k) => ({ ...o, [k]: g.seen[k] }), {});
                return { ...g, seen: { ...keep, [ev.period]: ev.level } };
            }
            return g;
        });
        if (changed) { updateStudent(alunoId, { goals: next }); if (cel) setGoalCel(cel); }
    }, [goalCtxAluno]);
    const weeklyAluno = React.useMemo(() => {
        if (role !== "aluno" || !alunoId) return null;
        const wt = parseWeeklyTarget(alunoStudent && alunoStudent.freqWeekly);
        return { ch: challengesOf(data, alunoId, weekMonday(todayISO()), wt), badges: badgesOf(data, alunoId, todayISO(), wt) };
    }, [data, role, alunoId]);
    const setFeel = (feel) => setData((p) => {
        const t = todayISO(), rl = { ...(p.recoveryLog || {}) }, mine = { ...(rl[alunoId] || {}) };
        mine[t] = { ...(mine[t] || { hydration: false, sleep: false, mobility: false }), feel };
        rl[alunoId] = mine; const next = { ...p, recoveryLog: rl }; syncStudentToCloud(next, alunoId); return next;
    });
    // meta sugerida pelo professor (recado com goalSuggest): o aluno aceita e ela entra nas metas dele
    const acceptGoal = (draft) => {
        if (!alunoStudent || !goalCtxAluno) return;
        const goals = alunoStudent.goals || []; if (goals.some((g) => g.id === draft.id)) return;
        const g = { ...draft, createdAt: todayISO(), suggested: true };
        const st = startValueFor(g, goalCtxAluno); if (st != null && (g.type === "peso" || g.type === "medida" || g.type === "cardio_tempo")) g.start = st;
        const ev = evalGoal(g, goalCtxAluno); g.seen = { [ev.period]: ev.level };
        updateStudent(alunoId, { goals: [...goals, g] });
    };
    const shareGoal = (ev) => { if (alunoStudent) setShareCard(goalShareData(ev, alunoStudent.name, todayISO())); };
    const focusStudent = students.find((s) => s.id === focusId);
    // meta semanal (do campo "Frequência semanal" da ficha) no lugar da sequência de dias seguidos
    const weeklyTarget = parseWeeklyTarget(focusStudent && focusStudent.freqWeekly);
    const weeklyLine = weeklyTarget != null ? `${freqWeek} de ${weeklyTarget} essa semana` : `${freqWeek} ${freqWeek === 1 ? "treino" : "treinos"} essa semana`;
    // aviso suave só quando a semana já está avançada (sex/sáb/dom) e ainda falta bater a meta —
    // sem travar nada, sem Salva-Vidas
    const weeklyBehind = weeklyTarget != null && freqWeek < weeklyTarget && ["sex", "sab", "dom"].includes(todayKey);
    const lockCard = { textAlign: "center", padding: "40px 4px", maxWidth: 360, margin: "10px auto 0" };
    useEffect(() => { if (role === "aluno" && codeInput.length === 4 && !loginBusy && !codeErr) { const t = setTimeout(() => doLogin(), 250); return () => clearTimeout(t); } }, [codeInput]);
    const keyInput = { display: "block", margin: "24px auto 0", width: "100%", maxWidth: 320, height: 52, fontFamily: F.body, fontStretch: "87.5%", fontSize: 16, fontWeight: 500, color: C.text, background: C.panel, border: "none", boxShadow: "inset 0 0 0 1px " + C.line2, borderRadius: 10, padding: "0 14px", outline: "none", boxSizing: "border-box" };
    const keyErr = { fontFamily: F.body, fontStretch: "87.5%", fontSize: 15, color: C.warn, marginTop: 10 };
    const keyBtn = { display: "block", width: "100%", maxWidth: 320, height: 52, margin: "12px auto 0", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 16, color: C.ink, background: C.text, border: "none", borderRadius: 14, cursor: "pointer" };
    const obsChip = (txt) => (React.createElement("div", { style: { display: "flex", gap: 9, alignItems: "baseline", borderLeft: `2px solid ${C.amberDim}`, padding: "5px 0 5px 10px", marginBottom: 14 } },
        React.createElement("span", { style: { fontFamily: F.mono, fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: C.muted, whiteSpace: "nowrap" } }, "observa\u00E7\u00E3o"),
        React.createElement("span", { style: { fontFamily: F.body, fontSize: 13, color: C.muted, lineHeight: 1.4 } }, txt)));
    if (!ready)
        // esqueleto do que vai aparecer, não um spinner genérico — dá a sensação de que o app já
        // sabe o formato do conteúdo e só está esperando os dados, não "pensando do zero"
        // mesma abertura do index.html (selo + brilho), pra não haver salto entre o HTML e o React
        return React.createElement("div", { className: "cc-full-h", style: { display: "flex", alignItems: "center", justifyContent: "center", background: "#000000" } },
            React.createElement("div", { style: { position: "relative", width: 96, height: 96 } },
                React.createElement("div", { className: "cc-boot-glow" }),
                React.createElement("img", { src: "icon-512.png?v=15", alt: "", width: 96, height: 96, style: { width: 96, height: 96, display: "block", position: "relative", borderRadius: "50%" } })));
    return (React.createElement("div", { className: "cc-full-h cc-app-in", style: { background: "#000000", color: C.text, fontFamily: F.body } },
        React.createElement("style", null, `
        @import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap');
        body { font-variant-numeric: tabular-nums; }
        body { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
        body, button, input, textarea { font-weight: 500; }
        button, input, textarea { -webkit-appearance: none; appearance: none; border-radius: 0; }
        body, p, div, span { line-height: 1.5; }
        * { -webkit-tap-highlight-color: transparent; }
        .cc-accordion { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .34s ${EASE.springSoft}; }
        .cc-accordion.cc-open { grid-template-rows: 1fr; }
        .cc-accordion-inner { overflow: hidden; min-height: 0; }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.7); }
        button:focus-visible, input:focus-visible, textarea:focus-visible { outline: 2px solid ${C.amber}; outline-offset: 2px; }
        input:focus, textarea:focus { border-color: ${C.silver} !important; }
        ::selection { background: ${C.amber}; color: ${C.ink}; }
        @keyframes cc-glow { 0%,100% { opacity: .18 } 50% { opacity: .34 } }
        .cc-amb { opacity: .18; }
        @keyframes cc-twinkle { 0%,100% { opacity: 0; transform: scale(.4) rotate(0deg) } 50% { opacity: .9; transform: scale(1) rotate(25deg) } }
        @keyframes cc-fade { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes cc-rays { to { transform: rotate(360deg) } }
        @keyframes cc-flash { 0% { background-color: rgba(228,228,233,.35); } 100% { background-color: transparent; } }
        .cc-flash-row { animation: cc-flash 500ms ease-out; }
        @keyframes cc-pop { 0% { transform: scale(.5); opacity: 0 } 60% { transform: scale(1.06) } 100% { transform: scale(1); opacity: 1 } }
        @keyframes cc-particle { 0% { transform: translate(0,0) rotate(45deg); opacity: 1 } 100% { transform: translate(var(--dx), var(--dy)) rotate(230deg); opacity: 0 } }
        @keyframes cc-reveal { 0% { opacity: 0; transform: scale(.4) translateY(24px); filter: blur(10px) } 55% { opacity: 1; filter: blur(0) } 100% { opacity: 1; transform: scale(1) translateY(0); filter: blur(0) } }
        @keyframes cc-flare { 0% { transform: translateX(-140%) skewX(-14deg) } 100% { transform: translateX(140%) skewX(-14deg) } }
        @keyframes cc-spin-slow { to { transform: rotate(360deg) } }
        button, a, [role="button"] { transition: transform .2s cubic-bezier(.16,1,.3,1), background-color .2s ease, border-color .2s ease, box-shadow .2s ease, opacity .2s ease, color .2s ease; }
        button:active:not(:disabled) { transform: scale(.97); transition: transform 50ms ease-out, background-color .2s ease, border-color .2s ease, box-shadow .2s ease, opacity .2s ease, color .2s ease; }
        @media (hover: hover) and (pointer: fine) {
          button:not(:disabled):hover { filter: brightness(1.12); }
          a:hover { opacity: .8; }
        }
        input, textarea { transition: border-color .2s ease, box-shadow .2s ease; }
        .cc-view { animation: cc-fade .38s cubic-bezier(.2,.8,.2,1); }
        .cc-tab-in { animation: cc-fadein .22s ease-out; }
        @keyframes cc-up { from { transform: translateY(110%) } to { transform: none } }
        @keyframes cc-fadein { from { opacity: 0 } to { opacity: 1 } }
        .cc-bar-in { animation: cc-up .34s cubic-bezier(.22,1.12,.36,1) both; }
        .cc-sheet-in { animation: cc-up .42s cubic-bezier(.22,1.12,.36,1) both; }
        .cc-fade-in { animation: cc-fadein .2s ease both; }
        @media (prefers-reduced-motion: reduce) { .cc-bar-in, .cc-sheet-in, .cc-fade-in { animation: none } }
        @keyframes cc-sheen { 0% { transform: translateX(-60%) rotate(18deg); } 100% { transform: translateX(60%) rotate(18deg); } }
        .cc-sheen-wrap { position: relative; overflow: hidden; border-radius: 50%; }
        .cc-sheen { position: absolute; top: -40%; left: -20%; width: 40%; height: 180%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.55), transparent); display: none; mix-blend-mode: overlay; pointer-events: none; }
        @media (prefers-reduced-motion: reduce) { .cc-amb { animation: none } .cc-view { animation: none } .cc-tab-in { animation: none } .cc-sheen { animation: none } }
      `),
        null,
        null,
        null,
        role === "aluno" && alunoStudent && payOpen && myBill && React.createElement(BillPaySheet, { bill: myBill, onClose: () => setPayOpen(false),
            onPaid: () => sendMessage(paidText(myBill), alunoId, { billPaid: myBill.due }),
            onTalk: () => { setPayOpen(false); setProfileOpen(false); setAlunoDraft(myBill.claimed ? null : "Oi prof, preciso mudar a data do pagamento. Pode ser dia "); setAlunoTab("recados"); window.scrollTo(0, 0); } }),
        role === "aluno" && alunoStudent && togetherOpen && React.createElement(TogetherV3, { me: { name: alunoStudent.name, photo: alunoStudent.photo }, together: alunoTogether, people: alunoStudent.togetherPeople || {}, choices: juntoChoices, builtPlan: juntoBuilt, onBuildPlan: () => setBuild({ key: null, mode: "junto" }), onStart: startJunto, onStatus: (since) => juntoApi("juntoStatus", { since }), onJoin: joinTogether, onGot: gotTogether, onTrain: (k) => { setTogetherOpen(false); goTrain(k); }, onClose: () => setTogetherOpen(false) }),
        role === "aluno" && alunoStudent && myOpen && React.createElement(MyWorkouts, { items: myItems, todayKey: hojeKey, onTrain: (k) => { setMyOpen(false); goTrain(k); }, onEdit: (k) => setBuild({ key: k, mode: "save" }), onNew: () => setBuild({ key: null, mode: "save" }), onClose: () => setMyOpen(false) }),
        role === "aluno" && alunoStudent && build && (() => { const wk = (vd.workouts || {})[alunoId] || {}; const k = build.key; const it = k && myItems.find((o) => o.key === k); return React.createElement(OwnWorkoutBuilder, { key: (k || "novo") + build.mode, mode: build.mode, initialName: k ? ((vd.dayNames || {})[alunoId] || {})[k] || "" : "", initialList: (k && wk[k]) || [], week: wk, suggested: it && it.sug ? "Você já sugeriu este treino como modelo pro professor." : null, onSave: saveOwnWorkout, onDelete: k ? deleteOwnWorkout : null, onClose: () => setBuild(null) }); })(),
        role === "aluno" && alunoStudent && welcomeOpen && React.createElement(WelcomeV3, { student: alunoStudent, onStart: () => { setWelcomeOpen(false); setAlunoTab("hoje"); window.scrollTo(0, 0); },
            onShare: () => { setWelcomeOpen(false); setShareCard({ isMember: true, name: alunoStudent.name, kind: memberKind(alunoStudent), memberNo: Number.isInteger(alunoStudent.memberNo) ? alunoStudent.memberNo : null, sinceLabel: fmtSince(alunoStudent.memberSince || alunoStudent.startDate || todayISO()) }); } }),
        recordCel && React.createElement(RecordCelebration, { records: recordCel.records, sound: recordCel.sound, onShare: () => { const s = recordCel.shareData; setRecordCel(null); setShareCard({ ...s, isRecord: true, records: recordCel.records, firstName: String((s && s.name) || "").split(" ")[0] }); }, onClose: () => setRecordCel(null) }),
        celebration && React.createElement(Celebration, { ...celebration, onClose: () => setCelebration(null), onDone: () => { const t = celebration.then; setCelebration(null); if (t)
                t(); } }),
        // Modo aula (design v3, 4c): tela cheia, um exercício por vez, sobre a ficha do professor
        role === "prof" && profUnlocked && profView === "aluno" && fichaTab === "treino" && profViewMode === "aula" && profStudent && list.length > 0 && React.createElement(AulaV3, {
            key: profId + "|" + day, list, dayDate, studentName: profStudent.name,
            restrictionOf: (n) => restrictionFor(n, profStudent, "prof"),
            onAddLoad: addLoad, onTech: updateTechNotes, onStart: markWorkoutStarted,
            onEnd: () => { finalizeWorkout(null, { silent: true }); setProfViewMode("edit"); setFichaTab("resumo"); window.scrollTo(0, 0); },
            onExit: () => setProfViewMode("edit"),
        }),
        // Modo aula em dia de cardio ou de descanso (v4): mesmo cronômetro do aluno, ou os itens da recuperação
        role === "prof" && profUnlocked && profView === "aluno" && fichaTab === "treino" && profViewMode === "aula" && profStudent && list.length === 0 && React.createElement(AulaRestV3, {
            key: profId + "|" + day, studentName: profStudent.name, weekday: (["DOMINGO", "SEGUNDA", "TERÇA", "QUARTA", "QUINTA", "SEXTA", "SÁBADO"])[new Date(dayDate + "T12:00:00").getDay()],
            cardioPlan: cardioFocus[day] ? (typeof cardioFocus[day] === "object" ? cardioFocus[day] : {}) : null, lastCardio: [...focusCardioLog].reverse().sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)).find((c) => c.date < dayDate) || null,
            recovery: dayRecovery, onToggleRecovery: toggleRecovery,
            onCloseRest: () => { finalizeWorkout("descanso", { silent: true, dayKey: day }); setProfViewMode("edit"); setFichaTab("resumo"); window.scrollTo(0, 0); },
            onCardioDone: finishCardio, onExit: () => setProfViewMode("edit"),
        }),
        role === "aluno" && alunoStudent && fimOpen && (() => {
            // mesmas contas do finalizeWorkout (séries válidas e kg levantados no dia que está sendo finalizado)
            // por exercício, o registro do dia COM séries (entries); só cai no formato antigo se não houver
            const hs = list.map((e) => { const day = (e.history || []).filter((h) => h.date === dayDate); return day.find((h) => Array.isArray(h.entries) && h.entries.length) || day[0]; }).filter(Boolean);
            const validSets = hs.reduce((n, h) => n + (h.entries ? h.entries.filter((en) => !NON_COUNTING_KINDS.has(en.kind)).length : 0), 0);
            const volume = hs.reduce((n, h) => n + daySummary(h).volume, 0);
            // mesmo cálculo do finalizeWorkout: no mínimo desde a primeira série registrada hoje
            const firstAt = list.reduce((m, e) => { const h = (e.history || []).find((x) => x.date === dayDate && Array.isArray(x.entries)); return h ? h.entries.reduce((mm, en) => (typeof en.at === "number" && en.at < mm ? en.at : mm), m) : m; }, Infinity);
            const t00 = Math.min(workoutStart && workoutStart.studentId === alunoId && workoutStart.date === todayISO() ? workoutStart.startedAt : Infinity, firstAt);
            const t0 = Number.isFinite(t00) ? t00 : null;
            return React.createElement(FimV3, {
                title: String(dayName || dayFull || "Treino").split("·")[0].trim().toUpperCase(),
                durationLabel: t0 ? fmtDur(Math.max(1, Math.round((Date.now() - t0) / 1000))) : null,
                validSets, volume, records: computeDayRecords(list, dayDate),
                kcalFor: (eff) => fmtKcal(strengthKcal({ kg: (bodyOf(alunoStudent) || {}).kg, durationSec: t0 ? Math.round((Date.now() - t0) / 1000) : null, sets: validSets, effort: eff })),
                onBack: () => setFimOpen(false),
                onDone: (effort, share) => { const sd = finalizeWorkout(effort, { silent: true }); setFimOpen(false); setAlunoTab("hoje"); window.scrollTo(0, 0); if (share && sd) setShareCard(sd); },
            });
        })(),
        pseModal && React.createElement(PSEModal, { summary: [dayName || dayFull, (() => { const t0 = typeof workoutStart === "number" ? workoutStart : workoutStart && workoutStart.startedAt; return Number.isFinite(t0) ? fmtDur(Math.max(1, Math.round((Date.now() - t0) / 1000))) : null; })()].filter(Boolean).join(", "), onSelect: (effort) => finalizeWorkout(effort), onCancel: () => setPseModal(false) }),
        feedbackModal && React.createElement(FeedbackModal, { question: feedbackModal.question, onSend: (txt) => { submitFeedback(feedbackModal.sessionId, txt); const sd = feedbackModal.shareData; setFeedbackModal(null); if (sd)
                setShareCard(sd); }, onSkip: () => { const sd = feedbackModal.shareData; setFeedbackModal(null); if (sd)
                setShareCard(sd); } }),
        // v97: o professor também registra a reavaliação (na aula, com o aluno na frente) e vê o histórico no mesmo lugar
        role === "prof" && profUnlocked && billSheet && React.createElement(BillingFlow, { key: "bill-" + billSheet.id + billSheet.start, student: students.find((x) => x.id === billSheet.id), start: billSheet.start, onSave: (patch) => updateStudent(billSheet.id, patch), onClose: () => setBillSheet(null) }),
        role === "prof" && profUnlocked && profStudent && profReavOpen && React.createElement(Reassessment, { key: "reav-" + profId, prof: true, student: profStudent, onClose: () => setProfReavOpen(false), onSubmit: (entry) => { updateStudent(profId, { reassessments: [...(profStudent.reassessments || []), entry], reassessSnoozeUntil: undefined }); setProfReavOpen(false); } },
            React.createElement(ReassessmentHistory, { student: profStudent, onSave: (patch) => updateStudent(profId, patch) })),
        role === "prof" && profUnlocked && profStudent && profGoalsOpen && React.createElement(ProfGoals, {
            name: profStudent.name, goals: profStudent.goals || [], ctx: buildGoalCtx(data, profId, todayISO()), onClose: () => setProfGoalsOpen(false),
            exercises: [...new Set(Object.values((vd.workouts || {})[profId] || {}).flatMap((l) => (Array.isArray(l) ? l : []).map((e) => String(e.name || "").trim())).filter(Boolean))].sort((x, y) => x.localeCompare(y, "pt-BR")),
            sent: (gid) => (data.messages || []).filter((m) => m.studentId === profId && m.fromProf && m.goalId === gid),
            suggested: (data.messages || []).filter((m) => m.studentId === profId && m.goalSuggest && !(profStudent.goals || []).some((g) => g.id === m.goalSuggest.id)).map((m) => ({ id: m.id, title: titleOf(m.goalSuggest) })),
            onSuggest: (draft) => { const g = { ...draft, id: Date.now().toString(36) }; replyMessage("Sugeri uma meta pra você: " + titleOf(g) + ". Se topar, é só aceitar aqui embaixo.", profId, { goalSuggest: g }); },
            onCongrats: (ev, note) => replyMessage("Meta, " + ev.title + " — " + note, profId, { goalId: ev.id, note }) }),
        role === "prof" && profUnlocked && profStudent && profCardioOpen && React.createElement(CardioHistory, { list: cardioList(data, profId), today: todayISO(), onClose: () => setProfCardioOpen(false), onNew: () => { }, onShare: () => { }, onDelete: deleteCardio,
            prof: { name: profStudent.name, comments: (eid) => (data.messages || []).filter((m) => m.studentId === profId && m.fromProf && m.cardioId === eid),
                onComment: (e, note) => { const WDs = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"]; const d = new Date(e.date + "T12:00:00"); const what = String(e.activity || "cardio").toLowerCase() + (amountTxt(e) ? " de " + amountTxt(e) : ""); const when = e.date === todayISO() ? "de hoje" : "de " + WDs[d.getDay()] + " (" + d.getDate() + "/" + (d.getMonth() + 1) + ")"; replyMessage("Sobre a sua " + what + " " + when + ": " + note, profId, { cardioId: e.id, note }); } } }),
        role === "aluno" && alunoStudent && shareChoice && (() => {
            const s = shareChoice.s, close = () => setShareChoice(null);
            const dn = viewNames(focusPer, (data.dayNames || {})[alunoId], s.date)[s.day] || "Treino de " + String((DAYS.find((d) => d.key === s.day) || {}).full || "").toLowerCase();
            const row = (key, title, sub, onClick) => React.createElement("button", { key, type: "button", className: "cc-tap", onClick: () => { close(); onClick(); }, style: { width: "100%", minHeight: 60, display: "flex", alignItems: "center", gap: 12, padding: "10px 0", border: "none", borderBottom: `1px solid ${C.line}`, background: "none", color: C.text, textAlign: "left", cursor: "pointer", fontFamily: F.body } },
                React.createElement("span", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 } }, React.createElement("span", { style: { fontSize: 16, fontWeight: 700 } }, title), sub && React.createElement("span", { style: { fontSize: 13, color: C.text3 } }, sub)),
                React.createElement(Icon, { name: "share", size: 18, color: C.text2 }));
            return React.createElement("div", { onClick: close, style: { position: "fixed", inset: 0, zIndex: 150, display: "flex", alignItems: "flex-end", background: "rgba(5,6,10,.7)" } },
                React.createElement("div", { className: "cc-sheet-in", role: "dialog", "aria-modal": "true", "aria-label": "O que compartilhar", onClick: (e) => e.stopPropagation(), style: { width: "100%", maxWidth: 560, margin: "0 auto", boxSizing: "border-box", background: C.panel, borderRadius: "24px 24px 0 0", padding: "12px 20px calc(env(safe-area-inset-bottom, 0px) + 16px)", display: "flex", flexDirection: "column" } },
                    React.createElement("span", { style: { width: 36, height: 4, borderRadius: 2, background: C.line2, margin: "0 auto 12px" } }),
                    React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 18, marginBottom: 6 } }, "O QUE COMPARTILHAR?"),
                    row("treino", dn, "Treino de força, " + fmtDate(s.date), () => shareSession(s, true)),
                    ...shareChoice.cs.map((c) => row(c.id, c.activity || "Cardio", [amountTxt(c), (Number(c.durationSec) || (Number(c.minutes) || 0) * 60) ? fmtDur(Number(c.durationSec) || Number(c.minutes) * 60) : null].filter(Boolean).join(", ") || "Cardio", () => shareCardioEntry(c))),
                    React.createElement("button", { type: "button", onClick: close, style: { marginTop: 8, minHeight: 48, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" } }, "Cancelar")));
        })(),
        role === "aluno" && alunoStudent && cardioHistOpen && React.createElement(CardioHistory, { list: cardioList(data, alunoId), today: todayISO(), onClose: () => setCardioHistOpen(false), onNew: () => { setCardioHistOpen(false); setCardioLive({ type: "corrida" }); }, onShare: shareCardioEntry, onDelete: deleteCardio }),
        role === "aluno" && alunoStudent && goalCel && React.createElement(GoalCelebrate, { ev: goalCel.ev, level: goalCel.level, onClose: () => setGoalCel(null), onShare: (ev) => { setGoalCel(null); shareGoal(ev); } }),
        role === "aluno" && alunoStudent && cardioLive && React.createElement(CardioLive, { pickDay: !cardioLive.fromPlan, kg: (bodyOf(alunoStudent) || {}).kg, onHistory: cardioLive.fromPlan ? null : () => { setCardioLive(null); setCardioHistOpen(true); }, initialType: cardioLive.type, planned: cardioLive.planned && typeof cardioLive.planned === "object" ? cardioLive.planned : null, onClose: () => setCardioLive(null), onSave: saveCardioLive }),
        shareCard && React.createElement(React.Suspense, { fallback: React.createElement("div", { className: "cc-fade-in", style: { position: "fixed", inset: 0, zIndex: 100, background: "rgba(5,6,10,.92)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.mono, fontSize: 13, color: C.muted } }, "carregando…") }, React.createElement(ShareCard, { data: shareCardData, onClose: () => setShareCard(null) })),
        role === "aluno" && alunoStudent && avisosOpen && React.createElement("div", { role: "dialog", "aria-modal": "true", "aria-label": "Avisos", style: { position: "fixed", inset: 0, zIndex: 130, background: C.bg, overflowY: "auto" } }, React.createElement("div", { style: { maxWidth: 620, margin: "0 auto", padding: "calc(16px + env(safe-area-inset-top, 0px)) 20px 40px" } }, React.createElement(AvisosV3, { kind: "student", billing: !!myBill && myBill.on !== false, auth: { code: alunoStudent.code }, backLabel: "Perfil", onBack: () => setAvisosOpen(false) }))),
        role === "aluno" && alunoStudent && monthOpen && React.createElement(MonthRecap, { studentName: alunoStudent.name, week: weekAll, sessions: (data.sessions || {})[alunoId] || [], year: monthOpen.year, month: monthOpen.month, onClose: () => setMonthOpen(null) }),
        role === "aluno" && alunoStudent && weekOpen && React.createElement(WeekSummary, { studentName: alunoStudent.name, week: weekAll, sessions: (data.sessions || {})[alunoId] || [], weeklyTarget, onClose: () => setWeekOpen(false) }),
        role === "aluno" && alunoStudent && profileOpen && React.createElement(StudentProfile, { key: "perfil-" + profileKey, onOpenBill: myBill && billMoment(myBill).show ? () => setPayOpen(true) : undefined, billLine: myBill ? billMoment(myBill).sub : null, onOpenTogether: () => setTogetherOpen(true), student: alunoForProfile, onOpenWeek: () => setWeekOpen(true), onOpenAvisos: () => setAvisosOpen(true),  diaryCount: (diary || []).length, calories: kcalSummary(diary, bodyOf(alunoStudent), todayISO()), goalCtx: goalCtxAluno, onShareGoal: shareGoal, weekly: weeklyAluno, startView: profileStart && profileStart.view, startGoal: profileStart && profileStart.goal, cardioRow: (() => { const cl = cardioList(data, alunoId); if (!cl.length) return { sub: "Corrida, bike, escada, natação e mais", onOpen: () => setCardioHistOpen(true) }; const m = cardioTotals(cl, todayISO()).month; return { sub: (m.count ? m.count + (m.count === 1 ? " atividade" : " atividades") + " neste mês, " + (m.sec >= 3600 ? Math.floor(m.sec / 3600) + "h" + String(Math.round((m.sec % 3600) / 60)).padStart(2, "0") : Math.round(m.sec / 60) + " min") : cl.length + (cl.length === 1 ? " atividade" : " atividades") + " no histórico"), onOpen: () => setCardioHistOpen(true) }; })(), diaryView: React.createElement(DiaryCalendar, { diary: diary, records: records, month: diaryMonth, onMonthChange: changeDiaryMonth, onShare: role === "aluno" ? shareSession : null }), week: weekAll, checkins: (data.checkins || {})[alunoId] || [], freqTotal, freqWeek, weeklyTarget, bestStreak, notifPerm, onAskNotify: async () => setNotifPerm(await askNotify()), onUpdate: (patch) => updateStudent(alunoId, patch), onOpenCard: () => setMemberCardOpen(true), onOpenSelo: () => setLogoCard(true), onOpenMyData: () => setMyDataOpen(true), onOpenReassess: () => setReassessOpen(true), onMessage: () => { setProfileOpen(false); setAlunoTab("recados"); window.scrollTo(0, 0); }, onLogout: () => { setProfileOpen(false); logout(); }, onClose: () => setProfileOpen(false),
            todayDone: todaySessionAluno ? { name: ((vd.dayNames || {})[alunoId] || {})[todaySessionAluno.day] || "Treino", onView: () => { setDay(todaySessionAluno.day); setAlunoTab("treino"); setProfileOpen(false); window.scrollTo(0, 0); } } : null }),
        // abas (20/nov): no nível de cima, pra continuarem à mostra com o Perfil aberto. Só depois do termo e da anamnese.
        role === "aluno" && alunoStudent && alunoStudent.ackAt && alunoStudent.consentAt && alunoStudent.assessmentAt && !assessmentJustDone && React.createElement(TabBarV3, {
            active: profileOpen ? "perfil" : alunoTab === "diario" ? "hoje" : alunoTab,
            hidden: tabsHidden && !profileOpen,
            badge: messages.filter((m) => m.studentId === alunoId && m.fromProf && !m.read).length,
            // tocar em Perfil com o Perfil aberto volta pro começo dele (sai de Corpo, Evolução...)
            onChange: (k) => { if (k === "perfil") { setProfileStart(null); if (profileOpen) setProfileKey((n) => n + 1); setProfileOpen(true); return; } setProfileOpen(false); setAlunoTab(k); window.scrollTo(0, 0); },
        }),
        logoCard && React.createElement(LogoCard, { onClose: () => setLogoCard(false) }),
        role === "aluno" && alunoStudent && memberCardOpen && React.createElement(MemberCard, { student: alunoStudent, trainedDays: memberTrainedDays, onClose: () => setMemberCardOpen(false) }),
        serieOpen && profStudent && React.createElement(SerieExport, { student: profStudent, week: (vd.workouts && vd.workouts[profId]) || emptyWeek(), dayNames: (vd.dayNames && vd.dayNames[profId]) || {}, initialDay: day, onClose: () => setSerieOpen(false) }),
        role === "aluno" && alunoStudent && (!alunoStudent.ackAt || !alunoStudent.consentAt) && React.createElement(Disclaimer, { onAccept: () => { const now = new Date().toISOString(); updateStudent(alunoId, { ackAt: alunoStudent.ackAt || now, consentAt: now }); } }),
        role === "aluno" && alunoStudent && myDataOpen && React.createElement(MyData, { student: alunoStudent, onClose: () => setMyDataOpen(false), onDownload: () => { const mine = { aluno: { ...alunoStudent, clinicalAlert: undefined }, treinos: (data.workouts || {})[alunoId], sessoes: (data.sessions || {})[alunoId], cardio: (data.cardioLog || {})[alunoId], recados: messages.filter((m) => m.studentId === alunoId), exportadoEm: new Date().toISOString() }; const url = URL.createObjectURL(new Blob([JSON.stringify(mine, null, 2)], { type: "application/json" })); const a = document.createElement("a"); a.href = url; a.download = "meus-dados-cancio-club.json"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); printStudent({ student: alunoStudent, week: (data.workouts || {})[alunoId] || emptyWeek(), dayNames: (data.dayNames || {})[alunoId] || {} }); }, onRequestDelete: () => { updateStudent(alunoId, { deletionRequestedAt: new Date().toISOString() }); sendMessage("Pedido de exclus\u00E3o dos meus dados (LGPD)."); } }),
        role === "aluno" && alunoStudent && reassessOpen && React.createElement(Reassessment, { student: alunoStudent, onClose: () => setReassessOpen(false), onSubmit: (entry) => { updateStudent(alunoId, { reassessments: [...(alunoStudent.reassessments || []), entry] }); setReassessOpen(false); } }),
        role === "aluno" && alunoStudent && alunoStudent.ackAt && (!alunoStudent.assessmentAt || assessmentJustDone) && (React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 95, overflowY: "auto", background: C.ink } },
            React.createElement("div", { style: { maxWidth: 540, margin: "0 auto" } },
                React.createElement(AssessmentInicial, { defaultName: alunoStudent.name, onEnter: () => { setAssessmentJustDone(false); setWelcomeOpen(true); }, onSubmit: (formData) => {
                        setAssessmentJustDone(true);
                        updateStudent(alunoId, mapAnamneseToFicha(formData, alunoStudent));
                    } })))),
        role === "aluno" && alunoStudent && dayEntryOpen && React.createElement(DayEntryScreen, { week: week, todayKey: todayKey, dayNames: (vd?.dayNames && vd.dayNames[focusId]) || {}, cardio: cardioFocus, onBegin: () => { setDay(todayKey); setExpanded(null); setDayEntryOpen(false); setAlunoTab("treino"); }, onPickOther: (k) => { setDay(k); setExpanded(null); setDayEntryOpen(false); setAlunoTab("treino"); }, onClose: () => setDayEntryOpen(false) }),
        React.createElement("div", { key: role + "-" + day, className: "cc-view", style: { position: "relative", zIndex: 1, maxWidth: 660, margin: "0 auto", padding: "calc(28px + env(safe-area-inset-top)) 20px 190px" } },
            !cloudSynced && (React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, background: C.panel2, borderRadius: 10, padding: "7px 14px", marginBottom: 18, width: "fit-content" } },
                React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: C.warn, flexShrink: 0 } }),
                React.createElement("span", { style: { fontFamily: F.mono, fontSize: 11, color: C.muted } }, "Salvo neste aparelho \u2014 sincronizando com a nuvem quando a internet voltar"))),
            localFull && (React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, background: C.panel2, borderRadius: 10, padding: "7px 14px", marginBottom: 18, width: "fit-content" } },
                React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: C.warn, flexShrink: 0 } }),
                React.createElement("span", { style: { fontFamily: F.mono, fontSize: 11, color: C.muted } }, "Armazenamento deste aparelho est\u00e1 cheio \u2014 os dados mais recentes podem n\u00e3o estar salvos aqui"))),
            role === "prof" && React.createElement("header", { style: { position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 24 } },
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
                React.createElement("img", { src: SIL_URL, alt: "", width: 40, height: 40, style: { width: 40, height: 40 } }),
                React.createElement("div", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 22, letterSpacing: "0.02em", lineHeight: 1, color: C.text } }, "CANCIO ", React.createElement("span", { style: { color: C.silver } }, "CLUB"))),
            React.createElement("button", { className: "cc-tap", "aria-label": "Op\u00E7\u00F5es", "aria-expanded": profMenuOpen, onClick: () => setProfMenuOpen((v) => !v), style: { width: 44, height: 44, borderRadius: 12, border: "none", background: profMenuOpen ? C.panel2 : "transparent", boxShadow: `inset 0 0 0 1px ${C.line2}`, color: C.silver, fontSize: 20, lineHeight: 1, cursor: "pointer", fontFamily: F.body } }, "\u22EF"),
            profMenuOpen && React.createElement("div", { role: "menu", style: { position: "absolute", top: 52, right: 0, zIndex: 20, minWidth: 220, padding: 6, borderRadius: 14, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line2}`, display: "flex", flexDirection: "column" } },
                [["Som das comemora\u00E7\u00F5es: " + (soundOn ? "ligado" : "desligado"), toggleSound], ["Ver como aluno", () => { setProfMenuOpen(false); switchRole("aluno"); }], profUnlocked && ["Bloquear \u00E1rea do professor", () => { setProfMenuOpen(false); lockProf(); }]].filter(Boolean).map(([l, fn]) => React.createElement("button", { key: l, role: "menuitem", className: "cc-tap", onClick: fn, style: { minHeight: 44, padding: "0 12px", border: "none", background: "none", borderRadius: 10, textAlign: "left", color: C.text, fontFamily: F.body, fontStretch: "87.5%", fontSize: 16, fontWeight: 600, cursor: "pointer" } }, l)))),
            null,
            role === "prof" && !profUnlocked && (React.createElement("div", { style: lockCard },
                                React.createElement("div", { style: { fontFamily: F.display, fontWeight: 800, fontStretch: "75%", fontSize: 13, letterSpacing: "0.06em", color: C.muted } }, "\u00C1REA DO PROFESSOR"),
                React.createElement("div", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 44, lineHeight: 1, marginTop: 6 } }, "ENTRAR"),
                React.createElement("div", { style: { fontFamily: F.body, fontStretch: "87.5%", fontSize: 16, color: C.muted, marginTop: 10, lineHeight: 1.45 } }, "Digite sua senha de acesso."),
                React.createElement("input", { type: "password", value: profKeyInput, onChange: (e) => { setProfKeyInput(e.target.value); setProfKeyErr(""); }, onKeyDown: (e) => e.key === "Enter" && !loginBusy && unlockProf(), placeholder: "senha", style: keyInput }),
                profKeyErr && React.createElement("div", { style: keyErr }, profKeyErr),
                React.createElement("button", { onClick: unlockProf, disabled: loginBusy, style: { minHeight: 44, ...keyBtn, cursor: loginBusy ? "default" : "pointer", opacity: loginBusy ? 0.7 : 1 } }, loginBusy ? "Buscando…" : "Entrar"),
                React.createElement("button", { onClick: () => switchRole("aluno"), style: { minHeight: 44, display: "block", margin: "14px auto 0", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 15, color: C.muted, background: "none", border: "none", padding: 8, cursor: "pointer" } }, "\u2039 Sou aluno"))),
            role === "prof" && profUnlocked && (React.createElement(React.Fragment, null,
                React.createElement("div", { style: { position: "fixed", left: 12, right: 12, bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 91, maxWidth: 636, margin: "0 auto", display: "flex", flexDirection: "column" } },
                    demo && React.createElement(DemoPill, { onExit: exitDemo }),
                    undo ? React.createElement(UndoPill, { key: undo.at, label: undo.label, startedAt: undo.at, onUndo: doUndo, onExpire: () => setUndo(null) }) : React.createElement("div", { style: { display: "flex", gap: 2, padding: 6, borderRadius: 18, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}, 0 -16px 40px rgba(5,6,10,.9)` } },
                        [
                            ["alunos", "Alunos", () => { setProfTab("alunos"); setProfView("home"); setRendEx(null); setExpanded(null); }],
                            ["modelos", "Biblioteca", () => { setProfTab("modelos"); setExpanded(null); }],
                            ["recados", React.createElement(React.Fragment, { key: "r" }, "Recados", unread > 0 && React.createElement("span", { style: { display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 16, height: 16, marginLeft: 6, borderRadius: 999, background: C.warn, color: C.ink, fontFamily: F.display, fontStretch: "75%", fontSize: 12, fontWeight: 900, padding: "0 4px" } }, unread)), () => { setProfTab("recados"); setExpanded(null); }],
                            ["mais", "Mais", () => { setProfTab("painel"); setExpanded(null); }],
                        ].map(([key, label, onClick]) => {
                            const active = key === "mais" ? (profTab === "painel" || profTab === "respostas" || profTab === "avisos" || profTab === "mensalidades") : key === "modelos" ? (profTab === "modelos" || profTab === "biblioteca") : profTab === key;
                            return React.createElement("button", { key: key, className: "cc-tap", onClick, style: { minHeight: 48, flex: 1, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, padding: "0 2px", borderRadius: 12, border: "none", cursor: "pointer", color: active ? C.ink : C.muted, background: active ? C.text : "transparent" } }, label);
                        }))),
                profTab === "alunos" && (React.createElement(React.Fragment, null,
                    (() => {
                        const fmtK = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
                        const tiny = { fontFamily: F.display, fontWeight: 700, fontSize: 11, letterSpacing: "0.16em", color: C.muted };
                        if (profView === "home") {
                            const q = studentSearch.trim().toLowerCase();
                            const rosterById = {}; todayRoster.forEach((r) => { rosterById[r.id] = r; });
                            const rows = students.map((s) => {
                                const st = studentStats(s.id);
                                const wk = (vd.workouts && vd.workouts[s.id]) || emptyWeek();
                                const planned = parseWeeklyTarget(s.freqWeekly) || trainingWds(wk, vd.cardio && vd.cardio[s.id]).size;
                                const r = rosterById[s.id];
                                const sess = ((data.sessions && data.sessions[s.id]) || []).filter((x) => x.date === todayISO()).slice(-1)[0];
                                const sub = r ? (r.done ? "Treinou hoje" + (sess && sess.durationSec ? ", " + fmtDur(sess.durationSec) : "") : r.workoutName + " hoje, ainda n\u00E3o veio") : "\u00DAltimo treino " + st.last;
                                const unreadN = messages.filter((m) => m.studentId === s.id && !m.read && !m.fromProf).length;
                                const newAnam = s.assessmentAt && Date.now() - new Date(s.assessmentAt).getTime() < 7 * 864e5;
                                // só o que pede ação hoje — o alerta clínico é permanente e fica na ficha, senão ocupa a faixa pra sempre
                                const reasons = [
                                    s.deletionRequestedAt && { k: "LGPD", t: "Pediu exclus\u00E3o dos dados" },
                                    unreadN > 0 && { k: "RECADO", t: unreadN + (unreadN > 1 ? " recados sem resposta" : " recado sem resposta") },
                                    lastEffortFor(s.id) === "destruidor" && { k: "FADIGA", t: "\u00DAltimo treino veio como Destruidor" },
                                    planned > 0 && (() => {
                                        // sumido de verdade: 7 dias ou mais sem treinar (antes contava "nada nesta semana", e na segunda de manhã todo mundo virava sumido)
                                        // último registro de qualquer tipo: treino finalizado, sessão ou cardio
                                        const ch = [...((data.checkins && data.checkins[s.id]) || []), ...((data.sessions && data.sessions[s.id]) || []).map((x) => x && x.date), ...((data.cardioLog && data.cardioLog[s.id]) || []).map((x) => x && x.date)].filter((d) => typeof d === "string" && d);
                                        const last = ch.reduce((a, b) => (b.slice(0, 10) > a ? b.slice(0, 10) : a), "");
                                        const daysSince = (iso) => Math.floor((new Date(todayISO() + "T12:00:00") - new Date(String(iso).slice(0, 10) + "T12:00:00")) / 864e5);
                                        if (last) { const n = daysSince(last); return n >= 7 && { k: "SUMIDO", t: "Sem treinar há " + n + " dias", days: n }; }
                                        if (s.startDate && daysSince(s.startDate) < 7) return false;
                                        return { k: "SUMIDO", t: "Ainda não registrou treino", days: 999 };
                                    })(),
                                    reassessDue(s) && { k: "REAV", t: "Reavaliação vencida há " + Math.max(1, Math.floor((Date.now() - nextReassess(s)) / 864e5)) + (Math.floor((Date.now() - nextReassess(s)) / 864e5) > 1 ? " dias" : " dia") },
                                    newAnam && { k: "ANAMNESE", t: "Respondeu a anamnese, vale revisar" },
                                    (() => { const rl = s.reassessments || []; const lr = rl[rl.length - 1]; return lr && Date.now() - new Date(lr.date).getTime() < 7 * 864e5 && { k: "REAVALIA\u00C7\u00C3O", t: "Mandou peso e medidas novas" }; })(),
                                ].filter(Boolean);
                                const alert = reasons[0] ? { ...reasons[0], more: reasons.length - 1 } : null;
                                return { s, st, planned, sub, done: r && r.done, wait: r && !r.done, alert, order: r ? (r.done ? 1 : 0) : 2 };
                            });
                            const open = (s) => { setActive(s.id); setProfView("aluno"); setFichaTab("resumo"); setRendEx(null); setExpanded(null); setFichaOpen(false); setHistOpen(false); };
                            const alerts = rows.filter((r) => r.alert);
                            const list = rows.filter((r) => r.s.name.toLowerCase().includes(q)).sort((a, b) => a.order - b.order || a.s.name.localeCompare(b.s.name));
                            // design v3 (fase 4a): AlunosV3 — na pista, precisa de atenção com ação na linha, treinam hoje, outros e Ao vivo
                            return React.createElement(React.Fragment, null,
                                React.createElement(AlunosV3, { billing: (() => { const b = billSummary(withClaims(students, messages)); return b.late ? { line: b.urgent, onOpen: () => { setProfTab("mensalidades"); window.scrollTo(0, 0); } } : null; })(), onIgnore: demo ? undefined : (sid, k) => setData((p) => { const next = { ...p, attnIgnored: { ...(p.attnIgnored || {}), [sid]: { k, until: Date.now() + 7 * 864e5 } } }; syncGlobalToCloud(next); return next; }), rows, data, now: liveNow, search: studentSearch, onSearch: setStudentSearch, onAdd: () => setAddStudentOpen(true), onOpen: (s) => { setLiveStudentId(null); open(s); },
                                    onAttn: (r) => { if (r.alert.k === "RECADO" || r.alert.k === "SUMIDO") { setInboxFocus(r.s.id); setProfTab("recados"); markThreadRead(r.s.id); } else open(r.s); },
                                    onReav: (sid, act) => { const st = students.find((x) => x.id === sid); if (!st) return; const patch = act === "done" ? { reassessDoneAt: new Date().toISOString(), reassessSnoozeUntil: undefined } : { reassessSnoozeUntil: new Date(Date.now() + 7 * 864e5).toISOString() }; const nx = nextReassess({ ...st, ...patch }); const lbl = "Próxima em " + new Date(nx).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(/\./g, ""); withUndo(lbl, [sid], false, () => updateStudent(sid, patch)); },
                                    onBatch: runBatch, templates,
                                    liveId: liveStudentId, onLive: (id) => { setLiveStudentId(id); window.scrollTo(0, 0); },
                                    onMessage: (s) => { setLiveStudentId(null); setInboxFocus(s.id); setProfTab("recados"); markThreadRead(s.id); } }),
                                addStudentOpen && React.createElement("div", { className: "cc-fade-in", style: { position: "fixed", inset: 0, zIndex: 110, background: "rgba(5,6,10,.8)" }, onClick: () => setAddStudentOpen(false) },
                                    React.createElement("div", { onClick: (e) => e.stopPropagation(), className: "cc-sheet-in", style: { position: "absolute", left: 10, right: 10, bottom: "calc(16px + env(safe-area-inset-bottom))", maxWidth: 480, margin: "0 auto", borderRadius: 24, background: C.panel, boxShadow: `inset 0 0 0 1px ${C.line}`, padding: "20px 18px 18px" } },
                                        React.createElement("span", { style: { fontFamily: F.display, fontWeight: 700, fontSize: 11, letterSpacing: "0.2em", color: C.muted } }, "NOVO ALUNO"),
                                        React.createElement("input", { autoFocus: true, value: nStudent, onChange: (e) => setNStudent(e.target.value), onKeyDown: (e) => e.key === "Enter" && nStudent.trim() && (addStudent(), setAddStudentOpen(false)), placeholder: "Nome do aluno", style: { display: "block", width: "100%", boxSizing: "border-box", marginTop: 12, fontFamily: F.body, fontSize: 15, color: C.text, background: C.ink, border: "none", borderRadius: 10, padding: "13px 14px", outline: "none" } }),
                                        React.createElement("button", { className: "cc-tap", disabled: !nStudent.trim(), onClick: () => { addStudent(); setAddStudentOpen(false); }, style: { minHeight: 44, width: "100%", marginTop: 12, fontFamily: F.display, fontWeight: 800, fontSize: 15, color: C.ink, background: nStudent.trim() ? PILL_ON : C.line, border: "none", borderRadius: 16, padding: "14px 0", cursor: nStudent.trim() ? "pointer" : "default" } }, "Adicionar"))));
                        }
                        if (!profStudent) return null;
                        const ps = profStudent;
                        // 11a — carteirinha do aluno abre a ficha (foto da anamnese + dados), alerta de saúde logo abaixo
                        const psAge = ps.assessment && ps.assessment.idade;
                        const header = React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 14 } },
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                                React.createElement("button", { className: "cc-tap", onClick: () => { setProfView("home"); setRendEx(null); setExpanded(null); }, style: { minHeight: 44, padding: "0 10px 0 0", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 15, color: C.text3, background: "none", border: "none", cursor: "pointer" } }, "\u2039 Alunos")),
                            React.createElement("div", { style: { position: "relative", display: "flex", gap: 16, alignItems: "center", padding: "2px 0" } },
                                React.createElement("div", { style: { width: 68, height: 68, borderRadius: "50%", flexShrink: 0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: C.raised, boxShadow: ps.photo ? "none" : `inset 0 0 0 1.5px ${C.line2}` } },
                                    ps.photo ? React.createElement("img", { src: ps.photo, alt: "", style: { width: "100%", height: "100%", objectFit: "cover" } }) : React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 26, color: C.silver } }, (ps.name || "?").trim().charAt(0).toUpperCase())),
                                React.createElement("div", { style: { position: "relative", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 } },
                                    React.createElement("span", { style: { fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 34, lineHeight: 1, textTransform: "uppercase", color: C.text, overflowWrap: "anywhere" } }, ps.name),
                                    React.createElement("span", { style: { fontFamily: F.body, fontStretch: "87.5%", fontSize: 15, color: C.muted } }, [psAge && psAge + " anos", ps.goal, ps.freqWeekly].filter(Boolean).join(", ")),
                                    React.createElement("span", { style: { fontFamily: F.body, fontStretch: "87.5%", fontSize: 15, color: C.muted } }, "C\u00F3digo " + ps.code + (ps.startDate ? ", desde " + fmtDate(ps.startDate) : "")))),
                            // arrumação (16/nov): as três ações da ficha à vista — puxar conversa, editar a ficha, ver os dados
                            React.createElement("div", { style: { display: "flex", gap: 8 } },
                                React.createElement("button", { className: "cc-tap", onClick: () => { setInboxFocus(ps.id); setProfTab("recados"); markThreadRead(ps.id); window.scrollTo(0, 0); }, style: { flex: 1, minHeight: 44, borderRadius: 10, border: "none", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, cursor: "pointer", background: "transparent", color: C.text, boxShadow: `inset 0 0 0 1px ${C.line2}` } }, "Recado"),
                                React.createElement("button", { className: "cc-tap", onClick: () => { setDay((wk0 => (wk0[todayKey] || []).length ? todayKey : (DAYS.find((d) => (wk0[d.key] || []).length) || { key: todayKey }).key)((vd.workouts && vd.workouts[ps.id]) || {})); setExpanded(null); setProfViewMode("edit"); setFichaTab("treino"); window.scrollTo(0, 0); }, style: { flex: 1, minHeight: 44, borderRadius: 10, border: "none", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, cursor: "pointer", background: C.text, color: C.ink } }, "Editar ficha"),
                                React.createElement("button", { className: "cc-tap", onClick: () => { setFichaTab("ficha"); window.scrollTo(0, 0); }, style: { flex: 1, minHeight: 44, borderRadius: 10, border: "none", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, cursor: "pointer", background: "transparent", color: C.text, boxShadow: `inset 0 0 0 1px ${C.line2}` } }, "Dados")),
                            ps.clinicalAlert && React.createElement("button", { className: "cc-tap", onClick: () => setFichaTab("ficha"), style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", minHeight: 44, borderRadius: 10, border: "none", background: "transparent", boxShadow: "inset 0 0 0 1px rgba(232,121,75,.4)", textAlign: "left", cursor: "pointer" } },
                                React.createElement("span", { style: { fontFamily: F.display, fontWeight: 800, fontStretch: "75%", fontSize: 13, letterSpacing: "0.06em", color: C.warn, flexShrink: 0 } }, "SA\u00DADE"),
                                React.createElement("span", { style: { flex: 1, minWidth: 0, fontFamily: F.body, fontStretch: "87.5%", fontSize: 15, color: "#C9D0DC", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, ps.clinicalAlert.split("\n")[0].replace(/^Triagem \(relatado pelo aluno\): /, "")),
                                React.createElement("span", { style: { color: "#7D8698" } }, "\u203A")));
                        const statB = (v, l) => React.createElement("span", null, React.createElement("b", { style: { fontFamily: F.display, fontWeight: 800, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: 15, color: C.text } }, v), " " + l);
                        const chips = [lastEffortFor(profId) === "destruidor" && "Fadiga, \u00FAltimo treino Destruidor", !ps.ackAt && "Termo pendente"].filter(Boolean);
                        // design v3 (4b): a ficha é uma página única (FichaV3); as telas completas (Editar, Rendimento,
                        // Volume, Dados) ganham só um "‹ Resumo" em vez da fileira de abas
                        const TAB_TITLE = { treino: "Editar ficha", rend: "Rendimento", volume: "Volume feito", ficha: "Dados do aluno" };
                        const tabs = fichaTab === "resumo" ? null : React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 14 } },
                            React.createElement("button", { className: "cc-tap", onClick: () => { setFichaTab("resumo"); setRendEx(null); setProfViewMode("edit"); window.scrollTo(0, 0); }, style: { minHeight: 44, padding: 0, border: "none", background: "none", color: C.text3, fontFamily: F.body, fontSize: 15, cursor: "pointer" } }, "‹ Resumo"),
                            React.createElement("span", { style: { fontFamily: F.display, fontSize: 11, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.14em", textTransform: "uppercase", color: C.text4 } }, (TAB_TITLE[fichaTab] || "") + ", " + String(ps.name || "").split(" ")[0]));
                        let body = null;
                        const wkP = (vd.workouts && vd.workouts[profId]) || emptyWeek();
                        const rawP = (data.workouts && data.workouts[profId]) || emptyWeek(); const allEx = []; DAYS.forEach((d) => { const v = wkP[d.key] || [], ids = new Set(v.map((e) => e.id)); v.forEach((e) => allEx.push({ ...e, _day: d.key })); if (ps.per) (rawP[d.key] || []).forEach((e) => { if (!ids.has(e.id) && (e.history || []).length) allEx.push({ ...e, _day: d.key }); }); });
                        if (fichaTab === "resumo") {
                            body = React.createElement(FichaV3, {
                                student: ps, week: wkP, dayNames: (vd.dayNames && vd.dayNames[profId]) || {}, sessions: profSessions, todayKey, cardio: (vd.cardio && vd.cardio[profId]) || {},
                                rend: rendSummary({ exercises: allEx, checkins: (data.checkins && data.checkins[profId]) || [], startDate: ps.startDate, week: wkP, cardio: vd.cardio && vd.cardio[profId] }),
                                onAula: (k) => { setDay(typeof k === "string" && k ? k : todayKey); setExpanded(null); setProfViewMode("aula"); setFichaTab("treino"); window.scrollTo(0, 0); },
                                onEdit: (k) => { setDay(k); setExpanded(null); setProfViewMode("edit"); setFichaTab("treino"); window.scrollTo(0, 0); },
                                onOpenRend: () => { setRendEx(null); setFichaTab("rend"); window.scrollTo(0, 0); },
                                onOpenVol: () => { setFichaTab("volume"); window.scrollTo(0, 0); },
                                onLive: () => { setLiveStudentId(ps.id); setProfView("home"); setRendEx(null); setExpanded(null); window.scrollTo(0, 0); },
                                blocks: [(() => {
                                    const bi = billInfo(withClaims([ps], messages)[0]);
                                    return { kicker: "Mensalidade, " + memberKind(ps).toLowerCase(), line: bi.line, alert: bi.g === "atrasado", sub: bi.sub, onOpen: () => setBillSheet({ id: ps.id, start: "edit" }) };
                                })(), (() => {
                                    const ri = reassessInfo(ps);
                                    return { kicker: "Reavaliação", line: ri.line, alert: ri.due, sub: ri.last ? "Última em " + new Date(ri.last.date).toLocaleDateString("pt-BR") + (ri.last.peso ? ", " + String(ri.last.peso).replace(".", ",") + " kg" : "") : ps.assessmentAt ? "Só a anamnese, de " + new Date(ps.assessmentAt).toLocaleDateString("pt-BR") : "Nenhuma ainda", onOpen: () => setProfReavOpen(true) };
                                })(), (() => {
                                    const ctx = buildGoalCtx(data, profId, todayISO()), evs = (ps.goals || []).map((g) => evalGoal(g, ctx));
                                    const open = evs.filter((e) => !e.done || e.monthly).sort((a, b) => b.pct - a.pct)[0], doneN = evs.filter((e) => e.done && !e.monthly).length;
                                    return { kicker: "Metas, " + (evs.length ? evs.length + (doneN ? ", " + doneN + (doneN === 1 ? " batida" : " batidas") : "") : "nenhuma"), line: open ? open.title + ", " + Math.round(open.pct * 100) + "%" : evs.length ? "Todas batidas" : "Sugerir uma meta", sub: open ? open.missing : null, onOpen: () => setProfGoalsOpen(true) };
                                })(), (() => {
                                    const days = []; for (let i = 0; i < 7; i++) { const d = addDaysW(todayISO(), -i); const f = feelOf(data, profId, d); if (feelDone(f)) days.push({ d, f }); }
                                    if (!days.length) return null;
                                    const last = days[0], WDs = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
                                    const when = last.d === todayISO() ? "hoje" : WDs[new Date(last.d + "T12:00:00").getDay()] + " " + Number(last.d.slice(8)) + "/" + Number(last.d.slice(5, 7));
                                    const pain = days.filter((x) => x.f.dor === 2).length;
                                    return { kicker: "Check-in, " + days.length + " de 7 dias", line: when + ": " + feelText(last.f), alert: last.f.dor === 2, sub: pain ? "dor forte em " + pain + (pain === 1 ? " dia" : " dias") + " na semana" : null };
                                })()],
                                kcalLine: (() => { const k = kcalSummary(diary, bodyOf(ps), todayISO()); if (!k) return null; const n = (v) => Math.round(v).toLocaleString("pt-BR"); const parts = [k.week ? "~" + n(k.week) + " kcal em treinos nesta semana" : null, k.rest ? "~" + n(k.rest) + " kcal/dia em repouso" : null].filter(Boolean); return parts.length ? parts.join(", ") + " (estimativa)" : null; })(),
                                cardioBlock: (() => { const cl = cardioList(data, profId); if (!cl.length) return null; const m = cardioTotals(cl, todayISO()).month; const last = cl[0]; const WDs = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]; const when = last.date === todayISO() ? "hoje" : WDs[new Date(last.date + "T12:00:00").getDay()] + " " + Number(last.date.slice(8)) + "/" + Number(last.date.slice(5, 7)); return { kicker: "Cardio, " + (m.count ? m.count + (m.count === 1 ? " atividade" : " atividades") + " no mês" : cl.length + " no histórico"), line: "Última: " + String(last.activity || "cardio").toLowerCase() + (amountTxt(last) ? " " + amountTxt(last) : "") + ", " + when, onOpen: () => setProfCardioOpen(true) }; })(),
                            });
                        }
                        else if (fichaTab === "rend") {
                            // design v3 (4c, 18a/18b): RendimentoV3 — lista por dia de treino e gráfico do exercício (rendEx)
                            body = React.createElement(RendimentoV3, { allEx, week: ps.per ? Object.fromEntries(DAYS.map((d) => [d.key, allEx.filter((e) => e._day === d.key)])) : wkP, dayNames: (vd.dayNames && vd.dayNames[profId]) || {}, sessions: profSessions,
                                rend: rendSummary({ exercises: allEx, checkins: (data.checkins && data.checkins[profId]) || [], startDate: ps.startDate, week: wkP, cardio: vd.cardio && vd.cardio[profId] }),
                                exId: rendEx, onOpenEx: (id) => { setRendEx(id); window.scrollTo(0, 0); },
                                onEditDay: (k) => { setRendEx(null); setDay(k); setExpanded(null); setProfViewMode("edit"); setFichaTab("treino"); window.scrollTo(0, 0); },
                                onRemoveSession: removeSession, onSaveNote: (ex, val) => setData((p) => { const w = { ...p.workouts[profId] }; w[ex._day] = (w[ex._day] || []).map((e) => (e.id === ex.id ? { ...e, profNote: val } : e)); const next = { ...p, workouts: { ...p.workouts, [profId]: w } }; syncStudentToCloud(next, profId); return next; }),
                            });
                        }
                        else if (fichaTab === "volume") {
                            const allVol = allWeekExercises(wkP), unmatched = buildWeeklyVolumeReport(allVol, 0).unmatched;
                            body = React.createElement("div", { className: "cc-view", style: { marginTop: 16 } },
                                React.createElement("div", { style: { ...tiny, marginBottom: 12 } }, "VOLUME POR MÚSCULO"),
                                React.createElement(VolumeDashboard, { allEx: allVol, onOpenBulkLink: () => setBulkLinkOpen(true) }),
                                bulkLinkOpen && React.createElement(BulkLinkSheet, {
                                    items: unmatched,
                                    onClose: () => setBulkLinkOpen(false),
                                    onConfirm: (links) => { applyBulkCatalogLinks(profId, links); setBulkLinkOpen(false); },
                                    onExclude: (item) => patchExerciseInDay(profId, item.day, item.id, { excludeFromVolume: true }),
                                }));
                        }
                        else if (fichaTab === "ficha") {
                            body = React.createElement("div", { className: "cc-view", style: { marginTop: 6 } },
                                React.createElement(DadosV3, { student: ps, archives, onArchive: archivePhaseU, onRestoreArchive: restoreArchiveU, onDeleteArchive: deleteArchiveU, onSave: (patch) => updateStudent(profId, patch), onPrint: () => printStudent({ student: ps, week: (vd.workouts && vd.workouts[profId]) || emptyWeek(), dayNames: (vd.dayNames && vd.dayNames[profId]) || {}, includePrivate: true }), onDelete: () => { removeStudent(profId); setProfView("home"); } }),
                                React.createElement("button", { onClick: async () => { if (await ccConfirm(`Isso apaga a ficha, o hist\u00F3rico e o c\u00F3digo de acesso da nuvem. S\u00F3 d\u00E1 pra recuperar com um backup exportado antes.`, { title: `Remover ${ps.name}?`, ok: "Remover", danger: true })) { removeStudent(profId); setProfView("home"); } }, style: { minHeight: 44, marginTop: 32, fontFamily: F.body, fontSize: 13, color: C.warn, background: "none", border: `1px solid ${C.warn}55`, borderRadius: 10, padding: "10px 14px", cursor: "pointer" } }, "Remover aluno"));
                        }
                        return React.createElement("section", { style: { marginBottom: fichaTab === "treino" ? 14 : 26 } },
                            fichaTab === "resumo" && header,
                            fichaTab === "resumo" && React.createElement("div", { style: { display: "flex", gap: 18, marginTop: 12, fontFamily: F.body, fontSize: 13, color: C.muted } }, statB(streak, "seguidos"), statB(freqWeek, "semana"), statB(freqTotal, "total")),
                            fichaTab === "resumo" && chips.length > 0 && React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 } }, chips.map((c) => React.createElement("span", { key: c, style: { fontFamily: F.body, fontSize: 11, color: C.warn, background: "transparent", boxShadow: "inset 0 0 0 1px rgba(232,121,75,.4)", borderRadius: 10, padding: "5px 10px" } }, c))),
                            fichaTab === "resumo" && lastProfSession && lastProfSession.feedback && React.createElement("div", { style: { marginTop: 12, padding: "10px 12px", borderRadius: 10, background: C.panel, fontFamily: F.body, fontSize: 13, lineHeight: 1.45, color: "#C9D0DC" } }, "\u201C" + lastProfSession.feedback + "\u201D ", React.createElement("span", { style: { color: "#7D8698" } }, ", " + fmtDate(lastProfSession.date))),
                            tabs,
                            body);
                    })(),
                    (profView === "home" && students.length > 0) || (profView === "aluno" && fichaTab !== "treino") ? null : students.length === 0 && loadingRoster ? React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, [0, 1, 2, 3, 4].map((i) => React.createElement(SkeletonCard, { key: i }))) : students.length === 0 && rosterError ? React.createElement(PremiumEmptyState, { kind: "error", onRetry: () => fetchAllStudentsAfterAuth() }) : students.length === 0 ? React.createElement(PremiumEmptyState, { title: "Nenhum aluno ainda", sub: "Quem você cadastrar aparece aqui, com o treino da semana e o que precisa de atenção.", action: "Cadastrar aluno", onAction: () => setAddStudentOpen(true) }) : (React.createElement(React.Fragment, null,
                        profStudent && profStudent.obs && obsChip(profStudent.obs),
                        // design v3 (4b, 28a): volume planejado da semana pela ativação, com a mudança desde que a edição abriu
                        profStudent && profViewMode === "aula" && React.createElement("div", { style: { fontFamily: F.mono, fontSize: 11, color: C.muted, marginBottom: 14, lineHeight: 1.5 } },
                            "Registrando presencialmente em nome de ",
                            profStudent.name,
                            " \u2014 os dados v\u00E3o direto pro hist\u00F3rico dele, como se ele mesmo tivesse registrado."),
                        // arrumação (16/nov): abas dos dias + nome do treino + "Trocar treino" (modelo, copiar/trocar dia, cardio, salvar, limpar)
                        profStudent && profViewMode === "edit" && React.createElement(DayToolsV3, { week, day, dayNames: focusNames, per: focusPer, today: hojeISO, phase: phPick || pidOf(data, profId), onPhase: (id) => setPhView({ sid: profId, id }), onPhaseOp: phaseOp, cardio: cardioFocus, templates,
                            doneDays: phPick && phPick !== phaseAt(focusPer, hojeISO).phase.id ? new Set() : new Set(((data.sessions && data.sessions[profId]) || []).filter((x) => isThisWeek(x.date)).map((x) => x.day)),
                            onPick: (k) => { setDay(k); setExpanded(null); setExSheet(null); }, onRename: (v) => updateDayName(profId, day, v),
                            onApplyTemplate: (t) => withUndo(dayFullOf(day) + " virou " + t.name, [profId], false, () => replaceDayWith(t.exercises, t.name)), onCopyFrom: (k) => withUndo(dayFullOf(day) + " virou cópia de " + dayFullOf(k), [profId], false, () => replaceDayWith(week[k] || [], focusNames[k] || "")),
                            onSwapWith: (k) => withUndo(dayFullOf(day) + " e " + dayFullOf(k) + " trocaram", [profId], false, () => swapDayWith(k)), onCardioPlan: (patch) => setCardioPlan(profId, day, patch), onToggleCardio: () => withUndo(dayFullOf(day) + (cardioFocus[day] ? " não é mais cardio" : " virou dia de cardio"), [profId], false, () => toggleCardio(profId, day)), onSaveTemplate: saveDayTemplateNamed, onPrint: () => printStudent({ student: profStudent, week: (vd.workouts && vd.workouts[profId]) || emptyWeek(), dayNames: (vd.dayNames && vd.dayNames[profId]) || {}, includePrivate: true }), onArchive: () => archivePhaseU(), onClear: () => withUndo(dayFullOf(day) + " ficou vazio", [profId], false, () => replaceDayWith([], null)), onSerie: () => setSerieOpen(true) }),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 } },
                            list.length === 0 && !adding && React.createElement(PremiumEmptyState, { icon: "dumbbell", title: `Nenhum treino em ${dayFull} \u2014 a ficha t\u00E1 em branco.`, sub: "Monte um exerc\u00EDcio do zero ou aplique um modelo salvo." }),
                            profViewMode === "aula" ? list.map((ex, i) => React.createElement(ExerciseCard, { key: ex.id, ex: ex, restriction: restrictionFor(ex.name, profStudent, "prof"), role: "aluno", expanded: expanded === ex.id, onToggle: toggleExpanded, onAddLoad: addLoad, onNote: updateExerciseNote, onRemove: noop, onUpdate: updateExercise, onDeleteRecord: noop, onMove: noop, isFirst: true, isLast: true, tint: tier.tint, dayDate: dayDate }))
                                : React.createElement(EditExerciseList, { list, restrictionOf: (name) => restrictionFor(name, profStudent, "prof"), onOpen: (ex) => setOpenExId(ex.id), onSwap: openSwap, onReorder: reorderDay })),
                            openExId && profViewMode === "edit" && (() => { const i = list.findIndex((e) => e.id === openExId || (focusPer && groupIds(weekAll[day], openExId).has(e.id))); const ex = list[i]; if (!ex) return null; return React.createElement(ExercisePageV3, { key: ex.id, ex, idx: i, total: list.length, dayShort: (DAYS.find((d) => d.key === day) || {}).short.toUpperCase(),
                                cycle: ex.wk && focusPer ? (focusPer.cycles || []).find((c) => c.id === ex.wk.cycId) : null, bodyKg: (bodyOf(profStudent) || {}).kg, weekRaw: weekAll, today: hojeISO, onSaveCycle: (c, isNew) => saveCycle(ex, c, isNew), onEndCycle: () => endCycle(ex),
                                onBack: () => setOpenExId(null), onUpdate: (patch) => updateExercise(ex.id, patch), onSwap: () => { setOpenExId(null); openSwap(ex); }, onDuplicate: () => { setOpenExId(null); duplicateExercise(ex); },
                                onRemove: () => { setOpenExId(null); withUndo(ex.name + " saiu da ficha", [focusId], false, () => retireExercise(ex)); }, onDeleteRecord: (h) => deleteRecord(ex.id, h) }); })(),
                        profViewMode === "edit" && (React.createElement(React.Fragment, null,
                            adding ? (React.createElement("div", { style: { ...glassPanel, borderRadius: 24, padding: 20 } },
                                library.length > 0 && (React.createElement("div", { style: { marginBottom: 12 } },
                                    React.createElement("button", { onClick: () => setPickLib((v) => !v), style: { minHeight: 44, fontFamily: F.mono, fontSize: 13, color: C.silver, background: C.panel2, borderRadius: 10, padding: "10px 14px", cursor: "pointer" } }, pickLib ? "Fechar biblioteca" : "Escolher da biblioteca"),
                                    pickLib && (React.createElement("div", { style: { marginTop: 10, background: C.panel2, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.03)", borderRadius: 10, padding: 10 } },
                                        React.createElement("input", { value: libFilter, onChange: (e) => setLibFilter(e.target.value), placeholder: "filtrar\u2026", style: { width: "100%", boxSizing: "border-box", fontFamily: F.body, fontSize: 13, color: C.text, ...glassPanel, borderRadius: 10, padding: "8px 10px", outline: "none", marginBottom: 8 } }),
                                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 5, maxHeight: 200, overflowY: "auto" } }, library.filter((e) => e.name.toLowerCase().includes(libFilter.trim().toLowerCase())).map((e) => (React.createElement("button", { key: e.id, onClick: () => { setForm((fm) => ({ ...fm, name: e.name, url: e.url || "" })); setPickLib(false); setLibFilter(""); }, style: { minHeight: 44, textAlign: "left", fontFamily: F.body, fontSize: 15, color: C.text, background: C.panel, border: "none", borderRadius: 10, padding: "9px 11px", cursor: "pointer" } },
                                            e.name,
                                            e.tag && React.createElement("span", { style: { fontFamily: F.mono, fontSize: 11, letterSpacing: "0.04em", color: C.ink, background: C.silver, borderRadius: 10, padding: "2px 7px", marginLeft: 7 } }, e.tag),
                                            e.url ? React.createElement("span", { style: { fontFamily: F.mono, fontSize: 11, color: C.silver } }, ", v\u00EDdeo") : "")))))))),
                                React.createElement(Field, { label: "Exerc\u00EDcio", type: "text", placeholder: "Ex.: Agachamento livre", value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) }),
                                React.createElement("div", { style: { marginTop: 12 } },
                                    React.createElement(CatalogPicker, { label: "Ligar ao cat\u00E1logo (volume por m\u00FAsculo)", value: form.catalogId, onChange: (v) => setForm({ ...form, catalogId: v }) })),
                                React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 12 } },
                                    React.createElement(Field, { label: "S\u00E9ries", type: "text", inputMode: "numeric", value: form.sets, onChange: (e) => setForm({ ...form, sets: e.target.value }), flex: "1 1 0" }),
                                    React.createElement(Field, { label: "Reps", type: "text", value: form.reps, onChange: (e) => setForm({ ...form, reps: e.target.value }), flex: "1 1 0" }),
                                    React.createElement(Field, { label: "Descanso (s)", type: "text", inputMode: "numeric", placeholder: "\u2014", value: form.rest, onChange: (e) => setForm({ ...form, rest: e.target.value }), flex: "1 1 0" })),
                                React.createElement(Field, { label: "Observa\u00E7\u00E3o (opcional)", type: "text", placeholder: "Dica de execu\u00E7\u00E3o para o aluno", value: form.note, onChange: (e) => setForm({ ...form, note: e.target.value }) }),
                                React.createElement("div", { style: { marginTop: 12 } },
                                    React.createElement(Field, { label: "Link do v\u00EDdeo (opcional)", type: "text", placeholder: "cole o link", value: form.url, onChange: (e) => setForm({ ...form, url: e.target.value }) })),
                                React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 14 } },
                                    React.createElement("button", { onClick: addExercise, style: { minHeight: 44, flex: 1, fontFamily: F.mono, fontSize: 13, letterSpacing: "0.04em", color: C.ink, background: C.silver, border: "none", borderRadius: 10, padding: "12px", cursor: "pointer" } }, "Adicionar exerc\u00EDcio"),
                                    React.createElement("button", { onClick: () => { setAdding(false); setPickLib(false); }, style: { minHeight: 44, fontFamily: F.mono, fontSize: 13, color: C.muted, background: C.panel2, borderRadius: 10, padding: "12px 16px", cursor: "pointer" } }, "Cancelar")))) : React.createElement(AddButton, { onClick: () => setExSheet({ mode: "add" }), label: `+ Adicionar exercício em ${DAYS.find((d) => d.key === day).short}` }),
                            React.createElement(VolumeFold, { week: (vd.workouts && vd.workouts[profId]) || emptyWeek(), baseline: editBaselineRef.current }),
                            creating && profStudent && React.createElement(CreateExercise, { initialName: creating.name, dayLabel: dayFull, onCancel: () => setCreating(null), onAdd: (o) => { addExerciseFrom(o); setCreating(null); } }),
                            exSheet && profStudent && React.createElement(ExerciseSheet, { key: exSheet.mode + (exSheet.ex ? exSheet.ex.id : ""), mode: exSheet.mode, swapEx: exSheet.ex, dayList: list, week, library, dayLabel: dayFull,
                                onAdd: addExerciseFrom, onSwap: (entry) => withUndo(exSheet.ex.name + " trocado por " + entry.nome, [focusId], false, () => swapExercise(exSheet.ex, entry)), onRemove: () => withUndo(exSheet.ex.name + " saiu da ficha", [focusId], false, () => retireExercise(exSheet.ex)),
                                onManual: (q) => { setCreating({ name: q || "" }); setExSheet(null); }, onClose: () => setExSheet(null) }))),
                        profViewMode === "aula" && profStudent && (React.createElement(React.Fragment, null,
                            todayKey === "dom" && freqWeek > 0 && (React.createElement("button", { onClick: buildWeeklySummary, style: { minHeight: 44, width: "100%", fontFamily: F.mono, fontWeight: 700, fontSize: 15, letterSpacing: "0.04em", color: C.amber, background: C.panel2, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)", border: "none", borderRadius: 16, padding: "16px", cursor: "pointer", marginBottom: 14 } }, "Gerar resumo da semana")),
                            React.createElement(CardioSection, { entries: dayCardioEntries, form: cardioForm, onChange: setCardioForm, onAdd: addCardio }),
                            list.length === 0 && React.createElement(RecoverySection, { state: dayRecovery, onToggle: toggleRecovery }),
                            React.createElement("button", { className: "cc-tap", onClick: () => { flushAllPendingSaves(); if (!hasLoggedSomething || dayDone)
                                    return; haptic("confirm"); if (isRestDay)
                                    finalizeWorkout("descanso");
                                else
                                    setPseModal(true); }, disabled: !hasLoggedSomething || dayDone, style: { minHeight: 44, width: "100%", fontFamily: F.mono, fontWeight: 700, fontSize: 15, letterSpacing: "0.04em", color: hasLoggedSomething && !dayDone ? C.ink : C.muted, background: hasLoggedSomething && !dayDone ? C.text : C.panel2, boxShadow: hasLoggedSomething && !dayDone ? "inset 0 0 0 1px rgba(255,255,255,0.06)" : "none", border: "none", borderRadius: 16, padding: "17px", cursor: hasLoggedSomething && !dayDone ? "pointer" : "default", marginBottom: 6, transition: `transform .18s ${EASE.spring}` } }, dayDone ? (isRestDay ? "✓ Recuperação registrada" : "✓ Treino finalizado") : (isRestDay ? "✓ Salvar recuperação" : "Finalizar treino")),
                            !hasLoggedSomething && !dayDone && React.createElement("div", { style: { textAlign: "center", fontFamily: F.body, fontSize: 13, color: C.muted, marginBottom: 14 } }, "Registre ao menos 1 s\u00E9rie ou o cardio pra finalizar."),
                            React.createElement(StudentMessages, { docked: false, messages: messages.filter((m) => m.studentId === profId), onSend: (text) => sendMessage(text, profId) }))))))),
                (profTab === "modelos" || profTab === "biblioteca") && React.createElement(BibliotecaV3, { templates, library, students, workouts: vd.workouts, dayNames: vd.dayNames, defaultStudent: profId || undefined,
                    onApplyTemplate: (t, sid, dk) => { const st = students.find((x) => x.id === sid); withUndo(t.name + " entrou na ficha de " + (st ? st.name.split(" ")[0] : "aluno"), [sid], false, () => applyTemplate(t, dk, sid)); },
                    onAddTemplate: addTemplate, onUpdateTemplate: updateTemplate, suggestions: tplSuggestions, onSeeSuggestion: seeSuggestion, onRemoveTemplate: (id) => { const t = templates.find((x) => x.id === id); withUndo((t ? t.name : "Modelo") + " foi apagado", [], true, () => deleteTemplate(id)); }, onAddLib: addLibrary, onLinkCatalog: linkCatalogByName, onUpdateLib: updateLibrary, onRemoveLib: (id) => { const it = library.find((x) => x.id === id); withUndo((it ? it.name : "Exercício") + " saiu da biblioteca", [], true, () => removeLibrary(id)); } }),
                profTab === "recados" && (React.createElement(React.Fragment, null,
                    // design v3: o título (não lidos + RECADOS) agora vem do próprio ProfInbox
                    React.createElement("div", { style: { marginBottom: 26 } },
                        notifButton,
                        React.createElement(ProfInbox, { key: (inboxFocus || "inbox") + (inboxDraft ? inboxDraft.at : ""), initialOpen: inboxFocus, draft: inboxDraft && inboxDraft.id === inboxFocus ? inboxDraft.text : undefined, messages, students, onReply: replyMessage, onOpen: markThreadRead, quickReplies: repliesOf(data), onPin: (sid, text) => updateStudent(sid, { pinnedNote: text ? { text, at: new Date().toISOString() } : undefined }),
                            onOpenFicha: (sid) => { setActive(sid); setProfTab("alunos"); setProfView("aluno"); setFichaTab("resumo"); setRendEx(null); setExpanded(null); window.scrollTo(0, 0); } })))),
                profTab === "mensalidades" && React.createElement(MensalidadesV3, { students: withClaims(students, messages), demo,
                    onNotPaid: (id) => { const st = students.find((x) => x.id === id); if (!st) return; updateStudent(id, { billing: { ...st.billing, claimNo: Date.now(), at: Date.now() } }); setInboxDraft({ id, text: "Oi " + String(st.name || "").trim().split(/\s+/)[0] + ", tudo bem? Olhei aqui e o pagamento ainda não caiu. Consegue conferir pra mim?", at: Date.now() }); setInboxFocus(id); setProfTab("recados"); markThreadRead(id); window.scrollTo(0, 0); },
                    onBack: () => setProfTab("painel"), onOpen: (id) => setBillSheet({ id, start: "edit" }), onPay: (id) => setBillSheet({ id, start: "pay" }),
                    onRemind: (id) => { const st = students.find((x) => x.id === id); if (!st) return; setInboxDraft({ id, text: remindText(st), at: Date.now() }); setInboxFocus(id); setProfTab("recados"); markThreadRead(id); window.scrollTo(0, 0); } }),
                profTab === "avisos" && React.createElement(AvisosV3, { kind: "prof", auth: null, backLabel: "Mais", onBack: () => setProfTab("painel") }),
                profTab === "respostas" && React.createElement(QuickRepliesV3, { replies: repliesOf(data), onBack: () => setProfTab("painel"), onChange: (q) => setData((p) => { const next = { ...p, quickReplies: q }; syncGlobalToCloud(next); return next; }) }),
                profTab === "painel" && (React.createElement(React.Fragment, null,
                    // design v4: Mais reorganizado — Respostas rápidas, demonstração, selo, backup e Sair da conta
                    React.createElement(MaisV3, { onBilling: () => { setProfTab("mensalidades"); window.scrollTo(0, 0); }, billingLine: billSummary(withClaims(students, messages)).urgent || "Quem paga, cortesias e datas combinadas", repliesCount: repliesOf(data).serie.length + repliesOf(data).geral.length, demo, advOpen,
                        onAvisos: () => setProfTab("avisos"), onReplies: () => setProfTab("respostas"), onDemo: enterDemo, onSelo: () => setLogoCard(true), onBackup: () => setAdvOpen((v) => !v), onLogout: lockProf,
                        profPhoto: data.profPhoto, onProfPhoto: demo ? undefined : (ph) => setData((p) => { const next = { ...p, profPhoto: ph }; syncGlobalToCloud(next); return next; }) },
                    React.createElement(React.Fragment, null,
                    React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } },
                        React.createElement("button", { onClick: exportData, style: { minHeight: 48, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, color: C.ink, background: C.text, border: "none", borderRadius: 10, padding: "0 16px", cursor: "pointer" } }, "Exportar dados"),
                        React.createElement("label", { style: { minHeight: 48, display: "inline-flex", alignItems: "center", boxSizing: "border-box", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, color: C.text, background: "transparent", boxShadow: `inset 0 0 0 1px ${C.line2}`, borderRadius: 10, padding: "0 16px", cursor: "pointer" } },
                            "Importar",
                            React.createElement("input", { type: "file", accept: "application/json", onChange: (e) => { importData(e.target.files[0]); e.target.value = ""; }, style: { display: "none" } }))),
                    React.createElement("div", { style: { fontFamily: F.body, fontStretch: "87.5%", fontSize: 14, color: C.muted, marginTop: 10, lineHeight: 1.45 } }, "Exporta tudo num arquivo .json. Importar substitui os dados atuais pelos do arquivo."),
                    React.createElement("label", { style: { minHeight: 48, display: "inline-flex", alignItems: "center", boxSizing: "border-box", marginTop: 14, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 14, color: C.silver, background: "none", boxShadow: `inset 0 0 0 1px ${C.line2}`, borderRadius: 10, padding: "0 14px", cursor: "pointer" } },
                        "Restaurar 1 aluno de um backup antigo",
                        React.createElement("input", { type: "file", accept: "application/json", onChange: (e) => { pickRestoreFile(e.target.files[0]); e.target.value = ""; }, style: { display: "none" } })),
                    React.createElement("div", { style: { fontFamily: F.body, fontStretch: "87.5%", fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 1.45 } }, "Pra recuperar um aluno removido sem mexer nos outros. Não substitui nada."),
                    restorePicker && React.createElement("div", { style: { marginTop: 10, ...glassPanel, borderRadius: 16, padding: 14 } },
                        React.createElement("div", { style: { fontFamily: F.mono, fontSize: 11, letterSpacing: "0.06em", color: C.muted, marginBottom: 8 } }, "Quem restaurar deste backup?"),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, restorePicker.candidates.map((s) => React.createElement("button", { key: s.id, onClick: () => restoreStudentFromBackup(s.id), style: { minHeight: 44, textAlign: "left", fontFamily: F.body, fontSize: 13, color: C.text, background: C.panel2, border: "none", borderRadius: 10, padding: "10px 12px", cursor: "pointer" } }, s.name))),
                        React.createElement("button", { onClick: () => setRestorePicker(null), style: { minHeight: 44, marginTop: 10, fontFamily: F.mono, fontSize: 11, color: C.muted, background: "none", border: "none", cursor: "pointer", padding: 0 } }, "Cancelar")))))))),
            role === "aluno" && !alunoStudent && (() => {
                const boxes = [0, 1, 2, 3].map((i) => React.createElement("span", { key: i, style: { width: 60, height: "clamp(54px, 9.5vh, 72px)", borderRadius: 16, background: codeInput[i] && !codeErr ? C.text : "transparent", transition: "background .15s ease", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: 38, color: codeInput[i] && !codeErr ? C.ink : C.text, boxShadow: codeErr ? "inset 0 0 0 1.5px " + C.warn : codeInput[i] ? "none" : i === codeInput.length ? "inset 0 0 0 1.5px " + C.silver : "inset 0 0 0 1px #2A2E37" } }, codeInput[i] || ""));
                const press = (k) => { if (loginBusy) return; haptic("tick"); setCodeErr(false); if (k === "\u232B") setCodeInput((c) => c.slice(0, -1)); else setCodeInput((c) => (c.length >= 4 ? c : c + k)); };
                const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "\u232B"].map((k, i) => React.createElement("button", { key: i, className: "cc-tap", onClick: () => k && press(k), style: { visibility: k ? "visible" : "hidden", height: "clamp(46px, 7.4vh, 58px)", borderRadius: 16, border: "none", cursor: "pointer", background: "transparent", boxShadow: k === "\u232B" ? "none" : "inset 0 0 0 1px #1E222A", color: k === "\u232B" ? C.muted : C.text, fontFamily: F.display, fontWeight: 700, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: k === "\u232B" ? 20 : 26 } }, k));
                return React.createElement("div", { className: "cc-full-h", style: { display: "flex", flexDirection: "column", alignItems: "center", maxWidth: 400, margin: "-44px auto 0", padding: "calc(40px + env(safe-area-inset-top)) 0 calc(20px + env(safe-area-inset-bottom))", boxSizing: "border-box" } },
                    React.createElement("div", { "aria-hidden": "true", style: { position: "fixed", inset: 0, background: "radial-gradient(60% 34% at 50% 22%, rgba(198,210,228,.12), transparent 70%)", pointerEvents: "none" } }),
                    React.createElement("div", { style: { position: "relative", display: "flex", alignItems: "center", gap: 14, marginTop: "clamp(16px, 9vh, 96px)" } },
                        React.createElement("img", { src: SIL_URL, alt: "", width: 84, height: 84, style: { width: 84, height: 84 } }),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 38, letterSpacing: "-0.01em" } }, React.createElement("span", { style: { lineHeight: "35px" } }, "CANCIO"), React.createElement("span", { style: { lineHeight: "35px", color: C.silver } }, "CLUB"))),
                    React.createElement("div", { style: { fontFamily: F.body, fontSize: 13, color: codeErr ? C.warn : C.muted, marginTop: "auto", paddingTop: "clamp(12px, 3.5vh, 28px)", textAlign: "center" } }, loginBusy ? "Buscando sua ficha\u2026" : codeErr ? "C\u00F3digo n\u00E3o encontrado. Confira com seu professor." : "Digite o c\u00F3digo que o professor te passou"),
                    React.createElement("div", { style: { display: "flex", gap: 10, marginTop: 12 } }, boxes),
                    React.createElement(ForgotCode, null), // design v4 (46a): Esqueci o código
                    React.createElement("div", { style: { width: "100%", display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginTop: "clamp(10px, 3vh, 28px)", padding: "0 24px", boxSizing: "border-box" } }, keys),
                    React.createElement("button", { className: "cc-tap", onClick: () => switchRole("prof"), style: { minHeight: 44, marginTop: 10, fontFamily: F.body, fontWeight: 500, fontSize: 13, color: C.muted, background: "none", border: "none", padding: 10, cursor: "pointer" } }, "Sou professor", React.createElement(Caret, null)));
            })(),
            // esqueleto do que está prestes a aparecer (resumo + treino), em vez de deixar a tela
            // parada enquanto a Edge Function busca o aluno pelo código
            // ===== aluno, design v3 (fase 2): abas Hoje / Treino / Recados / Perfil (TabBarV3) =====
            role === "aluno" && alunoStudent && (React.createElement(React.Fragment, null,
                // troca de aba com um esmaecer curto (só opacidade: transform quebraria as barras fixas)
                React.createElement("div", { key: "aba-" + (alunoTab === "diario" ? "diario" : alunoTab) },
                alunoTab === "hoje" && React.createElement(HojeV3, {
                    student: alunoStudent, greetWord, weekLine: weeklyLine, phaseLine: (() => { const a = phaseAt(focusPer, todayISO()); return a ? a.phase.name + ", semana " + a.week + " de " + a.weeks + "." : null; })(), streak, todayKey, dayKey: hojeKey, dayDate: todayISO(),
                    feel: feelOf(data, alunoId, todayISO()), onFeel: setFeel, weekly: weeklyAluno,
                    onTellProf: () => { setAlunoTab("recados"); window.scrollTo(0, 0); },
                    onOpenBadges: () => { setProfileStart({ view: "selos" }); setProfileKey((n) => n + 1); setProfileOpen(true); },
                    goalHint: (() => {
                        // a meta (carga/reps) cujo exercício está no treino de hoje e ainda não foi batida
                        if (!goalCtxAluno) return null;
                        const names = new Set((((vd.workouts || {})[alunoId] || {})[hojeKey] || []).map((e) => String(e.name || "").trim().toLowerCase()));
                        const ev = (alunoStudent.goals || []).map((g) => evalGoal(g, goalCtxAluno)).filter((e) => (e.type === "carga" || e.type === "reps") && !e.done && names.has(String(e.goal.exercise || "").trim().toLowerCase())).sort((a, b) => b.pct - a.pct)[0];
                        if (!ev) return null;
                        return { pct: Math.round(ev.pct * 100), exercise: ev.goal.exercise, line: "Meta " + ev.targetTxt + ". " + ev.missing.charAt(0).toUpperCase() + ev.missing.slice(1) + ".", text: ev.missing.charAt(0).toUpperCase() + ev.missing.slice(1) + " pra meta", sub: "Hoje tem " + ev.goal.exercise + ", meta " + ev.targetTxt, onOpen: () => { setProfileStart({ view: "metas", goal: ev.id }); setProfileKey((n) => n + 1); setProfileOpen(true); } };
                    })(),
                    sessions: (data.sessions || {})[alunoId] || [], recovery: ((data.recoveryLog || {})[alunoId] || {})[todayISO()] || { hydration: false, sleep: false, mobility: false },
                    onToggleRecovery: toggleRecovery, onCloseRest: () => finalizeWorkout("descanso", { dayKey: todayKey }), onSwapDay: swapHoje, juntoItems: juntoToday, onBuild: () => (myItems.length ? setMyOpen(true) : setBuild({ key: null, mode: "save" })), myItems, onTogether: () => setTogetherOpen(true), togetherCount: togetherDays(alunoTogether).length,
                    week, dayNames: (vd.dayNames || {})[alunoId] || {}, cardio: cardioFocus,
                    dayDone: !!todaySessionAluno && !moreToday,
                    inProgress: (week[hojeKey] || []).some((ex) => (ex.history || []).some((h) => h.date === todayISO() && Array.isArray(h.entries) && h.entries.length)),
                    lastProfMsg: messages.filter((m) => m.studentId === alunoId && m.fromProf).slice(-1)[0] || null,
                    unreadFromProf: messages.some((m) => m.studentId === alunoId && m.fromProf && !m.read),
                    onStart: () => { setDay(hojeKey); setExpanded(null); setCardioAuto(!(week[hojeKey] || []).length && !!cardioFocus[hojeKey]); setAlunoTab("treino"); window.scrollTo(0, 0); },
                    onShare: shareTodaySession,
                    onCardio: () => setCardioLive({ type: "corrida" }),
                    onOpenRecados: () => setAlunoTab("recados"),
                    onOpenPerfil: () => { setProfileStart(null); setProfileOpen(true); },
                    banners: React.createElement(React.Fragment, null,
                        myBill && React.createElement(BillCard, { key: "pagamento", bill: myBill, onOpen: () => setPayOpen(true) }),
                        !(data && data.isSeed) && !demoRealRef.current && alunoStudent.code && React.createElement(ActivateCard, { key: "ativar-" + alunoStudent.code, code: alunoStudent.code,
                            ready: !!(alunoStudent.ackAt && alunoStudent.consentAt && alunoStudent.assessmentAt) && !assessmentJustDone && !welcomeOpen && !payOpen && !profileOpen && !celebration && !shareCard && !reassessOpen }),
                        // domingo (47b): "Sua semana fechou" abre o Resumo da semana
                        todayKey === "dom" && (() => { const ws = weekSummary({ week: weekAll, sessions: (data.sessions || {})[alunoId] || [], weeklyTarget }); if (!ws.done) return null; return React.createElement("button", { key: "semana", type: "button", onClick: () => setWeekOpen(true), style: { position: "relative", width: "100%", padding: "12px 14px", borderRadius: 14, border: "none", background: "rgba(46,51,61,0.82)", display: "flex", gap: 12, alignItems: "flex-start", textAlign: "left", cursor: "pointer", color: C.text, fontFamily: F.body } },
                            React.createElement("span", { style: { flex: "none", width: 38, height: 38, borderRadius: 10, background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" } }, React.createElement("img", { src: SIL_URL, alt: "", style: { width: 30, height: 30 } })),
                            React.createElement("span", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 2 } }, React.createElement("span", { style: { fontSize: 15, fontWeight: 700 } }, "Sua semana fechou"), React.createElement("span", { style: { fontSize: 15, color: "#E3E8F0" } }, ws.done + " de " + (ws.planned || ws.done) + " treinos" + (ws.records.length ? " e " + ws.records.length + (ws.records.length === 1 ? " recorde" : " recordes") : "") + ". Veja o resumo."))); })(),
                        // dias 1 a 7 (frente 4): "Seu outubro no Club" abre a retrospectiva do mês que fechou
                        new Date().getDate() <= 7 && (() => { const lm = lastMonthOf(); const k = "cancio:retro:" + lm.year + "-" + (lm.month + 1); let seen = false; try { seen = localStorage.getItem(k) === "1"; } catch (e) { } if (seen) return null; const ms = monthSummary({ week, sessions: (data.sessions || {})[alunoId] || [], ...lm }); if (!ms.count) return null;
                            return React.createElement("button", { key: "mes", type: "button", className: "cc-tap", onClick: () => { try { localStorage.setItem(k, "1"); } catch (e) { } setMonthOpen(lm); }, style: { position: "relative", width: "100%", padding: "12px 14px", borderRadius: 14, border: "none", background: "rgba(46,51,61,0.82)", display: "flex", gap: 12, alignItems: "flex-start", textAlign: "left", cursor: "pointer", color: C.text, fontFamily: F.body } },
                                React.createElement("span", { style: { flex: "none", width: 38, height: 38, borderRadius: 10, background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" } }, React.createElement(Icon, { name: "calendar", size: 22, color: C.text2 })),
                                React.createElement("span", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 2 } }, React.createElement("span", { style: { fontSize: 15, fontWeight: 700 } }, "Seu " + ms.label + " no Club"), React.createElement("span", { style: { fontSize: 15, color: "#E3E8F0" } }, ms.count + (ms.count === 1 ? " treino" : " treinos") + (ms.records.length ? " e " + ms.records.length + (ms.records.length === 1 ? " recorde" : " recordes") : "") + ". Veja a retrospectiva."))); })(),
                        reassessDue(alunoStudent) && React.createElement("button", { className: "cc-tap", onClick: () => setReassessOpen(true), style: { position: "relative", width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 12, textAlign: "left", padding: "12px 14px", borderRadius: 14, border: "none", background: "none", boxShadow: "inset 0 0 0 1px " + C.line, color: C.text, cursor: "pointer", fontFamily: F.body, fontStretch: "87.5%" } },
                            React.createElement("span", { "aria-hidden": "true", style: { flex: "none", width: 8, height: 8, borderRadius: "50%", background: C.silver } }),
                            React.createElement("div", { style: { flex: 1 } },
                                React.createElement("div", { style: { fontWeight: 800, fontSize: 17 } }, "Hora da reavaliação"),
                                React.createElement("div", { style: { fontSize: 13, color: C.muted, marginTop: 2 } }, reassessInfo(alunoStudent).line + ". Leva 2 minutos.")),
                            React.createElement("span", { style: { flex: "none", fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 15, letterSpacing: "0.04em", textTransform: "uppercase", color: C.silver } }, "Fazer")),
                        // o aluno vê só a observação do professor: os trechos que a anamnese acrescenta em `obs`
                        // ("... (relatado pelo aluno): ...") são anotação pro professor, escrita na 3ª pessoa
                        alunoObs && React.createElement("div", { style: { position: "relative" } }, obsChip(alunoObs))),
                }),
                alunoTab === "diario" && React.createElement("div", { style: { paddingBottom: 110 } },
                    React.createElement(BackButton, { onClick: () => setAlunoTab("hoje"), label: "Hoje", style: { marginBottom: 8 } }),
                    React.createElement(DiaryCalendar, { diary: diary, records: records, month: diaryMonth, onMonthChange: changeDiaryMonth, onShare: role === "aluno" ? shareSession : null })),
                alunoTab === "recados" && React.createElement("div", { id: "cc-chat" },
                    // cabeçalho preso no topo enquanto a conversa rola (21/dez; v97: ChatHead, o mesmo do professor)
                    React.createElement(ChatHead, { style: { justifyContent: "space-between", gap: 12, marginBottom: 18 } },
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                            React.createElement("div", { style: { fontFamily: F.display, fontSize: 13, fontWeight: 800, fontStretch: "75%", letterSpacing: "0.06em", textTransform: "uppercase", color: C.text3 } }, "Conversa com o Prof. Cancio"),
                            React.createElement("h1", { style: { margin: 0, fontFamily: F.display, fontWeight: 900, fontStretch: "75%", fontSize: 40, lineHeight: 1 } }, "RECADOS")),
                        React.createElement(PersonAvatar, { photo: data.profPhoto, name: "Prof Cancio", size: 48 })),
                    React.createElement(StudentMessages, { key: "chat-" + (alunoDraft || ""), draft: alunoDraft || undefined, other: { name: "Prof Cancio", photo: data.profPhoto }, pinned: alunoStudent.pinnedNote ? alunoStudent.pinnedNote.text : null, messages: messages.filter((m) => m.studentId === alunoId), onSend: (t) => { markProfRead(alunoId); sendMessage(t); setAlunoDraft(null); },
                        extra: (m) => { if (!m.goalSuggest) return null; const have = (alunoStudent.goals || []).some((g) => g.id === m.goalSuggest.id);
                            return React.createElement("button", { type: "button", disabled: have, onClick: () => acceptGoal(m.goalSuggest), style: { minHeight: 44, padding: "0 16px", borderRadius: 12, border: "none", background: have ? "transparent" : C.text, boxShadow: have ? "inset 0 0 0 1px " + C.line : "none", color: have ? C.text3 : C.bg, fontFamily: F.body, fontSize: 14, fontWeight: 700, cursor: have ? "default" : "pointer" } }, have ? "★ Está nas suas metas" : "Aceitar meta: " + titleOf(m.goalSuggest)); } })),
                alunoTab === "treino" && (React.createElement(React.Fragment, null,
                React.createElement("div", { onTouchStart: onDaySwipeStart, onTouchEnd: onDaySwipeEnd, style: { display: "flex", gap: 14, marginBottom: 14 } },
                    React.createElement("div", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 } },
                        list.length === 0 && !!cardioFocus[day] && !dayDone && React.createElement(CardioV3, { key: day + "|" + dayDate, weekday: (["DOMINGO", "SEGUNDA", "TERÇA", "QUARTA", "QUINTA", "SEXTA", "SÁBADO"])[new Date(dayDate + "T12:00:00").getDay()], plan: cardioFocus[day], autoStart: cardioAuto,
                            last: [...focusCardioLog].reverse().sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)).find((c) => c.date < dayDate) || null, bottomOffset: tabsHidden ? 0 : 84,
                            onExit: () => { setCardioAuto(false); setAlunoTab("hoje"); window.scrollTo(0, 0); }, onDone: finishCardio,
                            onGps: role === "aluno" ? () => setCardioLive({ type: guessCardioType(cardioFocus[day] && cardioFocus[day].activity), planned: cardioFocus[day], fromPlan: true }) : null }),
                        // dia sem exercício e sem cardio planejado: tela própria no padrão v3 (frente 2, 18/nov)
                        list.length === 0 && !(list.length === 0 && !!cardioFocus[day] && !dayDone) && React.createElement(RestDayV3, {
                            weekday: (["DOMINGO", "SEGUNDA", "TERÇA", "QUARTA", "QUINTA", "SEXTA", "SÁBADO"])[new Date(dayDate + "T12:00:00").getDay()],
                            entries: dayCardioEntries, form: cardioForm, onFormChange: setCardioForm, onAddCardio: addCardio,
                            recovery: dayRecovery, onToggleRecovery: toggleRecovery,
                            dayDone, canFinalize: hasLoggedSomething || dayDone,
                            label: dayDone ? "Compartilhar o dia" : "Fechar o dia",
                            onFinalize: () => {
                        flushAllPendingSaves();
                        if (dayDone) {
                            setShareCard({ name: focusStudent.name, workoutName: dayName || "Treino de " + dayFull.toLowerCase(), durationLabel: daySession && daySession.durationSec ? fmtDur(daySession.durationSec) : "—", dateLabel: fmtDate(dayDate), targetDate: dayDate, streak, tint: tier.tint, isRestDay, exercises: list.map((e) => ({ id: e.id, name: e.name, history: e.history, ...(e.past ? { past: e.past } : {}), sets: e.sets, setPlan: e.setPlan })) });
                            return;
                        }
                        if (!hasLoggedSomething)
                            return;
                        if (isRestDay)
                            finalizeWorkout("descanso");
                        else
                            setPseModal(true);
                            },
                        }),
                        // treino v3 (design/v3): lista corrida + registro só na barra de baixo
                        // 20/nov: registro na própria série (WorkoutInline); o WorkoutV3 fica no projeto caso precise voltar
                        list.length > 0 && React.createElement(WorkoutInline, {
                            key: day + "|" + dayDate, list, dayDate, title: String(dayName || dayFull || "Treino").split("·")[0].trim().toUpperCase(),
                            workoutStart, save: { syncedAt, syncing, online }, dayDone, canFinalize: hasLoggedSomething || dayDone,
                            bottomOffset: tabsHidden ? 0 : 84,
                            onPickDay: () => setDayEntryOpen(true), sound: soundOn,
                            onAddLoad: addLoad, onSkipSet: skipSetFor, onMessage: (t) => { markProfRead(alunoId); sendMessage(t); },
                            restrictionOf: (name) => restrictionFor(name, alunoStudent, "aluno"),
                            onFinalize: () => {
                                if (dayDone) {
                                    setShareCard({ name: focusStudent.name, workoutName: dayName || "Treino de " + dayFull.toLowerCase(), durationLabel: daySession && daySession.durationSec ? fmtDur(daySession.durationSec) : "—", dateLabel: fmtDate(dayDate), targetDate: dayDate, streak, tint: tier.tint, isRestDay, exercises: list.map((e) => ({ id: e.id, name: e.name, history: e.history, ...(e.past ? { past: e.past } : {}), sets: e.sets, setPlan: e.setPlan })) });
                                    return;
                                }
                                if (hasLoggedSomething) setFimOpen(true); // design v3: resumo do fim (FimV3) no lugar da janela de esforço
                            },
                        }))),
                todayKey === "dom" && freqWeek > 0 && (React.createElement("button", { onClick: buildWeeklySummary, style: { minHeight: 44, width: "100%", fontFamily: F.mono, fontWeight: 700, fontSize: 15, letterSpacing: "0.04em", color: C.amber, background: C.panel2, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)", border: "none", borderRadius: 16, padding: "16px", cursor: "pointer", marginBottom: 14 } }, "Gerar resumo da semana")),
                list.length > 0 && React.createElement("div", { style: { height: 200 } })))),
                null)),
            null)));
}
export { CancioClub };
