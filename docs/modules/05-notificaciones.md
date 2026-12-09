# Módulo 5: Notificaciones

## Descripción

Mantiene informados a los usuarios sobre eventos relevantes sin que tengan que volver a revisar la plataforma activamente. Hay dos canales: notificaciones **in-app** (visibles dentro de la plataforma) y **notificaciones por email** para eventos clave.

Los dos eventos principales que generan notificaciones son:

1. **Alumno recibe respuesta** a su postulación (en revisión, aceptada o rechazada) → notificación al alumno.
2. **Responsable recibe nueva postulación** en uno de sus proyectos → notificación al responsable.

## Funcionalidades

### Notificaciones in-app

- Endpoint `GET /notifications` que devuelve las notificaciones del usuario autenticado, ordenadas por fecha descendente.
- Endpoint `PATCH /notifications/:id/read` para marcarla como leída.
- Endpoint `PATCH /notifications/read-all` para marcar todas como leídas.
- En el header de la aplicación, mostrar un ícono de campana con un **badge numérico** de notificaciones no leídas.
- Polling periódico (cada 30–60 s) desde el frontend para refrescar el conteo, o alternativamente SSE / WebSockets si se quiere tiempo real.

### Notificaciones por email

- Se envían con **Resend** (`email.service.ts`). Sin `RESEND_API_KEY` el envío queda deshabilitado y el resto del sistema funciona igual.
- Solo el **alumno** recibe email, cuando su postulación pasa a `EN_REVISION`, `ACEPTADA` o `RECHAZADA`.
- El responsable recibe únicamente la notificación in-app.
- El envío es asíncrono: no bloquea la respuesta HTTP y, si falla, solo se registra en el log.

### Generación de notificaciones

| Evento | Origen | Notificación generada |
|--------|--------|-----------------------|
| `POSTULACION_CREADA` | Alumno se postula | In-app a todos los responsables del laboratorio |
| `POSTULACION_ESTADO_ACTUALIZADO` | Responsable cambia el estado | In-app y email al alumno |

El desacoplamiento se logra con `EventEmitter2`: `PostulacionesService` emite el evento y `NotificationsListener` lo procesa.

## Estructura de código

### Backend — `src/modules/notifications/`

```
notifications/
├── notifications.module.ts
├── notifications.controller.ts
├── notifications.service.ts
├── notifications.listener.ts    # @OnEvent
├── email.service.ts             # envío con Resend
├── entities/notificacion.entity.ts
├── enums/notification-type.enum.ts   # NUEVA_POSTULACION | ESTADO_ACTUALIZADO
└── events/
```

La entidad `Notificacion` guarda destinatario (`usuario`), `postulacion` (opcional), `tipo`, `mensaje`, `leida`, `emailEnviado` y `createdAt`.

### Frontend — `src/`

```
components/notifications-dropdown.tsx   # campana con contador y lista
context/notifications-context.tsx       # carga y actualización periódica
hooks/use-notifications.ts
services/notifications.ts
```

## Variables de entorno (backend)

```env
RESEND_API_KEY=
RESEND_FROM="Portal Lab FRLP <no-reply@resend.dev>"
```

## Bugs corregidos

- **Icono de notificación ausente en vistas del responsable**: `LabLayout` (`frontend/src/layouts/lab-layout.tsx`), usado por todas las rutas `/responsable/*` (incluido el perfil), nunca renderizaba `NotificationsDropdown`. Solo `Navbar` (usado por `StudentLayout` para el alumno) lo incluía. Se agregó `<NotificationsDropdown />` al área principal de `LabLayout`.
- **Notificación duplicada al aceptar/rechazar/marcar en revisión una postulación**: los botones de acción en `ResponsableDashboardPage` (`frontend/src/pages/responsable/dashboard-page.tsx`) no se deshabilitaban durante la petición, permitiendo doble click. Además, `PostulacionesService.updateApplicationStatus` (backend) leía y validaba el estado de la postulación sin bloqueo, permitiendo una condición de carrera donde dos requests casi simultáneos pasaban la validación `esTerminal` y ambos emitían `POSTULACION_ESTADO_ACTUALIZADO`, generando dos notificaciones para el mismo evento. Se corrigió en dos capas:
  - Frontend: se agregó estado `updatingApplicationId` para deshabilitar los botones de acción mientras la petición está en curso.
  - Backend: `updateApplicationStatus` ahora usa `DataSource.transaction` con `lock: { mode: 'pessimistic_write' }` sobre la fila de la `Postulacion`, garantizando atomicidad read-check-update. Nota: el lock requiere `INNER JOIN` explícito (query builder) hacia `proyecto`/`laboratorio`, ya que Postgres no permite `FOR UPDATE` sobre el lado nullable de un `LEFT JOIN` (que es lo que genera por defecto la opción `relations` de TypeORM).
- **Notificación de nueva postulación nunca llega a algunos responsables**: un laboratorio puede tener más de un responsable (feature "Agregar responsable"). `NotificationsListener.handlePostulacionCreada` usaba `findOne()` para buscar "el" responsable del laboratorio, notificando siempre a uno solo (arbitrario). Se corrigió para usar `find()` y notificar a **todos** los responsables del laboratorio.
- **Botón "Revisar postulación" no redirigía al diálogo**: `NotificationsService.findByUser` solo pedía `relations: ['postulacion']`. Aunque `Proyecto` y `Alumno` están marcados `eager: true` en la entidad `Postulacion`, TypeORM no cascadea el eager-loading a través de una relación indirecta cargada vía `relations` de otro repositorio (confirmado con `curl` directo a `GET /api/notifications`: el campo `postulacion.proyecto` no llegaba en la respuesta). Se corrigió agregando explícitamente `'postulacion.proyecto'` y `'postulacion.alumno'` al array de `relations`.

## Acción directa desde la notificación (responsable)

En `NotificationsDropdown` (`frontend/src/components/notifications-dropdown.tsx`), cuando el usuario autenticado es RESPONSABLE_LABORATORIO y la notificación es de tipo `NUEVA_POSTULACION`, se muestra un botón "Revisar postulación" que:
1. Marca la notificación como leída.
2. Navega a `/responsable/dashboard` pasando `state: { openApplicantsForProjectId }`.
3. `ResponsableDashboardPage` detecta ese state al montar/cargar los proyectos y abre automáticamente el diálogo de postulantes ("Ver Postulantes") del proyecto correspondiente, limpiando el state después para evitar reaperturas en refresh/back.
