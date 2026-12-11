using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Events.ChangeEventImage;

public sealed record ChangeEventImageCommand(Guid EventId, Guid OrganizerId, Stream Content, long Length)
    : IRequest<Result<EventResponse>>, ICommand;
