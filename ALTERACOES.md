# Cancio Club — alterações (nov 2026)

Desde a v51 (14/nov) existe **um lugar só**: este repositório, branch `main`.
- **Código-fonte:** `src/` (React com `React.createElement`, sem JSX de verdade, apesar da extensão `.jsx`).
- **Gerar o site:** `npm install` e depois `npm run build` → a pasta `dist/` é o que vai pro Netlify.
- **Edge Function do aluno:** `supabase/functions/student/` (como publicar: `supabase/LEIA-ME.txt`).
- Pastas antigas fora do Git (`cancio-club-site/`, `cancio-club-deploy/`, zips): só referência, não edite nem suba.

As seções até a v45 abaixo foram escritas quando o site era editado já pronto: os nomes `.jsx` nelas
correspondem a `src/`, e as instruções "arraste a pasta" valem hoje para o `dist/`.

## Marca
- Login com a assinatura horizontal: silhueta + CANCIO / CLUB. "Digite o código" virou rótulo colado nas caixas; erro em laranja.
- Selo novo (anel CANCIO CLUB / TREINOS · PROGRESSÃO + silhueta), gerado no app como PNG transparente 2160 px, em prata ou preto.
- Ícone do app continua a bola 3D.
  Arquivos: `App.jsx`, `components/share/LogoCard.jsx`, `public/selo-silhueta*.png`

## Cards de compartilhar (PNG 1080×1920)
- Entram todos os exercícios do dia, inclusive os não feitos (pastilhas apagadas). Sem carga mostra séries×reps.
- Tudo dentro da área livre dos stories (topo 250 px / base 280 px vazios).
- Card: lista em 1 ou 2 colunas. Números: sem exercícios, com TEMPO, SÉRIES, LEVANTADOS. Pastilhas: cresce de baixo pra cima.
- Singular/plural corrigido.
  Arquivo: `components/share/ShareStudio.jsx`

## Carteirinha e número de membro
- Carteirinha: frente crachá (selo, nome, nº, desde, treinos do mês), verso cartão prata. Só pra mostrar.
- Número por ordem de entrada. João Pedro Cancio = 0000, Ana Bia = 0001. O professor numera ao abrir o app.
  Arquivos: `components/student/MemberCard.jsx`, `utils/members.js`, `App.jsx`

## Perfil do aluno (novo)
- Abre tocando no nome ou na foto no topo do treino.
- Topo: foto, nº de membro, desde, nome grande, treinos / maior sequência / recordes, botões Carteirinha e Selo.
- Blocos: Frequência do mês, Recordes, Evolução (gráfico por exercício), Metas, Corpo (medidas e reavaliação), Conquistas (12).
- Lista: Meu professor (abre recados), Minha anamnese (só leitura), Contato, Notificações, Meus dados, Sair.
- Aluno edita foto, WhatsApp, e-mail e metas de carga.
- Se já treinou hoje, o app abre no perfil com a faixa "TREINO DE HOJE FEITO · Ver e compartilhar".
  Arquivos: `components/student/StudentProfile.jsx`, `App.jsx`

## Treino
- "DESCANSO" cabe dentro do anel do cronômetro. (`components/student/ExerciseCard.jsx`)
- Topo do treino: só "Trocar treino" como botão; Carteirinha, Selo, Meus dados e Sair foram pro perfil.

## Atualização automática
- O app procura versão nova sempre que abre ou volta pra tela e recarrega sozinho uma vez. Cache v41.
  Arquivos: `main.jsx`, `sw.js`

## Depois de subir
1. Abra como professor uma vez (numera os alunos).
2. No celular, feche o app e abra de novo.
3. Conferir: compartilhar card (iPhone e Android), carteirinha, perfil, abrir o app depois de já ter treinado.

Supabase: nada mudou. (Naquela época o site pronto carregava React/Supabase/gráficos do esm.sh; o `dist/` do build já traz tudo junto.)

## Correções (v42)
- Tela preta ao abrir depois da atualização: agora, se uma tela quebrar, aparece a mensagem de erro e um botão "Recarregar".
- Número de membro, metas, contato: não somem mais quando o app sincroniza com a nuvem.
- Numeração dos alunos roda uma vez por abertura, só depois de o professor entrar.

## Pente fino (v44)
**Texto**
- Português do Brasil: "Compartilhar treino" (era "Partilhar Treino"), "Imagem salva na galeria", "Compartilhe".
- Sentence case: "Finalizar treino", "Concluir exercício", "Salvar recuperação", "Modo edição", "Modo aula", "Gerar resumo da semana", "Recuperação ativa", "Cancelar", "Restaurar".
- "Selecione…" com reticências; exclamação removida.
**Leitura e toque**
- 25 textos em cinza #5A6273 (3,3:1) subiram para #7D8698 (5,3:1).
- Nenhum texto abaixo de 11px; tamanhos fora da escala encaixados em 11/13/15/18/24.
- 8 botões que tinham 34–40px agora têm 44px.
- 7 botões só de símbolo (×, ‹, +, ↑) ganharam descrição para leitor de tela.
**Consistência**
- Cores quase iguais unificadas (fios, fundos, pratas) e cinzas da paleta antiga trocados.
- Raios fora do padrão encaixados em 10/16/24.
- 26 números grandes agora com algarismos de largura fixa (não tremem no cronômetro e nas cargas).
**Comportamento**
- "Remover aluno", "Apagar aluno" e "Restaurar backup" usam confirmação no visual do app (botão laranja), não a caixa do navegador. Avisos de backup também.
  Arquivo novo: `utils/confirm.js`
- Cache v44.

## v45 — correção urgente
- **A v44 quebrava a tela de treino do aluno** ("br is not defined" no card de exercício). Corrigido. Se você subiu a v44, suba a v45 já.
- Cargas com vírgula decimal em todo o card (12,5 kg; +7,5 kg).
- Aviso de restrição no card fechado virou um selo curto ("● ombro"); o texto completo aparece ao abrir o exercício.
- Pastilhas do card fechado maiores (28×14).
- Cache v45.

## v46
- Card aberto: séries vêm primeiro; data/anotação, "Concluir exercício", vídeo e histórico ficam embaixo.
- Topo do treino: aviso de reavaliação só aparece quando não há recado novo do professor (um aviso por vez).
- Cache v46.

## v47
- Entrada do dia: botão "Começar treino" branco chapado (sem degradê), 52px.
- Série: "alvo" aparece uma vez só (no cabeçalho); embaixo fica só "REPS".
- Carga vazia mostra a carga da última vez apagada ("40 kg") em vez de "—", e "última vez" com vírgula decimal.
- Cache v47.

## v48
- Entrada do dia: "Fechar" com maiúscula, 15px, área de toque maior.
- Card fechado: sem o ponto branco no canto e sem o botão "Pular exercício". "Pular" aparece só com o card aberto.
- Frases de apoio com maiúscula e ponto final ("Registre ao menos 1 série…", "Cada série é salva sozinha…").
- Cache v48.

## v49
- **Correção importante:** a tela de compartilhar não derruba mais o app quando a imagem da silhueta não carrega (internet fraca na academia). Antes aparecia "Algo deu errado nesta tela".
- Título do treino no topo não vaza mais da tela com nomes longos ("SUPERIORES" cortava): diminui e quebra linha.
- "Finalizar treino", "Pular descanso" e a aba ativa do professor: branco chapado, sem degradê metálico (mesmo padrão do resto).
- Cache v49.

## v50
- Anamnese, Volume e cronômetro de descanso no mesmo padrão: botões brancos chapados, sem degradê; prata no lugar do tom antigo; rótulos com maiúscula inicial.
- Cache v50.

