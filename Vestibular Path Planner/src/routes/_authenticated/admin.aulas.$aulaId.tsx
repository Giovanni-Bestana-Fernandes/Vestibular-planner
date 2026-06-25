import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminGetLesson, upsertExercise, deleteExercise } from "@/lib/admin.functions";
import LessonForm from "@/components/lesson-form";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Trash2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/aulas/$aulaId")({
  head: () => ({ meta: [{ title: "Editar aula · Admin" }] }),
  component: EditAulaPage,
});

type Data = Awaited<ReturnType<ReturnType<typeof useServerFn<typeof adminGetLesson>>>>;

function EditAulaPage() {
  const { aulaId } = Route.useParams();
  const get = useServerFn(adminGetLesson);
  const upEx = useServerFn(upsertExercise);
  const delEx = useServerFn(deleteExercise);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    get({ data: { id: aulaId } }).then((d) => {
      setData(d);
      setLoading(false);
    });
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [aulaId]);

  const addExercise = async () => {
    await upEx({
      data: {
        aula_id: aulaId,
        enunciado: "Nova questão",
        alternativas: { A: "", B: "", C: "", D: "", E: "" },
        correta: "A",
        explicacao: "",
        ordem: data?.exercicios.length ?? 0,
      },
    });
    toast.success("Exercício adicionado");
    load();
  };

  const removeEx = async (id: string) => {
    if (!confirm("Excluir exercício?")) return;
    await delEx({ data: { id } });
    load();
  };

  if (loading || !data || !data.aula) {
    return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-accent" /></div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-6 py-8">
      <Link to="/admin/aulas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-accent">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">Editar aula</h1>
      <LessonForm
        initial={{
          id: data.aula.id,
          materia: data.aula.materia,
          topico: data.aula.topico,
          subtopico: data.aula.subtopico,
          titulo: data.aula.titulo,
          descricao: data.aula.descricao,
          video_url: data.aula.video_url ?? "",
          conteudo_md: data.aula.conteudo_md,
          ordem: data.aula.ordem,
          publicada: data.aula.publicada,
        }}
        onSaved={() => load()}
      />

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Exercícios</h2>
          <Button size="sm" onClick={addExercise}><Plus className="mr-2 h-4 w-4" /> Adicionar</Button>
        </div>
        <div className="mt-4 space-y-4">
          {data.exercicios.map((ex) => (
            <ExerciseEditor key={ex.id} ex={ex} onChanged={load} onDelete={() => removeEx(ex.id)} />
          ))}
          {data.exercicios.length === 0 && <p className="text-sm text-muted-foreground">Nenhum exercício ainda.</p>}
        </div>
      </section>
    </div>
  );
}

function ExerciseEditor({
  ex,
  onChanged,
  onDelete,
}: {
  ex: Data["exercicios"][number];
  onChanged: () => void;
  onDelete: () => void;
}) {
  const upEx = useServerFn(upsertExercise);
  const [enunciado, setEnunciado] = useState(ex.enunciado);
  const [alts, setAlts] = useState<Record<string, string>>(ex.alternativas as Record<string, string>);
  const [correta, setCorreta] = useState(ex.correta);
  const [explicacao, setExplicacao] = useState(ex.explicacao ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await upEx({ data: { id: ex.id, aula_id: ex.aula_id, enunciado, alternativas: alts, correta, explicacao, ordem: ex.ordem } });
      toast.success("Exercício salvo");
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border p-4">
      <textarea value={enunciado} onChange={(e) => setEnunciado(e.target.value)} className="w-full rounded border border-border bg-background p-2 text-sm" rows={2} />
      <div className="mt-2 space-y-1">
        {["A","B","C","D","E"].map((l) => (
          <div key={l} className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-xs">
              <input type="radio" checked={correta === l} onChange={() => setCorreta(l)} /> {l}
            </label>
            <input
              value={alts[l] ?? ""}
              onChange={(e) => setAlts({ ...alts, [l]: e.target.value })}
              className="flex-1 rounded border border-border bg-background p-2 text-sm"
              placeholder={`Alternativa ${l}`}
            />
          </div>
        ))}
      </div>
      <textarea value={explicacao} onChange={(e) => setExplicacao(e.target.value)} placeholder="Explicação" className="mt-2 w-full rounded border border-border bg-background p-2 text-sm" rows={2} />
      <div className="mt-2 flex justify-between">
        <Button variant="ghost" size="sm" onClick={onDelete}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        <Button size="sm" onClick={save} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar</Button>
      </div>
    </div>
  );
}
