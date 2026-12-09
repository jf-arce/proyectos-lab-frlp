#* Resumen

El presente informe documenta la Práctica Supervisada realizada para la carrera de Ingeniería en Sistemas de Información de la Facultad Regional La Plata de la Universidad Tecnológica Nacional. El trabajo consistió en el análisis, diseño, desarrollo y preparación para el despliegue de un portal web que conecta a los alumnos con los proyectos de los laboratorios de la facultad.

Hoy un alumno se entera de los proyectos disponibles y manifiesta su interés por correo electrónico o en persona. El portal centraliza ese contacto inicial: cada laboratorio publica sus proyectos y evalúa las postulaciones, y cada alumno completa su perfil una sola vez, explora la oferta, se postula y sigue el estado de sus solicitudes. El sistema incluye autenticación con dos roles, un motor de recomendaciones basado en habilidades y notificaciones dentro de la plataforma y por correo electrónico.

La solución se implementó como una aplicación de página única en React y una API REST en NestJS sobre PostgreSQL, ambas escritas en TypeScript, y se empaqueta en contenedores Docker. El portal no reemplaza la inscripción oficial a la Práctica Supervisada.

**Palabras clave:** laboratorios universitarios, postulación en línea, aplicación web, API REST, NestJS, React, PostgreSQL, recomendación por habilidades.

{indices}

# Introducción

## Contexto

Los laboratorios y grupos de investigación de la Facultad Regional La Plata desarrollan proyectos en los que los alumnos pueden participar. Estos espacios son una vía de formación complementaria, porque permiten aplicar lo aprendido en la carrera sobre problemas reales y acercarse a la actividad de investigación y desarrollo.

El primer contacto entre un alumno y un laboratorio ocurre de manera informal, principalmente por correo electrónico o de forma presencial. No existe un lugar común donde consultar qué proyectos están abiertos, qué conocimientos requieren, cuántos lugares tienen ni en qué estado se encuentra una solicitud.

## Problemática y motivación

La falta de un canal unificado afecta a las dos partes. El alumno depende de conocer a alguien en el laboratorio o de enterarse a tiempo de una convocatoria, y después de escribir no tiene forma de saber si su consulta fue vista. El responsable recibe mensajes sin un formato común, debe pedir datos adicionales y llevar el seguimiento de los candidatos por su cuenta.

El proyecto surgió como una iniciativa propia de los autores, que como alumnos de la carrera identificaron esta dificultad y decidieron abordarla con las herramientas adquiridas durante su formación.

## Propuesta

Se propone una plataforma web en la que cada laboratorio publica sus proyectos y sus requisitos, y los alumnos los exploran y se postulan en línea. Al registrarse, el alumno completa un perfil con sus datos académicos y sus habilidades, que queda disponible para el responsable cuando recibe una postulación. A partir de esas habilidades el sistema sugiere los proyectos más afines.

## Alcance

El alcance es informativo y organizativo. El portal cubre la publicación de proyectos, la postulación, la evaluación de candidatos y las notificaciones asociadas. Quedan fuera la inscripción oficial a la Práctica Supervisada, que continúa a cargo del Departamento de Sistemas, la carga de horas, la firma de actas y cualquier gestión académica o administrativa posterior a la aceptación de un alumno. El sistema está pensado para la carrera de Sistemas de la facultad.

## Organización del documento

El capítulo 2 enuncia los objetivos. Los capítulos 3 a 5 presentan el análisis previo, los requerimientos y los casos de uso. El capítulo 6 describe el diseño y el 7, el desarrollo. El capítulo 8 trata la configuración y el despliegue, y el 9 reúne las conclusiones. Los anexos incluyen el catálogo de la API, las variables de entorno, el procedimiento de instalación y un glosario.

# Objetivos

## Objetivo general

Diseñar y desarrollar una aplicación web que centralice la publicación de proyectos de laboratorio y la postulación de alumnos de la Facultad Regional La Plata, y que reemplace la informalidad del contacto inicial entre ambas partes.

## Objetivos específicos

- Ofrecer a los alumnos una interfaz clara para explorar proyectos, filtrarlos y postularse.
- Permitir a los responsables de laboratorio gestionar sus proyectos y las postulaciones recibidas.
- Implementar un sistema de roles con acceso diferenciado y autenticación mediante tokens JWT.
- Incorporar un algoritmo que sugiera proyectos afines al perfil de cada alumno.
- Exponer una API REST documentada que separe el frontend del backend.
- Mantener informados a los usuarios mediante notificaciones en la plataforma y por correo.
- Dejar el sistema preparado para desplegarse en un servidor de la facultad.

# Análisis previo

## Situación actual

El proceso actual se apoya en intercambios individuales. La tabla siguiente resume los problemas observados y la respuesta que da el portal a cada uno.

