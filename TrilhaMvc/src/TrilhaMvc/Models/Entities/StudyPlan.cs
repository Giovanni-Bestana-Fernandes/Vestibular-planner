namespace TrilhaMvc.Models.Entities;

public class PlanoBloco
{
    public string Dia { get; set; } = "";
    public string Materia { get; set; } = "";
    public string Topico { get; set; } = "";
    public int Minutos { get; set; }
    public string Tipo { get; set; } = "";
}

public class PlanoSemana
{
    public int Numero { get; set; }
    public string Foco { get; set; } = "";
    public List<PlanoBloco> Blocos { get; set; } = new();
}

public class PlanoPayload
{
    public string Resumo { get; set; } = "";
    public List<PlanoSemana> Semanas { get; set; } = new();
    public List<string> Dicas { get; set; } = new();
}

public class StudyPlan
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public PlanoPayload Payload { get; set; } = new();
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
