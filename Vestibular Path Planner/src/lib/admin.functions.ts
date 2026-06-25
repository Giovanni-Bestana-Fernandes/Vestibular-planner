import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isAdminEmail } from "@/lib/admin";
import { z } from "zod";

function assertAdmin(claims: Record<string, unknown>) {
  const email = (claims?.email as string | undefined) ?? null;
  if (!isAdminEmail(email)) {
    throw new Error("Forbidden: admin only");
  }
}

export const listContentGaps = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    assertAdmin(context.claims);
    const { supabase } = context;
    const [{ data: topicos }, { data: aulas }] = await Promise.all([
      supabase.from("topicos_curriculo").select("materia, vestibular, topico, subtopico, peso"),
      supabase.from("aulas").select("materia, topico, subtopico, publicada"),
    ]);

    const aulasMap = new Map<string, number>();
    (aulas ?? []).forEach((a) => {
      if (!a.publicada) return;
      const key = `${a.materia}||${a.topico}||${a.subtopico ?? ""}`;
      aulasMap.set(key, (aulasMap.get(key) ?? 0) + 1);
    });

    return (topicos ?? []).map((t) => {
      const key = `${t.materia}||${t.topico}||${t.subtopico ?? ""}`;
      const count = aulasMap.get(key) ?? 0;
      return {
        ...t,
        aulas: count,
        status: count === 0 ? "lacuna" : count === 1 ? "parcial" : "coberto",
      };
    });
  });

const ListAllLessonsInput = z.object({ materia: z.string().optional() });
export const listAllLessons = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ListAllLessonsInput.parse(d ?? {}))
  .handler(async ({ data, context }) => {
    assertAdmin(context.claims);
    let q = context.supabase
      .from("aulas")
      .select("id, materia, topico, subtopico, titulo, publicada, ordem, updated_at")
      .order("materia")
      .order("topico")
      .order("ordem");
    if (data.materia) q = q.eq("materia", data.materia);
    const { data: aulas } = await q;
    return aulas ?? [];
  });

const UpsertLessonInput = z.object({
  id: z.string().uuid().optional(),
  materia: z.string().min(1),
  topico: z.string().min(1),
  subtopico: z.string().nullable(),
  titulo: z.string().min(1).max(200),
  descricao: z.string().max(500).nullable(),
  video_url: z.string().url().nullable().or(z.literal("")),
  conteudo_md: z.string().default(""),
  ordem: z.number().int().default(0),
  publicada: z.boolean().default(false),
});

export const upsertLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => UpsertLessonInput.parse(d))
  .handler(async ({ data, context }) => {
    assertAdmin(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const row = { ...data, video_url: data.video_url || null };
    const res = data.id
      ? await supabaseAdmin.from("aulas").update(row).eq("id", data.id).select("id").single()
      : await supabaseAdmin.from("aulas").insert(row).select("id").single();
    if (res.error) throw new Error(res.error.message);
    return { id: res.data.id };
  });

const DeleteLessonInput = z.object({ id: z.string().uuid() });
export const deleteLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => DeleteLessonInput.parse(d))
  .handler(async ({ data, context }) => {
    assertAdmin(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("aulas").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGetLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    assertAdmin(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: aula } = await supabaseAdmin.from("aulas").select("*").eq("id", data.id).maybeSingle();
    const { data: exercicios } = await supabaseAdmin
      .from("aula_exercicios")
      .select("*")
      .eq("aula_id", data.id)
      .order("ordem");
    return { aula, exercicios: exercicios ?? [] };
  });

const UpsertExerciseInput = z.object({
  id: z.string().uuid().optional(),
  aula_id: z.string().uuid(),
  enunciado: z.string().min(1),
  alternativas: z.record(z.string(), z.string()),
  correta: z.string().min(1).max(4),
  explicacao: z.string().nullable(),
  ordem: z.number().int().default(0),
});

export const upsertExercise = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => UpsertExerciseInput.parse(d))
  .handler(async ({ data, context }) => {
    assertAdmin(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const res = data.id
      ? await supabaseAdmin.from("aula_exercicios").update(data).eq("id", data.id).select("id").single()
      : await supabaseAdmin.from("aula_exercicios").insert(data).select("id").single();
    if (res.error) throw new Error(res.error.message);
    return { id: res.data.id };
  });

export const deleteExercise = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    assertAdmin(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("aula_exercicios").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    assertAdmin(context.claims);
    const { supabase } = context;
    const [{ data: aulas }, { data: topicos }] = await Promise.all([
      supabase.from("aulas").select("id, publicada, materia"),
      supabase.from("topicos_curriculo").select("materia, topico, subtopico"),
    ]);
    const publicadas = (aulas ?? []).filter((a) => a.publicada).length;
    const total = (aulas ?? []).length;
    const totalTopicos = (topicos ?? []).length;
    const lacunas = (topicos ?? []).filter((t) => {
      return !(aulas ?? []).some(
        (a) => a.publicada && a.materia === t.materia && (a as { topico?: string }).topico !== undefined,
      );
    }).length;
    return { publicadas, total, totalTopicos, lacunas };
  });
