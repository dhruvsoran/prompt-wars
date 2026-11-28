# PromptForge engine on Graftcode Gateway.
# Build from the repository root:  docker build -f graftcode/Dockerfile -t promptforge-engine .
# Run:  docker run -p 80:80 -p 81:81 -e GRAFTCODE_PROJECT_KEY=... promptforge-engine
# Port 80 serves calls; Graftcode Vision (method explorer) is at http://localhost:81/GV

# ---- build: compile the shared TypeScript engine to CommonJS ----
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY shared ./shared
COPY graftcode ./graftcode
RUN npx tsc -p graftcode/tsconfig.json

# ---- runtime: Graftcode Gateway hosts the module ----
FROM node:24
WORKDIR /usr/app
RUN apt-get update \
 && apt-get install -y --no-install-recommends wget ca-certificates \
 && wget -O /tmp/gg.deb https://github.com/grft-dev/graftcode-gateway/releases/latest/download/gg_linux_amd64.deb \
 && dpkg -i /tmp/gg.deb \
 && rm /tmp/gg.deb \
 && apt-get clean \
 && rm -rf /var/lib/apt/lists/*
COPY graftcode/package.json ./package.json
COPY --from=build /app/graftcode/dist ./dist
EXPOSE 80
EXPOSE 81
# The Project Key is read from the environment at start-up, so it never lives in the image or the repository.
CMD ["sh", "-c", "if [ -n \"$GRAFTCODE_PROJECT_KEY\" ]; then exec gg ./package.json --projectKey \"$GRAFTCODE_PROJECT_KEY\"; else exec gg ./package.json; fi"]
