import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import LessonForm from "@/components/lesson-form";

const Search = z.object({
  materia: z.string().optional().default(""),
  topico: z.string().optional().default(""),
  subtopico: z.string().optional().default(""),
});

export const Route = createFileRoute("/_authenticated/admin/aulas/nova")({
  head: () => ({ meta: [{ title: "Nova aula · Admin" }] }),
  validateSearch: (s) => Search.parse(s),
  component: NovaAulaPage,
});

function NovaAulaPage() {
  const { materia, topico, subtopico } = Route.useSearch();
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Nova aula</h1>
      <LessonForm
        initial={{ materia, topico, subtopico: subtopico || null, titulo: "", descricao: "", video_url: "", conteudo_md: "", ordem: 0, publicada: false }}
        onSaved={(id) => nav({ to: "/admin/aulas/$aulaId", params: { aulaId: id } })}
      />
    </div>
  );
}
