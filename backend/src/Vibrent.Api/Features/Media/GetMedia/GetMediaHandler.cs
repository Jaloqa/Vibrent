using MediatR;
using Vibrent.Api.Common.Media;
using Vibrent.Domain.Common;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Api.Features.Media.GetMedia;

internal sealed class GetMediaHandler(IFileStorage storage) : IRequestHandler<GetMediaQuery, Result<StoredFile>>
{
    public async Task<Result<StoredFile>> Handle(GetMediaQuery query, CancellationToken cancellationToken)
    {
        var file = await storage.OpenReadAsync(query.Key, cancellationToken);

        return file is null ? MediaErrors.NotFound : file;
    }
}
