# UI/UX — vistas y navegación responsive
Mobile-first. Misma lógica y rutas, layouts adaptativos. Mobile 320–767: bottom nav (Hoy, Misiones, Habilidades si habilitado, IA, Perfil), FAB añadir, detalle full-screen o sheet. Tablet 768–1023: rail/menú compacto y dos columnas si caben. Desktop ≥1024: sidebar, zona central y panel opcional de personaje/épicas; 1440+ ancho máximo legible. Si Skills no disponible MVP, usar Calendario en nav. Social V2 accesible desde navegación secundaria y no reemplaza Today. Idioma actual y theme persistidos.

## Inventario de vistas (ruta orientativa; diálogo = misma ruta con panel/estado)
| ID | Vista / ruta | Módulo | Fase | Mobile / desktop |
|---|---|---|---|---|
| V01 | Splash / | M01 | MVP | Inicio breve / idem |
| V02 | Welcome /welcome | M03 | MVP | CTA vertical / centrado |
| V03 | Login /login | M03 | MVP | Form / card |
| V04 | Register /register | M03 | MVP | Form / card |
| V05 | Recovery /recover | M03 | MVP | Form / card |
| V06 | Onboarding /onboarding | M04 | MVP | pasos / wizard |
| V07 | Character creation /onboarding/avatar | M05 | MVP | capas / preview lateral |
| V08 | Universe selection /onboarding/theme | M02 | MVP | cards / grid |
| V09 | Today /today | M09 | MVP | progreso + siguiente + lista / dashboard 3 zonas |
| V10 | Daily timeline /calendar/day | M09 | MVP | lista temporal / timeline |
| V11 | Weekly /calendar/week | M09 | MVP | días seleccionables / 7 columnas |
| V12 | Monthly /calendar/month | M09 | MVP | puntos y día expandido / grilla |
| V13 | Tomorrow /tomorrow | M09 | MVP | lista + IA / panel |
| V14 | Daily review /review/:date | M09 | MVP | resumen / panel métricas |
| V15 | Quest Log /quests | M06 | MVP | lista/filtros / tabla+detalle |
| V16 | Add Quest /quests/new | M06 | MVP | sheet/full / modal |
| V17 | Quest detail /quests/:id | M06 | MVP | detalle / split panel |
| V18 | Edit Quest /quests/:id/edit | M06 | MVP | form / panel |
| V19 | Epics /epics | M07 | MVP | cards / grid |
| V20 | Create Epic /epics/new | M07 | MVP | wizard / form+preview |
| V21 | Epic detail /epics/:id | M07 | MVP | hitos accordion / panel progreso |
| V22 | Quest templates /templates | M16 | V1 | cards / grid |
| V23 | Surprise /surprises | M14 | V1 | card / panel |
| V24 | Profile /profile | M05 | MVP | avatar+stats / panel |
| V25 | Attributes /profile/attributes | M10 | MVP | barras / gráfico+tabla |
| V26 | Skill Tree /skills | M16 | V1 | ramas verticales / árbol navegable |
| V27 | Skill detail /skills/:id | M16 | V1 | checklist / lección y práctica |
| V28 | Achievements /achievements | M10 | V1 | colección / grid |
| V29 | Inventory /inventory | M02 | V1 | grid / panel |
| V30 | My World /world | M02 | V1+ | vista ligera / canvas adaptable |
| V31 | Companion /companion | M11 | MVP | chat / chat+contexto |
| V32 | AI plan preview /companion/plans/:id | M11 | MVP | checklist / diff antes-después |
| V33 | Focus /focus/:id | M15 | V1 | timer / timer+task |
| V34 | Boss battle /focus/:id/boss | M15 | V1 | fases / fases+indicador |
| V35 | Focus results /focus/results/:id | M15 | V1 | resumen / card |
| V36 | Statistics /stats | M17 | V1 | charts stacked / grid |
| V37 | History /history | M17 | MVP básica | lista / tabla |
| V38 | Notifications /notifications | M12 | MVP | inbox / drawer+página |
| V39 | Settings /settings | M01 | MVP | secciones / sidebar |
| V40 | Theme Manager /settings/themes | M02 | MVP | preview / grid |
| V41 | Calendars /settings/calendars | M13 | MVP | cards / conexión+sync |
| V42 | Notification settings /settings/notifications | M12 | MVP | toggles / form |
| V43 | Privacy & Data /settings/privacy | M03 | MVP | permisos/exportar / secciones |
| V44 | Subscription /subscription | M19 | V2 | planes / comparación |
| V45 | Friends /social/friends | M18 | V2 | lista / lista+perfil |
| V46 | Invite /social/invites | M18 | V2 | código/solicitudes / panel |
| V47 | Friend profile /social/friends/:id | M18 | V2 | resumen autorizado / card |
| V48 | Groups /social/groups | M18 | V2 | lista / grid |
| V49 | Create group /social/groups/new | M18 | V2 | form / modal |
| V50 | Group detail /social/groups/:id | M18 | V2 | tabs / miembros+quests |
| V51 | Group quest /social/groups/:id/quests/:qid | M18 | V2 | meta+aportes / panel |
| V52 | Create group quest /social/groups/:id/quests/new | M18 | V2 | wizard / form |
| V53 | Messages /social/messages | M18 | V2 | conversaciones / split |
| V54 | Conversation /social/messages/:id | M18 | V2 | chat / split |
| V55 | Social privacy /settings/social | M18 | V2 | toggles/selección / tabla permisos |
| V56 | Block/report /social/safety | M18 | V2 | confirmación / diálogo |
| V57 | Rest mode /settings/rest | M08 | MVP | fechas / calendario+form |
| V58 | Calendar conflict /settings/calendars/conflicts | M13 | MVP | versiones / comparativo |
| V59 | AI memory /settings/ai | M11 | MVP | permisos+memoria / secciones |
| V60 | Theme store /themes/store | M19 | V2 | cards / catálogo |
| V61 | Email verification /verify-email | M03 | MVP | instrucciones / card |

Vistas V01–V61 son inventario funcional; no necesariamente páginas independientes. Diálogos mantienen foco, cerrar con Esc, confirmar acción destructiva. Rutas protegidas, deep links con retorno tras login. No mostrar rutas de fase posterior hasta activación.

## Today: wireframe textual
Mobile: fecha + bell → avatar compacto (L/XP/HP) → 2 progresos separados → próxima misión con CTA → bloques horarios y flexibles → épicas activas compactas → acceso IA → nav inferior. Desktop: sidebar | centro (fecha, progreso, agenda, filtros) | derecha (personaje, épicas, IA); orden DOM debe seguir lectura útil. Cuando hay muchos pendientes, priorizar siguiente acción y permitir ocultar gamificación. XP y HP con etiqueta numérica, no solo color.

## Formularios y estados
Add Quest corto (nombre, categoría, fecha, dificultad); mostrar detalles avanzados (horario, duración, recurrencia, épica, pasos, recordatorio, penalizable). IA rellena preview sin guardar. Botones táctiles ideal ≥44px; inputs con labels, error asociado, no depender de hover. Save feedback, loading skeleton, empty, error/retry, offline badge, optimistic pending y conflicto. No placeholders que parezcan datos reales. Teclado, lectores, reduced motion, contraste, zoom 200%; safe-area mobile y teclado virtual no tapa CTA. Calendario y drag tienen alternativa botones. Temas usan tokens semánticos, validación de contraste en ambos modos. Traducción de interfaz, no automática de tareas personales. Avatar 2D original, fallback accesible.
