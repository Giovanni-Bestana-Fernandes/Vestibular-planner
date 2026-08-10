namespace TrilhaMvc.Models.ViewModels;

public class ContentGapVm
{
    public string Materia { get; set; } = "";
    public string Vestibular { get; set; } = "";
    public string Topico { get; set; } = "";
    public string? Subtopico { get; set; }
    public int Peso { get; set; }
    public int Aulas { get; set; }
    public string Status { get; set; } = ""; // lacuna | parcial | coberto
}

public class AdminLessonRowVm
{
    public Guid Id { get; set; }
    public string Materia { get; set; } = "";
    public string Topico { get; set; } = "";
    public string? Subtopico { get; set; }
    public string Titulo { get; set; } = "";
    public bool Publicada { get; set; }
    public int Ordem { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class AdminStatsVm
{
    public int Publicadas { get; set; }
    public int Total { get; set; }
    public int TotalTopicos { get; set; }
    public int Lacunas { get; set; }
}

public class LessonFormVm
{
    public Guid? Id { get; set; }
    public string Materia { get; set; } = "";
    public string Topico { get; set; } = "";
    public string? Subtopico { get; set; }
    public string Titulo { get; set; } = "";
    public string? Descricao { get; set; }
    public string? VideoUrl { get; set; }
    public string ConteudoMd { get; set; } = "";
    public int Ordem { get; set; }
    public bool Publicada { get; set; }

    public List<ExercicioFormVm> Exercicios { get; set; } = new();
}

public class ExercicioFormVm
{
    public Guid Id { get; set; }
    public string Enunciado { get; set; } = "";
    public Dictionary<string, string> Alternativas { get; set; } = new();
    public string Correta { get; set; } = "A";
    public string? Explicacao { get; set; }
    public int Ordem { get; set; }
}
