namespace TrilhaMvc.Models.Entities;

public class SubjectLevel
{
    public Guid UserId { get; set; }
    public string Materia { get; set; } = "";
    public int Nivel { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
