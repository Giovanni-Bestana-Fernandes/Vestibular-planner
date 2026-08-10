using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Helpers;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize]
public class DashboardController : Controller
{
    private readonly ICourseService _courseService;

    public DashboardController(ICourseService courseService)
    {
        _courseService = courseService;
    }

    public async Task<IActionResult> Index()
    {
        ViewData["Title"] = "Dashboard";
        var vm = await _courseService.GetDashboardStatsAsync(User.GetUserId());
        return View(vm);
    }
}
