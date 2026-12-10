using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Shouldly;
using Vibrent.Domain.Users;
using Vibrent.Infrastructure.Authentication;

namespace Vibrent.Api.UnitTests.Infrastructure;

public sealed class JwtTokenGeneratorTests
{
    private const string SigningKey = "unit-tests-signing-key-with-more-than-32-chars";

    private static readonly JwtOptions Options = new()
    {
        Issuer = "vibrent-api",
        Audience = "vibrent-web",
        SigningKey = SigningKey,
        ExpiryMinutes = 60,
    };

    [Fact]
    public async Task Should_IssueSignedTokenWithUserClaims_When_UserSignsIn()
    {
        var now = DateTimeOffset.UtcNow;
        var user = User.Register("Ola@Vibrent.Test", "Ola", now);
        var generator = new JwtTokenGenerator(Microsoft.Extensions.Options.Options.Create(Options), new FixedTimeProvider(now));

        var token = generator.Generate(user);
        var validation = await new JsonWebTokenHandler().ValidateTokenAsync(token.Value, Parameters(SigningKey));

        validation.IsValid.ShouldBeTrue();
        validation.Claims[VibrentClaimTypes.UserId].ShouldBe(user.Id.ToString());
        validation.Claims[VibrentClaimTypes.Email].ShouldBe("ola@vibrent.test");
        validation.Claims[VibrentClaimTypes.Role].ShouldBe(nameof(UserRole.User));
        token.ExpiresAt.ShouldBe(now.AddMinutes(60));
        new JsonWebToken(token.Value).Alg.ShouldBe(SecurityAlgorithms.HmacSha256);
    }

    [Fact]
    public async Task Should_FailValidation_When_TokenIsCheckedWithAnotherKey()
    {
        var now = DateTimeOffset.UtcNow;
        var generator = new JwtTokenGenerator(Microsoft.Extensions.Options.Options.Create(Options), new FixedTimeProvider(now));
        var token = generator.Generate(User.Register("ola@vibrent.test", "Ola", now));

        var validation = await new JsonWebTokenHandler().ValidateTokenAsync(
            token.Value,
            Parameters("another-signing-key-that-is-also-32-chars-long"));

        validation.IsValid.ShouldBeFalse();
    }

    [Fact]
    public async Task Should_FailValidation_When_TokenHasExpired()
    {
        var issuedAt = DateTimeOffset.UtcNow.AddHours(-2);
        var generator = new JwtTokenGenerator(Microsoft.Extensions.Options.Options.Create(Options), new FixedTimeProvider(issuedAt));
        var token = generator.Generate(User.Register("ola@vibrent.test", "Ola", issuedAt));

        var validation = await new JsonWebTokenHandler().ValidateTokenAsync(token.Value, Parameters(SigningKey));

        validation.IsValid.ShouldBeFalse();
        validation.Exception.ShouldBeOfType<SecurityTokenExpiredException>();
    }

    [Fact]
    public void Should_RejectOptions_When_SigningKeyIsShorterThan32Characters()
    {
        var options = new JwtOptions { Issuer = "i", Audience = "a", SigningKey = "too-short" };
        var context = new System.ComponentModel.DataAnnotations.ValidationContext(options);
        var errors = new List<System.ComponentModel.DataAnnotations.ValidationResult>();

        var isValid = System.ComponentModel.DataAnnotations.Validator.TryValidateObject(options, context, errors, validateAllProperties: true);

        isValid.ShouldBeFalse();
        errors.ShouldContain(error => error.MemberNames.Contains(nameof(JwtOptions.SigningKey)));
    }

    private static TokenValidationParameters Parameters(string signingKey) => new()
    {
        ValidIssuer = Options.Issuer,
        ValidAudience = Options.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(signingKey)),
        ClockSkew = TimeSpan.Zero,
    };
}
