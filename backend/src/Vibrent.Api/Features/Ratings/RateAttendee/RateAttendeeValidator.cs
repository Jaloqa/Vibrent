using FluentValidation;
using Vibrent.Domain.Ratings;

namespace Vibrent.Api.Features.Ratings.RateAttendee;

internal sealed class RateAttendeeValidator : AbstractValidator<RateAttendeeCommand>
{
    public RateAttendeeValidator()
    {
        RuleFor(command => command.RatedUserId).NotEmpty();
        RuleFor(command => command.Score).InclusiveBetween(Rating.MinScore, Rating.MaxScore);
        RuleFor(command => command.Comment).MaximumLength(500);
    }
}
