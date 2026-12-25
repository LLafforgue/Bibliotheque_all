FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY code/package*.json ./
RUN npm ci --omit=dev
COPY code/ ./
USER node
CMD ["node", "./bin/www"]
