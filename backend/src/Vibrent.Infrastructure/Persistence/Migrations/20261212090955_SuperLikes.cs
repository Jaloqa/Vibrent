using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vibrent.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SuperLikes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsSuperLike",
                table: "Applications",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "IX_Swipes_SuperLikes",
                table: "Swipes",
                columns: new[] { "UserId", "CreatedAt" },
                filter: "\"Decision\" = 'SuperLike'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Swipes_SuperLikes",
                table: "Swipes");

            migrationBuilder.DropColumn(
                name: "IsSuperLike",
                table: "Applications");
        }
    }
}
