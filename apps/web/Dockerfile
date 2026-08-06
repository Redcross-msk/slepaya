FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
RUN npm ci --ignore-scripts --workspace=@slepaya/web
COPY apps/web apps/web
# Relative /v1 — тот же домен, что и Mini App (лучше для Telegram WebView и .рф)
ARG VITE_API_URL=/v1
ARG VITE_MOCK=0
ENV VITE_API_URL=$VITE_API_URL VITE_MOCK=$VITE_MOCK
RUN npm run build --workspace=@slepaya/web

FROM nginx:1.27-alpine
COPY docker/nginx-web.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
