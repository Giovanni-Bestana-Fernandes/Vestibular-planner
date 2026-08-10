using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public interface IPreferenciasService
{
    Task<PreferencesVm?> GetAsync(Guid userId);
    Task SaveAsync(Guid userId, PreferencesVm vm);
    Task<List<SubjectLevelVm>> GetSubjectLevelsAsync(Guid userId);
}
