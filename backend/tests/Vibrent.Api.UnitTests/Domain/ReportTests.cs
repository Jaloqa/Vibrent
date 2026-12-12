using Shouldly;
using Vibrent.Domain.Reports;
using Vibrent.Domain.Users;
using static Vibrent.Api.UnitTests.Domain.DomainFactory;

namespace Vibrent.Api.UnitTests.Domain;

public sealed class ReportTests
{
    [Fact]
    public void Should_OpenReport_When_UserReportsSomeoneElse()
    {
        var report = Report.AgainstUser(Guid.CreateVersion7(), Guid.CreateVersion7(), ReportReason.Spam, "details", Now);

        report.Value.Status.ShouldBe(ReportStatus.Open);
        report.Value.TargetEventId.ShouldBeNull();
    }

    [Fact]
    public void Should_ReturnCannotReportSelf_When_UserReportsThemselves()
    {
        var userId = Guid.CreateVersion7();

        Report.AgainstUser(userId, userId, ReportReason.Spam, null, Now).Error.ShouldBe(ReportErrors.CannotReportSelf);
    }

    [Fact]
    public void Should_ReturnCannotReportSelf_When_OrganizerReportsOwnEvent()
    {
        var organizerId = Guid.CreateVersion7();

        Report.AgainstEvent(organizerId, Guid.CreateVersion7(), organizerId, ReportReason.Scam, null, Now)
            .Error.ShouldBe(ReportErrors.CannotReportSelf);
    }

    [Fact]
    public void Should_RecordModerator_When_ReportIsResolved()
    {
        var report = Report.AgainstUser(Guid.CreateVersion7(), Guid.CreateVersion7(), ReportReason.Harassment, null, Now).Value;
        var adminId = Guid.CreateVersion7();

        report.Resolve(adminId, "Blocked", Now.AddHours(1)).IsSuccess.ShouldBeTrue();

        report.Status.ShouldBe(ReportStatus.Resolved);
        report.ClosedById.ShouldBe(adminId);
        report.ClosedAt.ShouldBe(Now.AddHours(1));
    }

    [Fact]
    public void Should_ReturnAlreadyClosed_When_ClosedReportIsDismissed()
    {
        var report = Report.AgainstUser(Guid.CreateVersion7(), Guid.CreateVersion7(), ReportReason.Other, null, Now).Value;
        report.Dismiss(Guid.CreateVersion7(), null, Now);

        report.Resolve(Guid.CreateVersion7(), null, Now).Error.ShouldBe(ReportErrors.AlreadyClosed);
    }

    [Fact]
    public void Should_ReturnCannotBlockSelf_When_UserBlocksThemselves()
    {
        var userId = Guid.CreateVersion7();

        UserBlock.Create(userId, userId, Now).Error.ShouldBe(UserErrors.CannotBlockSelf);
    }
}
