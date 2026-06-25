import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// ---------- Generate diagnostic test ----------
const GenerateDiagnosticInput = z.object({});

export const generateDiagnostic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => GenerateDiagnosticInput.parse(d ?? {}))
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY ausente");

    // Load prefs
    const { data: prefs } = await supabase
      .from("user_preferences")
      .select("vestibulares, materias_foco, curso_alvo")
      .eq("user_id", userId)
      .maybeSingle();

    const vestibulares: string[] = prefs?.vestibulares ?? ["enem"];
    const materiasFoco: string[] = prefs?.materias_foco ?? [];
    const cursoAlvo: string | null = prefs?.curso_alvo ?? null;

    // Pick subjects: foco first, else default set
    const defaultSet = [
      "Matemática",
      "Português",
      "Redação",
      "Física",
      "Química",
      "Biologia",
      "História",
      "Geografia",
    ];
    const subjects = (materiasFoco.length >= 4 ? materiasFoco : defaultSet).slice(0, 6);

    const { generateText } = await import("ai");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);

    const QuestaoSchema = z.object({
      materia: z.string(),
      enunciado: z.string(),
      alternativas: z.object({
        A: z.string(),
        B: z.string(),
        C: z.string(),
        D: z.string(),
        E: z.string(),
      }),
      correta: z.enum(["A", "B", "C", "D", "E"]),
      explicacao: z.string(),
    });

    const prompt = `Gere uma prova diagnóstica para um estudante brasileiro de vestibular.
Vestibulares de interesse: ${vestibulares.join(", ")}.
${cursoAlvo ? `Curso pretendido: ${cursoAlvo}.` : ""}
Crie EXATAMENTE 2 questões objetivas (A-E) para CADA uma destas matérias: ${subjects.join(", ")}.
Total: ${subjects.length * 2} questões. Varie a dificuldade.
Estilo compatível com os vestibulares informados. Sempre em português do Brasil.
Para cada questão inclua explicação curta da resposta correta.

Responda APENAS com JSON válido (sem markdown, sem texto extra) no formato:
{"questoes":[{"materia":"...","enunciado":"...","alternativas":{"A":"...","B":"...","C":"...","D":"...","E":"..."},"correta":"A","explicacao":"..."}]}`;

    const { text } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      prompt,
    });

    const cleaned = text.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const jsonStart = cleaned.indexOf("{");
    const jsonEnd = cleaned.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1) throw new Error("Resposta da IA sem JSON");
    const parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1));
    const questoes = z.array(QuestaoSchema).parse(parsed.questoes);

    // Create attempt
    const { data: attempt, error: attemptErr } = await supabase
      .from("diagnostic_attempts")
      .insert({ user_id: userId, status: "in_progress" })
      .select("id")
      .single();
    if (attemptErr || !attempt) throw new Error(attemptErr?.message ?? "Falha ao criar tentativa");

    const rows = questoes.map((q, idx) => ({
      attempt_id: attempt.id,
      materia: q.materia,
      enunciado: q.enunciado,
      alternativas: q.alternativas,
      correta: q.correta,
      explicacao: q.explicacao,
      ordem: idx,
    }));

    const { error: insErr } = await supabase.from("diagnostic_questions").insert(rows);
    if (insErr) throw new Error(insErr.message);

    return { attemptId: attempt.id };
  });

// ---------- Grade diagnostic ----------
const GradeInput = z.object({
  attemptId: z.string().uuid(),
  answers: z.array(z.object({ questionId: z.string().uuid(), escolhida: z.string() })),
});

export const gradeDiagnostic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => GradeInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: questions, error: qErr } = await supabase
      .from("diagnostic_questions")
      .select("id, materia, correta")
      .eq("attempt_id", data.attemptId);
    if (qErr || !questions) throw new Error(qErr?.message ?? "Sem questões");

    const byId = new Map(questions.map((q) => [q.id, q]));
    const answerRows = data.answers.map((a) => {
      const q = byId.get(a.questionId);
      return {
        question_id: a.questionId,
        attempt_id: data.attemptId,
        escolhida: a.escolhida,
        correta: q ? q.correta === a.escolhida : false,
      };
    });

    // Upsert answers
    await supabase.from("diagnostic_answers").upsert(answerRows, { onConflict: "question_id" });

    // Compute level per subject
    const buckets = new Map<string, { ok: number; total: number }>();
    for (const a of answerRows) {
      const q = byId.get(a.question_id);
      if (!q) continue;
      const b = buckets.get(q.materia) ?? { ok: 0, total: 0 };
      b.total += 1;
      if (a.correta) b.ok += 1;
      buckets.set(q.materia, b);
    }

    const levelRows = Array.from(buckets.entries()).map(([materia, b]) => ({
      user_id: userId,
      materia,
      nivel: Math.round((b.ok / Math.max(1, b.total)) * 100),
    }));

    if (levelRows.length) {
      await supabase.from("subject_levels").upsert(levelRows, { onConflict: "user_id,materia" });
    }

    await supabase
      .from("diagnostic_attempts")
      .update({ status: "graded", finished_at: new Date().toISOString() })
      .eq("id", data.attemptId);

    return { ok: true, niveis: levelRows };
  });

