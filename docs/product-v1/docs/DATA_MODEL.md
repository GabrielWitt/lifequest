# Modelo de datos y contratos
Firestore documental, TypeScript, IDs opacos. Diseño lógico de línea base, no esquema desplegado. `uid` proviene de Firebase Auth verificado. Rutas bajo users/{uid} salvo las compartidas; timestamps de servidor UTC (Firestore Timestamp), fecha local YYYY-MM-DD, timezone IANA. Todos los documentos mutables tienen schemaVersion, createdAt, updatedAt, revision cuando sea necesario. Enums estables en inglés; traducciones en UI. No arrays sin límite.

## Colecciones privadas MVP
| Ruta | Campos principales / invariantes |
|---|---|
| users/{uid} | alias, locale es/en, timezone, onboardingStep, onboardingCompleted, accountStatus, activeThemeId, spiritualityMode, avatarConfig, createdAt; correo no se proyecta socialmente |
| users/{uid}/settings/main | activeIntervals por día, quietHours, restWeekdays, penaltyMode hp/xp/off, notificationPrefs, aiConsent, memoryEnabled, dailyEnergy opt-in, surpriseFrequency, accessibility, currency; cambios efectivos y revisiones |
| users/{uid}/character/main | totalXP, levelDerived, hp 0–100, attributeBase map, attributeXP map, lastReconciledDay; solo servidor escribe totales |
| users/{uid}/quests/{questId} | title, description, steps acotados, categoryId, kind, difficulty, xp, required, penalizable, priority, durationMin, schedulingMode, localTimeStart/End, timezone, recurrenceId?, epicId?, milestoneId?, skillId?, status active/archived, defaultReminder, revision |
| users/{uid}/recurrences/{seriesId} | questId, frequency daily/weekly/monthly/custom, interval, weekdays, monthDay, startLocalDate, endLocalDate?, timezone, exceptions/overrides en subcolección, revision, status |
| users/{uid}/occurrences/{occId} | questId, seriesId?, localDate?, timezone, startAt?, endAt?, scheduleMode, state, title/category/XP/difficulty snapshots, required, penalizable, epicId?, milestoneId?, skillId?, completedAt?, missedAt?, revision, originalDate, overdue flag; recurring ID hash(seriesId + localDate) para una ocurrencia/día [P] |
| users/{uid}/epics/{epicId} | title, description, category, status, deadlineLocalDate?, bonusXP, bonusRuleVersion, progressCache, closedAt?, revision |
| users/{uid}/epics/{epicId}/milestones/{milestoneId} | chapterLabel?, title, unit, target >0, actual, weight >0, required, sourceMode manual/occurrence, contributionPerCompletion?, order, revision |
| users/{uid}/epics/{epicId}/milestones/{milestoneId}/contributions/{contributionId} | sourceOccurrenceId? or manual operationId, delta, reversedBy?, actorUid, timestamp; no doble fuente |
| users/{uid}/dayPlans/{localDate} | timezoneSnapshot, activeIntervalsSnapshot, eligibleCount, completedCount, missedCount, xpEarned, xpLost, hpDelta, energy?, closeState, ruleVersion, revisedAt; resumen derivado reconstruible |
| users/{uid}/pauses/{pauseId} | start/end localDate inclusive, timezone, mode rest/vacation/sick, reason? privado, allowVoluntary, state |
| users/{uid}/ledger/{entryId} | eventType award/reversal/penalty/recovery/epic_bonus, sourceId, cycle, dayKey, xpDelta, attributeId?, attributeDelta, hpDelta efectivo, policyVersion, operationId, reversesId?, occurredAt; immutable |
| users/{uid}/operations/{operationId} | action, payloadHash, result, status, timestamps; misma clave distinta carga → conflicto; retención suficiente para replay |
| users/{uid}/aiThreads/{threadId} | title, createdAt, memoryConsentSnapshot; mensajes paginados en messages/{id} role/content/time, política de borrado |
| users/{uid}/aiMemory/{memoryId} | kind preference/goal, value, consentScope, provenance, approvedAt, updatedAt, revocable |
| users/{uid}/aiPlans/{planId} | dateRange, actions acotadas, baseRevisions, contextConsentVersion, status proposed/approved/applied/rejected/stale/failed, selectedActionIds, operationId, expiresAt |
| users/{uid}/calendarConnections/{connectionId} | provider google, status, selectedReadCalendarIds, writeCalendarId, syncState, lastSyncAt, credentialRef (sin token visible), errorCode |
| users/{uid}/calendarEvents/{eventKey} | connectionId, externalCalendarId/eventId, startAt/endAt, allDay, localDate, busy, privateTitle? autorizado, etag, deletedAt? |
| users/{uid}/calendarMappings/{occId} | connectionId, calendarId, eventId, lastSyncedEtag, lastSyncedOccurrenceRevision, baseSchedule, syncStatus, conflictId? |
| users/{uid}/calendarConflicts/{id} | mappingId, localSchedule, remoteSchedule, baseVersion, state, resolution? |
| users/{uid}/notifications/{notificationId} | kind, occurrenceId?, dueAt, status, readAt?, safePayload, dedupeKey |
| users/{uid}/devices/{deviceId} | provider, token/subscription reference, enabled, lastSeen; no tokens de otros usuarios |
| serverCredentials/{opaqueId} | OAuth refresh/access tokens cifrados o referencia de almacenamiento seguro, uid, provider, expiry; acceso solo backend, nunca reglas de lectura cliente |
| serverJobs/{jobId} | kind, uid, dueAt, state, attempt, leaseUntil, dedupeKey; backend exclusivo |

