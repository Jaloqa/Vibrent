using FluentValidation;

namespace Vibrent.Api.Features.Geocoding.ReverseGeocode;

internal sealed class ReverseGeocodeValidator : AbstractValidator<ReverseGeocodeQuery>
{
    public ReverseGeocodeValidator()
    {
        RuleFor(query => query.Latitude).InclusiveBetween(-90, 90);
        RuleFor(query => query.Longitude).InclusiveBetween(-180, 180);
    }
}