{tabla: Problemas del proceso actual y respuesta propuesta | 50,50}
| Problema | Respuesta del portal |
| No hay un listado común de proyectos abiertos. | Catálogo único con filtros por laboratorio, habilidad y texto. |
| Los requisitos de cada proyecto no están explícitos. | Cada proyecto declara habilidades, cupos, duración y fecha de cierre. |
| El alumno envía sus datos en cada contacto. | Perfil único que acompaña cada postulación. |
| No se conoce el estado de una solicitud. | Estados visibles y notificación ante cada cambio. |
| El responsable lleva el seguimiento a mano. | Panel con las postulaciones agrupadas por proyecto. |

## Actores e interesados

- **Alumno:** busca proyectos, se postula y sigue sus solicitudes.
- **Responsable de laboratorio:** publica proyectos, evalúa candidatos y mantiene la información de su laboratorio. Un laboratorio puede tener varios responsables.
- **Departamento de Sistemas:** interesado indirecto. Sigue gestionando la Práctica Supervisada y no interactúa con el portal.

## Alternativas de solución

Se compararon cuatro alternativas.

{tabla: Comparación de alternativas | 24,38,38}
| Alternativa | Ventajas | Desventajas |
| Mantener el contacto por correo | No requiere desarrollo. | No resuelve la visibilidad ni el seguimiento. |
| Formularios y planillas compartidas | Implementación rápida y sin costo. | Cada laboratorio arma su propio circuito, sin control de acceso ni avisos. |
| Publicaciones en el campus virtual | Usa una herramienta conocida. | Está orientado a cursos y no modela postulaciones, cupos ni perfiles. |
| Aplicación web propia | Se ajusta al proceso y permite automatizar avisos y recomendaciones. | Requiere desarrollo, alojamiento y mantenimiento. |

Se optó por la aplicación web porque es la única alternativa que cubre las dos puntas del proceso. Una aplicación web, además, no requiere instalación y funciona en cualquier computadora con un navegador.

## Estudio de factibilidad

**Técnica.** Todas las tecnologías elegidas son de código abierto, tienen documentación abundante y se ejecutan sobre un servidor convencional con Docker. El uso de TypeScript en ambos extremos permitió que las dos personas del equipo trabajaran en cualquier parte del sistema.

**Operativa.** El sistema replica un proceso conocido con pasos mínimos para cada rol. El alumno se registra por sí mismo; el primer responsable de cada laboratorio se carga al instalar el sistema y los siguientes los incorpora el propio laboratorio.

**Económica.** No se requieren licencias. El único servicio externo es el envío de correo, que es opcional: sin él, el sistema funciona con las notificaciones internas.

# Requerimientos

## Requerimientos funcionales

{tabla: Requerimientos funcionales | 12,18,70}
| Código | Módulo | Descripción |
| RF-01 | Acceso | Registrar alumnos con correo, contraseña, nombre, apellido, legajo y año en curso. |
| RF-02 | Acceso | Iniciar sesión, renovar la sesión y cerrarla. |
| RF-03 | Acceso | Permitir que un responsable dé de alta a otro en su laboratorio. |
| RF-04 | Perfil | Editar datos personales, descripción y enlace al currículum. |
| RF-05 | Perfil | Agregar y quitar habilidades, del catálogo o nuevas. |
| RF-06 | Proyectos | Crear, editar, cerrar y reabrir proyectos del laboratorio propio. |
| RF-07 | Proyectos | Editar la descripción y el correo de contacto del laboratorio. |
| RF-08 | Exploración | Listar proyectos abiertos con filtros por texto, laboratorio y habilidades, y paginación. |
| RF-09 | Exploración | Consultar el detalle de un proyecto y los laboratorios con sus proyectos. |
| RF-10 | Postulación | Postularse a un proyecto y retirar una postulación no resuelta. |
| RF-11 | Postulación | Consultar las postulaciones propias y el estado de cada una. |
| RF-12 | Postulación | Ver los postulantes de un proyecto y sus perfiles; marcar en revisión, aceptar o rechazar. |
| RF-13 | Notificaciones | Avisar al responsable ante una nueva postulación y al alumno ante un cambio de estado. |
| RF-14 | Notificaciones | Enviar un correo al alumno cuando cambia el estado de su postulación. |
| RF-15 | Recomendación | Mostrar proyectos ordenados por compatibilidad con las habilidades del alumno. |

## Requerimientos no funcionales

{tabla: Requerimientos no funcionales | 12,20,68}
| Código | Atributo | Descripción |
| RNF-01 | Seguridad | Contraseñas almacenadas con bcrypt, acceso por token de vida corta y autorización por rol en cada endpoint protegido. |
| RNF-02 | Seguridad | Validación de todos los datos de entrada y rechazo de campos no esperados. |
| RNF-03 | Usabilidad | Interfaz en español, consistente entre vistas, con tema claro y oscuro y mensajes ante cada acción. |
| RNF-04 | Rendimiento | Listado de proyectos paginado y envío de correos sin bloquear la respuesta. |
| RNF-05 | Mantenibilidad | Código organizado por módulos de dominio, tipado estático y análisis con ESLint. |
| RNF-06 | Portabilidad | Ejecución en contenedores, con configuración por variables de entorno. |
| RNF-07 | Documentación | API descrita con OpenAPI y decisiones de arquitectura registradas en el repositorio. |

