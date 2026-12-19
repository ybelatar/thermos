FROM node:24-bookworm-slim
WORKDIR /srv/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY backend/server.js backend/workspace.sql backend/audit.json ./
COPY app/dist/ /srv/app/dist/
USER node
EXPOSE 3000
CMD ["node","server.js"]
