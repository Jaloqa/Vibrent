using MediatR;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Notifications.ListNotifications;

public sealed record ListNotificationsQuery(Guid UserId, int Page, int PageSize)
    : IRequest<PagedResponse<NotificationResponse>>, IPagedQuery;
