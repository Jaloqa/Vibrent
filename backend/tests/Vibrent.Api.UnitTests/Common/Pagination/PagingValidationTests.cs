using Shouldly;
using Vibrent.Api.Features.Admin.ListUsers;
using Vibrent.Api.Features.Applications.ListMyApplications;
using Vibrent.Api.Features.Events.ListMyEvents;
using Vibrent.Domain.Applications;

namespace Vibrent.Api.UnitTests.Common.Pagination;

public sealed class PagingValidationTests
{
    [Theory]
    [InlineData(1, 1)]
    [InlineData(1, 20)]
    [InlineData(1000, 100)]
    public void Should_Pass_When_PagingIsWithinLimits(int page, int pageSize)
    {
        new ListMyEventsValidator().Validate(new ListMyEventsQuery(Guid.CreateVersion7(), page, pageSize)).IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData(0, 20)]
    [InlineData(-1, 20)]
    [InlineData(1, 0)]
    [InlineData(1, 101)]
    [InlineData(1, int.MaxValue)]
    public void Should_Fail_When_PagingIsOutOfRange(int page, int pageSize)
    {
        new ListMyEventsValidator().Validate(new ListMyEventsQuery(Guid.CreateVersion7(), page, pageSize)).IsValid.ShouldBeFalse();
    }

    [Fact]
    public void Should_Fail_When_AdminSearchIsLongerThan100Characters()
    {
        var result = new ListUsersValidator().Validate(new ListUsersQuery(new string('x', 101), 1, 20));

        result.Errors.ShouldContain(error => error.PropertyName == nameof(ListUsersQuery.Search));
    }

    [Fact]
    public void Should_Fail_When_StatusFilterIsNotADefinedStatus()
    {
        var result = new ListMyApplicationsValidator().Validate(
            new ListMyApplicationsQuery(Guid.CreateVersion7(), (ApplicationStatus)99, 1, 20));

        result.Errors.ShouldContain(error => error.PropertyName == nameof(ListMyApplicationsQuery.Status));
    }
}
