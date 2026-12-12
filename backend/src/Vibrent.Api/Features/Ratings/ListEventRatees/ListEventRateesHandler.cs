using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Domain.Ratings;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Ratings.ListEventRatees;

internal sealed class ListEventRateesHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<ListEventRateesQuery, Result<EventRateesResponse>>
{
    public async Task<Result<EventRateesResponse>> Handle(ListEventRateesQuery query, CancellationToken cancellationToken)
    {
        var @event = await dbContext.Events.AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == query.EventId, cancellationToken);
        if (@event is null)
        {
            return EventErrors.NotFound;
        }

        var attendees = await dbContext.AttendeeIdsAsync(@event, cancellationToken);
        if (!attendees.Contains(query.UserId))
        {
            return RatingErrors.NotAttendee;
        }

        var others = attendees.Where(id => id != query.UserId).ToList();
        var ratees = await (
                from user in dbContext.Users.AsNoTracking()
                where others.Contains(user.Id)
                join rating in dbContext.Ratings.Where(rating => rating.EventId == query.EventId && rating.RaterId == query.UserId)
                    on user.Id equals rating.RatedUserId into ratings
                from rating in ratings.DefaultIfEmpty()
                orderby user.Id == @event.OrganizerId descending, user.DisplayName
                select new RateeResponse(
                    user.Id,
                    user.DisplayName,
                    user.AvatarUrl,
                    user.Id == @event.OrganizerId,
                    rating == null ? null : rating.Score,
                    rating == null ? null : rating.Comment))
            .ToListAsync(cancellationToken);

        var allowed = Rating.CanRate(@event, timeProvider.GetUtcNow());

        return new EventRateesResponse(allowed.IsSuccess, allowed.Error?.Code, Rating.ClosesAt(@event), ratees);
    }
}
