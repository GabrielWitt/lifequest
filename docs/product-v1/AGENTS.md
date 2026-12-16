# AGENTS.md — reglas para AI Studio / Codex
- Leer docs/PRD.md, BUSINESS_RULES.md, DATA_MODEL.md, UI_UX.md y ROADMAP.md antes de tocar código. IDs FR/BR/UC/M/V/S son trazabilidad.
- Implementar solo alcance solicitado del sprint. No reescribir módulos terminados, no añadir dependencias sin razón, preservar contratos y rutas.
- Mobile-first, ES/EN, tokens semánticos, Fantasy/Modern. No assets de franquicias protegidas. Separar tema de dominio.
- No secretos en frontend/repo, no confianza en XP ni UID del cliente, transacciones idempotentes y autorización servidor. Firestore deny-by-default y pruebas con usuarios distintos.
- Si una integración no está configurada, declarar bloqueo y usar adapter mock exclusivamente para dev/tests con etiqueta explícita; no inventar credenciales ni afirmar despliegue.
- Antes de finalizar: ejecutar scripts disponibles de lint, typecheck, test, build; anotar comandos/resultados reales y pruebas pendientes. No ocultar fallos. Actualizar docs si cambia contrato; registrar decisiones no aprobadas como propuestas.
- Si se trabaja en repositorio existente: inspeccionar estructura y lockfile, no borrar cambios del usuario, no reset destructivo. Commit sugerido por sprint, no hacer push sin autorización.
