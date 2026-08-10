using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using TrilhaMvc.Identity;
using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Controllers;

public class AccountController : Controller
{
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IConfiguration _config;

    public AccountController(SignInManager<ApplicationUser> signInManager, UserManager<ApplicationUser> userManager, IConfiguration config)
    {
        _signInManager = signInManager;
        _userManager = userManager;
        _config = config;
    }

    private bool GoogleEnabled =>
        !string.IsNullOrWhiteSpace(_config["Authentication:Google:ClientId"]) &&
        !string.IsNullOrWhiteSpace(_config["Authentication:Google:ClientSecret"]);

    [HttpGet]
    public IActionResult Index(string? tab)
    {
        if (_signInManager.IsSignedIn(User)) return RedirectToAction("Index", "Dashboard");

        return View(new AccountPageVm
        {
            GoogleEnabled = GoogleEnabled,
            ActiveTab = tab == "register" ? "register" : "login",
        });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginVm login)
    {
        if (!ModelState.IsValid)
        {
            return View("Index", new AccountPageVm { Login = login, GoogleEnabled = GoogleEnabled, ActiveTab = "login" });
        }

        var result = await _signInManager.PasswordSignInAsync(login.Email, login.Password, isPersistent: true, lockoutOnFailure: false);
        if (!result.Succeeded)
        {
            ModelState.AddModelError("", "Email ou senha inválidos.");
            return View("Index", new AccountPageVm { Login = login, GoogleEnabled = GoogleEnabled, ActiveTab = "login" });
        }

        return RedirectToAction("Index", "Dashboard");
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Register(RegisterVm register)
    {
        if (!ModelState.IsValid)
        {
            return View("Index", new AccountPageVm { Register = register, GoogleEnabled = GoogleEnabled, ActiveTab = "register" });
        }

        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = register.Email,
            Email = register.Email,
            Nome = register.Nome,
        };

        var result = await _userManager.CreateAsync(user, register.Password);
        if (!result.Succeeded)
        {
            foreach (var error in result.Errors) ModelState.AddModelError("", error.Description);
            return View("Index", new AccountPageVm { Register = register, GoogleEnabled = GoogleEnabled, ActiveTab = "register" });
        }

        await _signInManager.SignInAsync(user, isPersistent: true);
        return RedirectToAction("Index", "Onboarding");
    }

    [HttpGet]
    public IActionResult GoogleLogin(string? returnUrl = null)
    {
        var redirectUrl = Url.Action("GoogleCallback", "Account", new { returnUrl });
        var properties = _signInManager.ConfigureExternalAuthenticationProperties(GoogleDefaults.AuthenticationScheme, redirectUrl);
        return Challenge(properties, GoogleDefaults.AuthenticationScheme);
    }

    [HttpGet]
    public async Task<IActionResult> GoogleCallback(string? returnUrl = null)
    {
        var info = await _signInManager.GetExternalLoginInfoAsync();
        if (info is null) return RedirectToAction(nameof(Index));

        var signInResult = await _signInManager.ExternalLoginSignInAsync(info.LoginProvider, info.ProviderKey, isPersistent: true);
        if (signInResult.Succeeded) return RedirectToAction("Index", "Dashboard");

        var email = info.Principal.FindFirstValue(ClaimTypes.Email);
        var nome = info.Principal.FindFirstValue(ClaimTypes.Name);
        if (email is null) return RedirectToAction(nameof(Index));

        var user = await _userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new ApplicationUser { Id = Guid.NewGuid(), UserName = email, Email = email, Nome = nome };
            var createResult = await _userManager.CreateAsync(user);
            if (!createResult.Succeeded) return RedirectToAction(nameof(Index));
        }

        await _userManager.AddLoginAsync(user, info);
        await _signInManager.SignInAsync(user, isPersistent: true);
        return RedirectToAction("Index", "Onboarding");
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();
        return RedirectToAction("Index", "Home");
    }
}
