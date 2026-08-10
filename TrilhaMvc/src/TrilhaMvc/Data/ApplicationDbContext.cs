using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using TrilhaMvc.Identity;
using TrilhaMvc.Models.Entities;

namespace TrilhaMvc.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<UserPreference> UserPreferences => Set<UserPreference>();
    public DbSet<TopicoCurriculo> TopicosCurriculo => Set<TopicoCurriculo>();
    public DbSet<Aula> Aulas => Set<Aula>();
    public DbSet<AulaExercicio> AulaExercicios => Set<AulaExercicio>();
    public DbSet<ProgressoAula> ProgressoAulas => Set<ProgressoAula>();
    public DbSet<ExercicioResposta> ExercicioRespostas => Set<ExercicioResposta>();
    public DbSet<StudyStreak> StudyStreaks => Set<StudyStreak>();
    public DbSet<DiagnosticAttempt> DiagnosticAttempts => Set<DiagnosticAttempt>();
    public DbSet<DiagnosticQuestion> DiagnosticQuestions => Set<DiagnosticQuestion>();
    public DbSet<DiagnosticAnswer> DiagnosticAnswers => Set<DiagnosticAnswer>();
    public DbSet<SubjectLevel> SubjectLevels => Set<SubjectLevel>();
    public DbSet<StudyPlan> StudyPlans => Set<StudyPlan>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        var stringListConverter = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<List<string>, string>(
            v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
            v => JsonSerializer.Deserialize<List<string>>(v, (JsonSerializerOptions?)null) ?? new List<string>());

        var stringListComparer = new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<List<string>>(
            (a, b) => (a ?? new()).SequenceEqual(b ?? new()),
            v => v.Aggregate(0, (hash, s) => HashCode.Combine(hash, s.GetHashCode())),
            v => v.ToList());

        var altsConverter = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<Dictionary<string, string>, string>(
            v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
            v => JsonSerializer.Deserialize<Dictionary<string, string>>(v, (JsonSerializerOptions?)null) ?? new Dictionary<string, string>());

        var altsComparer = new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<Dictionary<string, string>>(
            (a, b) => (a ?? new()).Count == (b ?? new()).Count && !(a ?? new()).Except(b ?? new()).Any(),
            v => v.Aggregate(0, (hash, kv) => HashCode.Combine(hash, kv.Key.GetHashCode(), kv.Value.GetHashCode())),
            v => v.ToDictionary(x => x.Key, x => x.Value));

        var payloadConverter = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<PlanoPayload, string>(
            v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
            v => JsonSerializer.Deserialize<PlanoPayload>(v, (JsonSerializerOptions?)null) ?? new PlanoPayload());

        builder.Entity<UserPreference>(e =>
        {
            e.HasKey(x => x.UserId);
            e.Property(x => x.Vestibulares).HasConversion(stringListConverter, stringListComparer).HasMaxLength(2000);
            e.Property(x => x.MateriasFoco).HasConversion(stringListConverter, stringListComparer).HasMaxLength(2000);
            e.Property(x => x.CursoAlvo).HasMaxLength(200);
        });

        builder.Entity<TopicoCurriculo>(e =>
        {
            e.HasIndex(x => x.Materia);
            e.HasIndex(x => x.Vestibular);
            e.Property(x => x.Materia).HasMaxLength(100);
            e.Property(x => x.Vestibular).HasMaxLength(100);
            e.Property(x => x.Topico).HasMaxLength(200);
            e.Property(x => x.Subtopico).HasMaxLength(200);
        });

        builder.Entity<Aula>(e =>
        {
            e.HasIndex(x => x.Materia);
            e.HasIndex(x => new { x.Materia, x.Topico });
            e.Property(x => x.Materia).HasMaxLength(100);
            e.Property(x => x.Topico).HasMaxLength(200);
            e.Property(x => x.Subtopico).HasMaxLength(200);
            e.Property(x => x.Titulo).HasMaxLength(200);
            e.Property(x => x.Descricao).HasMaxLength(500);
            e.Property(x => x.ConteudoMd).HasColumnType("nvarchar(max)");
            e.HasMany(x => x.Exercicios).WithOne(x => x.Aula).HasForeignKey(x => x.AulaId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<AulaExercicio>(e =>
        {
            e.HasIndex(x => x.AulaId);
            e.Property(x => x.Alternativas).HasConversion(altsConverter, altsComparer).HasColumnType("nvarchar(max)");
            e.Property(x => x.Correta).HasMaxLength(4);
        });

        builder.Entity<ProgressoAula>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => new { x.UserId, x.AulaId }).IsUnique();
            e.Property(x => x.Status).HasMaxLength(20);
            e.HasOne(x => x.Aula).WithMany().HasForeignKey(x => x.AulaId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ExercicioResposta>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.ExercicioId);
            e.Property(x => x.Escolhida).HasMaxLength(4);
            e.HasOne(x => x.Exercicio).WithMany().HasForeignKey(x => x.ExercicioId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<StudyStreak>(e =>
        {
            e.HasKey(x => x.UserId);
        });

        builder.Entity<DiagnosticAttempt>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.Property(x => x.Status).HasMaxLength(20);
            e.HasMany(x => x.Questions).WithOne(x => x.Attempt).HasForeignKey(x => x.AttemptId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<DiagnosticQuestion>(e =>
        {
            e.HasIndex(x => x.AttemptId);
            e.Property(x => x.Materia).HasMaxLength(100);
            e.Property(x => x.Alternativas).HasConversion(altsConverter, altsComparer).HasColumnType("nvarchar(max)");
            e.Property(x => x.Correta).HasMaxLength(4);
        });

        builder.Entity<DiagnosticAnswer>(e =>
        {
            e.HasIndex(x => x.QuestionId).IsUnique();
            e.HasIndex(x => x.AttemptId);
            e.Property(x => x.Escolhida).HasMaxLength(4);
        });

        builder.Entity<SubjectLevel>(e =>
        {
            e.HasKey(x => new { x.UserId, x.Materia });
            e.Property(x => x.Materia).HasMaxLength(100);
        });

        builder.Entity<StudyPlan>(e =>
        {
            e.HasIndex(x => new { x.UserId, x.CreatedAt });
            e.Property(x => x.Payload).HasConversion(payloadConverter).HasColumnType("nvarchar(max)");
        });
    }
}
