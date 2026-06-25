import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getDashboardStats, listSubjectsOverview } from "@/lib/courses.functions";
import { Flame, Trophy, BookOpenCheck, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · Trilha" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const getStats = useServerFn(getDashboardStats);
  const getOverview = useServerFn(listSubjectsOverview);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getStats>> | null>(null);
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof getOverview>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getStats({}), getOverview({})]).then(([s, o]) => {
      setStats(s);
      setOverview(o);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const ultimaMateria =
    (stats.ultimaAula as { aulas?: { materia?: string; titulo?: string } } | null)?.aulas?.materia;
  const ultimaTitulo =
    (stats.ultimaAula as { aulas?: { materia?: string; titulo?: string } } | null)?.aulas?.titulo;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Bem-vindo de volta</h1>
        <p className="mt-1 text-muted-foreground">Continue sua trilha de onde parou.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Flame className="h-4 w-4 text-orange-500" /> Sequência atual
          </div>
          <div className="mt-2 text-4xl font-bold">{stats.streak.current_streak}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            dias seguidos estudando
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Trophy className="h-4 w-4 text-amber-500" /> Maior sequência
          </div>
          <div className="mt-2 text-4xl font-bold">{stats.streak.longest_streak}</div>
          <div className="mt-1 text-xs text-muted-foreground">recorde pessoal</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BookOpenCheck className="h-4 w-4 text-accent" /> Aulas concluídas
          </div>
          <div className="mt-2 text-4xl font-bold">{stats.aulasNaSemana}</div>
          <div className="mt-1 text-xs text-muted-foreground">nos últimos 7 dias</div>
        </div>
      </section>

      {ultimaMateria && (
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Continue de onde parou</p>
              <p className="mt-1 text-lg font-semibold">{ultimaTitulo}</p>
              <p className="text-sm text-muted-foreground">{ultimaMateria}</p>
            </div>
            <Link to="/curso/$materia" params={{ materia: ultimaMateria }}>
              <Button>
                Retomar <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Seu desempenho por matéria</h2>
          <Link to="/plano">
            <Button variant="ghost" size="sm">
              Ver plano <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
        </div>
        {overview.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Faça o diagnóstico para ver seu desempenho.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {overview.map((o) => (
              <Link
                key={o.materia}
                to="/curso/$materia"
                params={{ materia: o.materia }}
                className="rounded-xl border border-border p-4 transition hover:border-accent"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold">{o.materia}</span>
                  <span className="text-sm font-medium">{o.nivel}/100</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-accent" style={{ width: `${o.nivel}%` }} />
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  {o.concluidas} de {o.total} aulas concluídas
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
