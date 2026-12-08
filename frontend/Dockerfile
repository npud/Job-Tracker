# Development image for the React frontend (Vite dev server). Used by `docker compose up`.
FROM node:26-slim

WORKDIR /app

# Dependencies first, so this layer is cached until package.json or package-lock.json change
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173

# --host makes Vite listen on all interfaces, so it's reachable from outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
