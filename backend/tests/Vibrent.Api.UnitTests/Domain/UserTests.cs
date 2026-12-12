using Shouldly;
using Vibrent.Domain.Users;
using static Vibrent.Api.UnitTests.Domain.DomainFactory;

namespace Vibrent.Api.UnitTests.Domain;

public sealed class UserTests
{
    [Fact]
    public void Should_NormalizeEmailAndAssignUserRole_When_Registering()
    {
        var user = User.Register("  Jan.Kowalski@Example.COM ", "Jan", Now);

        user.Email.ShouldBe("jan.kowalski@example.com");
        user.Role.ShouldBe(UserRole.User);
        user.IsBlocked.ShouldBeFalse();
    }

    [Fact]
    public void Should_BlockUser_When_UserIsNotAdmin()
    {
        var user = User.Register("jan@example.com", "Jan", Now);

        var result = user.Block();

        result.IsSuccess.ShouldBeTrue();
        user.IsBlocked.ShouldBeTrue();
    }

    [Fact]
    public void Should_ReturnCannotBlockAdmin_When_UserIsAdmin()
    {
        var admin = User.Register("admin@example.com", "Admin", Now);
        admin.PromoteToAdmin();

        var result = admin.Block();

        result.Error.ShouldBe(UserErrors.CannotBlockAdmin);
        admin.IsBlocked.ShouldBeFalse();
    }

    [Fact]
    public void Should_KeepCurrentDetails_When_UpdateLeavesThemOut()
    {
        var user = User.Register("jan@example.com", "Jan", Now);
        user.UpdateDetails(new ProfileDetails(new DateOnly(1999, 1, 1), false, ["Calm"], ["Music"], ["Chess"], [Guid.CreateVersion7()]));

        user.UpdateDetails(new ProfileDetails(null, null, null, ["Sport"], null, null));

        user.BirthDate.ShouldBe(new DateOnly(1999, 1, 1));
        user.ShowAge.ShouldBeFalse();
        user.Styles.ShouldBe(["Calm"]);
        user.Interests.ShouldBe(["Sport"]);
        user.Hobbies.ShouldBe(["Chess"]);
        user.FavoriteCategoryIds.Count.ShouldBe(1);
    }

    [Fact]
    public void Should_TrimAndDeduplicateTags_When_UpdatingDetails()
    {
        var user = User.Register("jan@example.com", "Jan", Now);

        user.UpdateDetails(new ProfileDetails(null, null, null, [" Music ", "music", "Kino", " "], null, null));

        user.Interests.ShouldBe(["Music", "Kino"]);
    }

    [Theory]
    [InlineData("2000-06-15", "2026-06-14", 25)]
    [InlineData("2000-06-15", "2026-06-15", 26)]
    [InlineData("2000-02-29", "2026-02-28", 25)]
    public void Should_CountFullYears_When_ComputingAge(string birthDate, string today, int expected)
    {
        User.AgeBetween(DateOnly.Parse(birthDate, System.Globalization.CultureInfo.InvariantCulture), DateOnly.Parse(today, System.Globalization.CultureInfo.InvariantCulture))
            .ShouldBe(expected);
    }
}
