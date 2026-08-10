using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public interface IDiagnosticoService
{
    Task<Guid> IniciarAsync(Guid userId, CancellationToken ct = default);
    Task<DiagnosticoQuizVm?> GetQuizAsync(Guid attemptId, CancellationToken ct = default);
    Task EnviarAsync(Guid userId, DiagnosticoEnvioInput input, CancellationToken ct = default);
}
