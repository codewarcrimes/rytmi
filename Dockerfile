# Stage 1: Build the Vite frontend
FROM node:22-bookworm AS frontend-builder
WORKDIR /build
COPY client/package*.json ./client/
RUN cd client && npm install
COPY client/ ./client/
ARG VITE_BASE_PATH=/rytmi/
ENV VITE_BASE_PATH=$VITE_BASE_PATH
RUN cd client && npm run build

# Stage 2: Production server (no client/node_modules)
FROM node:22-bookworm
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY server.js db.js scheduler.js ./
COPY routes/ ./routes/
COPY --from=frontend-builder /build/client/dist ./client/dist
EXPOSE 3000
CMD ["node", "server.js"]
