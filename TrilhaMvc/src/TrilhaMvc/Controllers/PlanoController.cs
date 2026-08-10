using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Helpers;
using TrilhaMvc.Models.ViewModels;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize]
public class PlanoController : Controller
{
    private readonly IPlanoService _plano;
    private readonly IPreferenciasService _preferencias;

    public PlanoController(IPlanoService plano, IPreferenciasService preferencias)
    {
        _plano = plano;
        _preferencias = preferencias;
    }

    public async Task<IActionResult> Index(bool fromDiagnostico = false)
    {
        ViewData["Title"] = "Meu plano";
        var userId = User.GetUserId();
        var payload = await _plano.GetUltimoAsync(userId);

        if (fromDiagnostico && payload is null)
        {
            try
            {
                payload = await _plano.GerarAsync(userId);
            }
            catch (Exception ex)
            {
                TempData["FlashError"] = $"Falha ao gerar plano: {ex.Message}";
            }
        }

        var levels = await _preferencias.GetSubjectLevelsAsync(userId);

        var vm = new PlanoPageVm { Plano = payload, Niveis = levels };
        return View(vm);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Gerar()
    {
        try
        {
            await _plano.GerarAsync(User.GetUserId());
            TempData["FlashSuccess"] = "Novo plano gerado!";
        }
        catch (Exception ex)
        {
            TempData["FlashError"] = $"Falha ao gerar plano: {ex.Message}";
        }

        return RedirectToAction(nameof(Index));
    }
}
