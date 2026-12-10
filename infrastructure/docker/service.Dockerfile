# Build image untuk satu microservice (APP = service-pencari | service-lowongan | service-lamaran)
FROM node:22-alpine AS build
ARG APP
WORKDIR /repo
RUN apk add --no-cache openssl
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY libs/common/package.json libs/common/
COPY apps/${APP}/package.json apps/${APP}/
RUN npm ci --workspace @lowonganku/common --workspace ${APP} --include-workspace-root
COPY libs/common libs/common
COPY apps/${APP} apps/${APP}
RUN npm run build -w @lowonganku/common \
 && cd apps/${APP} && npx prisma generate && npm run build

FROM node:22-alpine
ARG APP
ENV APP=${APP}
WORKDIR /repo
RUN apk add --no-cache openssl
COPY --from=build /repo /repo
WORKDIR /repo/apps/${APP}
# Migrasi dijalankan saat container start agar skema db milik service ini selalu terbaru.
CMD ["sh", "-c", "npx prisma migrate deploy && if [ \"$RUN_SEED\" = \"true\" ] && [ -f dist/seed.js ]; then node dist/seed.js; fi && node dist/main.js"]
