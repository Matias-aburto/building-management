# Guía de Inicio Rápido

## Inicio del Sistema

1. **Iniciar todos los servicios con Docker Compose:**

```bash
docker-compose up -d
```

2. **Verificar que todos los servicios estén corriendo:**

```bash
docker-compose ps
```

Deberías ver 4 servicios corriendo:
- `building-management-db` (PostgreSQL)
- `building-management-minio` (MinIO)
- `building-management-backend` (API Backend)
- `building-management-frontend` (Frontend Next.js)

3. **Ver los logs si hay algún problema:**

```bash
# Ver todos los logs
docker-compose logs -f

# Ver logs de un servicio específico
docker-compose logs -f backend
docker-compose logs -f frontend
```

## Acceso a los Servicios

- **Frontend (Aplicación Web)**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **MinIO Console**: http://localhost:9001
  - Usuario: `minioadmin`
  - Contraseña: `minioadmin123`

## Uso de la Aplicación

1. Abre http://localhost:3000 en tu navegador
2. Haz clic en "Nuevo Gasto" para crear tu primer gasto
3. Completa el formulario:
   - Descripción (requerido)
   - Monto (requerido)
   - Categoría (opcional)
   - Fecha (requerido)
4. Guarda el gasto
5. Para agregar comprobantes:
   - Haz clic en el botón de comprobantes (ícono de archivo) en la tabla
   - Selecciona un archivo (imagen o PDF)
   - Haz clic en "Subir"

## Detener el Sistema

```bash
docker-compose down
```

Para eliminar también los volúmenes (datos):

```bash
docker-compose down -v
```

## Solución de Problemas

### El backend no se conecta a la base de datos
- Espera unos segundos para que PostgreSQL termine de inicializarse
- Verifica los logs: `docker-compose logs postgres`

### El frontend no puede conectarse al backend
- Verifica que el backend esté corriendo: `docker-compose ps`
- Verifica la variable de entorno `NEXT_PUBLIC_API_URL` en docker-compose.yml

### MinIO no inicia
- Verifica los logs: `docker-compose logs minio`
- Asegúrate de que los puertos 9000 y 9001 no estén en uso

