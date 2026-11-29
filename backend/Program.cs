using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Text.Json;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Npgsql;
using Portfolio.Api.Data;
using Portfolio.Api.Models;
using Portfolio.Api.Services;

var builder=WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls($"http://0.0.0.0:{Environment.GetEnvironmentVariable("PORT")??"5080"}");
builder.WebHost.ConfigureKestrel(o=>o.Limits.MaxRequestBodySize=16384);
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(_=>NpgsqlDataSource.Create(Database.ConnectionString(builder.Configuration)));
builder.Services.AddSingleton<ContactChallenge>();
var origins=(builder.Configuration["AllowedOrigins"]??(builder.Environment.IsDevelopment()?"http://127.0.0.1:4200,http://localhost:4200":"")).Split(',',StringSplitOptions.RemoveEmptyEntries|StringSplitOptions.TrimEntries);
builder.Services.AddCors(o=>o.AddDefaultPolicy(p=>p.WithOrigins(origins).WithMethods("GET","POST").WithHeaders("Content-Type")));
builder.Services.AddRateLimiter(o=>{
    o.RejectionStatusCode=429;
    o.GlobalLimiter=PartitionedRateLimiter.Create<HttpContext,string>(_=>RateLimitPartition.GetFixedWindowLimiter("global",_=>new FixedWindowRateLimiterOptions{PermitLimit=200,Window=TimeSpan.FromMinutes(1),QueueLimit=0}));
    o.AddPolicy("contact",ctx=>RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString()??"unknown",_=>new FixedWindowRateLimiterOptions{PermitLimit=builder.Environment.IsDevelopment()?50:5,Window=TimeSpan.FromMinutes(10),QueueLimit=0}));
});
builder.Services.Configure<ForwardedHeadersOptions>(o=>{
    o.ForwardedHeaders=ForwardedHeaders.XForwardedFor|ForwardedHeaders.XForwardedProto;o.ForwardLimit=1;
    // Explicit trusted networks only. Never accept arbitrary forwarded client headers.
    foreach(var network in (builder.Configuration["TrustedProxyNetworks"]??"").Split(',',StringSplitOptions.RemoveEmptyEntries|StringSplitOptions.TrimEntries))o.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(network));
});
var app=builder.Build();
_ = app.Services.GetRequiredService<ContactChallenge>();
app.UseForwardedHeaders();app.UseExceptionHandler();
app.Use(async(ctx,next)=>{
    ctx.Response.Headers["X-Content-Type-Options"]="nosniff";ctx.Response.Headers["X-Frame-Options"]="DENY";ctx.Response.Headers["Referrer-Policy"]="strict-origin-when-cross-origin";ctx.Response.Headers["Permissions-Policy"]="camera=(), microphone=(), geolocation=()";
    ctx.Response.Headers["Content-Security-Policy"]="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";
    if(!app.Environment.IsDevelopment())ctx.Response.Headers["Strict-Transport-Security"]="max-age=31536000";
    if(ctx.Request.Path.StartsWithSegments("/api"))ctx.Response.Headers.CacheControl="no-store";
    await next();
});
app.UseCors();app.UseRateLimiter();
var contentPath=Path.Combine(app.Environment.ContentRootPath,"content","portfolio.json");
if(!File.Exists(contentPath))contentPath=Path.Combine(AppContext.BaseDirectory,"content","portfolio.json");
using var content=JsonDocument.Parse(File.ReadAllText(contentPath));
var services=content.RootElement.GetProperty("services").EnumerateArray().Select(s=>s.GetString()!).ToHashSet(StringComparer.Ordinal);services.Add("Not sure yet");
app.MapMethods("/api/health",["GET","HEAD"],async(NpgsqlDataSource db,CancellationToken ct)=>{
    try{await using var cmd=db.CreateCommand("SELECT 1");await cmd.ExecuteScalarAsync(ct);return Results.Ok(new{status="healthy"});}
    catch(NpgsqlException){return Results.Json(new{status="unavailable"},statusCode:503);}
});
app.MapGet("/api/contact/challenge",(ContactChallenge challenge)=>Results.Ok(new{token=challenge.Issue()}));
app.MapPost("/api/enquiries",async(EnquiryRequest raw,HttpContext ctx,NpgsqlDataSource db,ContactChallenge challenge,CancellationToken ct)=>{
    var request=raw.Normalize();
    var validation=new List<ValidationResult>();
    Validator.TryValidateObject(request,new ValidationContext(request),validation,true);
    if(!request.Consent)validation.Add(new("Consent is required.",["consent"]));
    if(request.RequestId==Guid.Empty)validation.Add(new("Request ID is required.",["requestId"]));
    if(!services.Contains(request.Service))validation.Add(new("Choose a supported service.",["service"]));
    var origin=ctx.Request.Headers.Origin.ToString();
    var sameOrigin=origin==$"https://{ctx.Request.Host}"|| (app.Environment.IsDevelopment()&&origin==$"http://{ctx.Request.Host}");
    if(origin.Length>0 && !sameOrigin && !origins.Contains(origin,StringComparer.Ordinal))return Results.StatusCode(403);
    if(validation.Count>0)return Results.ValidationProblem(validation.GroupBy(v=>v.MemberNames.FirstOrDefault()??"form").ToDictionary(g=>g.Key,g=>g.Select(v=>v.ErrorMessage??"Invalid value.").ToArray()));
    if(!string.IsNullOrEmpty(request.Website) || !challenge.Verify(request.Token,out var nonce))return Results.BadRequest(new{message="Form verification failed. Refresh and try again."});
    try{var reference=await Database.Save(db,request,nonce,ct);return Results.Ok(new{reference});}
    catch(InvalidOperationException){return Results.BadRequest(new{message="Please refresh form verification."});}
}).RequireRateLimiting("contact");
app.MapMethods("/api/{**path}",["GET","HEAD","POST","PUT","DELETE","PATCH","OPTIONS"],()=>Results.NotFound());
var publicOrigin=(builder.Configuration["PublicOrigin"]??builder.Configuration["RENDER_EXTERNAL_URL"]??"").TrimEnd('/');
if(publicOrigin.Length>0 && (!Uri.TryCreate(publicOrigin,UriKind.Absolute,out var publicUri) || publicUri.Scheme!="https" || publicUri.AbsolutePath!="/"))throw new InvalidOperationException("PublicOrigin must be an HTTPS origin.");
string IndexHtml(){
    var path=Path.Combine(app.Environment.WebRootPath??Path.Combine(app.Environment.ContentRootPath,"wwwroot"),"index.html");
    var html=File.ReadAllText(path);
    return html.Replace("<!--CANONICAL-->",publicOrigin.Length>0?$"<link rel=\"canonical\" href=\"{publicOrigin}/\"><meta property=\"og:url\" content=\"{publicOrigin}/\">":"").Replace("__SITE_ORIGIN__",publicOrigin);
}
app.MapGet("/robots.txt",()=>Results.Text($"User-agent: *\nAllow: /\nDisallow: /api/\n{(publicOrigin.Length>0?$"Sitemap: {publicOrigin}/sitemap.xml\n":"")}","text/plain"));
app.MapGet("/sitemap.xml",()=>Results.Text($"<?xml version=\"1.0\" encoding=\"UTF-8\"?><urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">{(publicOrigin.Length>0?$"<url><loc>{publicOrigin}/</loc></url>":"")}</urlset>","application/xml"));
app.UseStaticFiles();
app.MapGet("/",()=>Results.Content(IndexHtml(),"text/html"));
app.MapFallback(()=>Results.Content(IndexHtml(),"text/html"));
var database=app.Services.GetRequiredService<NpgsqlDataSource>();
for(var attempt=0;;attempt++){
    try{await Database.Migrate(database);break;}
    catch(NpgsqlException error) when(error.IsTransient && attempt<4){
        app.Logger.LogWarning("Database is not ready; retrying startup migration.");
        await Task.Delay(TimeSpan.FromSeconds(Math.Pow(2,attempt+1)));
    }
}
await app.RunAsync();
