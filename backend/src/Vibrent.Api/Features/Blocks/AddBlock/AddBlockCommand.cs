using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Blocks.AddBlock;

public sealed record AddBlockCommand(Guid UserId, Guid BlockedUserId) : IRequest<Result>, ICommand;
