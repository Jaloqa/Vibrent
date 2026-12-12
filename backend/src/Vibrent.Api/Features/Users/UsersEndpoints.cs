using Vibrent.Api.Features.Users.ChangeAvatar;
using Vibrent.Api.Features.Users.GetProfile;
using Vibrent.Api.Features.Users.GetUserProfile;
using Vibrent.Api.Features.Users.RemoveAvatar;
using Vibrent.Api.Features.Users.UpdateProfile;

namespace Vibrent.Api.Features.Users;

internal static class UsersEndpoints
{
    public static IEndpointRouteBuilder MapUsersEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/users").WithTags("Users");

        group.MapGetProfile();
        group.MapGetUserProfile();
        group.MapUpdateProfile();
        group.MapChangeAvatar();
        group.MapRemoveAvatar();

        return routes;
    }
}
