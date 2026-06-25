import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { GraduationCap, Sparkles, Target, ClipboardCheck } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Trilha — Estudo personalizado por IA para vestibular" },
      {
        name: "description",
        content:
          "Diagnóstico inteligente e plano de estudos personalizado para Fuvest, Unicamp, Unesp, Provão Paulista e ENEM.",
      },
      { property: "og:title", content: "Trilha — Estudo personalizado por IA" },
      {
        property: "og:description",
        content:
          "Faça uma prova diagnóstica gerada por IA e receba um plano de estudo sob medida para seu vestibular.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-semibold">
            <GraduationCap className="h-6 w-6 text-accent" />
            Trilha
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost">Entrar</Button>
            </Link>
            <Link to="/auth">
              <Button>Começar grátis</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              <Sparkles className="h-3 w-3" /> Plano de estudo com IA
            </span>
            <h1 className="mt-6 text-5xl font-bold tracking-tight md:text-6xl">
              Seu cronograma de vestibular,{" "}
              <span className="text-accent">moldado por uma IA que conhece seu nível.</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              Faça uma prova diagnóstica curta. Receba uma trilha semanal personalizada
              para Fuvest, Unicamp, Unesp, Provão Paulista e ENEM — focando no que
              você mais precisa.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth">
                <Button size="lg" className="text-base">
                  Começar diagnóstico
                </Button>
              </Link>
              <a href="#como-funciona">
                <Button size="lg" variant="outline" className="text-base">
                  Como funciona
                </Button>
              </a>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="border-t border-border bg-secondary/30">
          <div className="mx-auto grid max-w-6xl gap-8 px-6 py-20 md:grid-cols-3">
            {[
              {
                icon: Target,
                title: "1. Conte seus objetivos",
                desc: "Escolha vestibulares, curso pretendido e quantas horas por semana você consegue estudar.",
              },
              {
                icon: ClipboardCheck,
                title: "2. Faça a prova diagnóstica",
                desc: "Questões geradas pela IA testam seu nível por matéria. Leva ~20 minutos.",
              },
              {
                icon: Sparkles,
                title: "3. Receba sua trilha",
                desc: "Plano semanal com blocos de teoria, exercícios e revisão — pesando matérias mais fracas e seus focos.",
              },
            ].map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <step.icon className="h-8 w-8 text-accent" />
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        Feito para estudantes brasileiros · Trilha
      </footer>
    </div>
  );
}
