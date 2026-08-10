namespace TrilhaMvc.Models.Entities;

public class DiagnosticQuestion
{
    public Guid Id { get; set; }
    public Guid AttemptId { get; set; }
    public string Materia { get; set; } = "";
    public string Enunciado { get; set; } = "";
    public Dictionary<string, string> Alternativas { get; set; } = new();
    public string Correta { get; set; } = "";
    public string? Explicacao { get; set; }
    public int Ordem { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DiagnosticAttempt? Attempt { get; set; }
}
