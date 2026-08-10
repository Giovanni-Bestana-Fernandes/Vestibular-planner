namespace TrilhaMvc.Models.Entities;

public class TopicoCurriculo
{
    public Guid Id { get; set; }
    public string Materia { get; set; } = "";
    public string Vestibular { get; set; } = "";
    public string Topico { get; set; } = "";
    public string? Subtopico { get; set; }
    public int Peso { get; set; } = 1;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
