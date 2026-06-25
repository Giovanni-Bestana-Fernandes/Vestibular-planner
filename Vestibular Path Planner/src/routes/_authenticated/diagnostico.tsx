import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  generateDiagnostic,
  getDiagnosticQuestions,
  gradeDiagnostic,
} from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/diagnostico")({
  head: () => ({ meta: [{ title: "Prova diagnóstica · Trilha" }] }),
  component: Diag,
});

type Q = {
  id: string;
  materia: string;
  enunciado: string;
  alternativas: Record<string, string>;
  ordem: number;
};

function Diag() {
  const nav = useNavigate();
  const gen = useServerFn(generateDiagnostic);
  const getQ = useServerFn(getDiagnosticQuestions);
  const grade = useServerFn(gradeDiagnostic);

  const [phase, setPhase] = useState<"intro" | "loading" | "quiz" | "submitting">("intro");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);

  const start = async () => {
    setPhase("loading");
    try {
      const { attemptId } = await gen({ data: {} });
      setAttemptId(attemptId);
      const qs = await getQ({ data: { attemptId } });
      setQuestions(qs as Q[]);
      setPhase("quiz");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao gerar prova");
      setPhase("intro");
    }
  };

  useEffect(() => {
    // auto start
    if (phase === "intro") start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async () => {
    if (!attemptId) return;
    if (Object.keys(answers).length < questions.length) {
      if (!confirm("Você deixou questões em branco. Enviar mesmo assim?")) return;
    }
    setPhase("submitting");
    try {
      await grade({
        data: {
          attemptId,
          answers: questions.map((q) => ({
            questionId: q.id,
            escolhida: answers[q.id] ?? "",
          })),
        },
      });
      nav({ to: "/plano", search: { fromDiagnostico: true } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao corrigir");
      setPhase("quiz");
    }
  };

  if (phase === "loading") {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-accent" />
        <p className="mt-4 text-muted-foreground">Gerando sua prova diagnóstica com IA...</p>
        <p className="mt-1 text-xs text-muted-foreground">Isso leva alguns segundos.</p>
      </main>
    );
  }

  if (phase === "submitting") {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-accent" />
        <p className="mt-4 text-muted-foreground">Corrigindo e atualizando seu nível...</p>
      </main>
    );
  }

  const q = questions[idx];
  if (!q) return null;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          Questão {idx + 1} de {questions.length}
        </span>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          {q.materia}
        </span>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <p className="whitespace-pre-line text-base leading-relaxed">{q.enunciado}</p>

        <RadioGroup
          className="mt-6 space-y-2"
          value={answers[q.id] ?? ""}
          onValueChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
        >
          {(["A", "B", "C", "D", "E"] as const).map((letra) => (
            <Label
              key={letra}
              htmlFor={`${q.id}-${letra}`}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:bg-secondary/40"
            >
              <RadioGroupItem id={`${q.id}-${letra}`} value={letra} className="mt-1" />
              <span>
                <span className="font-semibold">{letra}.</span> {q.alternativas?.[letra]}
              </span>
            </Label>
          ))}
        </RadioGroup>
      </div>

      <div className="mt-6 flex justify-between">
        <Button variant="ghost" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
          Anterior
        </Button>
        {idx < questions.length - 1 ? (
          <Button onClick={() => setIdx((i) => i + 1)}>Próxima</Button>
        ) : (
          <Button onClick={submit}>Enviar prova</Button>
        )}
      </div>
    </main>
  );
}
