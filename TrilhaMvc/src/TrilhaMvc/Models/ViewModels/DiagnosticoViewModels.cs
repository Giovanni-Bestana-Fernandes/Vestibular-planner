namespace TrilhaMvc.Models.ViewModels;

public class DiagnosticoQuestaoVm
{
    public Guid Id { get; set; }
    public string Materia { get; set; } = "";
    public string Enunciado { get; set; } = "";
    public Dictionary<string, string> Alternativas { get; set; } = new();
    public int Ordem { get; set; }
}

public class DiagnosticoQuizVm
{
    public Guid AttemptId { get; set; }
    public List<DiagnosticoQuestaoVm> Questoes { get; set; } = new();
}

public class DiagnosticoRespostaInput
{
    public Guid QuestionId { get; set; }
    public string Escolhida { get; set; } = "";
}

public class DiagnosticoEnvioInput
{
    public Guid AttemptId { get; set; }
    public List<DiagnosticoRespostaInput> Respostas { get; set; } = new();
}
