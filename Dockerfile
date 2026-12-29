# Runs the local (stdio) server in server/. The hosted server needs no install: https://getyoutubetranscript.com/api/mcp
# docker build -t youtube-mcp . && docker run -i --rm -e GYT_API_KEY=your_key youtube-mcp
FROM node:22-slim
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY server/index.js ./
USER node
CMD ["node", "index.js"]
