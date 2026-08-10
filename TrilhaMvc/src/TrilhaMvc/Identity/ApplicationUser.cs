using Microsoft.AspNetCore.Identity;

namespace TrilhaMvc.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    public string? Nome { get; set; }
}
