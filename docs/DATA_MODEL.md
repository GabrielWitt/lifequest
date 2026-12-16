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

Solo se escribe el JSON de preferencias validado con Zod. SQLite usa lifequest.db, tabla preferences, fila 1. IndexedDB usa lifequest v1, almacén preferences, clave current. Una lectura fallida conserva los originales hasta un cambio explícito. Una escritura fallida mantiene la selección en sesión y muestra advertencia. Varias pestañas no se sincronizan en vivo. Antes de persistir más entidades se requieren migraciones, índices de unicidad y pruebas de restauración. No hay cifrado adicional ni backup remoto.
