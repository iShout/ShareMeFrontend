FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV JAVA_API_ORIGIN=http://backend:8080
ENV NEXT_TELEMETRY_DISABLED=1
RUN AGENT_POSTGRES_URL=postgresql://build:build@postgres:5432/build npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV JAVA_API_ORIGIN=http://backend:8080
COPY --from=build --chown=node:node /app /app
USER node
CMD ["npm", "run", "start", "--", "-H", "0.0.0.0"]
