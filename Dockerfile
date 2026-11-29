# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS frontend
WORKDIR /source/frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
COPY content/ /source/content/
ARG SITE_URL
ENV SITE_URL=$SITE_URL
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /source
COPY backend/Portfolio.Api.csproj backend/
RUN dotnet restore backend/Portfolio.Api.csproj
COPY backend/ backend/
COPY content/ content/
RUN dotnet publish backend/Portfolio.Api.csproj -c Release --no-restore -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=backend /app/publish ./
COPY --from=frontend /source/frontend/dist/portfolio/browser ./wwwroot
ENV PORT=8080 ASPNETCORE_ENVIRONMENT=Production DOTNET_EnableDiagnostics=0
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Portfolio.Api.dll"]