## Colecciones V1/V2
| Ruta | Campos principales |
|---|---|
| skillCatalog/{skillId} | branchId, prerequisites[], version, localizableTitle/description, practicalRequirements, optionalQuizId |
| users/{uid}/skills/{skillId} | state, completedRequirementIds, unlockedAt, catalogVersion; evidencia en subcolección evidence/{occId} |
| users/{uid}/focusSessions/{sessionId} | occurrenceId, plannedDuration, startAt, pausedAt?, accumulatedMs, state, endedAt? |
| users/{uid}/surprises/{offerId} | proposedQuest, costEstimate, expiresAt, status, acceptedOccurrenceId? |
| users/{uid}/achievements/{achievementId} | unlockedAt, ruleVersion, sourceId |
| themeCatalog/{themeId} | version, entitlementType, assetManifest, localizedMetadata, status |
| users/{uid}/themeStates/{themeId} | selectedCosmetics, worldStateVersion, inventoryRef; items/{itemId} quantity, earnedAt, sourceId |
| users/{uid}/entitlements/{id} | type, themeId?, source achievement/purchase/free, status, verifiedAt, transactionRef |
| users/{uid}/socialSettings/main | enabled, visibility map {level, dailyCompleted, adulting, avatar}: private/friends/selected; allowGroupMessages; selected audience stored in grants/{id} |
| friendInvites/{id} | senderUid, receiverUid? or codeHash, expiresAt, status, redeemedAt?; server validates |
| friendships/{pairKey} | members sorted pair, state, acceptedAt; deterministic ID |
| users/{uid}/blocks/{otherUid} | createdAt; server checks both directions |
| groups/{groupId} | title, ownerUid, state, visibility private, type group/couple |
| groups/{groupId}/members/{uid} | role owner/admin/member, state invited/active/left, joinedAt, permissions |
| groups/{groupId}/quests/{groupQuestId} | title, goalMode ALL/SUM/ASSIGNED, target, unit, deadline?, status, progressCache, rewardPolicy, revision |
| groups/{groupId}/quests/{groupQuestId}/participants/{uid} | commitmentStatus, assignedTask?, eligibility, joinedAt; snapshot at activation |
| groups/{groupId}/quests/{groupQuestId}/contributions/{id} | uid, delta, operationId, state, occurredAt, linkedPrivateOccurrenceId? server-only mapping; no titles from private tasks |
| conversations/{conversationId} | type direct/group, pairKey? groupId?, state; membership checked on every access |
| conversations/{conversationId}/messages/{id} | senderUid, textPlain ≤280, createdAt, deletedAt?, moderationState |
| reports/{id} | reporterUid, targetType/id, category, evidenceRef, status; restricted moderation access |
| publicAliasIndex/{normalizedAlias} | uid, discoverable flag; server query limited, no raw email |
| serverSocialProjections/{uid} | level, dailyCount, adultingAggregate, avatar/alias; backend-only; filtered on request according to current friendship/grant/block; no private raw fields |
| serverBilling/{transactionId} | provider, uid, productId, status, eventIds; backend only |

