import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { upsertLesson } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MATERIAS } from "@/lib/vestibulares";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export type LessonInitial = {
  id?: string;
  materia: string;
  topico: string;
  subtopico: string | null;
  titulo: string;
  descricao: string | null;
  video_url: string;
  conteudo_md: string;
  ordem: number;
  publicada: boolean;
};

export default function LessonForm({
  initial,
  onSaved,
}: {
  initial: LessonInitial;
  onSaved: (id: string) => void;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const save = useServerFn(upsertLesson);

  const setF = <K extends keyof LessonInitial>(k: K, v: LessonInitial[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setSaving(true);
    try {
      const { id } = await save({
        data: {
          id: form.id,
          materia: form.materia,
          topico: form.topico,
          subtopico: form.subtopico || null,
          titulo: form.titulo,
          descricao: form.descricao || null,
          video_url: form.video_url || "",
          conteudo_md: form.conteudo_md,
          ordem: form.ordem,
          publicada: form.publicada,
        },
      });
      toast.success("Aula salva");
      onSaved(id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Matéria</Label>
          <select
            value={form.materia}
            onChange={(e) => setF("materia", e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="">Selecione</option>
            {MATERIAS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <Label>Tópico</Label>
          <Input value={form.topico} onChange={(e) => setF("topico", e.target.value)} />
        </div>
        <div>
          <Label>Subtópico (opcional)</Label>
          <Input value={form.subtopico ?? ""} onChange={(e) => setF("subtopico", e.target.value)} />
        </div>
        <div>
          <Label>Ordem</Label>
          <Input type="number" value={form.ordem} onChange={(e) => setF("ordem", parseInt(e.target.value || "0"))} />
        </div>
      </div>
      <div>
        <Label>Título</Label>
        <Input value={form.titulo} onChange={(e) => setF("titulo", e.target.value)} />
      </div>
      <div>
        <Label>Descrição</Label>
        <Input value={form.descricao ?? ""} onChange={(e) => setF("descricao", e.target.value)} />
      </div>
      <div>
        <Label>URL do vídeo (YouTube ou Vimeo)</Label>
        <Input value={form.video_url} onChange={(e) => setF("video_url", e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
      </div>
      <div>
        <Label>Conteúdo (Markdown)</Label>
        <textarea
          value={form.conteudo_md}
          onChange={(e) => setF("conteudo_md", e.target.value)}
          rows={10}
          className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm font-mono"
          placeholder="# Título&#10;&#10;Texto da aula em **markdown**..."
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.publicada} onChange={(e) => setF("publicada", e.target.checked)} />
        Publicada (visível aos alunos)
      </label>
      <div className="flex justify-end">
        <Button onClick={submit} disabled={saving || !form.materia || !form.topico || !form.titulo}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Salvar
        </Button>
      </div>
    </div>
  );
}
