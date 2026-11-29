using System.ComponentModel.DataAnnotations;
namespace Portfolio.Api.Models;
public sealed record EnquiryRequest {
    [Required, StringLength(100, MinimumLength=2)] public string Name { get; init; } = "";
    [Required, EmailAddress, StringLength(254)] public string Email { get; init; } = "";
    [StringLength(30), RegularExpression(@"^[+\d\s().-]*$")] public string? Phone { get; init; }
    [StringLength(150)] public string? Company { get; init; }
    [Required, StringLength(100)] public string Service { get; init; } = "";
    [Required, StringLength(5000, MinimumLength=30)] public string Description { get; init; } = "";
    public bool Consent { get; init; }
    [StringLength(200)] public string? Website { get; init; }
    [Required, StringLength(250)] public string Token { get; init; } = "";
    public Guid RequestId { get; init; }
    public EnquiryRequest Normalize() => this with { Name=Name?.Trim()??"", Email=Email?.Trim().ToLowerInvariant()??"", Phone=Phone?.Trim(), Company=Company?.Trim(), Service=Service?.Trim()??"", Description=Description?.Trim()??"" };
}