## Relación y estados
```mermaid
erDiagram
  USER ||--|| CHARACTER : owns
  USER ||--o{ QUEST : creates
  QUEST ||--o{ OCCURRENCE : schedules
  QUEST ||--o| RECURRENCE : repeats
  EPIC ||--o{ MILESTONE : defines
  EPIC o|--o{ QUEST : groups
  MILESTONE ||--o{ CONTRIBUTION : measures
  OCCURRENCE ||--o{ LEDGER_ENTRY : causes
  USER ||--o{ THEME_STATE : owns
  USER ||--o{ MEMBERSHIP : joins
  GROUP ||--o{ MEMBERSHIP : contains
  GROUP ||--o{ GROUP_QUEST : has
  GROUP_QUEST ||--o{ GROUP_CONTRIBUTION : tracks
```

## Contratos orientativos TypeScript
```ts
type LocalDate = string; // validar YYYY-MM-DD real
type Category = 'spiritual'|'vitality'|'wisdom'|'survival'|'resources'|'fellowship'|'mastery';
type Schedule = {mode:'flexible'; date:LocalDate|null; timezone:string} |
 {mode:'exact'; date:LocalDate; timezone:string; startAt:string; durationMin?:number} |
 {mode:'range'; date:LocalDate; timezone:string; startAt:string; endAt:string; durationMin?:number};
type OccurrenceState = 'scheduled'|'in_progress'|'completed'|'missed'|'skipped'|'cancelled';
type Difficulty = 'trivial'|'easy'|'normal'|'hard'|'extraordinary';
interface CompleteCommand { occurrenceId:string; operationId:string; expectedRevision:number; }
interface PlanAction { id:string; kind:'create'|'reschedule'|'createEpic'; payload:unknown; expectedRevision?:number; }
interface ApprovePlan { planId:string; actionIds:string[]; operationId:string; }
```
Todos los payloads se validan con esquemas (p. ej. Zod) en servidor; no confiar en tipos TS en runtime. Date strings deben convertirse con una biblioteca timezone-aware. Reglas de transition: scheduled ↔ in_progress; ambos → completed/skipped/cancelled/missed (missed para recurrentes); completed → scheduled por undo autorizado; no editar XP histórico. Una tarea puntual vencida conserva scheduled/in_progress + overdue.

## Seguridad y concurrencia
- Lecturas privadas: Firebase rules owner-only; escrituras de perfil/preferences whitelist y validación. MVP usa API autenticada para mutaciones de dominio que afectan ledger, hitos, cierres y sync; Admin SDK solo en backend con comprobación UID y membresía, no confía en rules al usar Admin.
- Operaciones de completar/deshacer, cierre diario, aportes, aprobación de plan, cambio de visibilidad y compra son comandos transaccionales o jobs idempotentes. Usar `operationId` y claves de efecto deterministas; evitar side effects externos dentro de callback de transacción (puede reejecutarse). Enviar mediante outbox/jobs tras commit.
- Aprobar plan acotado (p. ej. máximo 20 acciones [P]) en transacción si cabe; si excede límites, rechazar y dividir en propuestas antes de aplicar. No prometer atomicidad entre Firestore y Google; registrar estado de sync independiente.
- Cola offline en IndexedDB con `operationId`, uid, expectedRevision y estado; caché de lecturas solo dispositivo confiable, borrar al salir/cambiar cuenta. El cierre del día no confía en reloj de cliente: intentos offline recibidos tarde requieren revisión/corrección con reversión auditada; no permitir falsificar fecha de hábitos.
- Social: deny-by-default; no lectura directa de proyecciones por cliente, endpoint filtra campos actuales. Mensajes y grupos validan amistad/membresía y bloqueos; sin listeners que filtren datos prohibidos solo en cliente. Revalidar/revocar suscripciones.
- Índices iniciales: occurrences(localDate,state), occurrences(questId,localDate), occurrences(epicId,localDate), ledger(dayKey,occurredAt), notifications(status,dueAt), serverJobs(state,dueAt), friendInvites(receiverUid,status), messages(createdAt). Ajustar según consultas reales y paginación. No realizar escaneo global de usuarios desde cliente.
- Migraciones versionadas, fixtures y emulador de Firebase; reglas de seguridad probadas con dos UID. Backups y borrado de subcolecciones explícito (borrar documento padre no las borra automáticamente).