## Reglas de negocio

{tabla: Reglas de negocio | 12,88}
| Código | Regla |
| RN-01 | Un alumno no puede tener más de una postulación al mismo proyecto. |
| RN-02 | Solo se aceptan postulaciones a proyectos activos cuya fecha de cierre no haya pasado. El día de cierre está incluido. |
| RN-03 | Las postulaciones aceptadas no pueden superar los cupos del proyecto. Un cupo en cero indica que no hay límite definido. |
| RN-04 | Una postulación aceptada o rechazada es definitiva, y ninguna puede volver a pendiente. |
| RN-05 | El alumno puede retirar su postulación mientras no esté resuelta, y después puede volver a postularse. |
| RN-06 | Un responsable solo gestiona proyectos y postulaciones de su propio laboratorio. |
| RN-07 | El registro público solo crea cuentas de alumno. |

## Restricciones

El equipo estuvo formado por dos personas. El sistema debía poder alojarse en un servidor de la facultad con soporte para Docker, usar software libre y no integrarse con los sistemas académicos existentes.

# Casos de uso

## Diagrama general

{figura: diagramas/casos-de-uso.png | Diagrama general de casos de uso | 12.5}

El sistema tiene dos actores. El **alumno** es un usuario autenticado con el rol ALUMNO, salvo en el registro, que realiza como visitante. El **responsable de laboratorio** es un usuario con el rol RESPONSABLE_LABORATORIO vinculado a un único laboratorio.

{tabla: Resumen de casos de uso | 12,48,40}
| Código | Caso de uso | Actor |
| CU-01 | Registrarse | Alumno |
| CU-02 | Completar perfil | Alumno |
| CU-03 | Explorar y filtrar proyectos | Alumno |
| CU-04 | Postularse a un proyecto | Alumno |
| CU-05 | Retirar postulación | Alumno |
| CU-06 | Publicar proyecto | Responsable |
| CU-07 | Evaluar postulación | Responsable |
| CU-08 | Consultar recomendaciones | Alumno |
| CU-09 | Iniciar sesión | Ambos |
| CU-10 | Consultar notificaciones | Ambos |
| CU-11 | Administrar proyectos | Responsable |
| CU-12 | Editar laboratorio | Responsable |
| CU-13 | Agregar responsable | Responsable |

## Especificación de los casos principales

{ficha: CU-01 Registrarse}
| Precondición | El correo no está registrado. |
| Flujo principal | 1. El visitante elige crear una cuenta. 2. Completa nombre, apellido, correo, contraseña, legajo y año. 3. El sistema valida y crea el usuario y su perfil. |
| Alternativas | Correo ya registrado o datos inválidos: se informa el error y no se crea la cuenta. |
| Postcondición | Existe una cuenta con rol ALUMNO. |

{ficha: CU-02 Completar perfil}
| Precondición | Alumno con sesión iniciada y perfil incompleto. |
| Flujo principal | 1. El sistema dirige al alumno a completar el perfil. 2. Ingresa una descripción, elige habilidades y, si quiere, un enlace al currículum. 3. El sistema guarda los datos. |
| Alternativas | Una habilidad que no está en el catálogo puede crearse en el momento. |
| Postcondición | El perfil queda disponible para las postulaciones y las recomendaciones. |

{ficha: CU-03 Explorar y filtrar proyectos}
| Precondición | Alumno con sesión iniciada. |
| Flujo principal | 1. El alumno ingresa al inicio. 2. El sistema lista los proyectos abiertos. 3. El alumno filtra por texto, laboratorio o habilidades. 4. Abre el detalle de un proyecto. |
| Alternativas | Sin coincidencias: se muestra un listado vacío. |
| Postcondición | No modifica datos. |

{ficha: CU-04 Postularse a un proyecto}
| Precondición | Alumno con sesión iniciada. |
| Flujo principal | 1. En el detalle, elige postularse. 2. El sistema valida las reglas RN-01 a RN-03. 3. Registra la postulación como pendiente. 4. Notifica a los responsables del laboratorio. |
| Alternativas | Proyecto cerrado, convocatoria vencida, sin cupo o postulación existente: se rechaza con el motivo. |
| Postcondición | La postulación aparece en el historial del alumno. |

{ficha: CU-05 Retirar postulación}
| Precondición | El alumno tiene una postulación pendiente o en revisión. |
| Flujo principal | 1. Abre el detalle de la postulación. 2. Elige retirarla y confirma. 3. El sistema la elimina. |
| Alternativas | Postulación ya resuelta: no se puede retirar. |
| Postcondición | El alumno puede volver a postularse al proyecto. |

