namespace TrilhaMvc.Models.Entities;

public class Aula
{
    public Guid Id { get; set; }
    public string Materia { get; set; } = "";
    public string Topico { get; set; } = "";
    public string? Subtopico { get; set; }
    public string Titulo { get; set; } = "";
    public string? Descricao { get; set; }
    public string? VideoUrl { get; set; }
    public string ConteudoMd { get; set; } = "";
    public int Ordem { get; set; }
    public bool Publicada { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<AulaExercicio> Exercicios { get; set; } = new();
}
