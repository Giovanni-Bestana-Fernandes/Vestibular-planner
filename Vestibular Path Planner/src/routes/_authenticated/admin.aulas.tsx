import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listAllLessons, deleteLesson } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import { MATERIAS } from "@/lib/vestibulares";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/aulas")({
  head: () => ({ meta: [{ title: "Aulas · Admin" }] }),
  component: AulasAdmin,
});

type Row = Awaited<ReturnType<ReturnType<typeof useServerFn<typeof listAllLessons>>>>[number];

function AulasAdmin() {
  const list = useServerFn(listAllLessons);
  const del = useServerFn(deleteLesson);
  const [rows, setRows] = useState<Row[]>([]);
  const [materia, setMateria] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    list({ data: { materia: materia || undefined } }).then((r) => {
      setRows(r);
      setLoading(false);
    });
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [materia]);

  const remove = async (id: string) => {
    if (!confirm("Excluir esta aula?")) return;
    await del({ data: { id } });
    toast.success("Aula removida");
    load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Aulas</h1>
          <p className="mt-1 text-muted-foreground">Catálogo completo da plataforma.</p>
        </div>
        <Link to="/admin/aulas/nova" search={{ materia: "", topico: "", subtopico: "" }}>
          <Button><Plus className="mr-2 h-4 w-4" /> Nova aula</Button>
        </Link>
      </header>

      <select value={materia} onChange={(e) => setMateria(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
        <option value="">Todas</option>
        {MATERIAS.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-accent" /></div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-left">
              <tr>
                <th className="px-4 py-3">Matéria</th>
                <th className="px-4 py-3">Tópico</th>
                <th className="px-4 py-3">Título</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-3">{r.materia}</td>
                  <td className="px-4 py-3">{r.topico}{r.subtopico && ` · ${r.subtopico}`}</td>
                  <td className="px-4 py-3 font-medium">{r.titulo}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${r.publicada ? "bg-emerald-500/10 text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                      {r.publicada ? "publicada" : "rascunho"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link to="/admin/aulas/$aulaId" params={{ aulaId: r.id }}>
                        <Button variant="ghost" size="sm"><Pencil className="h-4 w-4" /></Button>
                      </Link>
                      <Button variant="ghost" size="sm" onClick={() => remove(r.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Sem aulas ainda. Crie a primeira.</p>}
        </div>
      )}
    </div>
  );
}
