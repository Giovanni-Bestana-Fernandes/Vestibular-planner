namespace TrilhaMvc.Models.Entities;

public class DiagnosticAnswer
{
    public Guid Id { get; set; }
    public Guid QuestionId { get; set; }
    public Guid AttemptId { get; set; }
    public string? Escolhida { get; set; }
    public bool Correta { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
