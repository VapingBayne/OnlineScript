# Ein Image für Autoren-App und Build-Dienst (Build-Kontext: Projektordner).
#   docker compose -f deploy/docker-compose.yml build
FROM node:24-bookworm-slim AS basis
WORKDIR /app
ENV NODE_ENV=production \
    ASTRO_TELEMETRY_DISABLED=1

# Abhängigkeiten zuerst (besseres Caching)
COPY package.json package-lock.json ./
COPY apps/learn/package.json apps/learn/package.json
COPY apps/author/package.json apps/author/package.json
COPY packages/core/package.json packages/core/package.json
RUN npm ci --include=dev --no-audit --no-fund

COPY . .

# Adresse der Autoren-App wird beim Bauen festgelegt (Origin-Prüfung hinter dem Proxy)
ARG AUTOR_SITE_URL
ENV AUTOR_SITE_URL=${AUTOR_SITE_URL}
RUN npm run build -w @online-script/author

# Der Build-Dienst schreibt in apps/learn (dist, public/medien, .astro) und nach /srv/lernseite
RUN mkdir -p /srv/lernseite && chown -R node:node /app /srv/lernseite

# Laufzeit: Autoren-App (Standard) oder Build-Dienst (command in docker-compose.yml)
ENV HOST=0.0.0.0 PORT=4322
EXPOSE 4322 8787
USER node
CMD ["node", "apps/author/dist/server/entry.mjs"]
