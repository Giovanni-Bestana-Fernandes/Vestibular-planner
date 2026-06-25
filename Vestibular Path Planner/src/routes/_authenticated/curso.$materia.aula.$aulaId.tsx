import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { completeLesson, getLesson, submitExercise } from "@/lib/courses.functions";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, ArrowLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toEmbedUrl } from "@/lib/video";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/curso/$materia/aula/$aulaId")({
  head: () => ({ meta: [{ title: "Aula · Trilha" }] }),
  component: AulaPage,
});

type LessonData = Awaited<ReturnType<ReturnType<typeof useServerFn<typeof getLesson>>>>;

function AulaPage() {
  const { materia, aulaId } = Route.useParams();
  const decoded = decodeURIComponent(materia);
  const fetchLesson = useServerFn(getLesson);
  const answer = useServerFn(submitExercise);
  const complete = useServerFn(completeLesson);

  const [data, setData] = useState<LessonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [respostas, setRespostas] = useState<Record<string, { escolhida: string; correta: boolean; explicacao: string | null }>>({});
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    fetchLesson({ data: { aulaId } }).then((d) => {
      setData(d);
      const init: typeof respostas = {};
      d.exercicios.forEach((e) => {
        if (e.minhaResposta) {
          init[e.id] = {
            escolhida: e.minhaResposta.escolhida,
            correta: e.minhaResposta.correta,
            explicacao: e.explicacao,
          };
        }
      });
      setRespostas(init);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aulaId]);

  if (loading || !data) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const embed = data.aula.video_url ? toEmbedUrl(data.aula.video_url) : null;

  const responder = async (exId: string, escolhida: string) => {
    const res = await answer({ data: { exercicioId: exId, escolhida } });
    setRespostas((r) => ({ ...r, [exId]: { escolhida, correta: res.correta, explicacao: res.explicacao } }));
  };

  const marcarConcluida = async () => {
    setCompleting(true);
    try {
      await complete({ data: { aulaId } });
      toast.success("Aula marcada como concluída! 🔥");
      setData({ ...data, progresso: "concluida" });
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
      <Link to="/curso/$materia" params={{ materia: decoded }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-accent">
        <ArrowLeft className="h-4 w-4" /> Voltar para {decoded}
      </Link>

      <header>
        <p className="text-sm text-accent">{data.aula.topico}{data.aula.subtopico && ` · ${data.aula.subtopico}`}</p>
        <h1 className="text-3xl font-bold tracking-tight">{data.aula.titulo}</h1>
        {data.aula.descricao && <p className="mt-2 text-muted-foreground">{data.aula.descricao}</p>}
      </header>

      {embed && (
        <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-black">
          <iframe
            src={embed}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {data.aula.conteudo_md && (
        <article className="prose prose-invert max-w-none rounded-2xl border border-border bg-card p-6 shadow-sm prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-li:text-foreground prose-a:text-accent">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.aula.conteudo_md}</ReactMarkdown>
        </article>
      )}

      {data.exercicios.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="font-semibold">Exercícios</h2>
          <div className="mt-4 space-y-6">
            {data.exercicios.map((ex, i) => {
              const r = respostas[ex.id];
              const alts = ex.alternativas as Record<string, string>;
              return (
                <div key={ex.id}>
                  <p className="font-medium">{i + 1}. {ex.enunciado}</p>
                  <div className="mt-3 space-y-2">
                    {Object.entries(alts).map(([letra, texto]) => {
                      const escolhida = r?.escolhida === letra;
                      const ehCorreta = r && letra === ex.correta;
                      return (
                        <button
                          key={letra}
                          disabled={!!r}
                          onClick={() => responder(ex.id, letra)}
                          className={`w-full rounded-lg border p-3 text-left text-sm transition ${
                            r
                              ? ehCorreta
                                ? "border-emerald-500 bg-emerald-500/10"
                                : escolhida
                                ? "border-destructive bg-destructive/10"
                                : "border-border opacity-60"
                              : "border-border hover:border-accent"
                          }`}
                        >
                          <span className="mr-2 font-semibold">{letra})</span>
                          {texto}
                        </button>
                      );
                    })}
                  </div>
                  {r && (
                    <div className={`mt-2 rounded-lg p-3 text-sm ${r.correta ? "bg-emerald-500/10 text-emerald-200" : "bg-destructive/10 text-destructive"}`}>
                      <strong>{r.correta ? "Correto! " : "Errado. "}</strong>
                      {r.explicacao ?? ex.explicacao}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex justify-end">
        {data.progresso === "concluida" ? (
          <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> Aula concluída
          </span>
        ) : (
          <Button onClick={marcarConcluida} disabled={completing}>
            {completing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Marcar como concluída
          </Button>
        )}
      </div>
    </div>
  );
}
