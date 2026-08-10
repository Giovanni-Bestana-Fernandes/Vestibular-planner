using TrilhaMvc.Models.Entities;

namespace TrilhaMvc.Services;

public interface IPlanoService
{
    Task<PlanoPayload?> GetUltimoAsync(Guid userId, CancellationToken ct = default);
    Task<PlanoPayload> GerarAsync(Guid userId, CancellationToken ct = default);
}
