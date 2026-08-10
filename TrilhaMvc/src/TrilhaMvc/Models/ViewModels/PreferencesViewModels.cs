using System.ComponentModel.DataAnnotations;

namespace TrilhaMvc.Models.ViewModels;

public class PreferencesVm
{
    public List<string> Vestibulares { get; set; } = new();

    public string? CursoAlvo { get; set; }

    [Range(1, 80)]
    public int HorasSemana { get; set; } = 15;

    public string? DataProva { get; set; }

    public List<string> MateriasFoco { get; set; } = new();
}
