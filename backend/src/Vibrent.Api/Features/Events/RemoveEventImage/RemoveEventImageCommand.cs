using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Events.RemoveEventImage;

public sealed record RemoveEventImageCommand(Guid EventId, Guid OrganizerId) : IRequest<Result>, ICommand;
