FROM node:24-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53 AS base
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml tsconfig.json ./
RUN corepack enable && pnpm install --frozen-lockfile --ignore-scripts

COPY src ./src
RUN pnpm build

COPY demo ./demo
RUN pnpm --dir demo install --frozen-lockfile
RUN pnpm --dir demo build

FROM base AS runtime

ENV HOST=0.0.0.0
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=build --chown=node:node /app/demo/.output ./.output

USER node
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=4 \
	CMD wget --quiet --spider http://127.0.0.1:3000/ || exit 1

CMD ["node", ".output/server/index.mjs"]
