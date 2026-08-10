using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Helpers;
using TrilhaMvc.Models.ViewModels;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize]
public class DiagnosticoController : Controller
{
    private readonly IDiagnosticoService _diagnostico;

    public DiagnosticoController(IDiagnosticoService diagnostico)
    {
        _diagnostico = diagnostico;
    }

    public async Task<IActionResult> Iniciar()
    {
        try
        {
            var attemptId = await _diagnostico.IniciarAsync(User.GetUserId());
            return RedirectToAction(nameof(Quiz), new { attemptId });
        }
        catch (Exception ex)
        {
            TempData["FlashError"] = $"Falha ao gerar prova diagnóstica: {ex.Message}";
            return RedirectToAction("Index", "Dashboard");
        }
    }

    public async Task<IActionResult> Quiz(Guid attemptId)
    {
        ViewData["Title"] = "Prova diagnóstica";
        var vm = await _diagnostico.GetQuizAsync(attemptId);
        if (vm is null) return NotFound();
        return View(vm);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Enviar(DiagnosticoEnvioInput input)
    {
        try
        {
            await _diagnostico.EnviarAsync(User.GetUserId(), input);
        }
        catch (Exception ex)
        {
            TempData["FlashError"] = $"Falha ao corrigir prova: {ex.Message}";
            return RedirectToAction(nameof(Quiz), new { attemptId = input.AttemptId });
        }

        return RedirectToAction("Index", "Plano", new { fromDiagnostico = true });
    }
}
