using MediatR;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Admin.ListEvents;

public sealed record ListEventsQuery(string? Search, int Page, int PageSize)
    : IRequest<PagedResponse<AdminEventResponse>>, IPagedQuery;
