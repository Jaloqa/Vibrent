using FluentValidation;

namespace Vibrent.Api.Features.Geocoding.SearchPlaces;

internal sealed class SearchPlacesValidator : AbstractValidator<SearchPlacesQuery>
{
    public SearchPlacesValidator()
    {
        RuleFor(query => query.Query)
            .Must(text => text is not null && text.Trim().Length is >= SearchPlacesQuery.MinLength and <= SearchPlacesQuery.MaxLength)
            .WithMessage($"Type between {SearchPlacesQuery.MinLength} and {SearchPlacesQuery.MaxLength} characters.");
        RuleFor(query => query)
            .Must(query => query.Latitude.HasValue == query.Longitude.HasValue)
            .WithName("Location")
            .WithMessage("Latitude and longitude must be given together.");
        RuleFor(query => query.Latitude).InclusiveBetween(-90, 90);
        RuleFor(query => query.Longitude).InclusiveBetween(-180, 180);
    }
}
