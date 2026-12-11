# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/playwright:v1.66.0-resolute

WORKDIR /app

# apt lists and package archives stay in the cache mount, not the image layer.
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt/lists,sharing=locked \
    apt-get update && \
    apt-get install -y --no-install-recommends curl unzip

# Bun canary is a rolling release tag; it has no per-build tag to pin.
RUN curl -fsSL https://bun.sh/install | bash -s "canary" && \
    mv /root/.bun/bin/bun /usr/local/bin/bun

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache,sharing=locked \
    bun install --frozen-lockfile

# e2e/ and test-results/ are bind-mounted by docker:run.
COPY . .

ENV CI=true \
    E2E_PREBUILT=1

# Build once per source change; container start only serves the output.
RUN BASE_PATH=/ SITE_ORIGIN=http://localhost:4173 bun run build

ENTRYPOINT ["bun", "run", "test:e2e"]
CMD ["-u"]
