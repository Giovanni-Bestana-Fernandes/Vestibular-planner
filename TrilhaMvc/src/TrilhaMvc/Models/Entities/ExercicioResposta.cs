namespace TrilhaMvc.Models.Entities;

public class ExercicioResposta
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid ExercicioId { get; set; }
    public string Escolhida { get; set; } = "";
    public bool Correta { get; set; }
    public DateTime RespondidaEm { get; set; } = DateTime.UtcNow;

    public AulaExercicio? Exercicio { get; set; }
}
