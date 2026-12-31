FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY server/*.mjs server/
ENV NODE_ENV=production NODE_NO_WARNINGS=1
CMD ["node", "server/main.mjs"]
