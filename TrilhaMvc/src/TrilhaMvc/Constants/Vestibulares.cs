namespace TrilhaMvc.Constants;

public record VestibularOption(string Id, string Nome);

public static class Vestibulares
{
    public static readonly IReadOnlyList<VestibularOption> Lista = new[]
    {
        new VestibularOption("enem", "ENEM"),
        new VestibularOption("fuvest", "FUVEST (USP)"),
        new VestibularOption("unicamp", "UNICAMP"),
        new VestibularOption("unesp", "UNESP"),
        new VestibularOption("provao-paulista", "Provão Paulista"),
    };

    public static readonly IReadOnlyList<string> Materias = new[]
    {
        "Matemática",
        "Física",
        "Química",
        "Biologia",
        "História",
        "Geografia",
        "Filosofia",
        "Sociologia",
        "Português",
        "Literatura",
        "Redação",
        "Inglês",
    };

    public static readonly IReadOnlyList<string> MateriasSidebar = new[]
    {
        "Português",
        "Matemática",
        "Redação",
        "Física",
        "Química",
        "Biologia",
        "História",
        "Geografia",
    };

    public static readonly IReadOnlyList<string> Cursos = new[]
    {
        "Medicina",
        "Engenharia",
        "Direito",
        "Computação",
        "Administração",
        "Arquitetura",
        "Economia",
        "Psicologia",
        "Humanas (geral)",
        "Biológicas (geral)",
        "Exatas (geral)",
        "Ainda não decidi",
    };
}