## v51 — correções de perda de dados
- **Numeração de membros** só roda depois que a lista de alunos chega da nuvem. Antes, com a sessão do professor já salva, ela rodava com a lista antiga do aparelho e enviava essa ficha velha pra nuvem, apagando treinos e check-ins registrados depois. (`App.js`)
- **Login do professor** não descarta mais check-ins, sessões, cardio, recuperação e recados que o aluno registrou no celular dele. A nuvem é a base, e o que só existe no aparelho é somado (`mergeLocalActivityInto` em `utils/merge.js`). Antes, um horário geral do aparelho decidia quem "ganhava".
- **"Finalizar" logo depois de digitar a carga** agora salva a última série. A proteção existia, mas lia a linha ainda vazia e não salvava nada. (`components/student/ExerciseCard.js`)
- **Tela de esforço** mostrava "NaN s" na duração. Corrigido. (`App.js`)
- Plano de séries carimbado com `planAt` sempre que muda (aluno ou professor), pra Edge Function saber qual é o mais novo. (`components/student/ExerciseCard.js`)
- **Edge Function `student` nova** (pasta `supabase/functions/student/`, publicar à parte no Supabase): o `sync` mescla em vez de gravar por cima, e o `login` não manda mais o alerta clínico pro aluno.
- Cache v51.

## v52 — bugs 5 a 8
- **Restaurar fase arquivada** pede confirmação e guarda a ficha atual como fase "Antes de restaurar…", pra dar pra desfazer. **Apagar fase** (o "×") também pede confirmação. (`App.jsx`)
- **Correção de carga não é mais desfeita:** cada série grava a hora (`at`) e, nas mesclas, vale a edição mais nova. Antes valia sempre a maior carga. Dia antigo (formato achatado) não fica mais com a série duplicada, e a nota do aluno no exercício não some mais na mescla. (`App.jsx`, `utils/merge.js`, Edge Function `merge.js`)
- **Mês e semana no fuso do aparelho:** Salva-Vidas, frequência do mês no perfil, evolução de 8 semanas e semana do volume usavam UTC e viravam o mês às 21h do último dia. (`App.jsx`, `StudentProfile.jsx`, `EvolutionSummary.jsx`, `utils/volumeCalculator.js`)
- **Restaurar backup** apaga da nuvem os alunos que não estão no backup (a confirmação mostra quantos). Antes eles voltavam no próximo login do professor. (`App.jsx`)
- Cache v52.

## v53 — design v3, fases 1 e 2 (aluno)
- **Tela de treino nova** (`components/student/WorkoutV3.jsx`): lista corrida, exercício aberto com nota do professor e ALVO / ÚLTIMA / DESCANSO; registro só na barra de baixo; "Feito" vira descanso; corrigir série; recado com contexto da série; pular exercício.
- **Tela Hoje** (`components/student/HojeV3.jsx`) e **abas** Hoje / Treino / Recados / Perfil (`components/student/TabBarV3.jsx`). Recados ganhou aba própria; Diário fica em Hoje. Abas somem com o treino em andamento e voltam ao rolar pra cima.
- Tokens v3 em `styles/tokens.js`. Decisões em `design/v3/DECISOES.md`.
- Saíram da tela do aluno: anotação por exercício, gráfico no exercício, troca por alternativa, editar séries do plano, vídeo embutido (virou link).
- Professor: sem mudança. Cache v53.

## v54 — design v3, fase 3 (fim do treino e compartilhar)
- **Tela Fim do treino** (`components/student/FimV3.jsx`): resumo primeiro (tempo, séries válidas, kg levantados, recordes do dia) e "Como foi o treino de hoje?". "Compartilhar treino" salva e abre os cards; "Fechar" salva e volta pra Hoje; "Voltar ao treino" não salva. Substitui, pro aluno, a janela de esforço e a comemoração.
- **Compartilhar** (`components/share/ShareStudio.jsx`): abas Card / Números / Pastilhas e deslizar entre elas; o que não foi feito fica fora do card por padrão ("Mostrar o que ficou de fora"); foto só nos cards transparentes; baixar como ícone.
- Registro do dia com séries ganha do registro antigo na mesma data (`utils/workout.js · dayEntry`): o card podia sair com "0 séries" e o recorde do dia não aparecer.
- Cache v54.

## v55 — design v3, fases 4a e 4b (professor)
- **Início "Alunos"** (`components/professor/AlunosV3.jsx`): "Na pista" com anel de progresso (atualiza a cada 30 s com a tela aberta), "Precisa de atenção" em lista com a ação na linha (Responder, Chamar, Revisar, Ver), "Treinam hoje" e "Outros". Tela **Ao vivo** com o treino que o aluno está fazendo agora.
- **Ficha em página única** (`components/professor/FichaV3.jsx`): Aula hoje + Modo aula, semana, resumo do rendimento, volume planejado e ficha do dia com prescrito × feito (no alvo, abaixo, no teto, X de Y, não fez). Telas completas com "‹ Resumo"; o botão do cabeçalho virou "Dados".
- **Volume pela ativação** (`utils/volumeCalculator.js`): cada série soma a ativação do exercício em cada grupo (11 grupos, uma casa decimal); eretores da espinha fora. Na edição, bloco "Séries na semana" com a mudança desde que abriu. Na tela Volume, barras no lugar das pastilhas.
- Cache v55.

## v56 — design v3, fase 4c (professor)
- **Recados** (`components/professor/ProfInbox.jsx`): contador de não lidos, lista por aluno e conversa no mesmo padrão de balões do aluno, com os treinos do aluno na linha do tempo, respostas rápidas e "Abrir ficha".
- **Rendimento** (`components/professor/RendimentoV3.jsx`, `utils/rendimento.js`): resumo de volume, frequência e recordes, e a evolução por exercício.
- **Modo aula** (`components/professor/AulaV3.jsx`): registro guiado com notas de técnica rápidas.
- **Biblioteca** (`components/professor/BibliotecaV3.jsx`): a aba "Modelos" virou "Biblioteca", com Modelos (aplicar escolhendo aluno e dia, editar, apagar) e Exercícios (busca que cria, quantas fichas usam). Saiu do "Mais".
- **Dados do aluno** (`components/professor/DadosV3.jsx`): resumo de leitura com o alerta clínico privado no topo e gavetas com escolhas prontas; pedido de exclusão (LGPD) só quando o aluno pede. Substitui o FichaEditor.
- Cache v56.

## v57 — Editar ficha e notas de técnica
- **Gavetas no Editar ficha** (`components/professor/ExerciseSheet.jsx`): "+ Adicionar exercício" abre busca + grupos, com a biblioteca (prescrição da última vez) e o catálogo; "+ Pôr" entra direto e já conta no volume. "Criar do zero" abre o formulário antigo. Cada exercício ganhou "Trocar": alternativas de mesmo padrão e mesmo grupo com a mudança de volume da semana; séries, reps e descanso ficam. O exercício trocado ou tirado com registros vai pras fases arquivadas.
- **Notas de técnica pro aluno** (`components/student/WorkoutV3.jsx`): o exercício aberto mostra as notas da última aula ("Na aula de 12 nov · Técnica").
- **Mescla** (`utils/merge.js` e Edge Function `student` v7): as notas de técnica não somem mais ao juntar os dados e a cópia do aluno nunca sobrescreve a do professor.
- Cache v57.

