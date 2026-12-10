# Frontend LowonganKu: build Vite (React) lalu disajikan oleh nginx.
FROM node:22-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json .npmrc ./
COPY apps/web/package.json apps/web/
RUN npm ci --workspace web --include-workspace-root
COPY apps/web apps/web
# URL API Gateway yang dipanggil BROWSER (bukan nama service Docker).
ARG VITE_API_URL=http://localhost:3000
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build -w web

FROM nginx:1.27-alpine
COPY infrastructure/docker/web.nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
