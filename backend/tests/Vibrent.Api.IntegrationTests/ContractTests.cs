using System.Text.Json;
using System.Text.RegularExpressions;
using Shouldly;

namespace Vibrent.Api.IntegrationTests;

[Collection(ApiFixtureDefinition.Name)]
public sealed partial class ContractTests(ApiFactory factory)
{
    private static readonly string[] HttpMethods = ["get", "post", "put", "patch", "delete"];

    [Fact]
    public async Task Should_ImplementEveryContractOperation_When_ApiIsRunning()
    {
        var contract = ReadContractOperations();
        using var client = factory.CreateClient();
        using var document = JsonDocument.Parse(await client.GetStringAsync(new Uri("/openapi/v1.json", UriKind.Relative)));

        var implemented = document.RootElement.GetProperty("paths").EnumerateObject()
            .SelectMany(path => path.Value.EnumerateObject()
                .Where(operation => HttpMethods.Contains(operation.Name))
                .Select(operation => $"{operation.Name.ToUpperInvariant()} {path.Name}"))
            .ToHashSet();

        contract.Count.ShouldBeGreaterThan(20);
        contract.Except(implemented).ShouldBeEmpty("operations in contracts/openapi.yaml without an endpoint");
        implemented.Except(contract).ShouldBeEmpty("endpoints missing from contracts/openapi.yaml");
    }

    private static HashSet<string> ReadContractOperations()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "contracts", "openapi.yaml")))
        {
            directory = directory.Parent;
        }

        var lines = File.ReadAllLines(Path.Combine(directory.ShouldNotBeNull().FullName, "contracts", "openapi.yaml"));
        var operations = new HashSet<string>();
        string? currentPath = null;
        var inPaths = false;
        foreach (var line in lines)
        {
            if (!line.StartsWith(' ') && line.Length > 0)
            {
                inPaths = line.StartsWith("paths:", StringComparison.Ordinal);
                continue;
            }

            if (!inPaths)
            {
                continue;
            }

            if (PathLine().Match(line) is { Success: true } path)
            {
                currentPath = path.Groups[1].Value;
            }
            else if (currentPath is not null && MethodLine().Match(line) is { Success: true } method)
            {
                operations.Add($"{method.Groups[1].Value.ToUpperInvariant()} {currentPath}");
            }
        }

        return operations;
    }

    [GeneratedRegex("^  (/[^:]*):\\s*$")]
    private static partial Regex PathLine();

    [GeneratedRegex("^    (get|post|put|patch|delete):\\s*$")]
    private static partial Regex MethodLine();
}
