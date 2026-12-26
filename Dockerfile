# Stage 1: Build frontend assets
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY index.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src

RUN npm run build

# Stage 2: Zero-dep production runtime serving dist/ + /api/*
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3003

COPY --chown=node:node package.json ./
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node server ./server
COPY --chown=node:node python ./python

RUN mkdir -p /app/data && chown -R node:node /app/data

USER node
EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-3003}/api/health || exit 1

CMD ["node", "server/index.mjs"]
