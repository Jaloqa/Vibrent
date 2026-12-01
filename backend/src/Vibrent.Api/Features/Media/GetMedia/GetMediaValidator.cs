using FluentValidation;
using Vibrent.Api.Common.Media;

namespace Vibrent.Api.Features.Media.GetMedia;

internal sealed class GetMediaValidator : AbstractValidator<GetMediaQuery>
{
    public GetMediaValidator() => RuleFor(query => query.Key)
        .Must(MediaPaths.IsValidKey)
        .WithMessage("The media key is invalid.");
}
