import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listLessons } from "@/lib/courses.functions";
import { BookOpen, CheckCircle2, Loader2, PlayCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/curso/$materia")({
  head: ({ params }) => ({ meta: [{ title: `${decodeURIComponent(params.materia)} · Trilha` }] }),
  component: CursoPage,
});

function CursoPage() {
  const { materia } = Route.useParams();
  const decoded = decodeURIComponent(materia);
  const list = useServerFn(listLessons);
  const [aulas, setAulas] = useState<Awaited<ReturnType<typeof list>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    list({ data: { materia: decoded } }).then((a) => {
      setAulas(a);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decoded]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  // Agrupa por tópico
  const porTopico = new Map<string, typeof aulas>();
  aulas.forEach((a) => {
    const arr = porTopico.get(a.topico) ?? [];
    arr.push(a);
    porTopico.set(a.topico, arr);
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-8">
      <header>
        <p className="text-sm text-muted-foreground">Matéria</p>
        <h1 className="text-3xl font-bold tracking-tight">{decoded}</h1>
      </header>

      {aulas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-accent" />
          <p className="mt-3 font-medium">Ainda não há aulas publicadas nessa matéria.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            O admin está preparando o conteúdo.
          </p>
        </div>
      ) : (
        Array.from(porTopico.entries()).map(([topico, lista]) => (
          <section key={topico} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="font-semibold">{topico}</h2>
            <div className="mt-3 divide-y divide-border">
              {lista.map((a) => (
                <Link
                  key={a.id}
                  to="/curso/$materia/aula/$aulaId"
                  params={{ materia: decoded, aulaId: a.id }}
                  className="flex items-center gap-3 py-3 transition hover:text-accent"
                >
                  {a.status === "concluida" ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <PlayCircle className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{a.titulo}</p>
                    {a.subtopico && (
                      <p className="text-xs text-muted-foreground">{a.subtopico}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