## v58 — arrumação do professor e diário no Perfil
- **Recados**: o professor puxa conversa com qualquer aluno ("+ Nova conversa"; o "Chamar" do aluno sumido não abria nada). A conversa ficou só com recados — saíram os eventos "Treino feito", dos dois lados.
- **Alunos** (`components/professor/AlunosV3.jsx`): busca no topo, "Precisa de atenção" com no máx. 3 (e "Ver todos") e uma lista só, A–Z, com filtros Todos · Treinam hoje · Atenção.
- **Ficha do aluno** (`components/professor/FichaV3.jsx`): Recado, Editar ficha e Dados no topo; Semana primeiro, cada dia abre o prescrito × feito com "Editar este dia" e Modo aula. Saem a fileira de atalhos e a seção "Ficha de …".
- **Editar ficha** (`components/professor/DayToolsV3.jsx`): dias em abas; "Trocar treino" (aplicar modelo, copiar ou trocar com outro dia, cardio, salvar como modelo, baixar a série, limpar); "Trocar" visível em cada exercício; volume da semana recolhido no fim.
- **Diário do aluno**: saiu da tela Hoje e virou um bloco do Perfil.
- Cache v58.

## v59 — design v4, fases 1 a 3
- **Rótulos e toque (55a):** rótulos pequenos em 11 px #AEB7C6 (antes cinza escuro); alvos de toque de 44 px.
- **Desfazer (33b):** depois de cada ação grande do professor (Trocar treino, trocar/tirar exercício, modelos e biblioteca), a pílula das abas vira "Desfazer" por 8 s.
- **Estados (55a):** vazio, carregando (blocos, sem rodinha) e erro com "Tentar de novo" no mesmo padrão.
- **Salvamento no treino (35b):** cada série mostra ✓ / enviando / só no aparelho; "Sem internet. N séries salvam quando voltar." Saiu o selo "Salvo neste aparelho".
- **Treino (36b, 45c):** PULAR série (não conta no volume), evolução da carga com minigráfico e "Ver execução" com o vídeo dentro do exercício.
- **Hoje (43a, 39, 44b):** Trocar o treino do dia; recuperação marcada no card com "Fechar o dia · N de 3"; fundo com reflexos em losango.
- **Login (46a):** "Esqueci o código" abre o pedido pronto no WhatsApp.
- **Cardio (39b):** dia de cardio com plano do professor (atividade, alvo, esforço, nota), cronômetro e registro (minutos, km, esforço).
- Detalhes e decisões em `design/v4/DECISOES.md`. Cache v59.

## v60 — design v4, fases 4 e 5 (professor)
- **Demonstração (32b):** Mais › Ver demonstração mostra alunos fictícios pra testar ou mostrar o app; nada é salvo e "Sair" volta aos dados reais.
- **Alunos (51a, 49a, 53a):** vista Semana (grade aluno × dia); Selecionar alunos e Aplicar modelo ou Copiar ficha em lote; reavaliação vencida em "Precisa de atenção" com Feita hoje e Adiar 1 semana.
- **Ficha (52a, 37a):** card Aula hoje, "Essa semana", Rendimento numa linha e volume feito × prescrito nos 11 grupos.
- **Editar ficha (54a, 42b, 40b):** Trocar treino com 5 opções e menu ⋯ (modelo, PDF, série, nova fase); linhas que se arrastam pra reordenar; exercício em página própria (Prescrição e Histórico, Duplicar, Tirar); criar do zero em dois passos com parecidos do catálogo.
- **Modo aula** também em dia de cardio e de descanso.
- Detalhes em `design/v4/DECISOES.md`. Cache v60.

## v61 — design v4, fases 6 e 7
- **Modelos (41d):** editor com Para quem (Iniciante / Intermediário / Avançado), aviso de quantos alunos usam e tempo estimado; "+ Novo modelo" começa de um dia de um aluno, de outro modelo ou em branco.
- **Fases (38b):** linha do tempo em Dados do aluno, com Arquivar e começar nova fase, Restaurar e Apagar (com Desfazer).
- **Respostas rápidas (50c):** editáveis em Mais, em dois grupos; a conversa mostra o grupo certo pro último recado.
- **Mais** reorganizado, com Sair da conta separado.
- **Resumo da semana (47b):** tela e card pra compartilhar; aviso "Sua semana fechou" no Hoje aos domingos e entrada no Perfil.
- **Recado fixado:** o combinado do professor no topo da conversa, dos dois lados.
- Detalhes em `design/v4/DECISOES.md`. Cache v61.

## v62 — design v4, fase 8 (avisos no celular)
- **Avisos (34a):** Mais › Avisos (professor) e Perfil › Avisos (aluno), com um interruptor por tipo, hora do lembrete, silêncio (padrão 22:00–07:00), aviso de teste e desligar.
- **Professor recebe:** "Sentiu dor" (toca mesmo no silêncio), recado novo, terminou o treino e reavaliação vencida (08:00).
- **Aluno recebe:** o professor respondeu, sua ficha mudou, lembrete do treino (07:30 por padrão) e resumo de domingo (18:00).
- Tocar no aviso abre o lugar certo. No iPhone, só com o app na tela inicial (iOS 16.4+).
- Servidor: função `push`, tabela `push_subscriptions` e agendamento a cada 15 min no Supabase (ver `supabase/LEIA-ME.txt`). Precisa do segredo VAPID_PRIVATE_KEY.
- Cache v62.

## v63 — correções
- **Exercício tirado voltava:** com dois aparelhos (ou a atualização de 30 s no meio do caminho), uma cópia antiga devolvia o exercício. Agora cada aluno guarda a marca de "tirado" (`removedEx`) e todas as mesclas respeitam; o Desfazer continua trazendo de volta. Atualize o app em todos os aparelhos do professor.
- **Tempo do treino:** saindo e voltando pro app, o tempo contava só do retorno. Agora o início guardado é lido ao abrir e a duração conta no mínimo desde a primeira série do dia.
- **Barra de registro:** não cobre mais os últimos exercícios; ao rolar pra baixo vira uma linha (série + Feito); as abas só voltam com a tela no topo durante o treino, então a barra não sobe e desce.
- **Login:** cabe em celular baixo (tamanhos acompanham a altura da tela).
- Cache v63.

## v64 — refinamento: cortes, um app só, acabamento
- **Cortes (aluno):** Perfil com uma grade (Recordes, Evolução, Corpo, Conquistas) e uma lista; o resto foi pra Ajustes (Contato, Minha anamnese, Avisos, Selo, Meus dados, Sair). Hoje com uma linha de resumo e "Ver os exercícios"; recado do professor só quando não lido. Recados sem subtítulo.
- **Um app só:** dia sem exercício no Treino virou tela própria (cardio feito, recuperação, "Fechar o dia"); o bloco antigo de cardio saiu de baixo do treino de musculação. Botão de voltar único e ícones de verdade no lugar de ›, ✓, ★ e ×. Campos no padrão atual (16 px, sem zoom no iPhone).
- **Acabamento:** o aluno não baixa mais as telas do professor e as telas ocasionais chegam em segundo plano (pacote principal 253 → 181 KB comprimido). Abertura única (selo que surge, sem anel girando) e troca de abas com esmaecer curto.
- Cache v64.

## v65 — o app se divulga sozinho
- **Boas-vindas:** depois da anamnese, o selo surge com o número de membro e "Você está no Club"; dá pra compartilhar a entrada (card de story com selo, nome e "Membro desde").
- **Recorde:** "Compartilhar recorde" gera um card próprio, com o número grande, quanto subiu e os outros recordes do dia.
- **Retrospectiva do mês:** do dia 1 ao 7, o Hoje mostra "Seu outubro no Club" (treinos, calendário, horas, séries, toneladas, recordes, dia favorito) com card pra compartilhar. Some depois de aberto.
- **Indicar um amigo:** no Perfil, abre o compartilhar do celular (ou o WhatsApp) com o convite e o link.
- **Prévia do link:** imagem e descrição ao mandar o link no WhatsApp/Instagram (`public/og.jpg`).
- Cache v65.