{ficha: CU-06 Publicar proyecto}
| Precondición | Responsable con sesión iniciada. |
| Flujo principal | 1. Elige crear un proyecto. 2. Ingresa título, descripción, habilidades, cupos, duración y fecha de cierre. 3. El sistema lo publica en su laboratorio como activo. |
| Alternativas | Faltan título o descripción: se solicita completarlos. |
| Postcondición | El proyecto es visible para los alumnos. |

{ficha: CU-07 Evaluar postulación}
| Precondición | El proyecto pertenece al laboratorio del responsable y tiene postulaciones. |
| Flujo principal | 1. Abre la lista de postulantes. 2. Consulta el perfil del alumno. 3. Marca en revisión, acepta o rechaza. 4. El sistema actualiza el estado y avisa al alumno. |
| Alternativas | Sin cupo disponible o postulación ya resuelta: se rechaza la operación. |
| Postcondición | El nuevo estado es visible para el alumno. |

{ficha: CU-08 Consultar recomendaciones}
| Precondición | Alumno con sesión iniciada. |
| Flujo principal | 1. El alumno ingresa al inicio. 2. El sistema calcula la compatibilidad con cada proyecto abierto. 3. Muestra los proyectos ordenados con su porcentaje. |
| Alternativas | Sin habilidades cargadas: todos los puntajes son cero y se invita a completar el perfil. |
| Postcondición | No modifica datos. |

# Diseño del sistema

## Arquitectura

El sistema sigue una arquitectura cliente-servidor. El cliente es una aplicación de página única (SPA) que se ejecuta en el navegador y consume una API REST sin estado. La API concentra las reglas de negocio y es el único componente que accede a la base de datos.

{figura: diagramas/arquitectura.png | Arquitectura general del sistema | 15.5}

El código se mantiene en un único repositorio organizado con npm workspaces, con las carpetas `frontend` y `backend`. Esto simplifica la instalación y permite versionar juntos los cambios que afectan a los dos lados.

## Componentes

El backend se divide en módulos de NestJS, uno por área del dominio, cada uno con su controlador, su servicio, sus entidades y sus objetos de transferencia de datos. El frontend separa las rutas, las páginas, el estado compartido y las llamadas a la API.

{figura: diagramas/componentes.png | Componentes del frontend y módulos del backend | 12}

## Modelo de datos

El modelo es relacional. La tabla `usuario` guarda las credenciales y el rol, y los datos propios de cada rol se separan en `alumno` y `responsable_laboratorio`. Las habilidades se relacionan muchos a muchos con alumnos y proyectos, y la intersección de esas dos relaciones es la base de las recomendaciones.

{figura: diagramas/modelo-datos.png | Diagrama entidad-relación | 15}

Las principales decisiones de diseño fueron las siguientes:

- Claves primarias de tipo UUID, que no revelan la cantidad de registros ni son adivinables.
- Un laboratorio admite varios responsables, y cada responsable pertenece a un solo laboratorio.
- Las habilidades distinguen las predefinidas de las creadas por usuarios.
- Al eliminarse una postulación, sus notificaciones se conservan con la referencia en nulo.
- Los refresh tokens se almacenan únicamente como hash.

## Ciclo de vida de una postulación

Una postulación nace pendiente. El paso a revisión es opcional y sirve para avisar al alumno que su solicitud está siendo evaluada. Los estados aceptada y rechazada son finales. Solo las aceptadas consumen cupo.

{figura: diagramas/estados.png | Estados de una postulación | 15.5}

## Secuencia de postulación

La figura muestra el recorrido de una postulación. El servicio valida las reglas, guarda el registro y emite un evento. La generación de notificaciones ocurre aparte, de modo que un error al notificar no afecta a la postulación.

{figura: diagramas/secuencia-postulacion.png | Secuencia de una postulación con su notificación | 15.5}

## Diseño de la API

La API se expone bajo el prefijo `/api` y usa los verbos HTTP según la operación. Los errores se devuelven con el código correspondiente y un mensaje que explica la causa. La especificación OpenAPI se genera desde el código y se consulta en `/api/docs`. El anexo A detalla todos los endpoints.

{tabla: Recursos principales de la API | 28,72}
| Recurso | Responsabilidad |
| `/auth` | Registro, sesión y alta de responsables. |
| `/profile` y `/skills` | Perfil del alumno y catálogo de habilidades. |
| `/laboratorios` | Consulta pública y edición del laboratorio propio. |
| `/projects` | Publicación, exploración, recomendaciones y postulación. |
| `/applications` | Historial, detalle y evaluación de postulaciones. |
| `/notifications` | Listado y marca de lectura. |

## Diseño de seguridad

La autenticación usa dos credenciales. El **access token** es un JWT firmado que dura quince minutos e incluye el identificador, el rol y, para los responsables, el laboratorio. El **refresh token** es un valor aleatorio de 32 bytes que dura siete días, se guarda en la base como hash y permite renovar la sesión o revocarla al cerrar sesión.

