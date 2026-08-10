using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Identity;
using TrilhaMvc.Models.Entities;

namespace TrilhaMvc.Data;

public static class SeedData
{
    public const string AdminRole = "Admin";

    public static async Task EnsureSeedDataAsync(IServiceProvider services, IConfiguration config)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        await db.Database.MigrateAsync();

        if (!await roleManager.RoleExistsAsync(AdminRole))
        {
            await roleManager.CreateAsync(new IdentityRole<Guid>(AdminRole));
        }

        var adminEmails = config.GetSection("Admin:Emails").Get<string[]>() ?? Array.Empty<string>();
        foreach (var email in adminEmails)
        {
            if (string.IsNullOrWhiteSpace(email)) continue;
            var user = await userManager.FindByEmailAsync(email.Trim());
            if (user is not null && !await userManager.IsInRoleAsync(user, AdminRole))
            {
                await userManager.AddToRoleAsync(user, AdminRole);
            }
        }

        if (!db.TopicosCurriculo.Any())
        {
            db.TopicosCurriculo.AddRange(CurriculoSeed.Topicos.Select(t => new TopicoCurriculo
            {
                Id = Guid.NewGuid(),
                Materia = t.Materia,
                Vestibular = t.Vestibular,
                Topico = t.Topico,
                Subtopico = t.Subtopico,
                Peso = t.Peso,
            }));
            await db.SaveChangesAsync();
        }
    }
}

public static class CurriculoSeed
{
    public static readonly (string Materia, string Vestibular, string Topico, string? Subtopico, int Peso)[] Topicos =
    {
        ("Português","enem","Interpretação de texto","Gêneros textuais",3),
        ("Português","enem","Gramática","Sintaxe",2),
        ("Português","enem","Gramática","Morfologia",2),
        ("Português","enem","Variação linguística",null,2),
        ("Português","fuvest","Gramática","Sintaxe",3),
        ("Português","fuvest","Gramática","Morfologia",2),
        ("Português","fuvest","Interpretação de texto",null,3),
        ("Português","unicamp","Interpretação de texto",null,3),
        ("Português","unicamp","Gramática","Sintaxe",2),
        ("Português","unesp","Gramática","Sintaxe",2),
        ("Português","unesp","Interpretação de texto",null,3),
        ("Português","provao-paulista","Gramática","Sintaxe",2),
        ("Português","provao-paulista","Interpretação de texto",null,3),

        ("Literatura","fuvest","Obras obrigatórias",null,3),
        ("Literatura","fuvest","Escolas literárias","Romantismo",2),
        ("Literatura","fuvest","Escolas literárias","Modernismo",2),
        ("Literatura","unicamp","Obras obrigatórias",null,3),
        ("Literatura","unesp","Escolas literárias",null,2),
        ("Literatura","enem","Escolas literárias",null,2),

        ("Redação","enem","Dissertação argumentativa",null,3),
        ("Redação","fuvest","Dissertação argumentativa",null,3),
        ("Redação","unicamp","Gêneros diversos",null,3),

        ("Matemática","enem","Funções",null,3),
        ("Matemática","enem","Geometria plana",null,2),
        ("Matemática","enem","Estatística e probabilidade",null,3),
        ("Matemática","enem","Porcentagem e proporção",null,3),
        ("Matemática","fuvest","Funções",null,3),
        ("Matemática","fuvest","Geometria analítica",null,2),
        ("Matemática","fuvest","Trigonometria",null,2),
        ("Matemática","fuvest","Análise combinatória",null,2),
        ("Matemática","unicamp","Funções",null,3),
        ("Matemática","unicamp","Geometria espacial",null,2),
        ("Matemática","unesp","Funções",null,2),
        ("Matemática","unesp","Geometria",null,2),
        ("Matemática","provao-paulista","Funções",null,2),

        ("Física","enem","Mecânica","Cinemática",2),
        ("Física","enem","Mecânica","Dinâmica",2),
        ("Física","enem","Eletricidade",null,3),
        ("Física","enem","Termologia",null,2),
        ("Física","fuvest","Mecânica",null,3),
        ("Física","fuvest","Eletromagnetismo",null,3),
        ("Física","fuvest","Óptica",null,2),
        ("Física","unicamp","Mecânica",null,3),
        ("Física","unicamp","Ondulatória",null,2),
        ("Física","unesp","Mecânica",null,2),

        ("Química","enem","Química orgânica",null,3),
        ("Química","enem","Estequiometria",null,2),
        ("Química","enem","Eletroquímica",null,2),
        ("Química","fuvest","Química orgânica",null,3),
        ("Química","fuvest","Equilíbrio químico",null,2),
        ("Química","fuvest","Termoquímica",null,2),
        ("Química","unicamp","Química orgânica",null,3),
        ("Química","unicamp","Soluções",null,2),
        ("Química","unesp","Química geral",null,2),

        ("Biologia","enem","Ecologia",null,3),
        ("Biologia","enem","Genética",null,3),
        ("Biologia","enem","Fisiologia humana",null,2),
        ("Biologia","fuvest","Genética",null,3),
        ("Biologia","fuvest","Citologia",null,2),
        ("Biologia","fuvest","Evolução",null,2),
        ("Biologia","unicamp","Ecologia",null,3),
        ("Biologia","unicamp","Genética",null,2),
        ("Biologia","unesp","Fisiologia",null,2),

        ("História","enem","Brasil República",null,3),
        ("História","enem","Era Vargas",null,2),
        ("História","enem","Ditadura militar",null,2),
        ("História","enem","História geral","Guerras mundiais",2),
        ("História","fuvest","Brasil colonial",null,2),
        ("História","fuvest","Brasil República",null,3),
        ("História","fuvest","História geral","Idade contemporânea",2),
        ("História","unicamp","Brasil República",null,3),
        ("História","unesp","Brasil República",null,2),

        ("Geografia","enem","Geografia do Brasil","Urbanização",2),
        ("Geografia","enem","Geopolítica",null,3),
        ("Geografia","enem","Climatologia",null,2),
        ("Geografia","enem","Cartografia",null,2),
        ("Geografia","fuvest","Geografia do Brasil",null,3),
        ("Geografia","fuvest","Geografia física",null,2),
        ("Geografia","unicamp","Geopolítica",null,3),
        ("Geografia","unesp","Geografia do Brasil",null,2),

        ("Filosofia","enem","Filosofia antiga",null,2),
        ("Filosofia","enem","Filosofia política",null,2),
        ("Sociologia","enem","Trabalho e sociedade",null,2),
        ("Sociologia","enem","Cidadania e direitos",null,2),

        ("Inglês","enem","Interpretação de texto",null,3),
        ("Inglês","unicamp","Interpretação de texto",null,3),
        ("Inglês","fuvest","Interpretação de texto",null,3),
    };
}
