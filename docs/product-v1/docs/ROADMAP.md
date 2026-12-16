# Roadmap de módulos, vistas y sprints
Orden de implementación recomendado; sprints son paquetes verificables, no estimación de duración. Usar IDs de UI_UX y USE_CASES. No empezar siguiente sprint si los criterios del anterior fallan. Módulos no son microservicios separados: monolito modular inicial.

## Módulos
| ID | Módulo | Dependencias | Sprint principal | Vistas |
|---|---|---|---|---|
| M01 | Foundation / responsive / PWA | — | S00, S08 | V01,V39 |
| M02 | Theme Engine | M01 | S00,S01,S12 | V08,V29,V30,V40 |
| M03 | Auth / Privacy | M01 | S01,S08 | V02–05,V43,V61 |
| M04 | Onboarding | M03,M02 | S01 | V06 |
| M05 | Character/avatar | M04 | S01,S05 | V07,V24 |
| M06 | Quest Engine | M03 | S02 | V15–18 |
| M07 | Epic Engine | M06 | S03 | V19–21 |
| M08 | Recurrence/rest | M06 | S04 | V57, forms V16/18 |
| M09 | Agenda/Calendar UI | M06,M07,M08 | S04 | V09–14 |
| M10 | Gamification ledger | M05,M06,M07,M08 | S02,S05 | V25,V28 |
| M11 | AI Companion | M06,M07,M09 | S06 | V31,V32,V59 |
| M12 | Notifications | M08,M09 | S07A | V38,V42 |
| M13 | External Calendar | M03,M09 | S07B | V41,V58 |
| M14 | Surprise Quests | M06,M11 | S09 | V23 |
| M15 | Focus Mode | M06,M09 | S09 | V33–35 |
| M16 | Adulting Skills | M06,M10 | S10 | V22,V26,V27 |
| M17 | Analytics/history | M09,M10 | S05,S11 | V36,V37 |
| M18 | Social/group/message/privacy | M03,M06,M10,M16 | S13A–C | V45–56 |
| M19 | Entitlements/billing | M02,M03,M10 | S14 | V44,V60 |

