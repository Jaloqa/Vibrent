using Vibrent.Domain.Notifications;

namespace Vibrent.Api.Features.Notifications.ListNotifications;

public sealed record NotificationResponse(
    Guid Id,
    NotificationType Type,
    Guid EventId,
    string EventTitle,
    DateTimeOffset EventStartsAt,
    Guid? ActorId,
    string? ActorName,
    string? ActorAvatarUrl,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReadAt);
