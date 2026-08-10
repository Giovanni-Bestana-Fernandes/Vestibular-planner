namespace TrilhaMvc.Models.ViewModels;

public class SubjectOverviewVm
{
    public string Materia { get; set; } = "";
    public int Nivel { get; set; }
    public int Total { get; set; }
    public int Concluidas { get; set; }
}

public class LessonListItemVm
{
    public Guid Id { get; set; }
    public string Titulo { get; set; } = "";
    public string? Descricao { get; set; }
    public string Topico { get; set; } = "";
    public string? Subtopico { get; set; }
    public int Ordem { get; set; }
    public string? Status { get; set; }
}

public class ExercicioVm
{
    public Guid Id { get; set; }
    public string Enunciado { get; set; } = "";
    public Dictionary<string, string> Alternativas { get; set; } = new();
    public string Correta { get; set; } = "";
    public string? Explicacao { get; set; }
    public int Ordem { get; set; }
    public string? MinhaEscolhida { get; set; }
    public bool? MinhaCorreta { get; set; }
}

public class LessonDetailVm
{
    public Guid Id { get; set; }
    public string Materia { get; set; } = "";
    public string Titulo { get; set; } = "";
    public string? Descricao { get; set; }
    public string Topico { get; set; } = "";
    public string? Subtopico { get; set; }
    public string? VideoEmbedUrl { get; set; }
    public string? VideoUrl { get; set; }
    public bool IsYoutubeVideo { get; set; }
    public string ConteudoHtml { get; set; } = "";
    public List<ExercicioVm> Exercicios { get; set; } = new();
    public string? Progresso { get; set; }
}

public class DashboardVm
{
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public int AulasNaSemana { get; set; }
    public List<SubjectOverviewVm> Overview { get; set; } = new();
    public string? UltimaAulaMateria { get; set; }
    public string? UltimaAulaTitulo { get; set; }
}

public class SubmitExerciseResultVm
{
    public bool Correta { get; set; }
    public string? Explicacao { get; set; }
}

public class SubjectLevelVm
{
    public string Materia { get; set; } = "";
    public int Nivel { get; set; }
}