En el navegador, el access token se mantiene en memoria y el refresh token en el almacenamiento local. La aplicación renueva el acceso un minuto antes de que expire, sin interrumpir al usuario.

La autorización se resuelve en el servidor con dos guardas: una verifica el token y la otra, el rol exigido por el endpoint. A eso se suma el control de pertenencia: el laboratorio del responsable se toma siempre del token y nunca del cuerpo de la petición, lo que impide operar sobre otro laboratorio modificando los datos enviados.

## Diseño de la interfaz

La interfaz usa como color principal el azul institucional y ofrece tema claro y oscuro. Los títulos usan la tipografía Manrope y el texto, Inter. Los componentes se construyen sobre shadcn/ui, que aporta controles accesibles, y la jerarquía visual se logra con superficies y espaciado antes que con bordes. Los estados se muestran siempre con la misma etiqueta de color.

El alumno navega con una barra superior. El responsable cuenta con un menú lateral y un panel de gestión. El diseño está orientado a pantallas de escritorio.

{figura: capturas/inicio-alumno.jpg | Inicio del alumno con proyectos recomendados y exploración | 13.5}

{figura: capturas/detalle-proyecto.jpg | Detalle de un proyecto y postulación | 13.5}

{figura: capturas/panel-responsable.jpg | Panel general del responsable de laboratorio | 13.5}

{figura: capturas/postulantes.jpg | Evaluación de postulantes | 13.5}

# Desarrollo

## Metodología de trabajo

Se trabajó de forma iterativa e incremental. Cada funcionalidad se desarrolló en una rama propia y se integró a la rama principal mediante un pull request en GitHub. Los mensajes de los cambios siguen mayormente la convención Conventional Commits y la documentación se actualizó junto con el código.

El trabajo se dividió entre las dos personas del equipo. José Arce se ocupó principalmente de la base del proyecto, la autenticación, el perfil del alumno, el sistema de diseño y la exploración y postulación. Joaquín Botteri tuvo a cargo principalmente la gestión de proyectos, el motor de recomendaciones, las notificaciones y las vistas del responsable.

{tabla: Etapas del desarrollo durante 2026 | 18,62,20}
| Período | Contenido | Pull requests |
| Abril | Estructura del repositorio, autenticación y perfil en el backend. | 1 y 2 |
| Abril | Autenticación en el frontend, gestión de proyectos y sistema de diseño. | 3 a 5 |
| Abril | Recomendaciones, notificaciones y paneles de ambos roles. | 6 a 9 |
| Abril | Renovación de sesión, detalle de proyecto y alta de responsables. | 10 a 12 |
| Mayo a julio | Perfil del alumno en la interfaz. | 13 |
| Julio | Historial de postulaciones, laboratorios, estado en revisión y notificaciones en la plataforma. | 14 a 16 |
| Diciembre | Ajustes de reglas de negocio y seguridad, y despliegue de producción. | 17 a 19 |

## Tecnologías utilizadas

{tabla: Tecnologías y motivo de su elección | 22,18,60}
| Tecnología | Uso | Motivo |
| TypeScript | Todo el sistema | Detecta errores de tipos antes de ejecutar y unifica el lenguaje. |
| NestJS 11 | API | Estructura modular, inyección de dependencias y soporte para guardas y validación. |
| TypeORM 0.3 | Persistencia | Entidades tipadas, transacciones y migraciones. |
| PostgreSQL 16 | Base de datos | Integridad referencial, bloqueos por fila y software libre. |
| React 19 y Vite | Interfaz | Componentes reutilizables y compilación rápida. |
| React Router 7 | Navegación | Rutas declaradas como datos y protección por rol. |
| Tailwind CSS 4 y shadcn/ui | Estilos | Consistencia visual con componentes accesibles y editables. |
| React Hook Form y Zod | Formularios | Validación declarativa con tipos derivados del esquema. |
| Resend | Correo | API simple para envíos transaccionales. |
| Docker | Despliegue | Entornos reproducibles. |

## Backend

La aplicación valida su configuración al arrancar y se detiene si falta una variable obligatoria. Todas las peticiones pasan por una validación global que descarta datos mal formados y rechaza campos desconocidos.

- **auth y users:** registro, inicio, renovación y cierre de sesión. El alta de alumnos y de responsables crea el usuario y su perfil en una misma transacción, para que no queden cuentas a medias.
- **alumno y skills:** consulta y edición del perfil, y administración de habilidades. Un responsable puede leer el perfil de un alumno, del que solo se expone el correo además de sus datos académicos.
- **laboratorio y responsable-laboratorio:** listado público, edición del laboratorio propio y datos del responsable.
- **proyectos:** alta, edición y cambio de estado, con verificación de pertenencia; listado filtrado, detalle con cupos ocupados y recomendaciones.
- **postulaciones:** aplica las reglas de negocio al postular, retirar y evaluar, y emite los eventos que originan las notificaciones.
- **notifications:** escucha los eventos, guarda las notificaciones y envía los correos.

