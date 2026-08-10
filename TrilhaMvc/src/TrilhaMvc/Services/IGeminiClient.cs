namespace TrilhaMvc.Services;

public interface IGeminiClient
{
    Task<string> GenerateTextAsync(string prompt, CancellationToken ct = default);
}
