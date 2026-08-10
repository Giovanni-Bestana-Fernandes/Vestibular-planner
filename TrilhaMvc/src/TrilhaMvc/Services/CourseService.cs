using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Data;
using TrilhaMvc.Models.Entities;
using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public class CourseService : ICourseService
{
    private readonly ApplicationDbContext _db;
    private readonly IStudyProgressService _progress;
    private readonly IMarkdownRenderer _markdown;

    public CourseService(ApplicationDbContext db, IStudyProgressService progress, IMarkdownRenderer markdown)
    {
        _db = db;
        _progress = progress;
        _markdown = markdown;
    }

    public async Task<List<SubjectOverviewVm>> GetSubjectsOverviewAsync(Guid userId)
    {
        var levels = await _db.SubjectLevels.Where(l => l.UserId == userId).ToListAsync();
        var aulas = await _db.Aulas.Where(a => a.Publicada).Select(a => new { a.Id, a.Materia }).ToListAsync();
        var progresso = await _db.ProgressoAulas
            .Where(p => p.UserId == userId)
            .Select(p => new { p.AulaId, p.Status })
            .ToListAsync();

        var concluidasPorAula = progresso.ToDictionary(p => p.AulaId, p => p.Status == ProgressoStatus.Concluida);

        var porMateria = new Dictionary<string, (int Total, int Concluidas)>();
        foreach (var a in aulas)
        {
            var atual = porMateria.TryGetValue(a.Materia, out var v) ? v : (Total: 0, Concluidas: 0);
            var concluida = concluidasPorAula.TryGetValue(a.Id, out var c) && c;
            porMateria[a.Materia] = (atual.Total + 1, atual.Concluidas + (concluida ? 1 : 0));
        }

        var levelsMap = levels.ToDictionary(l => l.Materia, l => l.Nivel);
        var materias = levels.Select(l => l.Materia).Union(porMateria.Keys).Distinct();

        return materias.Select(m => new SubjectOverviewVm
        {
            Materia = m,
            Nivel = levelsMap.TryGetValue(m, out var n) ? n : 0,
            Total = porMateria.TryGetValue(m, out var t) ? t.Total : 0,
            Concluidas = porMateria.TryGetValue(m, out var t2) ? t2.Concluidas : 0,
        }).ToList();
    }

    public async Task<List<LessonListItemVm>> GetLessonsAsync(Guid userId, string materia)
    {
        var aulas = await _db.Aulas
            .Where(a => a.Materia == materia && a.Publicada)
            .OrderBy(a => a.Topico).ThenBy(a => a.Ordem)
            .ToListAsync();

        var ids = aulas.Select(a => a.Id).ToList();
        var statusMap = await _db.ProgressoAulas
            .Where(p => p.UserId == userId && ids.Contains(p.AulaId))
            .ToDictionaryAsync(p => p.AulaId, p => p.Status);

        return aulas.Select(a => new LessonListItemVm
        {
            Id = a.Id,
            Titulo = a.Titulo,
            Descricao = a.Descricao,
            Topico = a.Topico,
            Subtopico = a.Subtopico,
            Ordem = a.Ordem,
            Status = statusMap.TryGetValue(a.Id, out var s) ? s : null,
        }).ToList();
    }

    public async Task<LessonDetailVm?> GetLessonDetailAsync(Guid userId, Guid aulaId)
    {
        var aula = await _db.Aulas.FirstOrDefaultAsync(a => a.Id == aulaId && a.Publicada);
        if (aula is null) return null;

        var exercicios = await _db.AulaExercicios.Where(e => e.AulaId == aulaId).OrderBy(e => e.Ordem).ToListAsync();
        var exercicioIds = exercicios.Select(e => e.Id).ToList();
        var respostas = await _db.ExercicioRespostas
            .Where(r => r.UserId == userId && exercicioIds.Contains(r.ExercicioId))
            .ToDictionaryAsync(r => r.ExercicioId, r => r);

        var progresso = await _db.ProgressoAulas.FirstOrDefaultAsync(p => p.UserId == userId && p.AulaId == aulaId);

        return new LessonDetailVm
        {
            Id = aula.Id,
            Materia = aula.Materia,
            Titulo = aula.Titulo,
            Descricao = aula.Descricao,
            Topico = aula.Topico,
            Subtopico = aula.Subtopico,
            VideoEmbedUrl = VideoEmbedHelper.ToEmbedUrl(aula.VideoUrl),
            VideoUrl = aula.VideoUrl,
            IsYoutubeVideo = VideoEmbedHelper.IsYouTube(aula.VideoUrl),
            ConteudoHtml = _markdown.ToHtml(aula.ConteudoMd),
            Progresso = progresso?.Status,
            Exercicios = exercicios.Select(e => new ExercicioVm
            {
                Id = e.Id,
                Enunciado = e.Enunciado,
                Alternativas = e.Alternativas,
                Correta = e.Correta,
                Explicacao = e.Explicacao,
                Ordem = e.Ordem,
                MinhaEscolhida = respostas.TryGetValue(e.Id, out var r) ? r.Escolhida : null,
                MinhaCorreta = respostas.TryGetValue(e.Id, out var r2) ? r2.Correta : null,
            }).ToList(),
        };
    }

    public async Task<SubmitExerciseResultVm> SubmitExerciseAsync(Guid userId, Guid exercicioId, string escolhida)
    {
        var exercicio = await _db.AulaExercicios.FirstOrDefaultAsync(e => e.Id == exercicioId);
        if (exercicio is null) throw new InvalidOperationException("Exercício não encontrado");

        var correta = exercicio.Correta == escolhida;

        _db.ExercicioRespostas.Add(new ExercicioResposta
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            ExercicioId = exercicioId,
            Escolhida = escolhida,
            Correta = correta,
            RespondidaEm = DateTime.UtcNow,
        });
        await _db.SaveChangesAsync();

        await _progress.RegisterStudyActivityAsync(userId);

        var aula = await _db.Aulas.FirstOrDefaultAsync(a => a.Id == exercicio.AulaId);
        if (aula is not null)
        {
            await _progress.RecalculateSubjectLevelAsync(userId, aula.Materia);
        }

        return new SubmitExerciseResultVm { Correta = correta, Explicacao = exercicio.Explicacao };
    }

    public async Task CompleteLessonAsync(Guid userId, Guid aulaId)
    {
        var progresso = await _db.ProgressoAulas.FirstOrDefaultAsync(p => p.UserId == userId && p.AulaId == aulaId);
        if (progresso is null)
        {
            _db.ProgressoAulas.Add(new ProgressoAula
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                AulaId = aulaId,
                Status = ProgressoStatus.Concluida,
                ConcluidaEm = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            });
        }
        else
        {
            progresso.Status = ProgressoStatus.Concluida;
            progresso.ConcluidaEm = DateTime.UtcNow;
            progresso.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        await _progress.RegisterStudyActivityAsync(userId);
    }

    public async Task<DashboardVm> GetDashboardStatsAsync(Guid userId)
    {
        var semanaAtras = DateTime.UtcNow.AddDays(-7);

        var streak = await _db.StudyStreaks.FirstOrDefaultAsync(s => s.UserId == userId);
        var aulasNaSemana = await _db.ProgressoAulas.CountAsync(p =>
            p.UserId == userId && p.Status == ProgressoStatus.Concluida && p.ConcluidaEm >= semanaAtras);

        var overview = await GetSubjectsOverviewAsync(userId);

        var ultima = await _db.ProgressoAulas
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.UpdatedAt)
            .Include(p => p.Aula)
            .FirstOrDefaultAsync();

        return new DashboardVm
        {
            CurrentStreak = streak?.CurrentStreak ?? 0,
            LongestStreak = streak?.LongestStreak ?? 0,
            AulasNaSemana = aulasNaSemana,
            Overview = overview,
            UltimaAulaMateria = ultima?.Aula?.Materia,
            UltimaAulaTitulo = ultima?.Aula?.Titulo,
        };
    }
}
