using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Admin.ListEvents;

public sealed record AdminEventResponse(
    Guid Id,
    string Title,
    string CategoryName,
    Guid OrganizerId,
    string OrganizerName,
    string OrganizerEmail,
    DateTimeOffset StartsAt,
    string Address,
    int Capacity,
    int AcceptedCount,
    EventState Status,
    DateTimeOffset CreatedAt);
