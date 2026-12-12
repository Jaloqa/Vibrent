using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Ratings.RateAttendee;

public sealed record RateAttendeeCommand(Guid EventId, Guid RaterId, Guid RatedUserId, int Score, string? Comment)
    : IRequest<Result<RatingResponse>>, ICommand;
