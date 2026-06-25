import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminStats } from "@/lib/admin.functions";
import { BookOpen, AlertTriangle, Layers, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Admin · Trilha" }] }),
  component: AdminHome,
});

function AdminHome() {
  const fn = useServerFn(adminStats);
  const [s, setS] = useState<Awaited<ReturnType<typeof fn>> | null>(null);
  useEffect(() => {
    fn({}).then(setS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!s) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-accent" /></div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Painel admin</h1>
        <p className="mt-1 text-muted-foreground">Gerencie o catálogo da plataforma.</p>
      </header>
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><BookOpen className="h-4 w-4" /> Aulas publicadas</div>
          <div className="mt-2 text-4xl font-bold">{s.publicadas}</div>
          <div className="text-xs text-muted-foreground">de {s.total} cadastradas</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Layers className="h-4 w-4" /> Tópicos no currículo</div>
          <div className="mt-2 text-4xl font-bold">{s.totalTopicos}</div>
        </div>
        <Link to="/admin/lacunas" className="rounded-2xl border border-border bg-card p-5 transition hover:border-destructive">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><AlertTriangle className="h-4 w-4 text-destructive" /> Lacunas estimadas</div>
          <div className="mt-2 text-4xl font-bold text-destructive">{s.lacunas}</div>
          <div className="text-xs text-muted-foreground">ver detalhes →</div>
        </Link>
      </section>
      <div className="flex gap-3">
        <Link to="/admin/lacunas" className="rounded-lg border border-border px-4 py-2 text-sm hover:border-accent">Ver lacunas</Link>
        <Link to="/admin/aulas" className="rounded-lg border border-border px-4 py-2 text-sm hover:border-accent">Gerenciar aulas</Link>
      </div>
    </div>
  );
}
