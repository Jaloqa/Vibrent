using System.Net;
using System.Net.Http.Json;
using Shouldly;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Admin.ListReports;
using Vibrent.Api.Features.Reports.CreateReport;
using Vibrent.Api.IntegrationTests.Features.Admin;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.IntegrationTests.Features.Reports;

[Collection(ApiFixtureDefinition.Name)]
public sealed class ReportsTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_CreateReport_When_UserReportsAnotherUser()
    {
        using var reporter = await factory.SignedInClientAsync();
        using var target = await factory.SignedInClientAsync();
        var targetId = await target.GetMyIdAsync();

        using var response = await reporter.PostAsJsonAsync("/reports", new { targetUserId = targetId, reason = "Harassment", details = "Rude messages" });

        response.StatusCode.ShouldBe(HttpStatusCode.Created);
        (await response.ReadAsAsync<CreateReportResponse>()).Id.ShouldNotBe(Guid.Empty);
    }

    [Fact]
    public async Task Should_CreateReport_When_UserReportsAnEvent()
    {
        using var organizer = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync();
        using var reporter = await factory.SignedInClientAsync();

        using var response = await reporter.PostAsJsonAsync("/reports", new { targetEventId = @event.Id, reason = "Scam" });

        response.StatusCode.ShouldBe(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Should_ReturnConflict_When_ReportAboutTargetIsStillOpen()
    {
        using var reporter = await factory.SignedInClientAsync();
        using var target = await factory.SignedInClientAsync();
        var targetId = await target.GetMyIdAsync();
        (await reporter.PostAsJsonAsync("/reports", new { targetUserId = targetId, reason = "Spam" })).EnsureSuccessStatusCode();

        using var response = await reporter.PostAsJsonAsync("/reports", new { targetUserId = targetId, reason = "Other" });

        response.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await response.ReadProblemCodeAsync()).ShouldBe("Report.AlreadyReported");
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_UserReportsThemselves()
    {
        using var reporter = await factory.SignedInClientAsync();
        var myId = await reporter.GetMyIdAsync();

        using var response = await reporter.PostAsJsonAsync("/reports", new { targetUserId = myId, reason = "Spam" });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await response.ReadProblemCodeAsync()).ShouldBe("Report.CannotReportSelf");
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_OrganizerReportsOwnEvent()
    {
        using var organizer = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync();

        using var response = await organizer.PostAsJsonAsync("/reports", new { targetEventId = @event.Id, reason = "Spam" });

        (await response.ReadProblemCodeAsync()).ShouldBe("Report.CannotReportSelf");
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_BothTargetsAreGiven()
    {
        using var organizer = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync();
        using var reporter = await factory.SignedInClientAsync();

        using var response = await reporter.PostAsJsonAsync(
            "/reports",
            new { targetEventId = @event.Id, targetUserId = await organizer.GetMyIdAsync(), reason = "Spam" });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Should_ReturnNotFound_When_ReportedUserDoesNotExist()
    {
        using var reporter = await factory.SignedInClientAsync();

        using var response = await reporter.PostAsJsonAsync("/reports", new { targetUserId = Guid.CreateVersion7(), reason = "Spam" });

        response.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Should_ListAndCloseReport_When_AdminModerates()
    {
        using var reporter = await factory.SignedInClientAsync();
        using var target = await factory.SignedInClientAsync();
        var targetId = await target.GetMyIdAsync();
        using var created = await reporter.PostAsJsonAsync("/reports", new { targetUserId = targetId, reason = "FakeProfile", details = "Stolen photos" });
        var reportId = (await created.ReadAsAsync<CreateReportResponse>()).Id;
        using var admin = await factory.SignedInAdminAsync();

        var open = (await admin.GetFromJsonAsync<PagedResponse<AdminReportResponse>>(
            "/admin/reports?status=Open&pageSize=100", ApiClientExtensions.JsonOptions)).ShouldNotBeNull();
        var listed = open.Items.Single(report => report.Id == reportId);
        listed.TargetUserId.ShouldBe(targetId);
        listed.Reason.ShouldBe(ReportReason.FakeProfile);
        listed.OpenReportsAboutTarget.ShouldBe(1);

        using var close = await admin.PostAsJsonAsync($"/admin/reports/{reportId}/close", new { status = "Resolved", resolution = "Account blocked" });
        close.StatusCode.ShouldBe(HttpStatusCode.NoContent);

        using var again = await admin.PostAsJsonAsync($"/admin/reports/{reportId}/close", new { status = "Dismissed" });
        again.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await again.ReadProblemCodeAsync()).ShouldBe("Report.AlreadyClosed");

        using var reportAgain = await reporter.PostAsJsonAsync("/reports", new { targetUserId = targetId, reason = "Spam" });
        reportAgain.StatusCode.ShouldBe(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Should_RejectOpenStatus_When_AdminClosesReport()
    {
        using var admin = await factory.SignedInAdminAsync();

        using var response = await admin.PostAsJsonAsync($"/admin/reports/{Guid.CreateVersion7()}/close", new { status = "Open" });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Should_ReturnForbidden_When_UserListsReports()
    {
        using var client = await factory.SignedInClientAsync();

        using var response = await client.GetAsync(new Uri("/admin/reports", UriKind.Relative));

        response.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }
}
