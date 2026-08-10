using Microsoft.AspNetCore.Html;

namespace TrilhaMvc.Helpers;

public static class IconHelper
{
    // Caminhos simplificados, no espírito dos ícones outline usados no app original.
    private static readonly Dictionary<string, string> Paths = new()
    {
        ["dashboard"] = "<rect x='3' y='3' width='7' height='9'/><rect x='14' y='3' width='7' height='5'/><rect x='14' y='12' width='7' height='9'/><rect x='3' y='16' width='7' height='5'/>",
        ["calendar"] = "<rect x='3' y='5' width='18' height='16' rx='2'/><line x1='3' y1='10' x2='21' y2='10'/><line x1='8' y1='2' x2='8' y2='6'/><line x1='16' y1='2' x2='16' y2='6'/>",
        ["book"] = "<path d='M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16.5H6.5A2.5 2.5 0 0 0 4 21V4.5Z'/><path d='M4 19.5A2.5 2.5 0 0 1 6.5 17H20'/>",
        ["book-check"] = "<path d='M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16.5H6.5A2.5 2.5 0 0 0 4 21V4.5Z'/><path d='m9 10 2 2 4-4'/>",
        ["user"] = "<circle cx='12' cy='8' r='4'/><path d='M4 21c0-4 3.5-7 8-7s8 3 8 7'/>",
        ["shield"] = "<path d='M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5l-8-3Z'/>",
        ["graduation-cap"] = "<path d='m2 9 10-5 10 5-10 5-10-5Z'/><path d='M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5'/><path d='M22 9v6'/>",
        ["logout"] = "<path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'/><polyline points='16 17 21 12 16 7'/><line x1='21' y1='12' x2='9' y2='12'/>",
        ["flame"] = "<path d='M12 2c1 3-3 5-3 9a3 3 0 0 0 6 0c0-1-.5-2-1-3 2 1 4 4 4 7a6 6 0 0 1-12 0c0-5 3-9 6-13Z'/>",
        ["trophy"] = "<path d='M8 21h8'/><path d='M12 17v4'/><path d='M7 4h10v5a5 5 0 0 1-10 0V4Z'/><path d='M5 5H3v2a3 3 0 0 0 3 3'/><path d='M19 5h2v2a3 3 0 0 1-3 3'/>",
        ["arrow-right"] = "<line x1='5' y1='12' x2='19' y2='12'/><polyline points='12 5 19 12 12 19'/>",
        ["arrow-left"] = "<line x1='19' y1='12' x2='5' y2='12'/><polyline points='12 19 5 12 12 5'/>",
        ["loader"] = "<line x1='12' y1='2' x2='12' y2='6'/><line x1='12' y1='18' x2='12' y2='22'/><line x1='4.9' y1='4.9' x2='7.8' y2='7.8'/><line x1='16.2' y1='16.2' x2='19.1' y2='19.1'/><line x1='2' y1='12' x2='6' y2='12'/><line x1='18' y1='12' x2='22' y2='12'/><line x1='4.9' y1='19.1' x2='7.8' y2='16.2'/><line x1='16.2' y1='7.8' x2='19.1' y2='4.9'/>",
        ["check-circle"] = "<circle cx='12' cy='12' r='9'/><path d='m8.5 12.5 2.5 2.5 5-5'/>",
        ["play-circle"] = "<circle cx='12' cy='12' r='9'/><polygon points='10 8 16 12 10 16'/>",
        ["sparkles"] = "<path d='M12 3v4M12 17v4M4 12h4M16 12h4M6.5 6.5l2 2M15.5 15.5l2 2M6.5 17.5l2-2M15.5 8.5l2-2'/>",
        ["target"] = "<circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='5'/><circle cx='12' cy='12' r='1'/>",
        ["clipboard-check"] = "<rect x='6' y='4' width='12' height='17' rx='2'/><path d='M9 4V2h6v2'/><path d='m9.5 13 2 2 3.5-3.5'/>",
        ["alert-triangle"] = "<path d='M12 3 2 20h20L12 3Z'/><line x1='12' y1='10' x2='12' y2='14'/><line x1='12' y1='17' x2='12' y2='17.01'/>",
        ["layers"] = "<polygon points='12 2 22 8 12 14 2 8 12 2'/><polyline points='2 14 12 20 22 14'/><polyline points='2 11 12 17 22 11'/>",
        ["plus"] = "<line x1='12' y1='5' x2='12' y2='19'/><line x1='5' y1='12' x2='19' y2='12'/>",
        ["pencil"] = "<path d='M4 20h4L19 9l-4-4L4 16v4Z'/><path d='M13.5 6.5 17.5 10.5'/>",
        ["trash"] = "<polyline points='4 7 20 7'/><path d='M6 7V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v3'/><path d='M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13'/>",
        ["refresh"] = "<path d='M21 12a9 9 0 1 1-3-6.7'/><polyline points='21 3 21 8 16 8'/>",
        ["x"] = "<line x1='6' y1='6' x2='18' y2='18'/><line x1='6' y1='18' x2='18' y2='6'/>",
        ["chevron-right"] = "<polyline points='9 6 15 12 9 18'/>",
        ["atom"] = "<circle cx='12' cy='12' r='1'/><path d='M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z'/><path d='M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z'/>",
        ["youtube"] = "<rect x='2' y='5' width='20' height='14' rx='4'/><polygon points='10 9 15 12 10 15'/>",
        ["external-link"] = "<path d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'/><polyline points='15 3 21 3 21 9'/><line x1='10' y1='14' x2='21' y2='3'/>",
        ["book-open"] = "<path d='M12 7v13'/><path d='M4 5c2-1 5-1 8 2 3-3 6-3 8-2v13c-2-1-5-1-8 2-3-3-6-3-8-2Z'/>",
    };

    public static IHtmlContent Svg(string name, string cssClass = "icon")
    {
        var inner = Paths.TryGetValue(name, out var p) ? p : Paths["x"];
        var spin = name == "loader" ? " icon-spin" : "";
        var html = $"<svg class='{cssClass}{spin}' viewBox='0 0 24 24' aria-hidden='true'>{inner}</svg>";
        return new HtmlString(html);
    }
}
