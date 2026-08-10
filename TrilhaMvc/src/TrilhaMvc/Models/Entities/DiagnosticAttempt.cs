namespace TrilhaMvc.Models.Entities;

public static class DiagnosticStatus
{
    public const string Pending = "pending";
    public const string InProgress = "in_progress";
    public const string Graded = "graded";
}

public class DiagnosticAttempt
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Status { get; set; } = DiagnosticStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? FinishedAt { get; set; }

    public List<DiagnosticQuestion> Questions { get; set; } = new();
}
