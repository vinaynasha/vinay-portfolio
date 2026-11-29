# Vinay V Naashaa — professional portfolio

Angular 21, Bootstrap 5, ASP.NET Core 10 and PostgreSQL. Dark-first responsive portfolio with a light theme, filterable projects, keyboard-accessible project dialogs, editable content and a working enquiry form.

Public submission URL (ChatGPT Sites): https://vinay-v-naashaa-portfolio.urbanbrioche16.chatgpt.site/

API and Docker hosting: https://vinay-v-naashaa-portfolio.onrender.com/

Source repository: https://github.com/vinaynasha/vinay-portfolio

The demo uses free Render resources. Its PostgreSQL database expires on **29 December 2026**. Upgrade or replace the database before that date to keep the enquiry form and application operating. No paid resources were provisioned.

The public submission is hosted on ChatGPT Sites using the Angular static build. Its enquiry form calls the ASP.NET Core API hosted on Render. The Render Docker image also includes the Angular frontend as a backup deployment. PostgreSQL runs separately so submissions survive application restarts and deploys. There is no SQLite or in-memory fallback and no public endpoint for reading enquiries.

## Local development

Requirements: Node 24.15+, .NET SDK 10, PostgreSQL 17 (or Docker Desktop/OrbStack).

```sh
cp .env.example .env
# Set random POSTGRES_PASSWORD and CONTACT_SIGNING_KEY values in .env.
docker compose up -d db

# In one terminal, set these using your local database credentials:
export ASPNETCORE_ENVIRONMENT=Development
export ConnectionStrings__Portfolio='Host=127.0.0.1;Port=55432;Database=portfolio;Username=portfolio;Password=YOUR_LOCAL_PASSWORD;SSL Mode=Disable'
dotnet run --project backend/Portfolio.Api.csproj

# In a second terminal:
cd frontend
npm ci
npm start
```

Open `http://127.0.0.1:4200`. The Angular dev server proxies `/api` to port 5080. Do not add your local .env to source control. Local signing keys may be generated temporarily in Development; Production requires a persistent configured key.

To build and run the complete container locally instead:

```sh
docker compose up --build
```

The Docker application is served at `http://127.0.0.1:5080`. The named PostgreSQL volume keeps data between restarts. `docker compose down` preserves that volume; do not use `down -v` if you need its data.

## Checks

```sh
dotnet build backend/Portfolio.Api.csproj -c Release
cd frontend
npm run build
npm audit --omit=dev
npm run test:e2e
```

With the Development API running, run `python3 tests/api_smoke.py` from the repository root. It checks a real database-backed submission, idempotent retry, token replay rejection, consent, email validation, honeypot rejection, invalid signatures, origin restrictions and private route protection. These tests create clearly named test enquiries using the reserved `example.invalid` domain. Run them only against development or staging.

Browser tests cover 360, 390, 768, 1024 and 1440px layouts, mobile navigation, project filtering, Escape-to-close dialogs, service selection, theme persistence, form submission, automated WCAG AA checks in both themes, and production stylesheet loading under the API Content Security Policy. They use installed Google Chrome locally. CI installs Chromium; see the Playwright configuration for the CI browser selection. The production stylesheet check requires the built assets to be served by the API; CI copies them to `backend/wwwroot` before starting the API. For native local testing, set `ASPNETCORE_WEBROOT` to the absolute `frontend/dist/portfolio/browser` directory before starting the API.

## Portfolio updates

Edit `content/portfolio.json`, the single source for professional information, project descriptions, expertise, services, approach and contact links. Builds copy it into frontend assets and API content. Add another project object with a unique `id`; no template changes are needed. Unknown project IDs use a neutral visual fallback.

Contact entries with `null` values are hidden. Set only verified URLs:

- `github`: full GitHub profile URL
- `linkedin`: full LinkedIn profile URL
- `email`: address without `mailto:`
- `whatsapp`: full `https://wa.me/` URL with a real international-format number

Add a portrait to `frontend/public/assets/`, then set `portrait` to its `/assets/...` path. The placeholder is intentionally labelled. Use a square, compressed WebP/AVIF/JPEG. Never publish someone else's portrait as Vinay's.

Project visuals are custom illustrative concepts, not screenshots. Project tags describe solution areas; project-specific technologies, internal URLs, private repositories, statistics and client data are not inferred or disclosed. No testimonials, qualifications or experience counts have been invented.

## ChatGPT Sites submission

The Sites version keeps the same Angular interface and points its public `API_URL` to the Render API. Build with `API_URL=https://vinay-v-naashaa-portfolio.onrender.com` and `SITE_URL=https://vinay-v-naashaa-portfolio.urbanbrioche16.chatgpt.site` in the frontend build environment. Set the API’s `AllowedOrigins` to that exact Sites origin. These are public URLs, not credentials. The Sites source checkout includes a root build script that copies the Angular build into `dist/` for publication. Future content changes must be rebuilt and republished to Sites.

