using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Data;
using TrilhaMvc.Models.Entities;
using TrilhaMvc.Models.ViewModels;

namespace TrilhaMvc.Services;

public class PreferenciasService : IPreferenciasService
{
    private readonly ApplicationDbContext _db;

    public PreferenciasService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<PreferencesVm?> GetAsync(Guid userId)
    {
        var prefs = await _db.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId);
        if (prefs is null) return null;

        return new PreferencesVm
        {
            Vestibulares = prefs.Vestibulares,
            CursoAlvo = prefs.CursoAlvo,
            HorasSemana = prefs.HorasSemana,
            DataProva = prefs.DataProva?.ToString("yyyy-MM-dd"),
            MateriasFoco = prefs.MateriasFoco,
        };
    }

    public async Task SaveAsync(Guid userId, PreferencesVm vm)
    {
        var prefs = await _db.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId);
        DateOnly? dataProva = DateOnly.TryParse(vm.DataProva, out var d) ? d : null;

        if (prefs is null)
        {
            _db.UserPreferences.Add(new UserPreference
            {
                UserId = userId,
                Vestibulares = vm.Vestibulares,
                CursoAlvo = vm.CursoAlvo,
                HorasSemana = vm.HorasSemana,
                DataProva = dataProva,
                MateriasFoco = vm.MateriasFoco,
                UpdatedAt = DateTime.UtcNow,
            });
        }
        else
        {
            prefs.Vestibulares = vm.Vestibulares;
            prefs.CursoAlvo = vm.CursoAlvo;
            prefs.HorasSemana = vm.HorasSemana;
            prefs.DataProva = dataProva;
            prefs.MateriasFoco = vm.MateriasFoco;
            prefs.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
    }

    public async Task<List<SubjectLevelVm>> GetSubjectLevelsAsync(Guid userId)
    {
        return await _db.SubjectLevels
            .Where(l => l.UserId == userId)
            .Select(l => new SubjectLevelVm { Materia = l.Materia, Nivel = l.Nivel })
            .ToListAsync();
    }
}