## v66 — ajustes pedidos pelo professor
- **Dados do aluno:** objetivo longo quebra a linha dentro do cartão.
- **Recados:** campo de digitar preso embaixo (acima das abas) e conversa abrindo na última mensagem. Fotos: a do aluno na lista e na conversa; a do professor em Mais › Sua foto, que o aluno vê nos Recados (a função `student` v9 devolve no login).
- **Alunos:** "Ignorar por 7 dias" em cada aviso de atenção (volta se o motivo mudar; vale em todos os aparelhos). Filtros numa linha e Lista/Semana na de baixo.
- **Biblioteca · Exercícios:** o catálogo do volume por grupo muscular + os exercícios criados; "Sem vínculo" mostra o que está nas fichas e não conta no volume. Ligar ao catálogo vale pra todas as fichas com aquele nome.
- **Evolução:** recorde em destaque, linha do recorde (só sobe), carga de cada treino (sem aquecimento), escala honesta e últimos treinos com a diferença.
- **Corpo:** fotos de corpo (antes e agora, galeria, "Adicionar foto de hoje"), junto com as da reavaliação.
- Cache v66.

## v67 — correção
- **Treino:** tocar na carga (ou nas repetições) pra digitar fazia o teclado rolar a tela, a barra de registro encolhia e o campo sumia no meio da edição. Agora a barra não encolhe enquanto um campo dela está aberto.
- Cache v67.

## v68 — treino com registro na própria série
- **Treino do aluno:** cada série é uma linha com KG, REPS e ✓, já preenchida com o que o aluno fez naquela série no último treino (frase curta explica). Tocou no ✓, registrou; mudou o número de uma série feita, corrigiu. Sem a coluna "última" e sem o modo "corrigindo".
- **Descanso:** uma linha só flutuando acima das abas (tempo, +15s, Pular).
- **Ações à vista:** Recado, Pular série e Pular exercício embaixo das séries (sem "Mais opções").
- A tela anterior (WorkoutV3) continua no projeto, caso precise voltar.
- Cache v68.

## v69 — Perfil refeito
- **Abas sempre à mostra no Perfil** (antes o Perfil cobria a barra). Tocar em Perfil dentro de uma seção volta pro começo.
- **Topo:** cartão de membro compacto (foto, nome, "membro desde") que abre a carteirinha; sem o nome gigante e sem "Nº —". Números numa faixa só.
- **Blocos** com o mesmo desenho e convites quando vazios. Lista mais curta (Meu professor saiu: é a aba Recados); "Indicar um amigo" virou um cartão no fim.
- **Evolução:** o exercício se escolhe numa lista por grupo muscular (com busca), sem rolar uma fila de nomes. O bloco mostra o que mais evoluiu.
- **Conquistas:** três trilhas (Constância, Força, Clube) com a data de cada medalha e uma barra até a próxima.
- Cache v69.

## v70 — correção urgente
- **Perfil quebrava** ("Algo deu errado nesta tela") para quem tinha na ficha um exercício sem nenhuma carga registrada: a Evolução calculava a subida a partir de um primeiro treino que não existia. Agora esses exercícios só ficam fora da Evolução.
- Cache v70.

## v71 — anamnese pro acompanhamento online
- **Histórico:** novas perguntas "Onde você vai treinar?" (obrigatória), "Quais equipamentos você tem por lá?" (some para academia completa), "Quanto você levanta hoje?" (carga × repetições; some para quem nunca treinou) e "O que fez você parar?".
- **Saúde:** "Seu ciclo menstrual costuma afetar seu treino?" (não aparece para quem marcou Masculino).
- **Seção nova "Movimento e fotos"**, antes de enviar: lista os 4 vídeos curtos a mandar pelo WhatsApp (agachamento, flexão, braços acima da cabeça, prancha) e explica as 3 fotos de corpo em Perfil › Corpo. Só orienta; não sobe vídeo.
- Local, equipamentos e cargas atuais entram nas observações da ficha (como os grupos com ênfase). Tudo aparece em "Ver todas as respostas" e na ficha impressa.
- Cache v71.

## v72 — Fundador, Primeira-dama e os 5 membros fundadores
- **João Pedro Cancio** aparece como **Fundador · nº 0000**; **Ana Bia** como **Primeira-dama** (sem número).
- **0001 a 0005** ficam para os 5 membros fundadores: os próximos alunos cadastrados recebem esses números e aparecem como "Membro fundador".
- Quem já tinha número vai para **0006 em diante, na mesma ordem de antes** (Lucas 0006, Guilherme 0007, Clara 0008, Gabriel 0009, Neymar 0010, Emanuel 0011). A renumeração roda uma vez, quando o professor abre o app (marca `memberNoRev: 2` em cada aluno).
- Carteirinha, Perfil, boas-vindas e o card de compartilhar mostram o título no lugar de "Membro".
- Cache v72.

## v73 — fotos de corpo em três posições
- **Perfil › Corpo › Fotos de hoje:** três espaços (Frente, Lado, Costas). Dá pra escolher as três de uma vez na galeria (entram nessa ordem) ou tocar em cada uma; também dá pra salvar só uma ou duas.
- **Antes e agora** compara a mesma posição (troca Frente / Lado / Costas); embaixo, as sessões por data. Fotos antigas contam como Frente.
- Fotos um pouco menores (640 px) e até 18 guardadas (6 sessões).
- Cache v73.

## v74 — apagar sessão registrada por engano
- **Rendimento › Sessões:** cada sessão tem um × pra apagar (com confirmação). Sessão com menos de 1 min mostra os segundos, pra achar a finalizada sem querer.
- A sessão apagada ganha uma marca no aluno (`removedSessions`), então a cópia do celular do aluno não traz de volta. O check-in do dia e as séries anotadas continuam.
- **Edge Function `student`:** o `sync` agora respeita `removedSessions` (publicar `merge.js` junto com o site).
- Cache v74.

## v75 — exercício tirado não volta mais (de verdade)
- **Causa:** o app do professor baixava cada ficha com uma lista fixa de campos que não incluía a marca de exercício tirado (`removedEx`), nem o combinado fixado (`pinnedNote`) e as fotos de corpo. Ao salvar, a ficha voltava pra nuvem sem eles — e uma cópia antiga do treino (no celular do aluno) devolvia o exercício. Nenhum aluno tinha a marca guardada.
- **Correção:** a ficha agora vem inteira (só as coleções guardadas à parte ficam de fora). Atualize o app em todos os aparelhos do professor e tire de novo pelo app os exercícios que voltaram: dessa vez fica.
- Cache v75.

## v76 — compartilhar treino de outro dia
- **Antes:** passou o dia, o treino não dava mais pra compartilhar (o botão só existia pro treino de hoje).
- **Agora:** Perfil › Diário › toca no dia › **Compartilhar este treino**. Abre a mesma tela do fim do treino, com a data, as cargas e os recordes daquele dia, e a sequência como estava naquele dia.
- A lista vem da ficha atual: exercício tirado da ficha depois daquele dia não aparece no card.
  Arquivos: `App.jsx`, `components/student/DiaryCalendar.jsx`, `utils/streak.js`
- Cache v76.

