using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Data;
using TrilhaMvc.Models.Entities;

namespace TrilhaMvc.Services;

public class PlanoService : IPlanoService
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    private readonly ApplicationDbContext _db;
    private readonly IGeminiClient _gemini;

    public PlanoService(ApplicationDbContext db, IGeminiClient gemini)
    {
        _db = db;
        _gemini = gemini;
    }

    public async Task<PlanoPayload?> GetUltimoAsync(Guid userId, CancellationToken ct = default)
    {
        var plano = await _db.StudyPlans
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.CreatedAt)
            .FirstOrDefaultAsync(ct);
        return plano?.Payload;
    }

    public async Task<PlanoPayload> GerarAsync(Guid userId, CancellationToken ct = default)
    {
        var prefs = await _db.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId, ct)
            ?? throw new InvalidOperationException("Preencha suas preferências antes.");

        var levels = await _db.SubjectLevels.Where(l => l.UserId == userId).ToListAsync(ct);

        var nivelStr = levels.Count > 0
            ? string.Join("; ", levels.Select(l => $"{l.Materia}: {l.Nivel}/100"))
            : "sem diagnóstico";

        var semanasTotal = prefs.DataProva.HasValue
            ? Math.Clamp(
                (int)Math.Ceiling((prefs.DataProva.Value.ToDateTime(TimeOnly.MinValue) - DateTime.UtcNow).TotalDays / 7.0),
                2, 16)
            : 8;
        var semanasMostrar = Math.Min(semanasTotal, 6);

        const string formatoJson = """
            {"resumo":"...","semanas":[{"numero":1,"foco":"...","blocos":[{"dia":"seg","materia":"...","topico":"...","minutos":60,"tipo":"teoria"}]}],"dicas":["..."]}
            """;

        var prompt = $"""
            Você é um tutor especialista em vestibulares brasileiros.
            Crie um plano de estudo personalizado em português.
            Aluno:
            - Vestibulares: {string.Join(", ", prefs.Vestibulares)}
            - Curso pretendido: {prefs.CursoAlvo ?? "indefinido"}
            - Horas por semana disponíveis: {prefs.HorasSemana}
            - Data da prova: {(prefs.DataProva.HasValue ? prefs.DataProva.Value.ToString("yyyy-MM-dd") : "não informada")}
            - Matérias com foco extra: {(prefs.MateriasFoco.Count > 0 ? string.Join(", ", prefs.MateriasFoco) : "nenhuma")}
            - Nível atual por matéria (diagnóstico): {nivelStr}

            Gere exatamente {semanasMostrar} semanas (mostra as primeiras), 4 a 6 blocos por semana, distribuídos entre seg/ter/qua/qui/sex/sáb.
            Pese mais matérias com nível baixo e as de foco. Cada bloco tem "tipo" como "teoria", "exercícios" ou "revisão".
            Total de minutos por semana próximo de {prefs.HorasSemana * 60}.
            Inclua um resumo de 2-3 frases e 3 dicas práticas.

            Responda APENAS com JSON válido no formato: {formatoJson}
            """;

        var text = await _gemini.GenerateTextAsync(prompt, ct);
        var json = AiJsonHelper.ExtractJson(text);
        var payload = JsonSerializer.Deserialize<PlanoPayload>(json, JsonOptions)
            ?? throw new InvalidOperationException("Resposta da IA inválida");

        _db.StudyPlans.Add(new StudyPlan
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Payload = payload,
            CreatedAt = DateTime.UtcNow,
        });
        await _db.SaveChangesAsync(ct);

        return payload;
    }
}
