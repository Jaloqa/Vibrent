using MediatR;
using Vibrent.Domain.Common;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Api.Features.Media.GetMedia;

public sealed record GetMediaQuery(string Key) : IRequest<Result<StoredFile>>;