## Frontend

Las rutas se agrupan en públicas, de alumno y de responsable. Un componente de ruta privada redirige al inicio de sesión cuando no hay una sesión válida o el rol no corresponde.

El estado compartido se resuelve con tres contextos de React: sesión, perfil del alumno y notificaciones. Las llamadas a la API se concentran en servicios por dominio, separados de la presentación. Los formularios de acceso, perfil, laboratorio y alta de responsables validan los datos con esquemas de Zod antes de enviarlos.

En la exploración, el texto de búsqueda se envía con un retardo breve para no consultar en cada tecla, y los resultados se muestran paginados. El detalle de una postulación presenta una línea de tiempo con las etapas de envío, revisión y resultado.

## Motor de recomendaciones

El puntaje de un proyecto para un alumno es la proporción de las habilidades requeridas que el alumno tiene:

{formula: puntaje = |habilidades del alumno ∩ habilidades del proyecto| / |habilidades del proyecto|}

Un proyecto sin habilidades declaradas tiene puntaje cero. Se excluyen los proyectos cerrados, los de convocatoria vencida y aquellos a los que el alumno ya se postuló, y el resto se ordena de mayor a menor. La tabla muestra el cálculo para un alumno con Python, IoT y SQL.

{tabla: Ejemplo de cálculo de compatibilidad | 40,38,22}
| Proyecto | Habilidades requeridas | Puntaje |
| Plataforma IoT para monitoreo ambiental | Python, IoT, SQL | 3/3 = 100 % |
| Sistema de recomendación | Python, TensorFlow, SQL | 2/3 = 67 % |
| Sensores de fibra óptica | MATLAB, IoT | 1/2 = 50 % |
| Brazo robótico quirúrgico | C++, ROS, OpenCV | 0/3 = 0 % |

Se eligió esta medida porque es fácil de explicar: indica qué parte de lo que pide el proyecto ya sabe el alumno. Tener habilidades de más no reduce el puntaje. El cálculo se hace en cada consulta y no se almacena, por lo que un cambio en el perfil se refleja de inmediato.

## Notificaciones

El módulo de postulaciones no conoce al de notificaciones: publica un evento y el segundo reacciona. Ante una nueva postulación se crea un aviso para cada responsable del laboratorio. Ante un cambio de estado se avisa al alumno en la plataforma y por correo mediante Resend.

El correo se envía de manera asíncrona y, si falla, solo se registra el error. La interfaz consulta las notificaciones cada treinta segundos, muestra la cantidad sin leer y permite al responsable abrir los postulantes directamente desde el aviso.

## Aspectos técnicos relevantes

**Concurrencia.** Dos peticiones casi simultáneas podían resolver dos veces una postulación o exceder el cupo. La evaluación se ejecuta dentro de una transacción que bloquea las filas involucradas con `SELECT ... FOR UPDATE`, incluida la del proyecto. La segunda petición espera, lee el estado ya actualizado y es rechazada si corresponde. PostgreSQL no permite este bloqueo sobre el lado opcional de una unión externa, por lo que la consulta usa uniones internas.

**Paginación.** Al unir cada proyecto con sus habilidades, una consulta devuelve varias filas por proyecto y los límites dejan de contar proyectos. Se resolvió en dos pasos: primero se obtienen los identificadores de la página que cumple los filtros y luego se cargan esos proyectos con sus relaciones.

**Fechas sin hora.** La fecha de cierre es un día calendario. Se almacena y compara como texto en formato año, mes y día, tomando el día actual en la zona horaria de Argentina, para evitar corrimientos según la zona del servidor.

## Registro de decisiones

El repositorio conserva registros de decisiones de arquitectura (ADR) sobre la infraestructura local y de producción, el módulo de autenticación, los filtros de proyectos, la sesión en el frontend y la mejora propuesta para la búsqueda de refresh tokens. Cada uno explica el contexto, la opción elegida y su costo.

# Configuración y despliegue

## Entornos y configuración

Toda la configuración se define con variables de entorno, listadas en el anexo B. En desarrollo, solo la base de datos corre en Docker, en el puerto 5433, mientras el backend y el frontend se ejecutan en forma nativa con recarga automática. En ese entorno TypeORM ajusta el esquema según las entidades. En producción el esquema cambia únicamente mediante migraciones versionadas.

## Despliegue de producción

La producción se define con Docker Compose en tres contenedores.

{figura: diagramas/despliegue.png | Diagrama de despliegue | 15.5}

- **Imágenes en dos etapas.** La primera compila y la segunda contiene solo lo necesario para ejecutar.
- **Nginx.** Sirve los archivos de la SPA y reenvía las peticiones a `/api` hacia el backend. Todo sale del mismo origen.
- **Base de datos.** No publica puertos al exterior, guarda los datos en un volumen y el backend arranca recién cuando está disponible.
- **Migraciones.** El backend aplica las pendientes al iniciar.
- **Datos iniciales.** Un programa de carga crea habilidades, laboratorios y un responsable por laboratorio. En producción exige que se defina la contraseña inicial.

