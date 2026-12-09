# 001 — Infraestructura: entorno local y estrategia de producción

## Contexto

El proyecto es un monorepo con un backend NestJS + TypeORM y un frontend React + Vite. Se trabaja en equipo de 2 personas y el deploy de producción está previsto en un servidor de la facultad con soporte para Docker.

## Decisiones tomadas para desarrollo local

### Base de datos con Docker, backend y frontend nativos

Se optó por levantar únicamente PostgreSQL en un contenedor Docker, mientras que el backend y el frontend se corren de forma nativa con sus respectivos comandos de desarrollo (`npm run dev:back`, `npm run dev:front`).

**Por qué:**
- Cada desarrollador tiene su propia base de datos aislada — los cambios de esquema o datos de prueba no afectan al otro.
- El hot-reload nativo de NestJS y Vite es más rápido y sin fricción que dentro de un contenedor.
- Evita la necesidad de reconstruir imágenes Docker al agregar dependencias.
- Docker solo se usa para lo que realmente aporta valor en esta etapa: aislar el servicio de base de datos del sistema operativo del desarrollador.

**Por qué no dockerizar todo en dev:**
- Dockerizar backend y frontend en desarrollo agrega fricción (rebuild al cambiar dependencias, configuración de volúmenes, polling para hot-reload) sin un beneficio real cuando el equipo es pequeño.
- Los Dockerfiles de desarrollo quedan obsoletos rápido y no son los que se usan en producción de todas formas.

### Puerto 5433 para PostgreSQL

El contenedor expone PostgreSQL en el puerto `5433` en lugar del estándar `5432`.

**Por qué:** Evita conflictos con instalaciones locales de PostgreSQL que los desarrolladores puedan tener en sus máquinas. Es una práctica común en equipos donde no se puede garantizar el estado del entorno de cada desarrollador.

### Monorepo con npm workspaces

Se configuró un `package.json` raíz con npm workspaces apuntando a `frontend/` y `backend/`.

**Por qué:**
- `npm install` desde la raíz instala las dependencias de ambos proyectos en un solo comando.
- Scripts globales (`dev:back`, `dev:front`, `docker:up`, `docker:down`) centralizan los comandos más usados.

### Base de datos: Docker local vs. servicio en la nube

Cada desarrollador puede optar por usar el contenedor Docker local **o** un servicio en la nube como Neon o Supabase, simplemente configurando el `backend/.env`. Ambas opciones están documentadas en el runbook.

---

## Estrategia para producción

**Estado:** implementada. El procedimiento está en [`docs/runbook/despliegue-produccion.md`](../runbook/despliegue-produccion.md).

- **Imágenes multi-stage.** El backend se compila y corre solo `dist/` con sus dependencias de producción; el frontend se compila con Vite y se sirve con Nginx.
- **Un solo origen.** Nginx sirve la SPA y reenvía `/api` al backend, por lo que CORS no interviene.
- **Base de datos en el mismo servidor.** PostgreSQL en un contenedor sin puerto publicado, con volumen persistente. Se descartó un servicio en la nube para no depender de un tercero ni de un plan pago.
- **Esquema por migraciones.** El backend ejecuta las pendientes al arrancar (`migrationsRun`).
- **Variables de entorno.** En `backend/.env.production`, que no se versiona.
