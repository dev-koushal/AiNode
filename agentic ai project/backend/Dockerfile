FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=8000

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node . .

USER node

EXPOSE 8000

CMD ["node", "index.js"]
