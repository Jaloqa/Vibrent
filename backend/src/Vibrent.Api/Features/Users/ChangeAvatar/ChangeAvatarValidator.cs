using FluentValidation;
using Vibrent.Api.Common.Media;

namespace Vibrent.Api.Features.Users.ChangeAvatar;

internal sealed class ChangeAvatarValidator : AbstractValidator<ChangeAvatarCommand>
{
    public ChangeAvatarValidator() => RuleFor(command => command.Length)
        .InclusiveBetween(1, ImageFormat.MaxBytes)
        .OverridePropertyName("File")
        .WithMessage("The image must not be empty or larger than 5 MB.");
}
