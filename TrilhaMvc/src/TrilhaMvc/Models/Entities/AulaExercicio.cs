namespace TrilhaMvc.Models.Entities;

public class AulaExercicio
{
    public Guid Id { get; set; }
    public Guid AulaId { get; set; }
    public string Enunciado { get; set; } = "";
    public Dictionary<string, string> Alternativas { get; set; } = new();
    public string Correta { get; set; } = "";
    public string? Explicacao { get; set; }
    public int Ordem { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Aula? Aula { get; set; }
}
