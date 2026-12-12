using Vibrent.Api.Features.Ratings.ListEventRatees;
using Vibrent.Api.Features.Ratings.ListUserRatings;
using Vibrent.Api.Features.Ratings.RateAttendee;

namespace Vibrent.Api.Features.Ratings;

internal static class RatingsEndpoints
{
    public static IEndpointRouteBuilder MapRatingsEndpoints(this IEndpointRouteBuilder routes)
    {
        var events = routes.MapGroup("/events").WithTags("Ratings");
        events.MapRateAttendee();
        events.MapListEventRatees();

        var users = routes.MapGroup("/users").WithTags("Ratings");
        users.MapListUserRatings();

        return routes;
    }
}
