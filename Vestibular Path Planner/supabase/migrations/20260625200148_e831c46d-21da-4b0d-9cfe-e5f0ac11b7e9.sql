
-- ============================================================
-- topicos_curriculo
-- ============================================================
CREATE TABLE public.topicos_curriculo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  materia text NOT NULL,
  vestibular text NOT NULL,
  topico text NOT NULL,
  subtopico text,
  peso int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_topicos_curriculo_materia ON public.topicos_curriculo(materia);
CREATE INDEX idx_topicos_curriculo_vestibular ON public.topicos_curriculo(vestibular);

GRANT SELECT ON public.topicos_curriculo TO authenticated;
GRANT ALL ON public.topicos_curriculo TO service_role;
ALTER TABLE public.topicos_curriculo ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read curriculo" ON public.topicos_curriculo FOR SELECT TO authenticated USING (true);

-- ============================================================
-- aulas
-- ============================================================
CREATE TABLE public.aulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  materia text NOT NULL,
  topico text NOT NULL,
  subtopico text,
  titulo text NOT NULL,
  descricao text,
  video_url text,
  conteudo_md text NOT NULL DEFAULT '',
  ordem int NOT NULL DEFAULT 0,
  publicada boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_aulas_materia ON public.aulas(materia);
CREATE INDEX idx_aulas_topico ON public.aulas(materia, topico);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.aulas TO authenticated;
GRANT ALL ON public.aulas TO service_role;
ALTER TABLE public.aulas ENABLE ROW LEVEL SECURITY;
-- leitura: qualquer usuário logado pode ver aulas publicadas
CREATE POLICY "read published aulas" ON public.aulas FOR SELECT TO authenticated USING (publicada = true);
-- escrita: bloqueada via RLS (apenas service_role / server fn admin atua via allowlist)

