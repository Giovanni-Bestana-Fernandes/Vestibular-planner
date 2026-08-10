using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public interface IAdminContentService
{
    Task<List<ContentGapVm>> GetContentGapsAsync();
    Task<List<AdminLessonRowVm>> GetAllLessonsAsync(string? materia);
    Task<LessonFormVm?> GetLessonForEditAsync(Guid id);
    Task<Guid> UpsertLessonAsync(LessonFormVm vm);
    Task DeleteLessonAsync(Guid id);
    Task<Guid> UpsertExerciseAsync(Guid aulaId, ExercicioFormVm vm);
    Task DeleteExerciseAsync(Guid id);
    Task<AdminStatsVm> GetStatsAsync();
}
