FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs ./
ENV PORT=8089
ENV SOCKS_PROXY=socks5h://tor:9050
EXPOSE 8089
CMD ["node", "server.mjs"]