-- ============================================================
-- aula_exercicios
-- ============================================================
CREATE TABLE public.aula_exercicios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aula_id uuid NOT NULL REFERENCES public.aulas(id) ON DELETE CASCADE,
  enunciado text NOT NULL,
  alternativas jsonb NOT NULL,
  correta text NOT NULL,
  explicacao text,
  ordem int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_aula_exercicios_aula ON public.aula_exercicios(aula_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.aula_exercicios TO authenticated;
GRANT ALL ON public.aula_exercicios TO service_role;
ALTER TABLE public.aula_exercicios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read aula exercicios" ON public.aula_exercicios FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.aulas a WHERE a.id = aula_exercicios.aula_id AND a.publicada = true));

-- ============================================================
-- progresso_aulas
-- ============================================================
CREATE TABLE public.progresso_aulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  aula_id uuid NOT NULL REFERENCES public.aulas(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'iniciada',
  concluida_em timestamptz,
  tempo_segundos int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, aula_id)
);
CREATE INDEX idx_progresso_user ON public.progresso_aulas(user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.progresso_aulas TO authenticated;
GRANT ALL ON public.progresso_aulas TO service_role;
ALTER TABLE public.progresso_aulas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own progresso" ON public.progresso_aulas FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- exercicio_respostas
-- ============================================================
CREATE TABLE public.exercicio_respostas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  exercicio_id uuid NOT NULL REFERENCES public.aula_exercicios(id) ON DELETE CASCADE,
  escolhida text NOT NULL,
  correta boolean NOT NULL,
  respondida_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_resp_user ON public.exercicio_respostas(user_id);
CREATE INDEX idx_resp_exerc ON public.exercicio_respostas(exercicio_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercicio_respostas TO authenticated;
GRANT ALL ON public.exercicio_respostas TO service_role;
ALTER TABLE public.exercicio_respostas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own respostas" ON public.exercicio_respostas FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- study_streaks
-- ============================================================
CREATE TABLE public.study_streaks (
  user_id uuid PRIMARY KEY,
  current_streak int NOT NULL DEFAULT 0,
  longest_streak int NOT NULL DEFAULT 0,
  last_active_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.study_streaks TO authenticated;
GRANT ALL ON public.study_streaks TO service_role;
ALTER TABLE public.study_streaks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own streak" ON public.study_streaks FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- RPC: register_study_activity
-- ============================================================
CREATE OR REPLACE FUNCTION public.register_study_activity()
RETURNS public.study_streaks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  rec public.study_streaks;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  INSERT INTO public.study_streaks (user_id, current_streak, longest_streak, last_active_date)
  VALUES (uid, 1, 1, today)
  ON CONFLICT (user_id) DO UPDATE SET
    current_streak = CASE
      WHEN public.study_streaks.last_active_date = today THEN public.study_streaks.current_streak
      WHEN public.study_streaks.last_active_date = today - 1 THEN public.study_streaks.current_streak + 1
      ELSE 1
    END,
    longest_streak = GREATEST(
      public.study_streaks.longest_streak,
      CASE
        WHEN public.study_streaks.last_active_date = today THEN public.study_streaks.current_streak
        WHEN public.study_streaks.last_active_date = today - 1 THEN public.study_streaks.current_streak + 1
        ELSE 1
      END
    ),
    last_active_date = today,
    updated_at = now()
  RETURNING * INTO rec;

  RETURN rec;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_study_activity() TO authenticated;

-- trigger updated_at em aulas
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER aulas_touch BEFORE UPDATE ON public.aulas
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER progresso_touch BEFORE UPDATE ON public.progresso_aulas
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============================================================
-- Seed: currículo de referência
-- ============================================================
INSERT INTO public.topicos_curriculo (materia, vestibular, topico, subtopico, peso) VALUES
-- Português / Linguagens
('Português','enem','Interpretação de texto','Gêneros textuais',3),
('Português','enem','Gramática','Sintaxe',2),
('Português','enem','Gramática','Morfologia',2),
('Português','enem','Variação linguística',NULL,2),
('Português','fuvest','Gramática','Sintaxe',3),
('Português','fuvest','Gramática','Morfologia',2),
('Português','fuvest','Interpretação de texto',NULL,3),
('Português','unicamp','Interpretação de texto',NULL,3),
('Português','unicamp','Gramática','Sintaxe',2),
('Português','unesp','Gramática','Sintaxe',2),
('Português','unesp','Interpretação de texto',NULL,3),
('Português','provao-paulista','Gramática','Sintaxe',2),
('Português','provao-paulista','Interpretação de texto',NULL,3),
-- Literatura
('Literatura','fuvest','Obras obrigatórias',NULL,3),
('Literatura','fuvest','Escolas literárias','Romantismo',2),
('Literatura','fuvest','Escolas literárias','Modernismo',2),
('Literatura','unicamp','Obras obrigatórias',NULL,3),
('Literatura','unesp','Escolas literárias',NULL,2),
('Literatura','enem','Escolas literárias',NULL,2),
-- Redação
('Redação','enem','Dissertação argumentativa',NULL,3),
('Redação','fuvest','Dissertação argumentativa',NULL,3),
('Redação','unicamp','Gêneros diversos',NULL,3),
-- Matemática
('Matemática','enem','Funções',NULL,3),
('Matemática','enem','Geometria plana',NULL,2),
('Matemática','enem','Estatística e probabilidade',NULL,3),
('Matemática','enem','Porcentagem e proporção',NULL,3),
('Matemática','fuvest','Funções',NULL,3),
('Matemática','fuvest','Geometria analítica',NULL,2),
('Matemática','fuvest','Trigonometria',NULL,2),
('Matemática','fuvest','Análise combinatória',NULL,2),
('Matemática','unicamp','Funções',NULL,3),
('Matemática','unicamp','Geometria espacial',NULL,2),
('Matemática','unesp','Funções',NULL,2),
('Matemática','unesp','Geometria',NULL,2),
('Matemática','provao-paulista','Funções',NULL,2),
-- Física
('Física','enem','Mecânica','Cinemática',2),
('Física','enem','Mecânica','Dinâmica',2),
('Física','enem','Eletricidade',NULL,3),
('Física','enem','Termologia',NULL,2),
('Física','fuvest','Mecânica',NULL,3),
('Física','fuvest','Eletromagnetismo',NULL,3),
('Física','fuvest','Óptica',NULL,2),
('Física','unicamp','Mecânica',NULL,3),
('Física','unicamp','Ondulatória',NULL,2),
('Física','unesp','Mecânica',NULL,2),
-- Química
('Química','enem','Química orgânica',NULL,3),
('Química','enem','Estequiometria',NULL,2),
('Química','enem','Eletroquímica',NULL,2),
('Química','fuvest','Química orgânica',NULL,3),
('Química','fuvest','Equilíbrio químico',NULL,2),
('Química','fuvest','Termoquímica',NULL,2),
('Química','unicamp','Química orgânica',NULL,3),
('Química','unicamp','Soluções',NULL,2),
('Química','unesp','Química geral',NULL,2),
-- Biologia
('Biologia','enem','Ecologia',NULL,3),
('Biologia','enem','Genética',NULL,3),
('Biologia','enem','Fisiologia humana',NULL,2),
('Biologia','fuvest','Genética',NULL,3),
('Biologia','fuvest','Citologia',NULL,2),
('Biologia','fuvest','Evolução',NULL,2),
('Biologia','unicamp','Ecologia',NULL,3),
('Biologia','unicamp','Genética',NULL,2),
('Biologia','unesp','Fisiologia',NULL,2),
-- História
('História','enem','Brasil República',NULL,3),
('História','enem','Era Vargas',NULL,2),
('História','enem','Ditadura militar',NULL,2),
('História','enem','História geral','Guerras mundiais',2),
('História','fuvest','Brasil colonial',NULL,2),
('História','fuvest','Brasil República',NULL,3),
('História','fuvest','História geral','Idade contemporânea',2),
('História','unicamp','Brasil República',NULL,3),
('História','unesp','Brasil República',NULL,2),
-- Geografia
('Geografia','enem','Geografia do Brasil','Urbanização',2),
('Geografia','enem','Geopolítica',NULL,3),
('Geografia','enem','Climatologia',NULL,2),
('Geografia','enem','Cartografia',NULL,2),
('Geografia','fuvest','Geografia do Brasil',NULL,3),
('Geografia','fuvest','Geografia física',NULL,2),
('Geografia','unicamp','Geopolítica',NULL,3),
('Geografia','unesp','Geografia do Brasil',NULL,2),
-- Filosofia / Sociologia
('Filosofia','enem','Filosofia antiga',NULL,2),
('Filosofia','enem','Filosofia política',NULL,2),
('Sociologia','enem','Trabalho e sociedade',NULL,2),
('Sociologia','enem','Cidadania e direitos',NULL,2),
-- Inglês
('Inglês','enem','Interpretação de texto',NULL,3),
('Inglês','unicamp','Interpretação de texto',NULL,3),
('Inglês','fuvest','Interpretação de texto',NULL,3);
