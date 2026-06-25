import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPreferences, savePreferences } from "@/lib/ai.functions";
import { VESTIBULARES, MATERIAS, CURSOS } from "@/lib/vestibulares";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({ meta: [{ title: "Perfil · Trilha" }] }),
  component: Perfil,
});

function Perfil() {
  const nav = useNavigate();
  const save = useServerFn(savePreferences);
  const load = useServerFn(getPreferences);

  const [vestibulares, setVestibulares] = useState<string[]>([]);
  const [curso, setCurso] = useState<string>("");
  const [horas, setHoras] = useState<number>(15);
  const [dataProva, setDataProva] = useState<string>("");
  const [foco, setFoco] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    load({}).then((p) => {
      if (p) {
        setVestibulares(p.vestibulares ?? []);
        setCurso(p.curso_alvo ?? "");
        setHoras(p.horas_semana ?? 15);
        setDataProva(p.data_prova ?? "");
        setFoco(p.materias_foco ?? []);
      }
    });
  }, [load]);

  const toggle = (arr: string[], v: string) => arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];

  const onSave = async () => {
    if (vestibulares.length === 0) return toast.error("Escolha pelo menos um vestibular");
    setLoading(true);
    try {
      await save({
        data: {
          vestibulares,
          curso_alvo: curso || null,
          horas_semana: horas,
          data_prova: dataProva || null,
          materias_foco: foco,
        },
      });
      toast.success("Preferências salvas. Gere um novo plano para aplicar!");
      nav({ to: "/plano" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Suas preferências</h1>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
        <h2 className="font-semibold">Vestibulares</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {VESTIBULARES.map((v) => (
            <label key={v.id} className="flex items-center gap-3 rounded-lg border border-border p-2 hover:bg-secondary/40 cursor-pointer">
              <Checkbox checked={vestibulares.includes(v.id)} onCheckedChange={() => setVestibulares(toggle(vestibulares, v.id))} />
              <span className="text-sm">{v.nome}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
        <div>
          <Label>Curso pretendido</Label>
          <Select value={curso} onValueChange={setCurso}>
            <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              {CURSOS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Horas por semana: {horas}h</Label>
          <Slider value={[horas]} min={3} max={60} step={1} onValueChange={(v) => setHoras(v[0])} className="mt-2" />
        </div>

        <div>
          <Label htmlFor="dp">Data do vestibular</Label>
          <Input id="dp" type="date" value={dataProva} onChange={(e) => setDataProva(e.target.value)} className="mt-1" />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-3">
        <h2 className="font-semibold">Matérias com foco extra</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {MATERIAS.map((m) => (
            <label key={m} className="flex items-center gap-3 rounded-lg border border-border p-2 hover:bg-secondary/40 cursor-pointer">
              <Checkbox checked={foco.includes(m)} onCheckedChange={() => setFoco(toggle(foco, m))} />
              <span className="text-sm">{m}</span>
            </label>
          ))}
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => nav({ to: "/diagnostico" })}>Refazer diagnóstico</Button>
        <Button onClick={onSave} disabled={loading}>{loading ? "Salvando..." : "Salvar"}</Button>
      </div>
    </main>
  );
}
