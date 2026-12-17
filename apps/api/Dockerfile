# Imagen de la API. Se construye desde la RAÍZ del monorepo:
#   docker build -f apps/api/Dockerfile -t fortinero-api .
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=@fortinero/api...
RUN pnpm --filter @fortinero/api deploy --prod --legacy /out

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
# Migraciones SQL: se aplican con `node dist/database/migrate-cli.js`.
COPY --from=build /out/drizzle ./drizzle
COPY --from=build /out/package.json ./package.json
# Corre sin privilegios de administrador.
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
