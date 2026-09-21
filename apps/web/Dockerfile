# The web image (L26-RUN-01). Build it from the repository root, not from this
# directory:
#
#   podman build -f apps/web/Dockerfile -t drively-web .
#
# The context has to be the root because a pnpm workspace resolves its lockfile
# there, and a build that cannot see pnpm-lock.yaml installs whatever is newest
# rather than what was tested.
#
# Three stages, and the last one carries neither pnpm nor the sources: Next's
# `output: standalone` traces exactly the files the server touches, so the
# runtime image holds a server and its dependencies instead of a workspace.
# Nothing here names a hosting provider (owner's decision C3, 2026-08-01).

FROM node:22-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# The version the repository pins in packageManager. Pinning it here too keeps
# the image from installing with whatever pnpm ships next.
RUN corepack enable && corepack prepare pnpm@10.11.1 --activate
WORKDIR /repo

# --- dependencies -----------------------------------------------------------
# Manifests first, sources second: the install layer is then reused for every
# code change, which is the difference between a rebuild of seconds and one of
# minutes.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
RUN pnpm install --frozen-lockfile --filter web...

# --- build ------------------------------------------------------------------
FROM base AS build
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=deps /repo/apps/web/node_modules ./apps/web/node_modules
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web ./apps/web

# NEXT_PUBLIC_* values are compiled into the browser bundle, so they are a build
# input rather than a runtime one. They stay empty by default: an image built
# without them serves media from relative paths, which is wrong but visible,
# while an image built with somebody's staging host baked in is wrong and
# invisible.
ARG NEXT_PUBLIC_API_URL=""
ARG NEXT_PUBLIC_PUBLIC_API_URL=""
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_PUBLIC_API_URL=$NEXT_PUBLIC_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1

# Public routes with `revalidate` DO prerender at build time, and that was
# measured rather than assumed (L26-RUN-01, L26-DOST-01): built without a
# backend, `/szkoly-jazdy` bakes in "Brak szkół" and serves it for the whole
# revalidation window, and requesting the path does not shorten that.
#
# So the address is an input. Empty is still the default and still the right
# answer for a release build, where no backend is reachable from the builder and
# a prerendered empty page is honest. Point it at a running backend when the
# build has to produce pages with content in them - an accessibility scan cannot
# check a table that has no rows.
ARG INTERNAL_API_URL=""
ENV INTERNAL_API_URL=$INTERNAL_API_URL
RUN cd apps/web && pnpm exec next build

# --- runtime ----------------------------------------------------------------
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
WORKDIR /app

# Next's own unprivileged user, so the server does not run as root. It owns
# nothing it writes to, because a standalone server writes nothing.
RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nextjs -G nodejs

# Chromium renders the course document archive from the panel's own print
# pages; the font covers the Polish letters a page falls back to.
RUN apk add --no-cache chromium font-dejavu
ENV CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium-browser
# The server prints its own pages, so it asks itself rather than the public host.
ENV INTERNAL_WEB_URL=http://127.0.0.1:3000

# `outputFileTracingRoot` is the repository root, so the traced bundle keeps the
# workspace shape: the server lands at apps/web/server.js next to a hoisted
# node_modules. Static assets and public files are not traced (nothing imports
# them) and are copied separately, which is what the Next documentation asks for
# and what an empty page with a working HTML skeleton looks like when skipped.
COPY --from=build --chown=nextjs:nodejs /repo/apps/web/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=nextjs:nodejs /repo/apps/web/public ./apps/web/public

USER nextjs
EXPOSE 3000

CMD ["node", "apps/web/server.js"]
