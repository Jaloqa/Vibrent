using Vibrent.Domain.Common;

namespace Vibrent.Domain.Reports;

public static class ReportErrors
{
    public static readonly Error NotFound =
        Error.NotFound("Report.NotFound", "The report does not exist.");

    public static readonly Error CannotReportSelf =
        Error.Validation("Report.CannotReportSelf", "You cannot report yourself or your own event.");

    public static readonly Error AlreadyReported =
        Error.Conflict("Report.AlreadyReported", "You already have an open report about this target.");

    public static readonly Error AlreadyClosed =
        Error.Conflict("Report.AlreadyClosed", "The report has already been closed.");
}
