FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/bot/package.json apps/bot/package.json
RUN npm ci --ignore-scripts --workspace=@slepaya/bot
COPY apps/bot apps/bot
RUN npm run build --workspace=@slepaya/bot

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/bot/package.json apps/bot/package.json
RUN npm ci --omit=dev --ignore-scripts --workspace=@slepaya/bot
COPY --from=build /app/apps/bot/dist apps/bot/dist
ENV PORT=3001
EXPOSE 3001
CMD ["node", "apps/bot/dist/index.js"]