## v77 — cardio com GPS (etapa 1)
- **Onde:** tela Hoje › **Cardio** (qualquer dia, fora da ficha) e, no dia de cardio da ficha, **Gravar com GPS**.
- **Na rua (corrida, caminhada, bike):** grava tempo, distância, ritmo atual e médio (bike em km/h), parciais por km com vibração a cada km; pausar não conta a distância parada. Pontos com GPS ruim e "pulos" impossíveis são ignorados.
- **Na academia (esteira, bike ergométrica, elíptico):** só cronômetro; no fim o aluno coloca os km do painel e o ritmo sai calculado.
- **iPhone:** o navegador corta o GPS com a tela apagada, então a tela fica acesa durante a gravação e existe o **modo bolso** (tela preta, números apagados, toque travado; segura pra destravar). Se a página recarregar no meio, a atividade volta de onde parou.
- **Resumo:** percurso desenhado, km, tempo, ritmo, parciais e esforço. Salva no histórico de cardio do aluno com o percurso simplificado (leve).
- **Compartilhar:** Card (fundo preto, distância + percurso), Números e Rota (figurinhas transparentes, podem ir sobre a foto).
- Ainda não: o cardio livre não aparece no Diário nem conta como treino da semana (etapa 2, junto com histórico e recordes).
  Arquivos: `utils/gps.js`, `components/cardio/CardioLive.jsx`, `share/ShareStudio.jsx`, `student/HojeV3.jsx`, `student/CardioV3.jsx`, `shared/Icon.jsx`, `App.jsx`
- Cache v77.

## v78 — cardio etapa 2: "Seu cardio"
- **Onde:** Perfil › **Cardio** e, na tela de gravação, **Seu cardio ›**.
- **Por esporte** (Corrida inclui esteira · Caminhada · Bike inclui ergométrica): semana, mês e ano (km, atividades, tempo), km por semana (8 semanas), recordes (melhor 1/5/10/21 km pelas parciais do GPS, maior distância, melhor ritmo médio, mais tempo), gráfico do ritmo médio e a lista com a miniatura do percurso.
- **Atividade:** percurso, números, parciais, selos de recorde, Compartilhar e **Apagar** (marca `removedCardio` no cadastro do aluno; a atividade não volta pela cópia de outro aparelho).
- **Diário:** dias só de cardio entram no calendário e podem ser compartilhados; no dia de treino o cardio mostra também os km.
- **Card do cardio:** mostra o recorde batido (o mais importante), ex.: "★ MELHOR 5 KM".
- **Função do aluno (Supabase) atualizada junto:** soma as marcas de cardio apagado dos dois lados e tira a atividade.
- O cardio livre continua sem contar como treino da semana / sequência.
  Arquivos: `utils/cardioStats.js`, `components/cardio/CardioHistory.jsx`, `cardio/CardioLive.jsx`, `share/ShareStudio.jsx`, `student/StudentProfile.jsx`, `student/DiaryEntryCard.jsx`, `utils/workout.js`, `utils/merge.js`, `supabase/functions/student/merge.js`, `App.jsx`
- Cache v78.

## v79 — cardio etapa 3: o professor vê o cardio do aluno
- **Ficha do aluno (resumo):** bloco **Cardio** abaixo do Rendimento ("N atividades no mês" · última atividade); só aparece se o aluno tem cardio.
- Abre a mesma tela "Seu cardio" (totais, km por semana, recordes, gráfico, percursos), sem Gravar/Apagar/Compartilhar.
- **Comentar a atividade:** frases prontas ou texto livre; chega pro aluno como recado ("Sobre a sua corrida de 5,2 km de segunda (14/12): …"). O recado guarda `cardioId`/`note`; na lista a atividade fica "· comentado".
- **Lista de alunos:** cardio de hoje no status ("✓ corrida 5,2 km hoje" ou "✓ feito hoje · 54 min + corrida 5,2 km").
- Função do aluno (Supabase) sem mudança.
  Arquivos: `cardio/CardioHistory.jsx`, `professor/FichaV3.jsx`, `professor/AlunosV3.jsx`, `App.jsx`
- Cache v79.

## v80 — professor também apaga cardio do aluno
- Na tela de cardio do aluno (ficha › Cardio), cada atividade tem **Apagar atividade** (com confirmação). Usa a mesma marca `removedCardio` do aluno: sai do histórico e dos recordes e não volta pela cópia do celular.
  Arquivos: `cardio/CardioHistory.jsx`, `App.jsx`
- Cache v80.

## v81 — foto do painel no cardio manual
- No registro manual (esteira, bike, elíptico, ou GPS que não pegou), botão opcional **Foto do painel**: comprovante; nada é lido da foto.
- A foto é comprimida no aparelho (720 px, JPEG) e sobe pela função do aluno (ação `cardioPhoto`) pro bucket público `cardio-photos` (só JPEG, até 500 KB, nome aleatório na pasta do aluno). A atividade guarda só o link — o cadastro e o armazenamento do aparelho não incham.
- Sem conexão na hora de salvar: a atividade fica sem a foto e o aluno é avisado.
- A foto aparece no detalhe da atividade e como miniatura na lista (aluno e professor). Compartilhar abre em **Números** sobre a foto.
  Arquivos: `utils/cardioStats.js`, `cardio/CardioLive.jsx`, `cardio/CardioHistory.jsx`, `share/ShareStudio.jsx`, `supabase/functions/student/index.ts`, `App.jsx`
- Cache v81.

## v82 — calorias (estimativa de gasto)
- **Onde:** fim do treino (muda com o "como foi"), resumo do cardio, Diário (por dia), Perfil › **Calorias** (hoje, semana, gasto em repouso e total estimado do dia), chave **Mostrar calorias** no card (Números) e linha na ficha do aluno pro professor.
- **Conta (utils/calories.js):** peso da última reavaliação (senão anamnese). Musculação por METs do Compendium (3,5 / 5,0 / 6,0) escolhidos pela densidade (séries por minuto) e pelo esforço, sobre o tempo total. Corrida/caminhada/esteira com km: equações do ACSM pela velocidade; bike, ergométrica e elíptico: METs pela velocidade ou pelo esforço. Repouso: Mifflin-St Jeor (precisa de altura, idade e sexo).
- A kcal fica guardada na sessão e na atividade de cardio ao salvar; treinos antigos são estimados na hora. No card do treino vai só a musculação.
- Sempre com "~" e aviso de estimativa (±20–30%); o app não diz quanto comer (nutricionista).
  Arquivos: utils/calories.js (novo), utils/workout.js, App.jsx, student/FimV3.jsx, student/DiaryEntryCard.jsx, student/StudentProfile.jsx, cardio/CardioLive.jsx, share/ShareStudio.jsx, professor/FichaV3.jsx
- Cache v82.

## v83 — metas novas (etapa 1)
- **Tipos:** carga, repetições, distância numa atividade, tempo numa distância (1/5/10/21 km), km no mês, treinos no mês, peso corporal e medida. O valor atual sai do que o app já guarda (séries, cardio, sessões, reavaliações). Prazo e "por que essa meta?" opcionais. Metas antigas viram "carga".
- **Detalhe da meta:** anel de progresso, quanto falta, previsão pelo ritmo dos últimos 90 dias (ou do mês), gráfico com a linha da meta e as datas dos marcos 25/50/75/100%.
- **Comemoração:** ao passar de um marco abre uma tela com Compartilhar (uma vez por marco; guardado em goal.seen).
- **Cards:** "Rumo à meta" (barra + quanto falta) e "Meta batida", modos Card e Números.
- **Hoje:** lembrete quando o treino do dia tem o exercício de uma meta; toca e abre a meta.
  Arquivos: utils/goals.js (novo), student/GoalsV3.jsx (novo), student/StudentProfile.jsx, student/HojeV3.jsx, share/ShareStudio.jsx, App.jsx
