# ---- Backend: Node.js + Express API ----
FROM node:22-alpine

WORKDIR /app

# Install production dependencies first so this layer is cached
# when only the source code changes.
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY . .

# uploads/ and logs/ are mounted as volumes in docker-compose.yml.
# Run as the unprivileged "node" user instead of root.
RUN mkdir -p uploads logs && chown -R node:node /app
USER node

ENV NODE_ENV=production
EXPOSE 3000

# Docker marks the container healthy only when /health answers.
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "server.js"]
