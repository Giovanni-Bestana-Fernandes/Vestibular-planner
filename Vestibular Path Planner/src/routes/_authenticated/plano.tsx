import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  generateStudyPlan,
  getLatestPlan,
  getSubjectLevels,
} from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Sparkles, RefreshCw, ArrowRight } from "lucide-react";
import { z } from "zod";


const SearchSchema = z.object({ fromDiagnostico: z.boolean().optional() });

export const Route = createFileRoute("/_authenticated/plano")({
  head: () => ({ meta: [{ title: "Meu plano · Trilha" }] }),
  validateSearch: (s) => SearchSchema.parse(s),
  component: PlanoPage,
});

type PlanPayload = {
  resumo: string;
  semanas: Array<{
    numero: number;
    foco: string;
    blocos: Array<{ dia: string; materia: string; topico: string; minutos: number; tipo: string }>;
  }>;
  dicas: string[];
};

function PlanoPage() {
  const { fromDiagnostico } = Route.useSearch();
  const getPlan = useServerFn(getLatestPlan);
  const getLevels = useServerFn(getSubjectLevels);
  const gen = useServerFn(generateStudyPlan);

  const [plan, setPlan] = useState<PlanPayload | null>(null);
  const [levels, setLevels] = useState<Array<{ materia: string; nivel: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = async () => {
    setLoading(true);
    const [p, l] = await Promise.all([getPlan({}), getLevels({})]);
    setPlan((p?.payload as PlanPayload) ?? null);
    setLevels(l);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (fromDiagnostico && !plan && !generating) {
      regenerate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDiagnostico]);

  const regenerate = async () => {
    setGenerating(true);
    try {
      const { payload } = await gen({});
      setPlan(payload as PlanPayload);
      toast.success("Novo plano gerado!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao gerar plano");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-20 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10 space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sua trilha de estudos</h1>
          <p className="mt-1 text-muted-foreground">Personalizada com base no seu diagnóstico e preferências.</p>
        </div>
        <Button onClick={regenerate} disabled={generating} variant="outline">
          {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Gerar novo plano
        </Button>
      </div>

      {levels.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="font-semibold">Seu nível por matéria</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {levels.map((l) => (
              <div key={l.materia}>
                <div className="flex justify-between text-sm">
                  <span>{l.materia}</span>
                  <span className="font-medium">{l.nivel}/100</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-accent transition-all"
                    style={{ width: `${l.nivel}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {generating && !plan && (
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent" />
          <p className="mt-4 text-muted-foreground">IA construindo sua trilha personalizada...</p>
        </div>
      )}

      {!plan && !generating && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-accent" />
          <p className="mt-3 font-medium">Você ainda não tem um plano</p>
          <p className="mt-1 text-sm text-muted-foreground">Gere sua primeira trilha personalizada com IA.</p>
          <Button onClick={regenerate} className="mt-4">Gerar plano</Button>
        </div>
      )}

      {plan && (
        <>
          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="font-semibold">Resumo</h2>
            <p className="mt-2 text-muted-foreground">{plan.resumo}</p>
            {plan.dicas?.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm">
                {plan.dicas.map((d, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-accent">•</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {plan.semanas?.map((s) => (
            <section key={s.numero} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 flex items-baseline justify-between">
                <h3 className="text-lg font-semibold">Semana {s.numero}</h3>
                <span className="text-sm text-muted-foreground">{s.foco}</span>
              </div>
              <div className="space-y-2">
                {s.blocos.map((b, i) => (
                  <Link
                    key={i}
                    to="/curso/$materia"
                    params={{ materia: b.materia }}
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm transition hover:border-accent"
                  >
                    <span className="w-12 font-medium uppercase text-accent">{b.dia}</span>
                    <span className="font-semibold">{b.materia}</span>
                    <span className="text-muted-foreground">— {b.topico}</span>
                    <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-xs">
                      {b.tipo} · {b.minutos}min
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}

              </div>
            </section>
          ))}
        </>
      )}
    </main>
  );
}
