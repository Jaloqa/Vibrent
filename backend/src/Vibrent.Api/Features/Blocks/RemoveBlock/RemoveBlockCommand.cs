using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Blocks.RemoveBlock;

public sealed record RemoveBlockCommand(Guid UserId, Guid BlockedUserId) : IRequest<Result>, ICommand;
