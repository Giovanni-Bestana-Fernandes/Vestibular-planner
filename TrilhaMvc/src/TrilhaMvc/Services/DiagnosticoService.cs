using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Data;
using TrilhaMvc.Models.Entities;
using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public class DiagnosticoService : IDiagnosticoService
{
    private static readonly string[] DefaultSet =
    {
        "Matemática", "Português", "Redação", "Física", "Química", "Biologia", "História", "Geografia",
    };

    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    private readonly ApplicationDbContext _db;
    private readonly IGeminiClient _gemini;

    public DiagnosticoService(ApplicationDbContext db, IGeminiClient gemini)
    {
        _db = db;
        _gemini = gemini;
    }

    private class QuestaoDto
    {
        public string Materia { get; set; } = "";
        public string Enunciado { get; set; } = "";
        public Dictionary<string, string> Alternativas { get; set; } = new();
        public string Correta { get; set; } = "";
        public string? Explicacao { get; set; }
    }

    private class DiagnosticoDto
    {
        public List<QuestaoDto> Questoes { get; set; } = new();
    }

    public async Task<Guid> IniciarAsync(Guid userId, CancellationToken ct = default)
    {
        var prefs = await _db.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        var vestibulares = prefs?.Vestibulares is { Count: > 0 } v ? v : new List<string> { "enem" };
        var materiasFoco = prefs?.MateriasFoco ?? new List<string>();
        var cursoAlvo = prefs?.CursoAlvo;

        var subjects = (materiasFoco.Count >= 4 ? materiasFoco : DefaultSet.ToList()).Take(6).ToList();

        const string formatoJson = """
            {"questoes":[{"materia":"...","enunciado":"...","alternativas":{"A":"...","B":"...","C":"...","D":"...","E":"..."},"correta":"A","explicacao":"..."}]}
            """;

        var prompt = $"""
            Gere uma prova diagnóstica para um estudante brasileiro de vestibular.
            Vestibulares de interesse: {string.Join(", ", vestibulares)}.
            {(cursoAlvo is not null ? $"Curso pretendido: {cursoAlvo}." : "")}
            Crie EXATAMENTE 2 questões objetivas (A-E) para CADA uma destas matérias: {string.Join(", ", subjects)}.
            Total: {subjects.Count * 2} questões. Varie a dificuldade.
            Estilo compatível com os vestibulares informados. Sempre em português do Brasil.
            Para cada questão inclua explicação curta da resposta correta.

            Responda APENAS com JSON válido (sem markdown, sem texto extra) no formato:
            {formatoJson}
            """;

        var text = await _gemini.GenerateTextAsync(prompt, ct);
        var json = AiJsonHelper.ExtractJson(text);
        var parsed = JsonSerializer.Deserialize<DiagnosticoDto>(json, JsonOptions)
            ?? throw new InvalidOperationException("Resposta da IA inválida");

        var attempt = new DiagnosticAttempt
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Status = DiagnosticStatus.InProgress,
            CreatedAt = DateTime.UtcNow,
        };
        _db.DiagnosticAttempts.Add(attempt);

        var ordem = 0;
        foreach (var q in parsed.Questoes)
        {
            _db.DiagnosticQuestions.Add(new DiagnosticQuestion
            {
                Id = Guid.NewGuid(),
                AttemptId = attempt.Id,
                Materia = q.Materia,
                Enunciado = q.Enunciado,
                Alternativas = q.Alternativas,
                Correta = q.Correta,
                Explicacao = q.Explicacao,
                Ordem = ordem++,
            });
        }

        await _db.SaveChangesAsync(ct);
        return attempt.Id;
    }

    public async Task<DiagnosticoQuizVm?> GetQuizAsync(Guid attemptId, CancellationToken ct = default)
    {
        var exists = await _db.DiagnosticAttempts.AnyAsync(a => a.Id == attemptId, ct);
        if (!exists) return null;

        var questoes = await _db.DiagnosticQuestions
            .Where(q => q.AttemptId == attemptId)
            .OrderBy(q => q.Ordem)
            .Select(q => new DiagnosticoQuestaoVm
            {
                Id = q.Id,
                Materia = q.Materia,
                Enunciado = q.Enunciado,
                Alternativas = q.Alternativas,
                Ordem = q.Ordem,
            })
            .ToListAsync(ct);

        return new DiagnosticoQuizVm { AttemptId = attemptId, Questoes = questoes };
    }

    public async Task EnviarAsync(Guid userId, DiagnosticoEnvioInput input, CancellationToken ct = default)
    {
        var questions = await _db.DiagnosticQuestions
            .Where(q => q.AttemptId == input.AttemptId)
            .ToListAsync(ct);
        var byId = questions.ToDictionary(q => q.Id);

        var buckets = new Dictionary<string, (int Ok, int Total)>();

        foreach (var resposta in input.Respostas)
        {
            if (!byId.TryGetValue(resposta.QuestionId, out var q)) continue;
            var correta = q.Correta == resposta.Escolhida;

            var existente = await _db.DiagnosticAnswers.FirstOrDefaultAsync(a => a.QuestionId == resposta.QuestionId, ct);
            if (existente is null)
            {
                _db.DiagnosticAnswers.Add(new DiagnosticAnswer
                {
                    Id = Guid.NewGuid(),
                    QuestionId = resposta.QuestionId,
                    AttemptId = input.AttemptId,
                    Escolhida = resposta.Escolhida,
                    Correta = correta,
                });
            }
            else
            {
                existente.Escolhida = resposta.Escolhida;
                existente.Correta = correta;
            }

            var b = buckets.TryGetValue(q.Materia, out var v) ? v : (Ok: 0, Total: 0);
            buckets[q.Materia] = (b.Ok + (correta ? 1 : 0), b.Total + 1);
        }

        foreach (var (materia, (ok, total)) in buckets)
        {
            var nivel = (int)Math.Round(ok / (double)Math.Max(1, total) * 100);
            var existente = await _db.SubjectLevels.FirstOrDefaultAsync(l => l.UserId == userId && l.Materia == materia, ct);
            if (existente is null)
            {
                _db.SubjectLevels.Add(new SubjectLevel { UserId = userId, Materia = materia, Nivel = nivel, UpdatedAt = DateTime.UtcNow });
            }
            else
            {
                existente.Nivel = nivel;
                existente.UpdatedAt = DateTime.UtcNow;
            }
        }

        var attempt = await _db.DiagnosticAttempts.FirstOrDefaultAsync(a => a.Id == input.AttemptId, ct);
        if (attempt is not null)
        {
            attempt.Status = DiagnosticStatus.Graded;
            attempt.FinishedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
    }
}
