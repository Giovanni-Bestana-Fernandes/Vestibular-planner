namespace TrilhaMvc.Models.Entities;

public class UserPreference
{
    public Guid UserId { get; set; }
    public List<string> Vestibulares { get; set; } = new();
    public string? CursoAlvo { get; set; }
    public int HorasSemana { get; set; } = 15;
    public DateOnly? DataProva { get; set; }
    public List<string> MateriasFoco { get; set; } = new();
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
