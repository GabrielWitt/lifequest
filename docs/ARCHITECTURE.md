# Arquitectura local

Los requisitos de PRD, BUSINESS_RULES y USE_CASES de product-v1 se mantienen como backlog. Este diseño sustituye la arquitectura de AI Studio, web exclusiva, Firebase y dependencias remotas. El arranque personal no requiere sesión.

- src/app contiene Slot y rutas /, /quests, /calendar, /companion, /profile y /settings. Navigation adapta los enlaces de Expo Router a barra inferior, lateral compacta desde 700 px y lateral completa desde 1024. Page ofrece desplazamiento y limita la anchura.
- src/components reúne UI y arte vectorial. src/design define tokens y tamaños. src/themes combina paleta, tipografía y vocabulario de src/locales. i18next resuelve ES/EN. Zustand hidrata una vez y serializa las escrituras.
- src/domain contiene contratos puros. src/storage separa repositorios de adaptadores. Metro selecciona local.web.ts en navegador y local.ts en móvil. Preferencias y agenda usan almacenamiento real e independiente.
- src/ai separa validación y proveedores. No hay red ni inferencia neuronal. tests contiene pruebas independientes de pantallas.

## Motores y extensiones

| Módulo en src | Responsabilidad |
|---|---|
| engines/quests | Validar transiciones y relación con una sola épica |
| engines/recurrence | Generar ocurrencias idempotentes por zona y fecha, incluso con cambios de hora |
| engines/planner | Agenda, disponibilidad y vencimientos en S01. Pausas y energía pendientes |
| engines/gamification | Calcular recompensas y reversiones desde eventos únicos |
| ai/memory | Filtrar contexto según consentimiento granular y borrado |
| integrations | Adaptar calendarios y futura sincronización con autorización revocable |

## Flujo de S01

Las tres rutas de agenda usan QuestScreen en src/features/quests. El mismo formulario atiende creación, edición, excepciones y reprogramación. Detalles e historial son vistas dentro de la ruta. Las otras tres rutas de S00 se conservan.

1. La interfaz envía un comando tipado al almacén reactivo. El repositorio inyectado en src/storage/journal.ts obtiene el día en la zona del diario.
2. engines/quests aplica las reglas sobre una copia, valida la entrada y prepara los eventos. engines/recurrence resuelve fechas y proyecta intervalos. engines/planner calcula progreso, agenda, historial y disponibilidad.
3. El adaptador persiste el agregado y su revisión de forma atómica. Zustand publica el resultado tras confirmarse la escritura. La protección de revisión impide que una pestaña con datos viejos sobrescriba otra.
4. El futuro asistente puede recibir consultas de assistantQueries para pendientes, prioridades, duración, series, historial y bloques ocupados/libres. Usa el mismo planificador que las vistas. Los proveedores conservan sus contratos sin acceso al almacenamiento. Las propuestas futuras requerirán validación, aprobación humana y comandos de dominio.

El documento JSON permite confirmar estado y eventos con una escritura. El coste de carga y escritura crece con el historial. Antes de escalar a historiales grandes conviene medir y migrar a registros indexados. Gamificación, memoria e integraciones siguen reservadas. Ver [reglas](BUSINESS_RULES.md).

## S02 · Planificación diaria

- `domain/planning.ts` reúne los contratos Zod. `engines/planner/intervals.ts` y `context.ts` calculan el tiempo civil y la ocupación con el reloj inyectado. `priority.ts`, `scheduler.ts` y `review.ts` ordenan, asignan y comprueban la selección sin React ni acceso a disco.
- `features/planner` comparte editor de horarios, controles y vista previa entre agenda, calendario, asistente y ajustes. El reloj visual se refresca cada 30 segundos. La validación definitiva usa el reloj de la operación. Los campos de decisión permanecen en la vista hasta confirmar.
- `storage/journal.ts` despacha comandos hacia `engines/planner/service.ts`. Para aplicar o rechazar relee el documento, comprueba revisión y cierre diario y recupera la propuesta por ID. Solo acepta IDs, horas y ajustes de estimaciones autorizados. Valida todas las acciones juntas y pasa cada cambio al comando single del motor de misiones sobre copias en memoria.
- Una comparación y escritura de revisión guarda el conjunto, su historial y feedback. Una carrera entre pestañas, un error o un segundo envío no pueden duplicar cambios. El aviso de éxito sale tras la confirmación. Ante conflicto se recarga y regenera.
