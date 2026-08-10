using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Data;
using TrilhaMvc.Models.Entities;
using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public class AdminContentService : IAdminContentService
{
    private readonly ApplicationDbContext _db;

    public AdminContentService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<List<ContentGapVm>> GetContentGapsAsync()
    {
        var topicos = await _db.TopicosCurriculo.ToListAsync();
        var aulas = await _db.Aulas.Select(a => new { a.Materia, a.Topico, a.Subtopico, a.Publicada }).ToListAsync();

        var aulasMap = new Dictionary<string, int>();
        foreach (var a in aulas)
        {
            if (!a.Publicada) continue;
            var key = $"{a.Materia}||{a.Topico}||{a.Subtopico ?? ""}";
            aulasMap[key] = aulasMap.TryGetValue(key, out var c) ? c + 1 : 1;
        }

        return topicos.Select(t =>
        {
            var key = $"{t.Materia}||{t.Topico}||{t.Subtopico ?? ""}";
            var count = aulasMap.TryGetValue(key, out var c) ? c : 0;
            return new ContentGapVm
            {
                Materia = t.Materia,
                Vestibular = t.Vestibular,
                Topico = t.Topico,
                Subtopico = t.Subtopico,
                Peso = t.Peso,
                Aulas = count,
                Status = count == 0 ? "lacuna" : count == 1 ? "parcial" : "coberto",
            };
        }).ToList();
    }

    public async Task<List<AdminLessonRowVm>> GetAllLessonsAsync(string? materia)
    {
        var query = _db.Aulas.AsQueryable();
        if (!string.IsNullOrWhiteSpace(materia)) query = query.Where(a => a.Materia == materia);

        return await query
            .OrderBy(a => a.Materia).ThenBy(a => a.Topico).ThenBy(a => a.Ordem)
            .Select(a => new AdminLessonRowVm
            {
                Id = a.Id,
                Materia = a.Materia,
                Topico = a.Topico,
                Subtopico = a.Subtopico,
                Titulo = a.Titulo,
                Publicada = a.Publicada,
                Ordem = a.Ordem,
                UpdatedAt = a.UpdatedAt,
            })
            .ToListAsync();
    }

    public async Task<LessonFormVm?> GetLessonForEditAsync(Guid id)
    {
        var aula = await _db.Aulas.FirstOrDefaultAsync(a => a.Id == id);
        if (aula is null) return null;

        var exercicios = await _db.AulaExercicios
            .Where(e => e.AulaId == id)
            .OrderBy(e => e.Ordem)
            .Select(e => new ExercicioFormVm
            {
                Id = e.Id,
                Enunciado = e.Enunciado,
                Alternativas = e.Alternativas,
                Correta = e.Correta,
                Explicacao = e.Explicacao,
                Ordem = e.Ordem,
            })
            .ToListAsync();

        return new LessonFormVm
        {
            Id = aula.Id,
            Materia = aula.Materia,
            Topico = aula.Topico,
            Subtopico = aula.Subtopico,
            Titulo = aula.Titulo,
            Descricao = aula.Descricao,
            VideoUrl = aula.VideoUrl,
            ConteudoMd = aula.ConteudoMd,
            Ordem = aula.Ordem,
            Publicada = aula.Publicada,
            Exercicios = exercicios,
        };
    }

    public async Task<Guid> UpsertLessonAsync(LessonFormVm vm)
    {
        Aula aula;
        if (vm.Id is Guid id)
        {
            aula = await _db.Aulas.FirstOrDefaultAsync(a => a.Id == id)
                ?? throw new InvalidOperationException("Aula não encontrada");
        }
        else
        {
            aula = new Aula { Id = Guid.NewGuid(), CreatedAt = DateTime.UtcNow };
            _db.Aulas.Add(aula);
        }

        aula.Materia = vm.Materia;
        aula.Topico = vm.Topico;
        aula.Subtopico = string.IsNullOrWhiteSpace(vm.Subtopico) ? null : vm.Subtopico;
        aula.Titulo = vm.Titulo;
        aula.Descricao = string.IsNullOrWhiteSpace(vm.Descricao) ? null : vm.Descricao;
        aula.VideoUrl = string.IsNullOrWhiteSpace(vm.VideoUrl) ? null : vm.VideoUrl;
        aula.ConteudoMd = vm.ConteudoMd ?? "";
        aula.Ordem = vm.Ordem;
        aula.Publicada = vm.Publicada;
        aula.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return aula.Id;
    }

    public async Task DeleteLessonAsync(Guid id)
    {
        var aula = await _db.Aulas.FirstOrDefaultAsync(a => a.Id == id);
        if (aula is null) return;
        _db.Aulas.Remove(aula);
        await _db.SaveChangesAsync();
    }

    public async Task<Guid> UpsertExerciseAsync(Guid aulaId, ExercicioFormVm vm)
    {
        AulaExercicio exercicio;
        if (vm.Id != Guid.Empty)
        {
            exercicio = await _db.AulaExercicios.FirstOrDefaultAsync(e => e.Id == vm.Id)
                ?? throw new InvalidOperationException("Exercício não encontrado");
        }
        else
        {
            exercicio = new AulaExercicio { Id = Guid.NewGuid(), AulaId = aulaId, CreatedAt = DateTime.UtcNow };
            _db.AulaExercicios.Add(exercicio);
        }

        exercicio.Enunciado = vm.Enunciado;
        exercicio.Alternativas = vm.Alternativas;
        exercicio.Correta = vm.Correta;
        exercicio.Explicacao = string.IsNullOrWhiteSpace(vm.Explicacao) ? null : vm.Explicacao;
        exercicio.Ordem = vm.Ordem;

        await _db.SaveChangesAsync();
        return exercicio.Id;
    }

    public async Task DeleteExerciseAsync(Guid id)
    {
        var exercicio = await _db.AulaExercicios.FirstOrDefaultAsync(e => e.Id == id);
        if (exercicio is null) return;
        _db.AulaExercicios.Remove(exercicio);
        await _db.SaveChangesAsync();
    }

    public async Task<AdminStatsVm> GetStatsAsync()
    {
        var aulas = await _db.Aulas.Select(a => new { a.Publicada, a.Materia, a.Topico }).ToListAsync();
        var topicos = await _db.TopicosCurriculo.Select(t => new { t.Materia, t.Topico }).ToListAsync();

        var publicadas = aulas.Count(a => a.Publicada);
        var publicadasPorMateriaTopico = aulas.Where(a => a.Publicada)
            .Select(a => $"{a.Materia}||{a.Topico}")
            .ToHashSet();

        var lacunas = topicos.Count(t => !publicadasPorMateriaTopico.Contains($"{t.Materia}||{t.Topico}"));

        return new AdminStatsVm
        {
            Publicadas = publicadas,
            Total = aulas.Count,
            TotalTopicos = topicos.Count,
            Lacunas = lacunas,
        };
    }
}
