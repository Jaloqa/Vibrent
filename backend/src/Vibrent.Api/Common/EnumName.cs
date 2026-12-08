using System.Diagnostics.CodeAnalysis;

namespace Vibrent.Api.Common;

[SuppressMessage("Design", "CA1000", Justification = "Minimal API binds query values through a static TryParse on the bound type.")]
public readonly record struct EnumName<TEnum>(TEnum Value) : IParsable<EnumName<TEnum>>
    where TEnum : struct, Enum
{
    public static EnumName<TEnum> Parse(string s, IFormatProvider? provider) =>
        TryParse(s, provider, out var result)
            ? result
            : throw new FormatException($"'{s}' is not a {typeof(TEnum).Name} name.");

    public static bool TryParse([NotNullWhen(true)] string? s, IFormatProvider? provider, out EnumName<TEnum> result)
    {
        if (s is not null && Enum.GetNames<TEnum>().Contains(s, StringComparer.Ordinal))
        {
            result = new EnumName<TEnum>(Enum.Parse<TEnum>(s));
            return true;
        }

        result = default;
        return false;
    }
}
