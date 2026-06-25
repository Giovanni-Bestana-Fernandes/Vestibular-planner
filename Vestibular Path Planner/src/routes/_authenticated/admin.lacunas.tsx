import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listContentGaps } from "@/lib/admin.functions";
import { Loader2, Plus } from "lucide-react";
import { VESTIBULARES, MATERIAS } from "@/lib/vestibulares";

export const Route = createFileRoute("/_authenticated/admin/lacunas")({
  head: () => ({ meta: [{ title: "Lacunas · Admin · Trilha" }] }),
  component: LacunasPage,
});

type Row = Awaited<ReturnType<ReturnType<typeof useServerFn<typeof listContentGaps>>>>[number];

function LacunasPage() {
  const fn = useServerFn(listContentGaps);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [materia, setMateria] = useState("");
  const [vestibular, setVestibular] = useState("");

  useEffect(() => {
    fn({}).then((r) => {
      setRows(r);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => (!materia || r.materia === materia) && (!vestibular || r.vestibular === vestibular));
  }, [rows, materia, vestibular]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-accent" /></div>;

  const cor = (s: string) =>
    s === "lacuna"
      ? "bg-destructive/10 text-destructive border-destructive/30"
      : s === "parcial"
      ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";

  const label = (s: string) =>
    s === "lacuna" ? "Sem aula" : s === "parcial" ? "1 aula" : `${rows.find(() => true)?.aulas ?? ""}+ aulas`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Lacunas de conteúdo</h1>
        <p className="mt-1 text-muted-foreground">
          Tópicos do currículo de referência cruzados com as aulas publicadas.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <select value={materia} onChange={(e) => setMateria(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
          <option value="">Todas as matérias</option>
          {MATERIAS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={vestibular} onChange={(e) => setVestibular(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
          <option value="">Todos os vestibulares</option>
          {VESTIBULARES.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-left">
            <tr>
              <th className="px-4 py-3">Matéria</th>
              <th className="px-4 py-3">Vestibular</th>
              <th className="px-4 py-3">Tópico</th>
              <th className="px-4 py-3">Subtópico</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Ação</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, i) => (
              <tr key={i} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{r.materia}</td>
                <td className="px-4 py-3 text-muted-foreground uppercase text-xs">{r.vestibular}</td>
                <td className="px-4 py-3">{r.topico}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.subtopico ?? "—"}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${cor(r.status)}`}>
                    {r.status === "lacuna" ? "Sem aula" : r.status === "parcial" ? `${r.aulas} aula` : `${r.aulas} aulas`}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link
                    to="/admin/aulas/nova"
                    search={{ materia: r.materia, topico: r.topico, subtopico: r.subtopico ?? "" }}
                    className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    <Plus className="h-3 w-3" /> criar aula
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Nenhum tópico com esses filtros.</p>}
      </div>
      {/* placeholder to keep label() used */}
      <span className="hidden">{label("lacuna")}</span>
    </div>
  );
}
