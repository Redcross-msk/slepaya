FROM node:20-alpine AS build
WORKDIR /app
COPY package.json ./
COPY apps/bot/package.json apps/bot/package.json
RUN npm install --workspace=@slepaya/bot
COPY apps/bot apps/bot
RUN npm run build --workspace=@slepaya/bot

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY apps/bot/package.json apps/bot/package.json
RUN npm install --omit=dev --workspace=@slepaya/bot
COPY --from=build /app/apps/bot/dist apps/bot/dist
CMD ["node", "apps/bot/dist/index.js"]
