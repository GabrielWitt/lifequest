# Datos personales locales

Contratos iniciales en src/domain/models.ts y src/storage/contracts.ts. La especificación funcional completa se mantiene en product-v1/docs/DATA_MODEL.md. No se adoptan sus rutas Firestore.

| Entidad | Regla |
|---|---|
| UserPreferences | theme fantasy/modern, mode light/dark y language es/en. Valores iniciales fantasy/light/es |
| Character | Nivel, XP, HP y atributos base separados del progreso |
| Quest | Plantilla con dificultad, recurrencia y como máximo una épica |
| QuestOccurrence | Instancia con fecha civil, zona y estado. Conservar historial |
| EpicQuest | Objetivo con vencimiento opcional |
| Milestone | Medida de progreso, objetivo y unidad de una épica |
| ExperienceTransaction | Evento inmutable por operación, fuente y deltas de XP/HP |
| MemoryPreference | Consentimiento por alcance. Ausencia significa desactivado |

En la versión inicial S00 solo se escribía el JSON de preferencias validado con Zod. SQLite usa lifequest.db, tabla preferences, fila 1. IndexedDB usa lifequest v1, almacén preferences, clave current. Una lectura fallida conserva los originales hasta un cambio explícito. Una escritura fallida mantiene la selección en sesión y muestra advertencia. Varias pestañas no se sincronizan en vivo. Antes de persistir más entidades se requieren migraciones, índices de unicidad y pruebas de restauración. No hay cifrado adicional ni backup remoto.

## Diario local S01

El esquema ejecutable está en `src/domain/quest.ts`. El agregado Journal v1 reúne la zona, revisión, siguiente ID, fecha de cierre, definiciones, ocurrencias materializadas y eventos. Se valida con Zod al recuperar. El estado persistido tiene prioridad sobre Zustand.

| Registro | Campos principales e invariantes |
|---|---|
| Quest | id local monotónico qN, seriesId de familia cuando se divide, título, descripción, categoría, dificultad, prioridad, duración, required, xp derivado, epicId opcional, archived, createdAt y updatedAt |
| Programación de Quest | date opcional para puntuales, timeZone, timing, start/end, repeat, every, weekdays, until inclusivo y before exclusivo de la versión sustituida |
| QuestOccurrence | id estable de puntual o familia@fecha, questId de la versión, localDate, timeZone, snapshot, status, previous, completedAt y cycle |
| Evento para ExperienceLedgerConsumer | operationId por ocurrencia, ciclo y acción, occurrenceId, kind completed/reopened, occurredAt y potential. No modifica balances |

Las series pendientes futuras se proyectan bajo demanda. Las excepciones, puntuales y cierres se materializan por clave. Las capturas históricas conservan los atributos de la fecha original.

### Migraciones

- SQLite de S00 con user_version 0 pasa a 1 en transacción exclusiva. Se agrega quest_journal con una fila de id 1, revision y value JSON. La tabla preferences conserva la fila original.
- IndexedDB lifequest pasa de versión 1 a 2. onupgradeneeded crea los almacenes ausentes y conserva preferences/current. journal/current contiene revisión y JSON.
- El primer guardado exige clave ausente. Los posteriores comparan la revisión en la propia actualización SQL o transacción IndexedDB. Un conflicto o error impide publicar la edición en memoria. Recargar antes de reintentar. No se mezclan ediciones simultáneas ni se reinicia una base dañada.

## S01.1 · Journal v2

La migración es del JSON de agenda. SQLite conserva user_version 1 e IndexedDB conserva la versión 2. Al cargar un documento v1 se mantienen sus definiciones, ocurrencias, eventos de experiencia, zona, contador y cierres. Se agrega changes vacío y se valida antes de persistir v2 mediante la misma comparación atómica de revisión. Las omisiones antiguas conservan su estado sin inventar motivos. Las preferencias se almacenan aparte.

Cada elemento de changes contiene occurrenceId, occurredAt ISO, previous, kind, before y after. Cada horario contiene la fecha civil si existe, zona IANA, tipo de horario e inicio y fin HH:mm cuando correspondan.

| kind | Significado |
|---|---|
| rescheduled | Cambio de programación por edición individual o de serie |
| postponed | Cambio de hora o paso a flexible manteniendo fecha y estado pendiente |
| skipped | Omisión definitiva de la ocurrencia |
| justified | Motivo y comentario de la omisión, registrados en la misma escritura |
| cancelled | Cancelación explícita individual |

La clave de una ocurrencia recurrente conserva la fecha original. localDate identifica la fecha efectiva. Las consultas reservan ambas posiciones para impedir que se proyecte otra vez el origen o se duplique el destino. Una versión de Quest puede incluir excluded con fechas de origen retiradas cuando una división posterior sustituye una excepción trasladada. No se actualizan los saldos. Las decisiones son locales y no se envían a proveedores.

