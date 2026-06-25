# Trilha — Plataforma de cursos + Admin de conteúdo

Transformar o app numa plataforma de cursos navegável por matéria, com aulas (vídeo + texto + exercícios), streak de dias estudados, métricas de desempenho e um painel admin que mostra as lacunas de conteúdo com base num currículo de referência por vestibular.

## 1. Modelo de dados (nova migration)

Tabelas novas em `public` (todas com GRANT + RLS + policies):

- `topicos_curriculo` — currículo de referência fixo
  - `materia` text, `vestibular` text, `topico` text, `subtopico` text, `peso` int
  - Leitura pública (`TO anon, authenticated` SELECT). Escrita só admin.
- `aulas` — conteúdo cadastrado pelo admin
  - `materia`, `topico`, `subtopico`, `titulo`, `descricao`, `video_url` (text, opcional), `conteudo_md` (text), `ordem` int, `publicada` bool
  - Leitura para `authenticated`. Escrita só admin (allowlist via server fn).
- `aula_exercicios`
  - `aula_id` fk, `enunciado`, `alternativas` jsonb, `correta` text, `explicacao`, `ordem`
  - Mesmas policies de `aulas`.
- `progresso_aulas` — por usuário
  - `user_id`, `aula_id`, `status` ('iniciada'|'concluida'), `concluida_em`, `tempo_segundos`
  - RLS `auth.uid() = user_id`.
- `exercicio_respostas`
  - `user_id`, `exercicio_id`, `escolhida`, `correta` bool, `respondida_em`
  - RLS por user.
- `study_streaks`
  - `user_id` pk, `current_streak`, `longest_streak`, `last_active_date`
  - Atualizado por uma RPC `register_study_activity()` chamada quando o usuário conclui aula ou exercício.

Migration inclui seed do `topicos_curriculo` para Fuvest, Unicamp, Unesp, Enem, Provão Paulista nas 6 matérias principais (linhas de exemplo cobrindo os grandes tópicos — admin pode expandir depois).

## 2. Admin por allowlist

- `src/lib/admin.ts` exporta `ADMIN_EMAILS = ['email-do-usuario@...']` (peço o email na hora de implementar).
- Helper `isAdminEmail(email)` usado no client (gate de UI) e nos server fns (autorização real).
- Server fns admin checam `context.claims.email` contra a allowlist antes de qualquer escrita.

## 3. Server functions novas (`src/lib/courses.functions.ts`, `src/lib/admin.functions.ts`)

Usuário:

- `listSubjectsOverview` — para cada matéria do usuário: nível atual (`subject_levels`), nº de aulas concluídas / total publicadas, próxima aula sugerida.
- `listLessons({ materia })` — lista de aulas publicadas + status de progresso do usuário.
- `getLesson({ aulaId })` — aula + exercícios + respostas anteriores.
- `submitExercise({ exercicioId, escolhida })` — grava resposta, chama `register_study_activity` (atualiza streak), recalcula nível da matéria.
- `completeLesson({ aulaId })` — marca conclusão + streak.
- `getDashboardStats` — streak atual, maior streak, aulas concluídas na semana, minutos estudados, % por matéria.

Admin (todas com check de allowlist):

- `listContentGaps` — junta `topicos_curriculo` (filtrando pelos vestibulares ativos entre os usuários) com `aulas` agrupadas por `materia/topico/subtopico`; retorna lacunas (0 aulas), cobertura parcial (<2) e cobertas.
- `createLesson`, `updateLesson`, `deleteLesson`.
- `createExercise`, `updateExercise`, `deleteExercise`.
- `listAllLessons({ materia })`.

## 4. Integração com o plano de estudo existente

Em `src/routes/_authenticated/plano.tsx`, cada bloco do plano que cita uma matéria vira link para `/curso/$materia`. Quando o bloco menciona um tópico que já tem aula publicada, link direto para `/curso/$materia/aula/$aulaId` (match simples por `topico` no título do bloco; fallback para a lista da matéria).

## 5. Novas rotas

Usuário (sob `_authenticated/`):

- `/dashboard` — substitui o atual destino pós-login. Cards: streak (chama de fogo), aulas concluídas na semana, nível por matéria (barras), CTA "continuar de onde parou", atalho para o plano.
- `/curso/$materia` — header com nível + progresso, lista de aulas agrupadas por tópico, badge "concluída".
- `/curso/$materia/aula/$aulaId` — player de vídeo (iframe YouTube/Vimeo a partir do `video_url`), conteúdo em markdown, lista de exercícios com correção imediata, botão "marcar como concluída".

Admin (sob `_authenticated/admin/`, com guard de allowlist redirecionando não-admins):

- `/admin` — visão geral: total de aulas, matérias com menos cobertura, link para gaps.
- `/admin/lacunas` — tabela por matéria/vestibular mostrando tópicos sem aula (vermelho), com 1 aula (amarelo), com 2+ (verde). Filtros por matéria e vestibular. Botão "criar aula para este tópico" leva pré-preenchido.
- `/admin/aulas` — CRUD de aulas (lista, criar, editar, despublicar).
- `/admin/aulas/$aulaId/exercicios` — CRUD de exercícios da aula.

## 6. Navegação

Sidebar (shadcn `Sidebar`) na shell autenticada com: Dashboard, Plano, Matérias (expand com as 6), Perfil. Item "Admin" só aparece se o email do usuário está na allowlist.

## 7. Streak — regra

`register_study_activity(user_id)` (RPC SECURITY DEFINER):

- Se `last_active_date = hoje`: nada.
- Se `last_active_date = ontem`: `current_streak += 1`.
- Senão: `current_streak = 1`.
- Sempre atualiza `longest_streak = greatest(longest_streak, current_streak)` e `last_active_date = hoje`.

Disparado por `submitExercise` e `completeLesson` — não por simples login.

## 8. Fora de escopo desta iteração

- Upload de vídeo (só URL de YouTube/Vimeo).
- Sistema de comentários/dúvidas nas aulas.
- Editor rico — admin escreve markdown direto num `<textarea>` com preview.
- Re-geração automática do plano ao concluir aulas (mantém o botão manual existente no /perfil).

## 9. Detalhes técnicos

- Todas as server fns autenticadas usam `requireSupabaseAuth`; admin fns checam `context.claims.email` contra `ADMIN_EMAILS` e jogam 403.
- `topicos_curriculo` tem policy SELECT `TO authenticated` (sem anon — rotas são todas autenticadas).
- RPC `register_study_activity` é `SECURITY DEFINER` com `search_path = public` e recebe `user_id` do middleware (não do client).
- Recalcular nível da matéria após exercício: média ponderada simples entre nível diagnóstico inicial e % de acerto nas últimas N respostas da matéria (N=20).
- Player de vídeo: helper que detecta YouTube/Vimeo na URL e monta o embed; sem libs externas.
- Markdown: `react-markdown` + `remark-gfm` (instalar via `bun add`).
- Sidebar segue o padrão shadcn já documentado, com `collapsible="icon"`.
- Seed do currículo entra na própria migration (INSERTs após CREATE TABLE) — conteúdo de referência, não dados de usuário.  
Gamificação além de streak (pontos, badges).
- &nbsp;

Antes de implementar vou pedir seu email para entrar na `ADMIN_EMAILS`.