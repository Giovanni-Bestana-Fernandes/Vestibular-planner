using System.ComponentModel.DataAnnotations;

namespace TrilhaMvc.Models.ViewModels;

public class LoginVm
{
    [Required, EmailAddress]
    public string Email { get; set; } = "";

    [Required, DataType(DataType.Password)]
    public string Password { get; set; } = "";
}

public class RegisterVm
{
    [Required]
    public string Nome { get; set; } = "";

    [Required, EmailAddress]
    public string Email { get; set; } = "";

    [Required, DataType(DataType.Password), MinLength(6)]
    public string Password { get; set; } = "";
}

public class AccountPageVm
{
    public LoginVm Login { get; set; } = new();
    public RegisterVm Register { get; set; } = new();
    public bool GoogleEnabled { get; set; }
    public string ActiveTab { get; set; } = "login";
}
