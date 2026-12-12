using System.Globalization;

namespace Vibrent.Api.Realtime;

internal static class RealtimeGroups
{
    public static string User(Guid userId) => string.Create(CultureInfo.InvariantCulture, $"user:{userId:N}");

    public static string EventChat(Guid eventId) => string.Create(CultureInfo.InvariantCulture, $"chat:{eventId:N}");
}
