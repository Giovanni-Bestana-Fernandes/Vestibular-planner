using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Models;

namespace TrilhaMvc.Controllers;

public class HomeController : Controller
{
    public IActionResult Index()
    {
        ViewData["Title"] = "Trilha — Estudo personalizado por IA para vestibular";
        return View();
    }

    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error()
    {
        return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
    }
}
