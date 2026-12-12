using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Domain.Ratings;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Ratings.RateAttendee;

internal sealed class RateAttendeeHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<RateAttendeeCommand, Result<RatingResponse>>
{
    public async Task<Result<RatingResponse>> Handle(RateAttendeeCommand command, CancellationToken cancellationToken)
    {
        var @event = await dbContext.Events.AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == command.EventId, cancellationToken);
        if (@event is null)
        {
            return EventErrors.NotFound;
        }

        var alreadyRated = await dbContext.Ratings.AnyAsync(
            rating => rating.EventId == command.EventId
                && rating.RaterId == command.RaterId
                && rating.RatedUserId == command.RatedUserId,
            cancellationToken);
        if (alreadyRated)
        {
            return RatingErrors.AlreadyRated;
        }

        var attendees = await dbContext.AttendeeIdsAsync(@event, cancellationToken);
        var comment = string.IsNullOrWhiteSpace(command.Comment) ? null : command.Comment.Trim();
        var rating = Rating.Create(
            @event,
            attendees,
            command.RaterId,
            command.RatedUserId,
            command.Score,
            comment,
            timeProvider.GetUtcNow());
        if (rating.IsFailure)
        {
            return rating.Error!;
        }

        dbContext.Ratings.Add(rating.Value);
        await dbContext.SaveChangesAsync(cancellationToken);

        var saved = rating.Value;

        return new RatingResponse(saved.Id, saved.EventId, saved.RatedUserId, saved.Score, saved.Comment, saved.CreatedAt);
    }
}
