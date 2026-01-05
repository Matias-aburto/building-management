FROM node:20-alpine

WORKDIR /app

# Configurar npm para mejor rendimiento
RUN npm config set fetch-retries 3 && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000

COPY package*.json ./

# Instalar dependencias (npm ci requiere package-lock.json)
RUN npm install --legacy-peer-deps

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]

