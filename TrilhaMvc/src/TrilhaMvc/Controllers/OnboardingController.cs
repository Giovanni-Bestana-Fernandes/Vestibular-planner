using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Helpers;
using TrilhaMvc.Models.ViewModels;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize]
public class OnboardingController : Controller
{
    private readonly IPreferenciasService _preferencias;

    public OnboardingController(IPreferenciasService preferencias)
    {
        _preferencias = preferencias;
    }

    public async Task<IActionResult> Index()
    {
        ViewData["Title"] = "Configurar trilha";
        var vm = await _preferencias.GetAsync(User.GetUserId()) ?? new PreferencesVm();
        return View(vm);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Finalizar(PreferencesVm vm)
    {
        if (vm.Vestibulares.Count == 0)
        {
            ModelState.AddModelError("", "Escolha pelo menos um vestibular");
            return View("Index", vm);
        }

        await _preferencias.SaveAsync(User.GetUserId(), vm);
        return RedirectToAction("Iniciar", "Diagnostico");
    }
}
