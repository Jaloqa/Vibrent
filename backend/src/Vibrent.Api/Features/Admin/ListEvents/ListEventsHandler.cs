using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Admin.ListEvents;

internal sealed class ListEventsHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<ListEventsQuery, PagedResponse<AdminEventResponse>>
{
    private const string LikeEscape = "\\";

    public Task<PagedResponse<AdminEventResponse>> Handle(ListEventsQuery query, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var events =
            from @event in dbContext.Events.AsNoTracking()
            join organizer in dbContext.Users on @event.OrganizerId equals organizer.Id
            join category in dbContext.Categories on @event.CategoryId equals category.Id
            select new { Event = @event, Organizer = organizer, CategoryName = category.Name };

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var pattern = $"%{EscapeLikePattern(query.Search.Trim())}%";
            events = events.Where(row =>
                EF.Functions.ILike(row.Event.Title, pattern, LikeEscape)
                || EF.Functions.ILike(row.Organizer.DisplayName, pattern, LikeEscape)
                || EF.Functions.ILike(row.Organizer.Email, pattern, LikeEscape));
        }

        return events
            .OrderByDescending(row => row.Event.CreatedAt)
            .ThenByDescending(row => row.Event.Id)
            .Select(row => new AdminEventResponse(
                row.Event.Id,
                row.Event.Title,
                row.CategoryName,
                row.Organizer.Id,
                row.Organizer.DisplayName,
                row.Organizer.Email,
                row.Event.StartsAt,
                row.Event.Address,
                row.Event.Capacity,
                row.Event.AcceptedCount,
                EventStateResolver.Resolve(row.Event.Status, row.Event.StartsAt, now),
                row.Event.CreatedAt))
            .ToPagedResponseAsync(query, cancellationToken);
    }

    private static string EscapeLikePattern(string value) => value
        .Replace(LikeEscape, LikeEscape + LikeEscape, StringComparison.Ordinal)
        .Replace("%", LikeEscape + "%", StringComparison.Ordinal)
        .Replace("_", LikeEscape + "_", StringComparison.Ordinal);
}
