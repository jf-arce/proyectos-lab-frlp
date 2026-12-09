# Despliegue en producción

El portal se despliega con `docker-compose.prod.yml` en tres contenedores:

| Servicio | Imagen | Función |
|----------|--------|---------|
| `frontend` | Nginx | Sirve la SPA y reenvía `/api` al backend |
| `backend` | Node 22 | API NestJS |
| `db` | PostgreSQL 16 | Datos, en el volumen `postgres_data` |

Solo `frontend` publica un puerto. El compose usa el nombre de proyecto `proyectos-lab-frlp-prod`, así que no comparte contenedores ni datos con el compose de desarrollo.

## Requisitos del servidor

- Docker Engine con el plugin Compose
- Git
- Puerto 80 libre (o definir `HTTP_PORT`)

## Primer despliegue

```bash
git clone https://github.com/jf-arce/proyectos-lab-frlp.git
cd proyectos-lab-frlp
cp backend/.env.production.example backend/.env.production
# completar DB_PASSWORD, JWT_SECRET, CORS_ORIGINS y SEED_PASSWORD
docker compose -f docker-compose.prod.yml up --build -d
docker compose -f docker-compose.prod.yml exec backend npm run seed:prod
```

El backend aplica las migraciones pendientes al arrancar. El seed carga habilidades, laboratorios y un responsable por laboratorio, con la contraseña de `SEED_PASSWORD`. Es idempotente: no duplica lo que ya existe ni cambia contraseñas.

> Los responsables que crea el seed tienen nombres y correos de ejemplo. Antes de abrir el portal hay que reemplazarlos por los reales y definir una `SEED_PASSWORD` robusta.

Para una demostración con alumnos, proyectos y postulaciones de ejemplo:

```bash
docker compose -f docker-compose.prod.yml exec -e SEED_DEMO=true backend npm run seed:prod
```

## Verificación

```bash
docker compose -f docker-compose.prod.yml ps
curl http://localhost/api/laboratorios
```

La documentación de la API queda en `http://<servidor>/api/docs`.

## Actualización

```bash
git pull
docker compose -f docker-compose.prod.yml up --build -d
```

## Logs y respaldo

```bash
docker compose -f docker-compose.prod.yml logs -f backend

# respaldo
docker compose -f docker-compose.prod.yml exec -T db \
  sh -c 'pg_dump -U "$DB_USERNAME" "$DB_NAME"' > respaldo.sql

# restauración sobre una base vacía
docker compose -f docker-compose.prod.yml exec -T db \
  sh -c 'psql -U "$DB_USERNAME" -d "$DB_NAME"' < respaldo.sql
```

`docker compose ... down` conserva los datos; con `-v` se borran.

## Cambios de esquema

Cada cambio en las entidades necesita su migración antes de desplegar. Ver [`backend/docs/runbooks/migrations.md`](../../backend/docs/runbooks/migrations.md).

## HTTPS

El compose publica HTTP. En el servidor de la facultad conviene terminar TLS en un proxy delante del servicio `frontend`.
