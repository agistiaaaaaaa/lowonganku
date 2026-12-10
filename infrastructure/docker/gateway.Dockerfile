FROM node:22-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY libs/common/package.json libs/common/
COPY apps/api-gateway/package.json apps/api-gateway/
RUN npm ci --workspace @lowonganku/common --workspace api-gateway --include-workspace-root
COPY libs/common libs/common
COPY apps/api-gateway apps/api-gateway
RUN npm run build -w @lowonganku/common && npm run build -w api-gateway

FROM node:22-alpine
WORKDIR /repo
COPY --from=build /repo /repo
WORKDIR /repo/apps/api-gateway
CMD ["node", "dist/main.js"]
