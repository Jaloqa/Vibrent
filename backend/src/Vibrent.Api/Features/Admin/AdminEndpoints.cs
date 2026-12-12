using Vibrent.Api.Features.Admin.BlockUser;
using Vibrent.Api.Features.Admin.CloseReport;
using Vibrent.Api.Features.Admin.ListEvents;
using Vibrent.Api.Features.Admin.ListReports;
using Vibrent.Api.Features.Admin.ListUsers;
using Vibrent.Api.Features.Admin.ModerateEvent;
using Vibrent.Api.Features.Admin.UnblockUser;

namespace Vibrent.Api.Features.Admin;

internal static class AdminEndpoints
{
    public static IEndpointRouteBuilder MapAdminEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/admin").WithTags("Admin");

        group.MapListUsers();
        group.MapBlockUser();
        group.MapUnblockUser();
        group.MapListEvents();
        group.MapModerateEvent();
        group.MapListReports();
        group.MapCloseReport();

        return routes;
    }
}