## Procedimiento en el servidor de la facultad

El servidor necesita Docker con Compose y el puerto 80 disponible. El anexo C detalla los pasos. Para actualizar el sistema se descarga la última versión del repositorio y se reconstruyen los contenedores. Antes de abrirlo a los usuarios se recomienda publicar el sitio con HTTPS mediante un proxy delante de Nginx, reemplazar los responsables de ejemplo por los reales y programar respaldos de la base.

# Conclusiones

## Cumplimiento de los objetivos

Se desarrolló un portal que cubre el recorrido completo, desde la publicación de un proyecto hasta la respuesta al alumno.

{tabla: Cumplimiento de los objetivos específicos | 45,55}
| Objetivo | Resultado |
| Exploración y postulación para alumnos | Catálogo con filtros, detalle, postulación e historial. |
| Gestión para responsables | Panel de proyectos, evaluación de postulantes y edición del laboratorio. |
| Roles y autenticación | Dos roles, JWT con renovación y control de pertenencia. |
| Recomendaciones | Puntaje por habilidades, visible en el inicio del alumno. |
| API documentada | API REST separada del cliente, con OpenAPI. |
| Notificaciones | Avisos en la plataforma y correo al alumno. |
| Preparación para el despliegue | Contenedores, migraciones y procedimiento documentado. Queda pendiente la instalación en el servidor de la facultad. |

## Dificultades encontradas

Las principales dificultades aparecieron en detalles que no se ven en un primer diseño: las condiciones de carrera al evaluar postulaciones, la paginación sobre relaciones muchos a muchos, la carga de relaciones indirectas en TypeORM y el manejo de fechas sin hora entre zonas horarias. También hubo que cerrar diferencias entre lo documentado y lo implementado, como las validaciones de cupo y fecha de cierre y el registro de responsables.

## Aprendizajes

La práctica abarcó el análisis, el diseño, el desarrollo y la preparación del despliegue de un problema elegido por el equipo. Registrar los requerimientos y las decisiones facilitó repartir el trabajo y retomar partes escritas por otra persona. La integración mediante ramas y pull requests ordenó el trabajo en paralelo. En lo técnico, se consolidaron el diseño de API REST, la autenticación basada en tokens, las transacciones y el despliegue con contenedores. También se comprobó que las reglas de negocio deben aplicarse en el servidor, porque ocultar un botón en la interfaz no impide la operación.

## Limitaciones y trabajo futuro

- Agregar un selector a los refresh tokens para localizarlos sin recorrer todas las sesiones.
- Guardar el refresh token en una cookie httpOnly y rotarlo en cada renovación.
- Limitar la cantidad de intentos de inicio de sesión.
- Incorporar la recuperación de contraseña.
- Permitir subir el currículum como archivo, además del enlace.
- Entregar las notificaciones en tiempo real.
- Adaptar la interfaz a teléfonos.
- Sumar un rol administrador para gestionar laboratorios y responsables desde la plataforma.

#* Referencias

