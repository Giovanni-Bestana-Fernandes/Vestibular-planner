import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const listSubjectsOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: levels }, { data: aulas }, { data: progresso }] = await Promise.all([
      supabase.from("subject_levels").select("materia, nivel").eq("user_id", userId),
      supabase.from("aulas").select("id, materia").eq("publicada", true),
      supabase.from("progresso_aulas").select("aula_id, status").eq("user_id", userId),
    ]);

    const concluidasPorAula = new Map<string, boolean>();
    (progresso ?? []).forEach((p) => concluidasPorAula.set(p.aula_id, p.status === "concluida"));

    const porMateria = new Map<string, { total: number; concluidas: number }>();
    (aulas ?? []).forEach((a) => {
      const b = porMateria.get(a.materia) ?? { total: 0, concluidas: 0 };
      b.total += 1;
      if (concluidasPorAula.get(a.id)) b.concluidas += 1;
      porMateria.set(a.materia, b);
    });

    const levelsMap = new Map((levels ?? []).map((l) => [l.materia, l.nivel]));
    const materias = Array.from(
      new Set([...(levels ?? []).map((l) => l.materia), ...porMateria.keys()]),
    );

    return materias.map((m) => ({
      materia: m,
      nivel: levelsMap.get(m) ?? 0,
      total: porMateria.get(m)?.total ?? 0,
      concluidas: porMateria.get(m)?.concluidas ?? 0,
    }));
  });

const ListLessonsInput = z.object({ materia: z.string() });
export const listLessons = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ListLessonsInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: aulas } = await supabase
      .from("aulas")
      .select("id, titulo, descricao, topico, subtopico, ordem")
      .eq("materia", data.materia)
      .eq("publicada", true)
      .order("topico")
      .order("ordem");
    const ids = (aulas ?? []).map((a) => a.id);
    const { data: prog } = ids.length
      ? await supabase
          .from("progresso_aulas")
          .select("aula_id, status")
          .eq("user_id", userId)
          .in("aula_id", ids)
      : { data: [] };
    const statusMap = new Map((prog ?? []).map((p) => [p.aula_id, p.status]));
    return (aulas ?? []).map((a) => ({ ...a, status: statusMap.get(a.id) ?? null }));
  });

const GetLessonInput = z.object({ aulaId: z.string().uuid() });
export const getLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => GetLessonInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: aula, error } = await supabase
      .from("aulas")
      .select("*")
      .eq("id", data.aulaId)
      .eq("publicada", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!aula) throw new Error("Aula não encontrada");

    const [{ data: exercicios }, { data: respostas }, { data: progresso }] = await Promise.all([
      supabase
        .from("aula_exercicios")
        .select("id, enunciado, alternativas, correta, explicacao, ordem")
        .eq("aula_id", data.aulaId)
        .order("ordem"),
      supabase
        .from("exercicio_respostas")
        .select("exercicio_id, escolhida, correta")
        .eq("user_id", userId),
      supabase
        .from("progresso_aulas")
        .select("status")
        .eq("user_id", userId)
        .eq("aula_id", data.aulaId)
        .maybeSingle(),
    ]);

    const respMap = new Map((respostas ?? []).map((r) => [r.exercicio_id, r]));
    return {
      aula,
      exercicios: (exercicios ?? []).map((e) => ({
        ...e,
        minhaResposta: respMap.get(e.id) ?? null,
      })),
      progresso: progresso?.status ?? null,
    };
  });

const SubmitExerciseInput = z.object({
  exercicioId: z.string().uuid(),
  escolhida: z.string().min(1).max(4),
});
export const submitExercise = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SubmitExerciseInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: ex } = await supabase
      .from("aula_exercicios")
      .select("correta, explicacao, aula_id")
      .eq("id", data.exercicioId)
      .maybeSingle();
    if (!ex) throw new Error("Exercício não encontrado");

    const correta = ex.correta === data.escolhida;

    await supabase.from("exercicio_respostas").insert({
      user_id: userId,
      exercicio_id: data.exercicioId,
      escolhida: data.escolhida,
      correta,
    });

    // streak
    await supabase.rpc("register_study_activity");

    // recalcula nível: pega matéria da aula
    const { data: aulaInfo } = await supabase
      .from("aulas")
      .select("materia")
      .eq("id", ex.aula_id)
      .maybeSingle();

    if (aulaInfo) {
      // últimas 20 respostas nessa matéria
      const { data: respRecentes } = await supabase
        .from("exercicio_respostas")
        .select("correta, aula_exercicios!inner(aula_id, aulas!inner(materia))")
        .eq("user_id", userId)
        .eq("aula_exercicios.aulas.materia", aulaInfo.materia)
        .order("respondida_em", { ascending: false })
        .limit(20);

      if (respRecentes && respRecentes.length > 0) {
        const ok = respRecentes.filter((r) => r.correta).length;
        const novo = Math.round((ok / respRecentes.length) * 100);

        const { data: nivelAtual } = await supabase
          .from("subject_levels")
          .select("nivel")
          .eq("user_id", userId)
          .eq("materia", aulaInfo.materia)
          .maybeSingle();

        // média entre nível diagnóstico e desempenho recente
        const blend = nivelAtual ? Math.round((nivelAtual.nivel + novo) / 2) : novo;

        await supabase
          .from("subject_levels")
          .upsert(
            { user_id: userId, materia: aulaInfo.materia, nivel: blend },
            { onConflict: "user_id,materia" },
          );
      }
    }

    return { correta, explicacao: ex.explicacao };
  });

const CompleteLessonInput = z.object({ aulaId: z.string().uuid() });
export const completeLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => CompleteLessonInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await supabase.from("progresso_aulas").upsert(
      {
        user_id: userId,
        aula_id: data.aulaId,
        status: "concluida",
        concluida_em: new Date().toISOString(),
      },
      { onConflict: "user_id,aula_id" },
    );
    await supabase.rpc("register_study_activity");
    return { ok: true };
  });

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const semanaAtras = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

    const [{ data: streak }, { data: concluidasSemana }, { data: levels }, { data: ultima }] =
      await Promise.all([
        supabase
          .from("study_streaks")
          .select("current_streak, longest_streak, last_active_date")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("progresso_aulas")
          .select("id")
          .eq("user_id", userId)
          .eq("status", "concluida")
          .gte("concluida_em", semanaAtras),
        supabase.from("subject_levels").select("materia, nivel").eq("user_id", userId),
        supabase
          .from("progresso_aulas")
          .select("aula_id, aulas(materia, titulo)")
          .eq("user_id", userId)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

    return {
      streak: streak ?? { current_streak: 0, longest_streak: 0, last_active_date: null },
      aulasNaSemana: concluidasSemana?.length ?? 0,
      niveis: levels ?? [],
      ultimaAula: ultima ?? null,
    };
  });