- Cache v83.

## v84 — metas etapa 2: professor, check-in do dia e desafios da semana
- **Professor e metas:** bloco "Metas" na ficha do aluno abre as metas dele (detalhe completo). Parabenizar (frases prontas ou texto) vira recado ligado à meta (goalId). Sugerir meta usa o mesmo formulário e chega como recado com goalSuggest; o aluno toca em "Aceitar meta" e ela entra nas metas dele (suggested: true). Por recado de propósito: o sync do aluno sobrescreve goals inteiro.
- **Check-in do dia:** no Hoje, sono / energia / dor em 3 toques (recoveryLog[aluno][data].feel, que já sincroniza por data). Dor forte mostra "Avisar o prof". Na ficha: último check-in, quantos dos 7 dias e alerta de dor forte.
- **Desafios da semana:** treinar a meta semanal da ficha (padrão 3), cardio (alvo em minutos pela média das 4 semanas anteriores +10%, ou 1 atividade) e check-in em 5 dias. Alvos calculados só com o que veio antes da semana. Os 3 batidos = selo; Perfil › Desafios e selos. Tudo recalculado do histórico (nada guardado), a partir da semana de 14/dez.
  Arquivos: utils/weekly.js (novo), student/WeeklyV3.jsx (novo), student/GoalsV3.jsx, student/HojeV3.jsx, student/StudentProfile.jsx, student/StudentMessages.jsx, professor/FichaV3.jsx, App.jsx
- Cache v84.

## v85 — repaginada visual (lista limpa, sem caixas)
- **Perfil:** sem a grade de caixas e o cartão da carteirinha. Topo com foto e nome (abre a carteirinha), faixa de números e seções em lista: Progresso (Evolução com mini gráfico, Recordes, Metas, Corpo, Desafios e selos, Conquistas), Histórico (Diário, Resumo da semana, Cardio, Calorias) e Mais (Carteirinha, Selo, Indicar amigo, Ajustes). O Selo saiu de Ajustes.
- **Evolução:** gráfico refeito (linha da carga de cada treino com área, recordes marcados, tocar/arrastar mostra o valor do dia). Antes eram degraus do recorde e o último ponto ficava solto. Sem caixas nos números.
- **Antes e depois:** comparar deslizando (divisor arrastável) ou lado a lado; escolher as datas do antes e do agora; quanto mudou de peso e medidas entre elas. Medidas em lista.
- **Trocar treino:** gaveta por cima das abas (antes ficava por baixo), lista limpa, escolhido com ✓, dias que faltam com ponto, feitos apagados.
- **Hoje, metas, desafios, calorias:** linhas com fio em vez de cartões.
  Arquivos: student/StudentProfile.jsx, student/EvolutionV3.jsx, student/BodyPhotos.jsx, student/HojeV3.jsx, student/GoalsV3.jsx, student/WeeklyV3.jsx
- Cache v85.

## v86 — lista limpa no resto do app
- **Aluno:** recado do professor no exercício (treino), combinado fixado nos Recados e aviso de reavaliação no Hoje viram texto com fio prateado à esquerda, sem caixa.
- **Professor:** Ficha (Aula hoje entre fios; Rendimento, calorias, Cardio, Metas e Check-in numa seção Acompanhamento em lista; exercícios fora da conta e séries na edição sem caixa), Alunos (Precisa de atenção em linhas; última série do aluno ao vivo com fio), Rendimento, Modo aula e Mais em lista.
- Ficam com fundo só os controles: campos de carga/reps, gavetas, barra de ações em lote e o alerta clínico.
  Arquivos: App.jsx, student/WorkoutInline.jsx, student/WorkoutV3.jsx, student/StudentMessages.jsx, professor/FichaV3.jsx, professor/AlunosV3.jsx, professor/RendimentoV3.jsx, professor/AulaV3.jsx, professor/MaisV3.jsx
- Cache v86.

## v87 — selo alinhado, carteirinha prateada que inclina e vira, ícones no Perfil
- **Selo:** CANCIO CLUB e TREINOS · PROGRESSÃO na mesma faixa do anel, pontinhos no meio dela (selo de baixar e selo em SVG da carteirinha/boas-vindas).
- **Carteirinha:** só o cartão prateado, deitado. Inclina com o giroscópio (iPhone pede permissão no 1º toque) ou com o mouse, com brilho que acompanha; um toque vira frente/verso (verso: treinos do mês em quadriculado).
- **Compartilhar carteirinha:** Story 1080×1920 ou Figurinha PNG transparente, do lado que está aparecendo.
- **Perfil:** ícone redondo em cada linha; ícones novos target, camera, medal, book, flame, card, seal, userPlus.
  Arquivos: student/MemberCard.jsx, share/LogoCard.jsx, shared/Icon.jsx, student/StudentProfile.jsx
- Cache v87.

## v88 — carteirinha vira lisa no celular
- A inclinação (giroscópio) e a virada ficam em camadas separadas: antes a inclinação mudava a cada quadro e reiniciava a animação da virada, que travava no celular.
- O lado escondido some exatamente quando o cartão fica de perfil (curva simétrica de 0,6 s, troca aos 300 ms): no Safari não vaza mais o lado espelhado.
- Toque no cartão sem destaque cinza nem zoom de toque duplo.
  Arquivos: student/MemberCard.jsx
- Cache v88.

## v89 — semana pelo dia em que treinou, resumo da corrida alinhado, escolher o que compartilhar
- **Resumo da semana (card):** cada linha é o dia do calendário em que o treino foi feito; antes era o dia da ficha (treino de segunda feito na quinta caía na segunda).
- **Diário e card do treino:** dia sem nome próprio vira "Treino de segunda" (antes só "Segunda", que parecia a data).
- **Resumo da corrida:** km, tempo e ritmo em fonte estreita e alinhados pela base; número comprido (2:05:00) diminui e não invade a coluna do lado. Percurso: degradê em coordenadas da tela (trecho reto não some mais).
- **Compartilhar:** dia com treino e cardio pergunta o que compartilhar (Hoje e Diário).
  Arquivos: App.jsx, utils/workout.js, cardio/CardioLive.jsx
- Cache v89.

## v90 — formatos e figurinhas novas no Compartilhar, revisão de todos os cards
- **Formatos do Card:** Story, Post (4:5), Quadrado (1:1), Cartão (cantos arredondados, fundo transparente) e Sem fundo (só as letras, em branco com sombra). O app acha o conteúdo do card e reenquadra; o globo de marca d'água é redesenhado em cada tamanho.
- **Figurinhas novas (treino e cardio):** Faixa (linha com 3 números), Gigante (número principal enorme) e Selo (redondo, no estilo do selo do Club). Sem foto, saem cortadas no tamanho do conteúdo.
- **Letras brancas ou escuras** em toda figurinha transparente (escuras pra foto clara).
- **Revisão dos cards:** topo da Semana, Recorde e Descanso dentro da área segura do story; sequência do Descanso acima do campo de resposta; números longos encolhem pra caber ("3h 52min"); nomes das Pastilhas numa coluna; rodapés dentro da área segura.
  Arquivos: share/ShareStudio.jsx
- Cache v90.

