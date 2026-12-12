namespace Vibrent.Api.Features.Blocks.ListBlocks;

public sealed record BlockedUserResponse(Guid UserId, string DisplayName, string? AvatarUrl, DateTimeOffset BlockedAt);
