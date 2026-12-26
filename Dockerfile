# The game and its multiplayer server. Nothing runs for the target machine while building, so the Pi's image needs no emulation.
FROM --platform=$BUILDPLATFORM node:26-alpine AS deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM node:26-alpine
ENV NODE_ENV=production PORT=8000 DATA=/data
WORKDIR /app
COPY --from=deps /app/server/node_modules server/node_modules
COPY server/server.js server/tours.js server/devices.js server/club.js server/visits.js server/visits.html server/backup.sh server/package.json server/
COPY index.html app.webmanifest sw.js ./
COPY icons icons
COPY fonts fonts
COPY css css
COPY js js
USER 1000:1000
EXPOSE 8000
CMD ["node", "server/server.js"]
