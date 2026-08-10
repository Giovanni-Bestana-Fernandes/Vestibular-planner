using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public interface ICourseService
{
    Task<List<SubjectOverviewVm>> GetSubjectsOverviewAsync(Guid userId);
    Task<List<LessonListItemVm>> GetLessonsAsync(Guid userId, string materia);
    Task<LessonDetailVm?> GetLessonDetailAsync(Guid userId, Guid aulaId);
    Task<SubmitExerciseResultVm> SubmitExerciseAsync(Guid userId, Guid exercicioId, string escolhida);
    Task CompleteLessonAsync(Guid userId, Guid aulaId);
    Task<DashboardVm> GetDashboardStatsAsync(Guid userId);
}
