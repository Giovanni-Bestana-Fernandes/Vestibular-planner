using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Models.ViewModels;
using TrilhaMvc.Services;

namespace TrilhaMvc.Controllers;

[Authorize(Policy = "AdminOnly")]
public class AdminAulasController : Controller
{
    private readonly IAdminContentService _admin;

    public AdminAulasController(IAdminContentService admin)
    {
        _admin = admin;
    }

    public async Task<IActionResult> Index(string? materia)
    {
        ViewData["Title"] = "Aulas · Admin";
        ViewData["MateriaFiltro"] = materia;
        var rows = await _admin.GetAllLessonsAsync(materia);
        return View(rows);
    }

    public IActionResult Nova(string? materia, string? topico, string? subtopico)
    {
        ViewData["Title"] = "Nova aula";
        var vm = new LessonFormVm
        {
            Materia = materia ?? "",
            Topico = topico ?? "",
            Subtopico = subtopico,
        };
        return View("Form", vm);
    }

    public async Task<IActionResult> Editar(Guid id)
    {
        ViewData["Title"] = "Editar aula";
        var vm = await _admin.GetLessonForEditAsync(id);
        if (vm is null) return NotFound();
        return View("Form", vm);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Salvar(LessonFormVm vm)
    {
        if (!ModelState.IsValid || string.IsNullOrWhiteSpace(vm.Materia) || string.IsNullOrWhiteSpace(vm.Topico) || string.IsNullOrWhiteSpace(vm.Titulo))
        {
            ModelState.AddModelError("", "Preencha matéria, tópico e título.");
            return View("Form", vm);
        }

        var id = await _admin.UpsertLessonAsync(vm);
        TempData["FlashSuccess"] = "Aula salva";
        return RedirectToAction(nameof(Editar), new { id });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Excluir(Guid id)
    {
        await _admin.DeleteLessonAsync(id);
        TempData["FlashSuccess"] = "Aula removida";
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AdicionarExercicio(Guid aulaId)
    {
        await _admin.UpsertExerciseAsync(aulaId, new ExercicioFormVm
        {
            Enunciado = "Nova questão",
            Alternativas = new() { ["A"] = "", ["B"] = "", ["C"] = "", ["D"] = "", ["E"] = "" },
            Correta = "A",
            Ordem = 0,
        });
        return RedirectToAction(nameof(Editar), new { id = aulaId });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> SalvarExercicio(Guid aulaId, ExercicioFormVm vm)
    {
        await _admin.UpsertExerciseAsync(aulaId, vm);
        TempData["FlashSuccess"] = "Exercício salvo";
        return RedirectToAction(nameof(Editar), new { id = aulaId });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ExcluirExercicio(Guid id, Guid aulaId)
    {
        await _admin.DeleteExerciseAsync(id);
        return RedirectToAction(nameof(Editar), new { id = aulaId });
    }
}