## S02 · Journal v2 con planning v1

La migración aditiva valida el documento anterior e inicializa planning con reglas y feedback vacíos, límites 60/80/90 y sin declaraciones ni propuesta. El repositorio escribe una vez con control de revisión al detectar v1 o v2 sin planning. Se conservan preferencias separadas, secuencias, eventos, registros e historial. Sin cambios de tablas SQLite ni de versión de IndexedDB.

| Campo | Contenido |
|---|---|
| Quest y snapshot | deadline opcional civil, estimated para la duración provisional y window para conservar un rango tras concretar la hora |
| planning.settings | rules semanales o fechadas con tipo, finalidad, minutos y días o fechas inclusivas. limits por energía |
| dailyEnergy | Solo declaraciones explícitas indexadas por fecha local |
| latest | ID, greedy-1, instante, revisión, zona, solicitud y motivo, energía efectiva, huecos, presupuesto, asignación, margen, conflictos, acciones y pendientes con causa |
| Acción | ID de propuesta más ID de ocurrencia, revisión esperada, día y horario originales, minutos sugeridos, duración, estimación, puntuación, factores y criterio de colocación |
| feedback | Tipo e instante, referencias y datos específicos de cada decisión. Comentario opcional de hasta 500 caracteres |

La generación explícita conserva metadatos de revisión y reemplaza la última propuesta. Los cambios en pantalla son locales hasta aceptar. La aprobación total o parcial se registra como evento en la misma transacción que applied. Rechazar registra rejected y descartes sin reprogramar. Otra escritura invalida la propuesta pendiente como stale. El vencimiento por reloj se detecta al revisar y aplicar sin una escritura en segundo plano.

## S02.1 · Planning v2

Journal conserva la versión 2. La carga convierte planning v1 en v2 y materializa context general en definiciones y snapshots sin contexto. No se deduce de la categoría. Los valores son general, workBlock, study y personal. Se conservan reglas, niveles declarados, propuestas y feedback. Una propuesta abierta de la revisión anterior queda stale. La escritura utiliza la misma comparación atómica de revisión.

checks usa claves de fecha local y almacena status answered o skipped, createdAt y updatedAt. dailyEnergy conserva el nivel declarado. Las declaraciones antiguas se respetan sin fabricar fechas de registro. Las reglas de descanso admiten comentario local opcional. pauseExcused identifica omisiones justificadas por descanso. request.allow conserva las autorizaciones de la propuesta.

## S02.2 · restVersion 1 dentro de planning v2

Los documentos sin restVersion se normalizan al cargar y se guardan mediante comparación de revisión. SQLite e IndexedDB conservan sus esquemas. Los días completos usan restDay y minutos civiles [0, 1440). El propósito distingue descanso, vacaciones y enfermedad. El período y su comentario se guardan una sola vez. Se rechazan solapamientos entre períodos fechados y repeticiones del mismo día semanal.

Los registros parciales antiguos de descanso, enfermedad o vacaciones conservan minutos, fechas y comentarios como breakTime con el tipo y propósito originales en legacy. Perfil muestra un aviso. El formulario y el contrato de intervalo rechazan los nuevos períodos parciales de enfermedad o vacaciones.

pauseExcused se deriva en la consulta de la fecha y se guarda para omisiones automáticas al cierre. restExcuse conserva fecha y tipo en pendientes al cierre. Al recuperar se reabren exclusivamente omisiones actuales o futuras con marca automática de descanso, definición activa y sin decisión manual de omisión o justificación. Se conserva el ID. Ante ausencia de evidencia se mantiene el estado anterior. Las propuestas anteriores permanecen en el diario, con invalidación de las abiertas al migrar o cambiar la disponibilidad.

### S02.2 · Recomendaciones

PlanProposal y el evento generated admiten recommendations opcional, una lista validada con Zod. Cada entrada contiene kind y solo reviewEffort incluye occurrenceId. Se persisten claves independientes del idioma en el mismo Journal y la misma escritura atómica. Las propuestas anteriores sin lista siguen siendo válidas, sin migración física ni reconstrucción del historial.

## S02.3 · Demo Adventure

Journal v2 sin cambio de esquema. SQLite usa quest_journal.id 1 personal y 2 demo. IndexedDB usa journal/current y journal/demo. Cada destino mantiene su revisión. Reiniciar sustituye el documento sintético mediante compareAndSet e incrementa la revisión incluso al reutilizar identificadores. Alex es un perfil de escenario de nivel 1. La selección de modo, los avisos y los ajustes de presentación de demo viven en memoria. Salir conserva el Journal sintético hasta el siguiente inicio de demo.
