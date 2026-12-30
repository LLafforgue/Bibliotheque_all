# 1) Construire le site : React devient de simples fichiers HTML, CSS et JS.
FROM node:22-alpine AS build
WORKDIR /app
COPY code/package*.json ./
RUN npm ci
COPY code/ ./
RUN npm run build

# 2) Ne garder que ces fichiers, servis par nginx.
FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
