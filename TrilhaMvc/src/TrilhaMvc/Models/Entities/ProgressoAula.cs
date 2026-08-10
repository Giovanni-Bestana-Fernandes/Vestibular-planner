namespace TrilhaMvc.Models.Entities;

public static class ProgressoStatus
{
    public const string Iniciada = "iniciada";
    public const string Concluida = "concluida";
}

public class ProgressoAula
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid AulaId { get; set; }
    public string Status { get; set; } = ProgressoStatus.Iniciada;
    public DateTime? ConcluidaEm { get; set; }
    public int TempoSegundos { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Aula? Aula { get; set; }
}