## v91 — ícones novos no Perfil e o que estava escondido à vista
- **Ícones do Perfil:** preenchidos em prata (degradê das pastilhas) num quadrado escuro arredondado com brilho sutil; 14 desenhos novos (student/ProfileGlyph.jsx). A linha do Cardio no Hoje usa o mesmo estilo.
- **Barra de abas:** o nome aparece embaixo de todos os ícones (Hoje, Treino, Recados, Perfil), não só na aba aberta.
- **Botões à vista:** "Ver os exercícios" (Hoje) vira pílula com contorno; "Trocar" (Treino) vira botão com ícone; "Fazer" da reavaliação vira pílula branca.
  Arquivos: student/ProfileGlyph.jsx (novo), StudentProfile.jsx, TabBarV3.jsx, HojeV3.jsx, WorkoutV3.jsx, WorkoutInline.jsx, App.jsx
- Cache v91.

## v92 — o aluno monta o próprio treino extra
- **Montar meu treino** (Hoje, embaixo do Cardio, e na troca de treino): nome, exercícios da ficha do aluno, da biblioteca do app (por grupo) ou escritos à mão; séries (−/+) e repetições (6 a 20); reordenar e tirar. "Salvar e treinar agora" abre o treino direto.
- Fica guardado como o dia "livre" da ficha: treinar, séries, recordes, Diário e compartilhar funcionam igual. Um treino extra por aluno (editar ou apagar).
- Vale direto: o professor recebe um recado com o treino ("Montei um treino extra: …").
- **Sincronização:** função student (merge.js) aceita do aluno a lista do dia "livre" e o nome dele, somando o histórico; a ficha do professor continua protegida. No app, o dia "livre" usa a cópia mais nova (planAt).
  Arquivos: student/OwnWorkoutBuilder.jsx (novo), student/ProfileGlyph.jsx, student/HojeV3.jsx, App.jsx, utils/merge.js, supabase/functions/student/merge.js
- Cache v92.

## v93 — treinar junto
- **Treinar junto** (Hoje e Perfil): um aluno mostra um código de 4 letras (vale 10 min), o outro digita no celular dele. O código serve pra mais de um parceiro (grupo conta).
- Cada um vê do outro só o primeiro nome, a foto e o treino do dia. Treino em grupo no mesmo dia conta uma vez.
- No Perfil: contador, parceiros e últimos treinos juntos; nova trilha "Treinos juntos" nas Conquistas (1, 5, 10, 25); card "Treino junto Nº X" no compartilhar; recado pro professor de quem digitou o código.
- **Servidor:** função student ganha juntoStart/juntoJoin/juntoStatus (together.js). O servidor grava o registro nas fichas de todos e assina (HMAC); na sincronização só volta registro com assinatura válida. Código errado conta no limite de tentativas.
  Arquivos: student/TogetherV3.jsx (novo), student/ProfileGlyph.jsx, student/HojeV3.jsx, student/StudentProfile.jsx, student/AchievementsV3.jsx, share/ShareStudio.jsx, App.jsx, supabase/functions/student/{index.ts, merge.js, together.js}
- Cache v93.

## v94 — treinar junto com treino de verdade e Meus treinos
- **Treinar junto:** quem mostra o código escolhe o treino dos dois (o de hoje, um dos Meus treinos ou um montado na hora). O código leva o treino; quem digita recebe uma cópia e começa direto. Cada um registra as próprias cargas.
- Conta no perfil, nas Conquistas e no card só quando o aluno termina o treino (ou registra um cardio) naquele dia. O recado pro professor sai no fim do treino.
- **Card:** o card separado de treino junto saiu; o card do treino (e do cardio) do dia ganha a faixa "Treino junto · com Bia" com as fotos. No formato sem fundo as fotos ficam coloridas.
- **Meus treinos:** o aluno guarda vários treinos montados (antes era um treino extra só), pra repetir quando quiser; aparecem no Trocar treino. Dá pra sugerir um treino ao professor como modelo: chega recado e ele aparece no topo dos Modelos (Revisar e salvar · Descartar).
- **Servidor:** a função student aceita os treinos do aluno ("o_…"), os nomes deles e as marcas (ownWk); juntoStart guarda o treino escolhido e juntoJoin devolve pro parceiro.
  Arquivos: student/TogetherV3.jsx, student/OwnWorkoutBuilder.jsx, student/HojeV3.jsx, professor/BibliotecaV3.jsx, share/ShareStudio.jsx, utils/ownWorkouts.js (novo), utils/merge.js, App.jsx, supabase/functions/student/{index.ts, merge.js, together.js}
- Cache v94.

## v95 — cards de compartilhar redesenhados na medida de cada formato
- **Formatos:** Story, Quadrado, Cartão e Sem fundo (o Post saiu). Antes o app desenhava o story e encolhia; agora o conteúdo é desenhado na medida de cada formato, em todos os cards (treino, cardio, meta, recorde, membro, descanso e semana).
- Nome longo sai inteiro, letras maiores, treino de 10 exercícios numa lista só (o que não couber vira "+ N exercícios"); exercício sem carga mostra "3×15" em vez de "0 kg"; no cardio quadrado o percurso vai ao lado ou embaixo dos números, conforme o traçado.
- **Figurinhas:** Números, Pastilhas e Rota saem recortadas (antes era uma folha 1080×1920 quase vazia); Pastilhas com letra maior; sobre a foto, tudo fica na parte de baixo pra não cobrir o rosto. Novo "Tirar foto" pra voltar ao sem fundo.
  Arquivos: share/ShareStudio.jsx, share/cardFormats.js (novo)
- Cache v95.

## v96 — cards da v95 junto com o visual novo (A2)
- A v95 foi publicada a partir de uma cópia sem o visual A2 (PRs 2 a 11, de 21/dez) e tirou esse visual do ar por alguns minutos em 28/dez. Esta versão junta os dois.
- Cache v96.

## v97 — correções: treinar junto, conversa, volume, tela cheia e reavaliação
- **Treinar junto:** o segundo treino do dia com o mesmo parceiro não avisava quem mostrou o código e a tela travava em "Esperando o parceiro". Agora avisa, dá pra começar sem esperar e o código continua valendo depois de sair da tela. A cópia de hoje aparece em Trocar treino e a tela Hoje aceita outro treino depois do primeiro ("Fazer outro").
- **Servidor:** duas gravações quase juntas na mesma ficha não se apagam mais; as reavaliações dos dois lados são somadas.
- **Conversa:** cabeçalho preso no topo também no lado do professor (e com o teclado do iPhone aberto).
- **Volume:** cada série vale 1 no músculo principal e 0,5 nos que ajudam. Prescrito = só a ficha; feito = tudo que o aluno registrou. Vínculo claramente errado pelo nome (Flexão plantar, Pull down) é corrigido na conta, sem mexer na ficha.
- **Tela cheia:** setas ao lado do exercício, séries feitas à vista (tocar corrige), kg e reps lado a lado, ações da série numa linha só. Cabe sem rolar em celular baixo.
- **Reavaliação:** linha própria no Perfil, com a data da próxima; formulário com os valores anteriores; o professor registra pela ficha do aluno.
  Arquivos: App.jsx, student/{TogetherV3,HojeV3,FocusMode,WorkoutInline,Reassessment,StudentProfile,StudentMessages,ProfileGlyph,WeekSummary,EvolutionV3}.jsx, professor/{ProfInbox,FichaV3,ExercisePageV3,TemplateEditorV3}.jsx, utils/{volumeCalculator,catalogMatch}.js, supabase/functions/student/{index.ts, merge.js, together.js}
- Cache v97.

