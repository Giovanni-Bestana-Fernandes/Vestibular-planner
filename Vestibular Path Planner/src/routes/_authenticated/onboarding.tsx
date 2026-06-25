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

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Configurar trilha · Trilha" }] }),
  component: Onboarding,
});

function Onboarding() {
  const nav = useNavigate();
  const save = useServerFn(savePreferences);
  const load = useServerFn(getPreferences);

  const [step, setStep] = useState(0);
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

  const toggle = (arr: string[], v: string) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];

  const next = () => setStep((s) => s + 1);
  const back = () => setStep((s) => s - 1);

  const finish = async () => {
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
      nav({ to: "/diagnostico" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Vamos personalizar sua trilha</h1>
      <p className="mt-2 text-muted-foreground">Passo {step + 1} de 4</p>

      <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
        {step === 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Quais vestibulares você quer prestar?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {VESTIBULARES.map((v) => (
                <label key={v.id} className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-secondary/50 cursor-pointer">
                  <Checkbox
                    checked={vestibulares.includes(v.id)}
                    onCheckedChange={() => setVestibulares(toggle(vestibulares, v.id))}
                  />
                  <span>{v.nome}</span>
                </label>
              ))}
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Qual curso/carreira você pretende?</h2>
            <Select value={curso} onValueChange={setCurso}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {CURSOS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Quantas horas por semana você pode estudar?</h2>
              <p className="mt-1 text-sm text-muted-foreground">{horas} horas/semana</p>
              <Slider value={[horas]} min={3} max={60} step={1} onValueChange={(v) => setHoras(v[0])} className="mt-4" />
            </div>
            <div>
              <Label htmlFor="dp">Data do vestibular (opcional)</Label>
              <Input id="dp" type="date" value={dataProva} onChange={(e) => setDataProva(e.target.value)} className="mt-1" />
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Matérias com foco extra (opcional)</h2>
            <p className="text-sm text-muted-foreground">Marque as que você quer priorizar.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {MATERIAS.map((m) => (
                <label key={m} className="flex items-center gap-3 rounded-lg border border-border p-2 hover:bg-secondary/50 cursor-pointer">
                  <Checkbox
                    checked={foco.includes(m)}
                    onCheckedChange={() => setFoco(toggle(foco, m))}
                  />
                  <span className="text-sm">{m}</span>
                </label>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8 flex justify-between">
          <Button variant="ghost" onClick={back} disabled={step === 0}>Voltar</Button>
          {step < 3 ? (
            <Button onClick={next}>Próximo</Button>
          ) : (
            <Button onClick={finish} disabled={loading}>
              {loading ? "Salvando..." : "Salvar e fazer diagnóstico"}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
