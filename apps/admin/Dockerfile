FROM node:20-alpine AS build
WORKDIR /app
COPY package.json ./
COPY apps/admin/package.json apps/admin/package.json
RUN npm install --workspace=@slepaya/admin
COPY apps/admin apps/admin
RUN npm run build --workspace=@slepaya/admin

FROM nginx:1.27-alpine
COPY docker/nginx-admin.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/admin/dist /usr/share/nginx/html
EXPOSE 80
