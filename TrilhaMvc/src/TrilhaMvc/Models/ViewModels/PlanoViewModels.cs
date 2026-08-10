using TrilhaMvc.Models.Entities;

namespace TrilhaMvc.Models.ViewModels;

public class PlanoPageVm
{
    public PlanoPayload? Plano { get; set; }
    public List<SubjectLevelVm> Niveis { get; set; } = new();
}
