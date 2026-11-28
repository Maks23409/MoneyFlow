FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.mjs store.mjs ./
COPY db ./db
COPY public ./public
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
