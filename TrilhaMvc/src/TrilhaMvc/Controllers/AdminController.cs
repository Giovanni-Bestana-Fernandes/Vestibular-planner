using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize(Policy = "AdminOnly")]
public class AdminController : Controller
{
    private readonly IAdminContentService _admin;

    public AdminController(IAdminContentService admin)
    {
        _admin = admin;
    }

    public async Task<IActionResult> Index()
    {
        ViewData["Title"] = "Painel admin";
        var stats = await _admin.GetStatsAsync();
        return View(stats);
    }

    public async Task<IActionResult> Lacunas(string? materia, string? vestibular)
    {
        ViewData["Title"] = "Lacunas";
        var gaps = await _admin.GetContentGapsAsync();

        if (!string.IsNullOrWhiteSpace(materia)) gaps = gaps.Where(g => g.Materia == materia).ToList();
        if (!string.IsNullOrWhiteSpace(vestibular)) gaps = gaps.Where(g => g.Vestibular == vestibular).ToList();

        ViewData["MateriaFiltro"] = materia;
        ViewData["VestibularFiltro"] = vestibular;
        return View(gaps);
    }
}
