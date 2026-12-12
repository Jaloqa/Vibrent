using FluentValidation;
using Vibrent.Domain.Users;

namespace Vibrent.Api.Features.Users.UpdateProfile;

internal sealed class UpdateProfileValidator : AbstractValidator<UpdateProfileCommand>
{
    public const int MinimumAge = 18;
    public const int MaximumAge = 120;
    public const int MaximumTags = 20;
    public const int MaximumTagLength = 40;

    public UpdateProfileValidator(TimeProvider timeProvider)
    {
        RuleFor(command => command.DisplayName).NotEmpty().MaximumLength(50);
        RuleFor(command => command.Bio).MaximumLength(500);
        RuleFor(command => command.City).MaximumLength(100);
        RuleFor(command => command.BirthDate)
            .Must(birthDate => IsAdult(birthDate!.Value, timeProvider))
            .When(command => command.BirthDate is not null)
            .WithMessage($"You must be at least {MinimumAge} years old.");
        RuleFor(command => command.Styles!).Must(BeValidTags).When(command => command.Styles is not null).WithMessage(TagsMessage);
        RuleFor(command => command.Interests!).Must(BeValidTags).When(command => command.Interests is not null).WithMessage(TagsMessage);
        RuleFor(command => command.Hobbies!).Must(BeValidTags).When(command => command.Hobbies is not null).WithMessage(TagsMessage);
        RuleFor(command => command.FavoriteCategoryIds!)
            .Must(ids => ids.Count <= MaximumTags && ids.All(id => id != Guid.Empty))
            .When(command => command.FavoriteCategoryIds is not null)
            .WithMessage($"Choose at most {MaximumTags} categories.");
    }

    private static string TagsMessage => $"Use at most {MaximumTags} non-empty entries of up to {MaximumTagLength} characters.";

    private static bool BeValidTags(IReadOnlyCollection<string> tags) =>
        tags.Count <= MaximumTags && tags.All(tag => !string.IsNullOrWhiteSpace(tag) && tag.Trim().Length <= MaximumTagLength);

    private static bool IsAdult(DateOnly birthDate, TimeProvider timeProvider)
    {
        var age = User.AgeBetween(birthDate, DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime));

        return age is >= MinimumAge and <= MaximumAge;
    }
}