## v98 — etiquetas e mensalidades (só o professor)
- **Etiquetas na ficha do aluno:** título (Membro fundador ou Membro, aparece na carteirinha) e pagamento (Pagante, Cortesia ou Pausado, só o professor vê). Uma coisa não depende da outra: dá pra ser fundador e cortesia.
- Sem etiqueta de título, vale o número: 0001 a 0005 são fundadores, só pra quem entrou até 31/12/2026. Fundador e Primeira-dama seguem fixos.
- **Mensalidades (em Mais):** valor e data combinada por aluno, sem vencimento padrão. Grupos: atrasados, falta combinar a data, vencem em até 7 dias, em dia, cortesia, pausados. Recebido e a receber por mês.
- "Recebi" registra o pagamento e pede a próxima data (15 dias, 1 mês, 3 meses, outra ou sem data). Dá pra apagar um lançamento errado. "Lembrar" abre a conversa com o texto pronto; só vai se o professor enviar.
- Aviso na tela Alunos só quando tem alguém atrasado.
- **Servidor:** a função student não manda `billing` pro celular do aluno, e o aluno não consegue alterar.
  Arquivos: utils/billing.js (novo), professor/MensalidadesV3.jsx (novo), utils/members.js, utils/demoData.js, professor/{AlunosV3,MaisV3,ProfInbox}.jsx, student/StudentMessages.jsx, App.jsx, supabase/functions/student/merge.js
- Cache v98.

## v99 — o app lembra do pagamento no lugar do professor
- **Lembrete automático (Mensalidades):** o professor coloca a chave Pix e liga uma vez. Começa desligado.
- **Aluno pagante com data combinada:** aviso na tela Hoje a partir de 3 dias antes, com valor, chave Pix pra copiar, "Já paguei" e "Preciso mudar a data" (abre a conversa com o texto começado). Também em Perfil, Ajustes. Nada do treino é bloqueado. Cortesia, pausado e sem etiqueta não veem nada.
- **Professor:** quem tocou em "Já paguei" vai pro grupo "Disseram que pagaram", com Recebi e Não caiu. O lembrete para até o professor responder.
- **Celular:** a função push avisa às 09:00, 3 dias antes, no dia, 2 dias depois e uma vez por semana até 4 semanas, sem o valor no texto. Só pra quem ligou os avisos.
- **Servidor:** ação `bill` na função student (só leitura); configuração na linha `billing` da tabela cancio. Anotação e histórico continuam só com o professor.
  Arquivos: utils/billing.js, student/PagamentoV3.jsx (novo), professor/MensalidadesV3.jsx, shared/AvisosV3.jsx, student/StudentProfile.jsx, App.jsx, supabase/functions/student/{index.ts, bill.js}, supabase/functions/push/{index.ts, bill.js}
- Cache v99.

## v100 — contagem do plano no Hoje e o app levando o aluno a instalar e ligar os avisos
- **Contagem:** o pagante vê sempre no Hoje quantos dias faltam pra renovar o plano, com valor e data. Nos 3 últimos dias ganha destaque. Continua dependendo do Lembrete automático ligado.
- **Ativar o app:** cartão no Hoje, em dois passos: tela inicial e avisos. No Android o botão instala direto (quando o navegador permite); no iPhone mostra o passo a passo. Dentro do Instagram, pede pra abrir no navegador. A janela abre sozinha na primeira vez e depois no máximo uma vez por semana. Quem desligou os avisos de propósito não é chamado de novo. Sai o convite antigo, que aparecia uma vez só.
- **Correção:** o mesmo aparelho pode receber avisos de professor e de aluno. Antes o último a ligar tirava o outro.
  Arquivos: student/{AtivarV3.jsx (novo), PagamentoV3.jsx, StudentProfile.jsx}, utils/{install.js (novo), push.js, billing.js}, shared/AvisosV3.jsx, professor/MensalidadesV3.jsx, App.jsx, supabase/functions/push/index.ts, supabase/migrations/20261228160000_push_um_aparelho_dois_lados.sql
- Cache v100.

## v101 — contagem do plano separada do lembrete automático
- O pagante com data combinada vê sempre quantos dias faltam pra renovar, com valor e data. O Lembrete automático liga só a cobrança: chave Pix, "Já paguei", "Renovação em aberto" depois da data e avisos no celular.
  Arquivos: utils/billing.js, student/PagamentoV3.jsx, professor/MensalidadesV3.jsx, App.jsx, supabase/functions/{student,push}/bill.js
- Cache v101.

## v102 — contagem discreta, com destaque na última semana
- Longe da data, o Hoje mostra só uma linha discreta ("Seu plano renova em 29 dias"), que abre os detalhes. Faltando 7 dias ou menos vira cartão, com o número grande, valor e data. Os avisos no celular não mudam.
  Arquivos: utils/billing.js, student/PagamentoV3.jsx, professor/MensalidadesV3.jsx
- Cache v102.

## v103 — mais opções de cardio
- Entram escada, remo e pular corda (academia) e natação, vôlei, futebol, luta, dança e "Outro", com o nome escrito pelo aluno. Cada uma pede só o que mede: andares na escada, metros no remo e na natação, só o tempo nas demais. Vale no registro, no histórico (abas próprias, totais e recordes), no card, no diário e nas calorias estimadas.
- Cardio da ficha: se o professor escreve "Escada", o aluno anota os andares.
- Elíptico ganha aba própria no histórico (antes ficava em Outros).
  Arquivos: utils/{gps.js, cardioStats.js, calories.js, workout.js}, cardio/{CardioLive.jsx, CardioHistory.jsx}, share/{ShareStudio.jsx, cardFormats.js}, student/{CardioV3.jsx, DiaryEntryCard.jsx}, professor/{AlunosV3.jsx, DayToolsV3.jsx}, App.jsx
- Cache v103.

## v104 — registrar cardio de um dia que passou
- No cardio livre, o "Já fiz" pergunta quando foi: hoje, ontem ou um dos 5 dias antes. A atividade entra na data certa no histórico, no diário e no card, e o recorde compara só com o que veio até aquele dia. O cardio da ficha continua na data do próprio dia.
  Arquivos: cardio/CardioLive.jsx, App.jsx
- Cache v104.

## v105 — periodização: ciclo de força por exercício e fases da divisão de treino
- **Periodizar o exercício:** em levantamento terra, agachamento, supino e barra fixa, o professor informa o máximo e o app monta 8 semanas (técnica, volume, leve, força, pesado e teste). Cada semana tem forma, séries, repetições e carga, tudo editável. As formas vêm do leque de cada movimento: com pausa, em déficit, descida lenta, nos blocos, velocidade, sumô, romeno e outras. Na barra fixa a conta usa o peso do corpo e mostra só a carga extra.
- **No treino:** o exercício abre na forma da semana, com o jeito de fazer e a carga pronta. A semana só avança quando o exercício é treinado. Cada forma guarda o próprio histórico: recorde e evolução do exercício normal não se misturam com as variações.
- **Fases da divisão:** a ficha pode ter fases com semanas contadas, e a seguinte entra sozinha na segunda-feira. A fase nova começa como cópia, superior e inferior, empurrar/puxar/pernas, corpo todo ou em branco. O ciclo continua de uma fase pra outra. O que sai da ficha mantém o histórico e vai pras fases arquivadas.
- Lembrete do treino usa a ficha da fase e da semana. Correção: a barra de abas não cobre mais os botões do treino em tela cheia antes da primeira série.
  Arquivos: utils/{period.js (novo), cycles.js (novo), records.js, rendimento.js, streak.js, workout.js}, professor/{PeriodizarV3.jsx (novo), FasesV3.jsx (novo), DayToolsV3.jsx, ExercisePageV3.jsx}, student/{CycleNote.jsx (novo), FocusMode.jsx, HojeV3.jsx, StudentProfile.jsx, WorkoutInline.jsx, WorkoutV3.jsx}, App.jsx, supabase/functions/push/{index.ts, period.js (novo)}
- Cache v105.