// ---------- Generate study plan ----------
export const generateStudyPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY ausente");

    const [{ data: prefs }, { data: levels }] = await Promise.all([
      supabase
        .from("user_preferences")
        .select("vestibulares, curso_alvo, horas_semana, data_prova, materias_foco")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase.from("subject_levels").select("materia, nivel").eq("user_id", userId),
    ]);

    if (!prefs) throw new Error("Preencha suas preferências antes.");

    const { generateText } = await import("ai");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);

    const Schema = z.object({
      resumo: z.string(),
      semanas: z.array(
        z.object({
          numero: z.number(),
          foco: z.string(),
          blocos: z.array(
            z.object({
              dia: z.string(),
              materia: z.string(),
              topico: z.string(),
              minutos: z.number(),
              tipo: z.string(),
            }),
          ),
        }),
      ),
      dicas: z.array(z.string()),
    });

    const nivelStr = (levels ?? []).map((l) => `${l.materia}: ${l.nivel}/100`).join("; ") || "sem diagnóstico";
    const semanasTotal = prefs.data_prova
      ? Math.max(
          2,
          Math.min(
            16,
            Math.ceil((new Date(prefs.data_prova).getTime() - Date.now()) / (7 * 24 * 3600 * 1000)),
          ),
        )
      : 8;

    const prompt = `Você é um tutor especialista em vestibulares brasileiros.
Crie um plano de estudo personalizado em português.
Aluno:
- Vestibulares: ${prefs.vestibulares.join(", ")}
- Curso pretendido: ${prefs.curso_alvo ?? "indefinido"}
- Horas por semana disponíveis: ${prefs.horas_semana}
- Data da prova: ${prefs.data_prova ?? "não informada"}
- Matérias com foco extra: ${prefs.materias_foco.join(", ") || "nenhuma"}
- Nível atual por matéria (diagnóstico): ${nivelStr}

Gere exatamente ${Math.min(semanasTotal, 6)} semanas (mostra as primeiras), 4 a 6 blocos por semana, distribuídos entre seg/ter/qua/qui/sex/sáb.
Pese mais matérias com nível baixo e as de foco. Cada bloco tem "tipo" como "teoria", "exercícios" ou "revisão".
Total de minutos por semana próximo de ${prefs.horas_semana * 60}.
Inclua um resumo de 2-3 frases e 3 dicas práticas.`;

    const { text } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      prompt: prompt + `\n\nResponda APENAS com JSON válido no formato: {"resumo":"...","semanas":[{"numero":1,"foco":"...","blocos":[{"dia":"seg","materia":"...","topico":"...","minutos":60,"tipo":"teoria"}]}],"dicas":["..."]}`,
    });
    const cleanedPlan = text.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const s = cleanedPlan.indexOf("{");
    const e = cleanedPlan.lastIndexOf("}");
    if (s === -1 || e === -1) throw new Error("Resposta da IA sem JSON");
    const experimental_output = Schema.parse(JSON.parse(cleanedPlan.slice(s, e + 1)));

    const { data: plan, error } = await supabase
      .from("study_plans")
      .insert({ user_id: userId, payload: experimental_output })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    return { planId: plan.id, payload: experimental_output };
  });

// ---------- Fetch latest plan ----------
export const getLatestPlan = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("study_plans")
      .select("id, payload, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return data;
  });

// ---------- Fetch diagnostic questions ----------
const GetQuestionsInput = z.object({ attemptId: z.string().uuid() });
export const getDiagnosticQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => GetQuestionsInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: questions, error } = await supabase
      .from("diagnostic_questions")
      .select("id, materia, enunciado, alternativas, ordem")
      .eq("attempt_id", data.attemptId)
      .order("ordem", { ascending: true });
    if (error) throw new Error(error.message);
    return questions ?? [];
  });

// ---------- Preferences ----------
const SavePrefsInput = z.object({
  vestibulares: z.array(z.string()).min(1),
  curso_alvo: z.string().nullable(),
  horas_semana: z.number().int().min(1).max(80),
  data_prova: z.string().nullable(),
  materias_foco: z.array(z.string()),
});
export const savePreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SavePrefsInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("user_preferences").upsert(
      {
        user_id: userId,
        ...data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getPreferences = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    return data;
  });

export const getSubjectLevels = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("subject_levels")
      .select("materia, nivel")
      .eq("user_id", userId);
    return data ?? [];
  });
