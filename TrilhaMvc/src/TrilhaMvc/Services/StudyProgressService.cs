using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Data;
using TrilhaMvc.Models.Entities;

namespace TrilhaMvc.Services;

public class StudyProgressService : IStudyProgressService
{
    private static readonly TimeZoneInfo SaoPauloTz = ResolveSaoPauloTimeZone();
    private readonly ApplicationDbContext _db;

    public StudyProgressService(ApplicationDbContext db)
    {
        _db = db;
    }

    private static TimeZoneInfo ResolveSaoPauloTimeZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("E. South America Standard Time");
        }
    }

    public async Task<StudyStreak> RegisterStudyActivityAsync(Guid userId)
    {
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, SaoPauloTz));

        var streak = await _db.StudyStreaks.FirstOrDefaultAsync(s => s.UserId == userId);
        if (streak is null)
        {
            streak = new StudyStreak
            {
                UserId = userId,
                CurrentStreak = 1,
                LongestStreak = 1,
                LastActiveDate = today,
                UpdatedAt = DateTime.UtcNow,
            };
            _db.StudyStreaks.Add(streak);
        }
        else
        {
            int novoAtual = streak.LastActiveDate == today
                ? streak.CurrentStreak
                : streak.LastActiveDate == today.AddDays(-1)
                    ? streak.CurrentStreak + 1
                    : 1;

            streak.CurrentStreak = novoAtual;
            streak.LongestStreak = Math.Max(streak.LongestStreak, novoAtual);
            streak.LastActiveDate = today;
            streak.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return streak;
    }

    public async Task RecalculateSubjectLevelAsync(Guid userId, string materia)
    {
        var respostasRecentes = await _db.ExercicioRespostas
            .Where(r => r.UserId == userId)
            .Join(_db.AulaExercicios, r => r.ExercicioId, e => e.Id, (r, e) => new { r, e })
            .Join(_db.Aulas, x => x.e.AulaId, a => a.Id, (x, a) => new { x.r, a })
            .Where(x => x.a.Materia == materia)
            .OrderByDescending(x => x.r.RespondidaEm)
            .Take(20)
            .Select(x => x.r.Correta)
            .ToListAsync();

        if (respostasRecentes.Count == 0) return;

        var ok = respostasRecentes.Count(c => c);
        var novo = (int)Math.Round(ok / (double)respostasRecentes.Count * 100);

        var nivelAtual = await _db.SubjectLevels.FirstOrDefaultAsync(l => l.UserId == userId && l.Materia == materia);
        var blend = nivelAtual is not null ? (int)Math.Round((nivelAtual.Nivel + novo) / 2.0) : novo;

        if (nivelAtual is null)
        {
            _db.SubjectLevels.Add(new SubjectLevel { UserId = userId, Materia = materia, Nivel = blend, UpdatedAt = DateTime.UtcNow });
        }
        else
        {
            nivelAtual.Nivel = blend;
            nivelAtual.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
    }
}
