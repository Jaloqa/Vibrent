using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Ratings.ListEventRatees;

public sealed record ListEventRateesQuery(Guid EventId, Guid UserId) : IRequest<Result<EventRateesResponse>>;
