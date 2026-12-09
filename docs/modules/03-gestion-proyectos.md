# Módulo 3: Gestión de Proyectos por Laboratorio

## Descripción

Permite a los responsables de laboratorio publicar, editar y administrar los proyectos de su laboratorio. Es el módulo que alimenta de contenido a toda la plataforma: sin proyectos publicados, los alumnos no tienen nada que explorar ni a qué postularse.

Cada responsable solo puede gestionar los proyectos del laboratorio al que está vinculado (el `laboratorioId` proviene del JWT, no del request).

## Funcionalidades a implementar

### CRUD de proyectos

Un proyecto tiene los siguientes atributos:

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `titulo` | string | Nombre del proyecto |
| `descripcion` | text | Descripción detallada |
| `cupos` | number | Cantidad de vacantes disponibles |
| `duracion` | string | Tiempo estimado (ej: "3 meses", "anual") |
| `fechaCierre` | date | Límite para recibir postulaciones |
| `estado` | enum | `ACTIVO` \| `CERRADO` |
| `laboratorio` | relación | Laboratorio al que pertenece |
| `skills` | relación M:N | Habilidades requeridas (tags) |

### Endpoints de gestión (rol RESPONSABLE_LABORATORIO)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/projects` | Crear un proyecto nuevo |
| `PUT` | `/projects/:id` | Editar un proyecto existente |
| `DELETE` | `/projects/:id` | Eliminar un proyecto |
| `PATCH` | `/projects/:id/status` | Cambiar estado (ACTIVO / CERRADO) |
| `GET` | `/projects/my` | Listar proyectos del propio laboratorio |

### Gestión de postulaciones recibidas

Desde el panel del responsable, puede ver las postulaciones a cada proyecto y cambiar su estado:

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/projects/:id/applications` | Ver postulaciones de un proyecto |
| `PATCH` | `/applications/:id/status` | Cambiar estado: `PENDIENTE`/`EN_REVISION` → `EN_REVISION` \| `ACEPTADA` \| `RECHAZADA` |

Transiciones válidas (ver máquina de estados completa en el Módulo 4): el paso `EN_REVISION` es **opcional** (el responsable puede aceptar/rechazar directo desde `PENDIENTE`, o marcar "En revisión" primero). Una postulación ya resuelta (`ACEPTADA`/`RECHAZADA`) no se puede modificar y no se puede volver a `PENDIENTE` — ambos casos responden `400`.

Además de la gestión de estados, el responsable puede acceder a la vista de perfil de cada alumno postulante mediante el enlace **"Ver perfil"**, que abre una vista detallada pero de solo lectura del candidato.

> Estos endpoints están implementados en `PostulacionesController` (`src/modules/postulaciones/`), no en `ProyectosController`. Ver estructura en el Módulo 4.

Al cambiar el estado de una postulación (incluida la entrada a `EN_REVISION`), se dispara una notificación al alumno (Módulo 5).

### Control de acceso

- Un responsable **solo puede editar, eliminar o ver las postulaciones** de proyectos que pertenecen a su propio laboratorio.
- Validar en el servicio que `project.laboratorioId === user.laboratorioId`; si no coincide, lanzar `ForbiddenException`.

## Estructura de código sugerida

### Backend — `src/modules/proyectos/`

```
proyectos/
├── proyectos.module.ts
├── proyectos.controller.ts
├── proyectos.service.ts
├── entities/
│   └── proyecto.entity.ts
├── enums/
│   └── proyectos-estados.enum.ts   # ProyectoEstado (ACTIVO | CERRADO)
└── dto/
    ├── create-proyecto.dto.ts
    ├── update-proyecto.dto.ts
    └── change-status.dto.ts
```

La entidad `Postulacion` y su lógica viven en un módulo independiente:

```
postulaciones/
├── postulaciones.module.ts
├── postulaciones.controller.ts
├── postulaciones.service.ts
├── entities/
│   └── postulacion.entity.ts
├── enums/
│   └── postulacion-estado.enum.ts  # PostulacionEstado (PENDIENTE | EN_REVISION | ACEPTADA | RECHAZADA)
└── dto/
    └── update-postulacion-estado.dto.ts
```

### Entidad `Proyecto`

```typescript
@Entity()
export class Proyecto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  titulo: string;

  @Column('text')
  descripcion: string;

  @Column({ default: 0 })
  cupos: number;

  @Column({ nullable: true })
  duracion: string;

  @Column({ type: 'timestamp', nullable: true })
  fechaCierre: Date;

  @Column({ type: 'enum', enum: ProyectoEstado, default: ProyectoEstado.ACTIVO })
  estado: ProyectoEstado;

  @ManyToOne(() => Laboratorio, { eager: true })
  laboratorio: Laboratorio;

  @ManyToMany(() => Skill, { eager: true })
  @JoinTable()
  skills: Skill[];

  @OneToMany(() => Postulacion, (p) => p.proyecto)
  postulaciones: Postulacion[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

### Entidad `Postulacion`

> Implementada en `src/modules/postulaciones/entities/postulacion.entity.ts`.

```typescript
@Entity()
export class Postulacion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Alumno, { eager: true })
  alumno: Alumno;

  @ManyToOne(() => Proyecto, (p) => p.postulaciones)
  proyecto: Proyecto;

  @Column({ type: 'enum', enum: PostulacionEstado, default: PostulacionEstado.PENDIENTE })
  estado: PostulacionEstado;    // PENDIENTE | EN_REVISION | ACEPTADA | RECHAZADA

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

### Frontend — `src/`

```
pages/
└── responsable/
    ├── manage-projects-page.tsx     # panel principal del responsable
    ├── project-form-page.tsx        # crear / editar proyecto

components/responsable/
├── project-card.tsx                 # tarjeta de proyecto en el dashboard
├── application-row.tsx              # fila de postulación con botones de acción
└── skills-selector.tsx              # selector de habilidades requeridas
```

## Entidad: `Laboratorio`

Los laboratorios se precargan con el seed. Cada responsable edita la descripción y el email de contacto del suyo desde "Mi laboratorio" (`/responsable/laboratorio`).

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| `GET` | `/laboratorios` | pública | Listado |
| `GET` | `/laboratorios/:id` | pública | Detalle (`404` si no existe) |
| `PATCH` | `/laboratorios/me` | RESPONSABLE_LABORATORIO | Editar `descripcion` y `emailContacto` del laboratorio propio |

```
src/modules/laboratorio/
├── laboratorio.module.ts
├── laboratorio.controller.ts
├── laboratorio.service.ts
├── dto/update-laboratorio.dto.ts
└── entities/laboratorio.entity.ts    # { id, nombre, descripcion, emailContacto }
```

## Consideraciones

- Al cerrar un proyecto (`CERRADO`), las postulaciones pendientes deben mantenerse en la base de datos para historial.
- El cambio de estado de postulación es el evento que dispara las notificaciones del Módulo 5.
- La interfaz de edición de proyectos en el frontend utiliza un **modal de pantalla completa** (80-90% de viewport) para permitir una gestión cómoda de la descripción extensa y la selección de múltiples habilidades.