{referencia: Docker Inc. (2026). *Docker documentation*. https://docs.docker.com}

{referencia: Institute of Electrical and Electronics Engineers. (1998). *IEEE Std 830-1998: Recommended practice for software requirements specifications*. IEEE.}

{referencia: Jones, M., Bradley, J. y Sakimura, N. (2015). *RFC 7519: JSON Web Token (JWT)*. Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc7519}

{referencia: Meta. (2026). *React documentation*. https://react.dev}

{referencia: NestJS. (2026). *NestJS documentation*. https://docs.nestjs.com}

{referencia: OWASP Foundation. (2026). *OWASP Cheat Sheet Series: Authentication y Password Storage*. https://cheatsheetseries.owasp.org}

{referencia: PostgreSQL Global Development Group. (2026). *PostgreSQL 16 documentation*. https://www.postgresql.org/docs/16/}

{referencia: Pressman, R. S. y Maxim, B. R. (2020). *Software engineering: A practitioner's approach* (9.ª ed.). McGraw-Hill.}

{referencia: Sommerville, I. (2016). *Software engineering* (10.ª ed.). Pearson.}

{referencia: TypeORM. (2026). *TypeORM documentation*. https://typeorm.io}

#* Anexo A. Catálogo de endpoints

Todas las rutas llevan el prefijo `/api`. La columna de acceso indica quién puede usarlas; "Sesión" significa cualquier usuario autenticado.

{tabla: Endpoints de la API | 11,39,17,33}
| Método | Ruta | Acceso | Función |
| POST | `/auth/register` | Público | Registrar un alumno |
| POST | `/auth/login` | Público | Iniciar sesión |
| POST | `/auth/refresh` | Público | Renovar el access token |
| POST | `/auth/logout` | Público | Revocar el refresh token |
| POST | `/auth/responsables` | Responsable | Agregar un responsable |
| GET | `/profile/me` | Alumno | Ver el perfil propio |
| PUT | `/profile/me` | Sesión | Editar el perfil |
| POST | `/profile/me/skills` | Sesión | Agregar una habilidad |
| DELETE | `/profile/me/skills/:skillId` | Sesión | Quitar una habilidad |
| GET | `/profile/:id` | Responsable | Ver el perfil de un alumno |
| GET | `/skills` | Sesión | Listar habilidades |
| POST | `/skills` | Sesión | Crear una habilidad |
| GET | `/laboratorios` | Público | Listar laboratorios |
| GET | `/laboratorios/:id` | Público | Ver un laboratorio |
| PATCH | `/laboratorios/me` | Responsable | Editar el laboratorio propio |
| GET | `/responsable-laboratorio/me` | Sesión | Datos del responsable |
| GET | `/projects` | Alumno | Listar proyectos abiertos |
| GET | `/projects/recommended` | Alumno | Proyectos recomendados |
| GET | `/projects/:id` | Alumno | Detalle de un proyecto |
| GET | `/projects/my` | Responsable | Proyectos del laboratorio |
| POST | `/projects` | Responsable | Crear un proyecto |
| PUT | `/projects/:id` | Responsable | Editar un proyecto |
| PATCH | `/projects/:id/status` | Responsable | Cerrar o reabrir |
| DELETE | `/projects/:id` | Responsable | Eliminar un proyecto |
| POST | `/projects/:id/apply` | Alumno | Postularse |
| DELETE | `/projects/:id/apply` | Alumno | Retirar la postulación |
| GET | `/projects/:id/applications` | Responsable | Ver postulantes |
| PATCH | `/applications/:id/status` | Responsable | Evaluar una postulación |
| GET | `/applications/my` | Alumno | Historial propio |
| GET | `/applications/:id` | Alumno | Detalle de una postulación |
| GET | `/notifications` | Sesión | Listar notificaciones |
| PATCH | `/notifications/:id/read` | Sesión | Marcar como leída |
| PATCH | `/notifications/read-all` | Sesión | Marcar todas como leídas |

#* Anexo B. Variables de entorno

{tabla: Variables de entorno del backend y del frontend | 42,58}
| Variable | Descripción |
| `NODE_ENV` | Entorno de ejecución |
| `PORT` | Puerto de la API (3000) |
| `DB_HOST`, `DB_PORT` | Servidor de base de datos |
| `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME` | Credenciales y nombre de la base |
| `JWT_SECRET` | Clave de firma de los tokens |
| `JWT_EXPIRATION` | Duración del access token (15 min) |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | Duración del refresh token (7 días) |
| `CORS_ORIGINS` | Orígenes autorizados |
| `RESEND_API_KEY`, `RESEND_FROM` | Envío de correo (opcional) |
| `SEED_PASSWORD` | Contraseña inicial de la carga de datos |
| `HTTP_PORT` | Puerto publicado en producción (80) |
| `VITE_API_URL` | Dirección de la API para el frontend |

#* Anexo C. Instalación y despliegue

**Desarrollo local.** Requiere Node.js 22, Git y Docker. Se copia `backend/.env.example` a `backend/.env`, se completan las variables y se ejecuta:

```
npm install
npm run docker:up
npm run dev:back
npm run dev:front
```

La interfaz queda en `http://localhost:5173` y la API en `http://localhost:3000/api`.

**Producción.** En el servidor:

```
git clone https://github.com/jf-arce/proyectos-lab-frlp.git
cd proyectos-lab-frlp
cp backend/.env.production.example backend/.env.production
docker compose -f docker-compose.prod.yml up --build -d
docker compose -f docker-compose.prod.yml exec backend npm run seed:prod
```

Antes de levantar los contenedores se completan en `backend/.env.production` la contraseña de la base, la clave de firma, la dirección pública y la contraseña inicial.

**Actualización y respaldo.**

```
git pull
docker compose -f docker-compose.prod.yml up --build -d

docker compose -f docker-compose.prod.yml exec -T db \
  sh -c 'pg_dump -U "$DB_USERNAME" "$DB_NAME"' > respaldo.sql
```

#* Anexo D. Glosario

{tabla: Glosario de términos | 22,78}
| Término | Definición |
| ADR | Registro de una decisión de arquitectura y sus motivos. |
| API REST | Interfaz de programación que expone recursos mediante HTTP. |
| Contenedor | Proceso aislado con sus dependencias, definido por una imagen. |
| Guarda | Componente de NestJS que autoriza o rechaza una petición. |
| JWT | Token firmado que transporta datos de identidad verificables. |
| Migración | Cambio versionado del esquema de la base de datos. |
| ORM | Herramienta que relaciona objetos del programa con tablas. |
| SPA | Aplicación web que se actualiza en el navegador sin recargar páginas. |
