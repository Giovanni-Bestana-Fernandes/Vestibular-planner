using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Helpers;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize]
public class CursoController : Controller
{
    private readonly ICourseService _courseService;

    public CursoController(ICourseService courseService)
    {
        _courseService = courseService;
    }

    [HttpGet("Curso/{materia}")]
    public async Task<IActionResult> Index(string materia)
    {
        ViewData["Title"] = materia;
        ViewData["Materia"] = materia;
        var aulas = await _courseService.GetLessonsAsync(User.GetUserId(), materia);
        return View(aulas);
    }

    [HttpGet("Curso/{materia}/Aula/{aulaId:guid}")]
    public async Task<IActionResult> Aula(string materia, Guid aulaId)
    {
        var vm = await _courseService.GetLessonDetailAsync(User.GetUserId(), aulaId);
        if (vm is null) return NotFound();

        ViewData["Title"] = vm.Titulo;
        ViewData["Materia"] = materia;
        return View(vm);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ResponderExercicio(Guid exercicioId, string escolhida)
    {
        var resultado = await _courseService.SubmitExerciseAsync(User.GetUserId(), exercicioId, escolhida);
        return Json(new { correta = resultado.Correta, explicacao = resultado.Explicacao });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Concluir(string materia, Guid aulaId)
    {
        await _courseService.CompleteLessonAsync(User.GetUserId(), aulaId);
        TempData["FlashSuccess"] = "Aula marcada como concluída!";
        return RedirectToAction(nameof(Aula), new { materia, aulaId });
    }
}
