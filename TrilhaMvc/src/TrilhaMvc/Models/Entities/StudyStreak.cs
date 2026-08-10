namespace TrilhaMvc.Models.Entities;

public class StudyStreak
{
    public Guid UserId { get; set; }
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public DateOnly? LastActiveDate { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
