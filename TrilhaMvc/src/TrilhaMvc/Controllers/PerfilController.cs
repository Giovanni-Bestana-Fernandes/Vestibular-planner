using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Helpers;
using TrilhaMvc.Models.ViewModels;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize]
public class PerfilController : Controller
{
    private readonly IPreferenciasService _preferencias;

    public PerfilController(IPreferenciasService preferencias)
    {
        _preferencias = preferencias;
    }

    public async Task<IActionResult> Index()
    {
        ViewData["Title"] = "Perfil";
        var vm = await _preferencias.GetAsync(User.GetUserId()) ?? new PreferencesVm();
        return View(vm);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Salvar(PreferencesVm vm)
    {
        if (vm.Vestibulares.Count == 0)
        {
            ModelState.AddModelError("", "Escolha pelo menos um vestibular");
            return View("Index", vm);
        }

        await _preferencias.SaveAsync(User.GetUserId(), vm);
        TempData["FlashSuccess"] = "Preferências salvas. Gere um novo plano para aplicar!";
        return RedirectToAction("Index", "Plano");
    }
}
