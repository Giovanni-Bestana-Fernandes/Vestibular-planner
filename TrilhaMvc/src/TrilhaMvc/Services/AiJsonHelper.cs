using System.Text.RegularExpressions;

namespace TrilhaMvc.Services;

public static class AiJsonHelper
{
    private static readonly Regex CodeFence = new(@"```json\s*|```\s*", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    public static string ExtractJson(string text)
    {
        var cleaned = CodeFence.Replace(text, "").Trim();
        var start = cleaned.IndexOf('{');
        var end = cleaned.LastIndexOf('}');
        if (start == -1 || end == -1 || end < start)
        {
            throw new InvalidOperationException("Resposta da IA sem JSON válido");
        }
        return cleaned.Substring(start, end - start + 1);
    }
}
