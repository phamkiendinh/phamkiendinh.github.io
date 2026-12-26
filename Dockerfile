# The live site is on GitHub Pages (.github/workflows/deploy.yml). This image serves the same build
# anywhere else, or previews it without installing Node.
FROM node:22-slim AS build
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --start-interval=1s \
  CMD wget -qO /dev/null http://127.0.0.1:8080/
