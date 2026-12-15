FROM node:24-alpine

RUN apk add --no-cache curl postgresql16-client

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

RUN mkdir -p /app/data /app/storage/uploads /app/storage/backups \
    && chown -R node:node /app

USER node

ENV NODE_ENV=production
ENV PORT=5000
ENV HOST=0.0.0.0
ENV SERVE_FRONTEND=false

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1:5000/api/ready || exit 1

CMD ["node", "src/server.js"]
