FROM node:20-alpine

WORKDIR /app

# Configurar npm para mejor rendimiento
RUN npm config set fetch-retries 3 && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000

COPY package*.json ./

# Instalar dependencias
RUN npm install

COPY . .

EXPOSE 3001

CMD ["npm", "run", "dev"]

