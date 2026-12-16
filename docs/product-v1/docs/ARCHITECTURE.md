# Arquitectura técnica — LifeQuest
## Stack de referencia [P]
React + TypeScript, Vite (si compatible con scaffold AI Studio), React Router, Tailwind o CSS tokens, i18next, Zod, biblioteca fechas IANA (Luxon o equivalente); Firebase Auth + Firestore; Node.js/Express backend en runtime AI Studio/Cloud Run; Cloud Scheduler + jobs durables para notificaciones, cierres y sync; Gemini API server-only; Google Calendar API; FCM/Web Push adaptador; service worker + manifest PWA. Vitest, Testing Library, Playwright y Firebase Emulator. GitHub como fuente de verdad; no fijar versiones hasta inspeccionar scaffold y lockfile. No introducir Angular/Ionic a la vez; Capacitor se evalúa después de PWA. Proveedor de pagos no elegido.

Google AI Studio Build documenta frontend React, runtime Node y secretos de Gemini en servidor. Puede configurar Firebase, pero revisar permisos, registro email/password, reglas, índices y deployment; no confiar en provisioning automático. Usar proyectos dev/test/prod separados antes de publicación. No incluir secretos en repo. Revisar facturación y cuotas antes de activar servicios programados.

## Capas y carpetas propuestas
```text
src/
  app/          # router, bootstrap, providers, guards
  layouts/      # shell mobile/tablet/desktop
  components/   # Button, Dialog, Progress, EmptyState, QuestCard
  features/     # auth, onboarding, character, quests, epics, recurrence,
                # agenda, gamification, companion, notifications, calendar,
                # surprise, focus, skills, analytics, social, billing
  domain/       # pure rules, entities, ports, use cases
  themes/       # tokens, assets, terminology, manifest registry
  integrations/ # client adapters, Firebase read, API, offline queue
  locales/      # es/en
  pwa/          # manifest/service worker registration, install UX
server/
  auth/          # verify ID token, ownership checks
  commands/      # transactions & ledger
  integrations/  # Gemini, Google Calendar, Push, billing later
  jobs/          # daily close, recurrence, notifications, sync, outbox
shared/          # validated schemas, enums, contracts
firebase/        # rules, indexes, emulator config
public/          # original assets, icons, manifest
 tests/          # unit/integration/e2e/security fixtures
```
Dependencies: UI → application/use cases → domain/ports; infrastructure implements ports. Domain never imports React, Gemini, CSS or theme registry. Server independently enforces rules. Reuse pure calculation functions when practical without trusting client calculations. Feature flags for V1/V2; no fake production data or inaccessible dead routes in MVP. Keep theme engine independent of locale.

## Deployment / flow
```mermaid
flowchart LR
  B[Responsive React PWA] --> A[Firebase Auth]
  B -->|ID token| N[Node API]
  B -->|rules checked private reads| F[Firestore]
  N -->|validated commands| F
  N --> G[Gemini API]
  N --> C[Google Calendar OAuth API]
  J[Scheduler and job workers] --> N
  N --> P[FCM or Web Push]
  P --> B
```
Use server endpoints for commands (e.g. POST /api/occurrences/:id/complete, /undo; POST /api/ai/plans, /:id/approve; /api/calendar/connect/callback/sync/conflicts; /api/social/profiles/:id later). API errors typed: UNAUTHENTICATED, FORBIDDEN, VALIDATION, CONFLICT, RATE_LIMIT, OFFLINE/PENDING, INTEGRATION_UNAVAILABLE. Do not leak external raw errors. HTTPS, strict origin policy, rate limit, CSP, OAuth state/PKCE where applicable, secret store, refresh token encryption and least privilege. ID token verification on every protected request. Protect CSRF if using cookies; do not log credentials. Public webhook verifies channel/resource/token and deduplicates; no trust in unsolicited requests. Jobs use lease, retry/backoff and dead-letter state; reconcile daily on login and server jobs.

## Integration decisions and acceptance
- PWA: HTTPS, manifest icons 192/512 + maskable, service worker version/caching and update prompt, offline fallback, IndexedDB pending commands, no cache of private API responses on shared devices by default. Install instructions for iOS manually when necessary. On iOS/iPadOS Web Push requires Home Screen installation and permission interaction (supported since 16.4); test on real devices. Feature-detect push transport, use in-app fallback if unsupported. No guaranteed notification delivery time.
- Calendar: separate OAuth consent, minimum scopes for chosen read/write flows; Google primary adapter only. Incremental syncToken, paginated initial sync, invalid token 410 → full sync; watch channels expire and need renewal; scheduled reconciliation fallback, ETag/base revision conflict UI. No importing every event as an obligation. No Apple/iCloud sync until provider feasibility review.
- IA: server builds authorized context, uses validated structured output, proposed actions only, no direct external writes; quotas, timeout, redacted logs, clear data consent. Use fake adapter in tests and if key unavailable show disabled AI with manual fallback, never pretend generated sample is real.
- Storage offline: Firestore web persistence is optional and browser dependent; enable only trusted devices, test logout/account switch. Server transactions and calendar/AI require connection; queue allowed commands and reconcile. Never rely on localStorage for tokens or authoritative XP.
- Social: private defaults, scoped projections, block/report, rate limits and deletion before beta; permission tests two users and group outsider. No public discovery until reviewed.

## Verificación técnica (fuentes consultadas 2026-12-07)
- Google AI Studio Build: https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- Firebase PWA: https://firebase.google.com/docs/web/pwa
- Firestore offline: https://firebase.google.com/docs/firestore/manage-data/enable-offline
- WebKit Web Push: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- Calendar incremental sync: https://developers.google.com/workspace/calendar/api/guides/sync
- Calendar push channels: https://developers.google.com/workspace/calendar/api/guides/push
- Calendar OAuth scopes: https://developers.google.com/workspace/calendar/api/auth

No se han probado los servicios, costes, compatibilidad exacta de browsers ni credenciales. S00 verifica scaffold y S08 verifica PWA/integraciones con dispositivos reales antes de declarar el MVP listo.
