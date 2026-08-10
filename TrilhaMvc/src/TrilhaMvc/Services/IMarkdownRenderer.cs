namespace TrilhaMvc.Services;

public interface IMarkdownRenderer
{
    string ToHtml(string? markdown);
}