## Sprint plan (secuencial, con pruebas y commits)
| Sprint | Entrega, vistas y casos de uso | Criterios de aceptación / puerta |
|---|---|---|
| S00 Foundation | App Shell, rutas base, ES/EN, tokens Fantasy/Modern, responsive, domain contracts iniciales. V01,V39,V40 preview. | build/lint/typecheck/test; 320/390/768/1024/1440 sin overflow; cambio tema/idioma conserva estado; no servicios simulados como reales; Git commit. |
| S01 Identity | Auth Google+correo y recuperación/verificación, onboarding, perfil/2D avatar básico, preferencias y tema. V02–08,V24,V43,V61. UC01–06,48 parcial. | dos cuentas aisladas, login cancelado y verificación, onboarding resumible, nivel1/HP100, bases cuestionario, logout limpia caché. |
| S02 Quest core | CRUD y estado de misiones puntuales, esquemas, primera versión ledger transaccional, operaciones idempotentes. V15–18. UC07,11–13 (puntuales). | doble completar en dos dispositivos una recompensa, undo neto exacto, fecha y dificultad validadas; no dejar créditos simulados para arreglar luego. |
| S03 Epic | Campañas, hitos manuales/por aporte, vínculo único y fecha opcional, bono único. V19–21. UC15–18. | ejemplo 70%/82%/70%; máximo una épica; reversión y archivo conservan historia. |
| S04 Time & agenda | Recurrencias, pausas, job cierre, Today/mañana/calendarios, progreso y revisión. V09–14,V57. UC09–10,14,19–22,48. | no duplicar series, zona/DST, missed histórico, descanso, dos porcentajes, backlog/anticipación; job de cierre básico aplica ledger según reglas. |
| S05 RPG | Balance XP/HP, rangos, atributos, historial básico, perfil integrado. V24,V25,V37. UC11–14,23. | cap penalidad, HP0 utilizable, recuperación/undo, cierre repetido, fórmula nivel y atributos, ajuste sin retroactividad. |
| S06 AI | Server Gemini, consent/memory, propuestas estructuradas y approval, contexto autorizado, retrasos/energía, manual fallback. V31,V32,V59, V16 IA. UC08,24–27. | sin clave cliente; sin escritura antes de aprobar; selección parcial, revisión obsoleta, API caída, cuotas, no inyectar datos sociales. |
| S07A Push | Centro, preferencias, jobs programados, quiet hours y dedupe, push opt-in. V38,V42. UC28. | permiso negado mantiene centro; job corre sin browser abierto; test entrega real en dispositivos compatibles y fallback. |
| S07B Calendar | OAuth separado, sync bidireccional, import/export y conflictos. V41,V58. UC29–31. | evento mapeado único, cambios en ambos lados, 410, revocación, desconexión conserva datos, scopes mínimos. |
| S08 MVP release | PWA instalable, offline queue y caché, privacy export/delete, QA, backup, presupuesto de API, despliegue privado. UC32–33 y regresión MVP. | instalar en Android/iOS compatibles, uso offline tras primera carga, relogin sin datos ajenos, test cross-browser, accesibilidad, reglas, 14 días de uso piloto objetivo antes de ampliar. |
| S09 Surprise & Focus | Config frecuencia, presupuesto, oferta sin castigo; temporizador persistente y Boss fases. V23,V33–35. UC34,36. | rechazar sin HP/XP; timer por tiempo real, no duplicar; flujo manual sin IA. |
| S10 Adulting | Catálogo ramas y prácticas, evidencia, quiz opcional. V22,V26,V27. UC35. | ramas independientes, evidencias únicas, avance medible; 3 ramas iniciales hogar/alimentación/finanzas [P]. |
| S11 Analytics | Historial avanzado, gráficas, métricas y exportación. V36,V37. UC37. | coherencia con ledger y días locales, accesibilidad, vacío, rangos y paginación. |
| S12 Multiverse | Stellar/Wonder/Cozy primero, catálogo, recompensas temáticas, inventario, My World básico por fases. V28–30,V40. UC38. | cambiar de tema no modifica datos; premio único por tema; fallback, carga diferida y revisión de originalidad. |
| S13A Friends/privacy | Invitaciones, amistades, perfil autorizado, bloqueo, visibilidad. V45–47,V55,V56. UC39–40,45. | tres usuarios, outsider y revocación; campo privado no sale del backend; no exposición de correo. |
| S13B Groups | Grupos/pareja, roles, misiones cooperativas, aportes y premios. V48–52. UC41–43. | ALL/SUM/ASSIGNED, salida y cambio de owner, aporte único, sin XP colectivo duplicado ni agenda privada. |
| S13C Messages/safety | Mensajes cortos, silenciar, reportar, límites, moderación. V53–56. UC44–45. | no amigo/membresía/bloqueo deniega; límites; política de reportes y borrado; beta social solo tras pruebas. |
| S14 Commercial | Freemium, tienda de temas y pago, cuotas, entitlement. V44,V60. UC46–47. | sandbox de pagos, webhook firmado idempotente, restauración, reembolso, free usable; revisión de marca, privacidad, costes y obligaciones antes de producción. |

## Matriz mínima de QA y salida de cada sprint
- Unit: nivel XP, cap HP, recurrencia/DST, hitos, estados y permiso por campo; fixtures con zonas America/Guayaquil y America/New_York.
- Integración: emulador Firestore, transacciones concurrentes, dos UID, rollback/retry, sin escritura de XP cliente; adaptadores IA/Calendar mock y pruebas reales separadas.
- E2E: Playwright 320/390/768/1024/1440, Chromium/Firefox/WebKit; Safari/iOS y Chrome Android reales para instalación/push; teclado y zoom 200%, ES/EN y 2 temas.
- Casos de error: red caída, OAuth revocado, token inválido, job repetido, mensaje no autorizado, misma operationId con payload distinto, cambio de cuenta offline.
- Seguridad: revisión reglas/índices, rate limits, secretos no en bundle ni logs, permisos y validación servidor; social no sale sin block/report y pruebas de acceso.
- Definition of Done: implementación real o adaptador explícito, estados de carga/error/vacío, UI responsive, tests ejecutados y resultado anotado, docs actualizados, build reproducible, commit Git y sin regresiones. No declarar test real si solo fue simulado.

## Dependencias de lanzamiento
MVP: S00–S08 completos, incluida sincronización bidireccional. Si OAuth/FCM/hosting requieren configuración externa, marcar bloqueados y resolver antes de declarar MVP terminado; puede existir alfa local funcional mientras tanto. V1: S09–S12; V2: S13A–S14. No fechas ni esfuerzo garantizados. Priorizar un sprint por prompt; si es grande partir por caso de uso y conservar contratos. S00 incluye spike breve de AI Studio y costos, S07 valida proveedor, S08 prueba real.
