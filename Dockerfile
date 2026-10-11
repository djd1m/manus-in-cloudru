FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json .npmrc ./
RUN npm install -g npm@11.19.0 --registry=https://registry.npmjs.org/
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/sandbox/package.json packages/sandbox/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci
COPY . .
ARG API_URL=http://api:4210
ARG NEXT_PUBLIC_API_WS_URL=ws://localhost:4210
ENV API_URL=${API_URL}
ENV NEXT_PUBLIC_API_WS_URL=${NEXT_PUBLIC_API_WS_URL}
ENV DATABASE_URL=postgresql://manusru:manusru@localhost:5432/manusru
RUN node node_modules/prisma/build/index.js generate --schema packages/db/prisma/schema.prisma
RUN npm run build:db && npm run build:shared && npm run build:sandbox && npm run build:api && npm run build:web
RUN npm prune --omit=dev --no-audit --no-fund

FROM node:22-alpine AS api
WORKDIR /app
COPY --from=build /app /app
ENV NODE_ENV=production
EXPOSE 4210
CMD ["node", "apps/api/dist/index.js"]

FROM node:22-alpine AS web
WORKDIR /app
COPY --from=build /app /app
ENV NODE_ENV=production
EXPOSE 3210
CMD ["node", "node_modules/next/dist/bin/next", "start", "apps/web", "--port", "3210"]
