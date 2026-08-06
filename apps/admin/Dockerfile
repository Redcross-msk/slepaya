FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/admin/package.json apps/admin/package.json
RUN npm ci --ignore-scripts --workspace=@slepaya/admin
COPY apps/admin apps/admin
ARG VITE_API_URL=https://xn--80aaakgo7a.xn--p1ai/v1
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build --workspace=@slepaya/admin

FROM nginx:1.27-alpine
COPY docker/nginx-admin.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/admin/dist /usr/share/nginx/html
EXPOSE 80