## Render deployment

`Dockerfile` builds Angular and .NET in separate stages and runs the application as a non-root user. `render.yaml` describes one free Docker web service and expects an existing persistent PostgreSQL connection as a secret. It does not provision any paid resource. A database must be configured before the service can start.

1. Connect this GitHub repository to Render in the authorised workspace.
2. Create a Docker web service in Singapore using `Dockerfile`, context `.` and branch `main`.
3. Set `DATABASE_URL` to the PostgreSQL connection string, and `Contact__SigningKey` to at least 32 random characters. Keep these exclusively in Render's environment settings.
4. Set `PublicOrigin` to the resulting `https://...onrender.com` URL. The application also reads Render's `RENDER_EXTERNAL_URL` automatically.
5. Set health check path `/api/health`. This checks actual PostgreSQL connectivity.
6. Enable automatic deployment after successful GitHub checks. A push to `main` then builds and deploys the exact reviewed source.

Render's free web service sleeps after idle periods, so the first visitor can experience a cold start. **Free Render PostgreSQL expires after 30 days and is not a permanent production database.** For indefinite operation use an existing durable PostgreSQL provider or an approved paid Render database. No paid resources should be created without the owner's approval. See [Render's free-plan limits](https://render.com/docs/free).

The app fails startup when its database or signing key is missing. This prevents a deployed form from falsely claiming to have saved an enquiry. Schema migrations run transactionally with an advisory lock and a migration history table. Add numbered SQL migrations under `backend/Data/Migrations/` for future database changes; do not edit a migration already applied to production.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL URL; remote URLs require encrypted connections. |
| `ConnectionStrings__Portfolio` | Alternative Npgsql connection string, useful locally. Takes priority over `DATABASE_URL`. |
| `Contact__SigningKey` | Persistent random secret, minimum 32 characters. Never a frontend setting. |
| `PublicOrigin` | Final HTTPS origin for canonical URL, Open Graph URL and sitemap. |
| `PORT` | Listening port; Render supplies this. Container defaults to 8080. |
| `AllowedOrigins` | Comma-separated exact origins for an optional separate frontend. Single-container hosting is same-origin. |
| `TrustedProxyNetworks` | Optional comma-separated trusted proxy CIDRs, verified against your hosting network. Arbitrary forwarded headers are never trusted. |
| `SITE_URL` | Optional frontend build-time HTTPS origin. Leave blank in a Docker deployment to use the backend's runtime origin. |
| `API_URL` | Optional frontend build-time API origin if hosting separately. Leave blank for Docker/same-origin. |

The checked-in deployment uses one origin and needs no cross-origin credentials. A separate static frontend would also need its API origin added to `connect-src` in the API/static host Content Security Policy; do not use wildcard CORS.

## Enquiry storage and privacy

The form requires name, email, service, a 30–5,000-character description and explicit permission to respond. Phone/company are optional. The API validates everything independently, limits request bodies to 16KB, uses parameterised database queries, requires a signed time-limited challenge and honeypot, prevents token reuse, and rate-limits Production submissions to five per connection address per ten minutes plus a global request limit. If trusted proxy networks are not configured, visitors behind the hosting proxy may share a limiter; configure verified proxy networks for separate client limits. Development permits 50 submissions for integration tests.

The form keeps text after failures and reuses the same request ID for safe retries. A success message appears only after a PostgreSQL write, with a reference ID. There are no cookies, tracking pixels, analytics SDKs, enquiry read APIs or invented direct-contact links. Font files are self-hosted under the included SIL Open Font License. Back up the production database using your provider's supported backup/export tools and set a retention policy appropriate to your business.

To inspect enquiries, use the database provider's authenticated SQL console (never publish this console):

```sql
SELECT id, name, email, phone, company, service, description, created_at
FROM enquiries
ORDER BY created_at DESC;
```

## HTTPS, routing and custom domains

Render terminates HTTPS for the public service. The app includes security headers, CSP, no-store responses for the contact API and HSTS in Production. Domain setup is in Render → service → Settings → Custom Domains. Add the requested DNS records through your registrar, wait for managed TLS, then update `PublicOrigin` to the verified domain and redeploy. The canonical URL, Open Graph URL, robots.txt and sitemap then use that origin. SPA fallback supports direct application paths without breaking `/api` error responses.

The design honours reduced-motion preferences, uses semantic headings and labelled form controls, provides visible keyboard focus, and supports light/dark themes. Automated accessibility checks supplement manual review; they cannot establish complete accessibility compliance on their own.
