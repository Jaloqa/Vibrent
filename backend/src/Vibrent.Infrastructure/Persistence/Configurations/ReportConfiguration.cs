using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Vibrent.Domain.Events;
using Vibrent.Domain.Reports;
using Vibrent.Domain.Users;

namespace Vibrent.Infrastructure.Persistence.Configurations;

internal sealed class ReportConfiguration : IEntityTypeConfiguration<Report>
{
    public void Configure(EntityTypeBuilder<Report> builder)
    {
        builder.ToTable("Reports", table => table.HasCheckConstraint(
            "CK_Reports_ExactlyOneTarget",
            "(\"TargetUserId\" IS NULL) <> (\"TargetEventId\" IS NULL)"));
        builder.HasKey(report => report.Id);

        builder.Property(report => report.Reason).HasConversion<string>().HasMaxLength(30);
        builder.Property(report => report.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(report => report.Details).HasMaxLength(1000);
        builder.Property(report => report.Resolution).HasMaxLength(1000);

        builder.HasOne<User>().WithMany().HasForeignKey(report => report.ReporterId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(report => report.TargetUserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Event>().WithMany().HasForeignKey(report => report.TargetEventId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(report => report.ClosedById).OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(report => new { report.Status, report.CreatedAt });
        builder.HasIndex(report => new { report.ReporterId, report.TargetUserId })
            .IsUnique()
            .HasFilter("\"Status\" = 'Open' AND \"TargetUserId\" IS NOT NULL");
        builder.HasIndex(report => new { report.ReporterId, report.TargetEventId })
            .IsUnique()
            .HasFilter("\"Status\" = 'Open' AND \"TargetEventId\" IS NOT NULL");
    }
}
