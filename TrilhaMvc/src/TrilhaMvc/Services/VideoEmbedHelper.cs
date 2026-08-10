using Microsoft.AspNetCore.WebUtilities;

namespace TrilhaMvc.Services;

public static class VideoEmbedHelper
{
    public static string? ToEmbedUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        if (!Uri.TryCreate(url, UriKind.Absolute, out var u)) return null;

        try
        {
            if (u.Host.Contains("youtube.com"))
            {
                var query = QueryHelpers.ParseQuery(u.Query);
                if (query.TryGetValue("v", out var v) && !string.IsNullOrEmpty(v)) return $"https://www.youtube.com/embed/{v}";
            }
            if (u.Host == "youtu.be")
            {
                return $"https://www.youtube.com/embed/{u.AbsolutePath.TrimStart('/')}";
            }
            if (u.Host.Contains("vimeo.com"))
            {
                var id = u.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries).LastOrDefault();
                if (!string.IsNullOrEmpty(id)) return $"https://player.vimeo.com/video/{id}";
            }
            return url;
        }
        catch
        {
            return null;
        }
    }

    public static bool IsYouTube(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return false;
        if (!Uri.TryCreate(url, UriKind.Absolute, out var u)) return false;
        return u.Host.Contains("youtube.com") || u.Host == "youtu.be";
    }
}
