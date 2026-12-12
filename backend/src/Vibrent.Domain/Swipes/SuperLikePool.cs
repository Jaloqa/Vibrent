namespace Vibrent.Domain.Swipes;

public static class SuperLikePool
{
    public const int DailyLimit = 3;

    public static readonly TimeSpan Window = TimeSpan.FromDays(1);

    public static DateTimeOffset WindowStart(DateTimeOffset now) => now - Window;

    public static int Remaining(int usedInWindow) => Math.Max(0, DailyLimit - usedInWindow);
}
