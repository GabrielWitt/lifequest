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
