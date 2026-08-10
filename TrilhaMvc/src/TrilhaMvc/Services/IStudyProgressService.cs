using TrilhaMvc.Models.Entities;

namespace TrilhaMvc.Services;

public interface IStudyProgressService
{
    Task<StudyStreak> RegisterStudyActivityAsync(Guid userId);
    Task RecalculateSubjectLevelAsync(Guid userId, string materia);
}
