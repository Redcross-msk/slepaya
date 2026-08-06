FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
RUN npm ci --ignore-scripts --workspace=@slepaya/web
COPY apps/web apps/web
ARG VITE_API_URL=https://xn--80aaakgo7a.xn--p1ai/v1
ARG VITE_MOCK=0
ENV VITE_API_URL=$VITE_API_URL VITE_MOCK=$VITE_MOCK
RUN npm run build --workspace=@slepaya/web

FROM nginx:1.27-alpine
COPY docker/nginx-web.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
