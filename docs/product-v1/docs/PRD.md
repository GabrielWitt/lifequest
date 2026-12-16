# PRD — LifeQuest v1.0
## 1. Visión
Una agenda RPG que convierte hábitos, responsabilidades, aprendizaje y metas reales en misiones. El jugador desarrolla su personaje al desarrollar habilidades reales; puede elegir su universo, planificar con IA y, después del MVP, compartir aventuras. Lema: One life. Infinite adventures. Nombre LifeQuest y MoWi Apps provisionales, sin verificación marcaria.

## 2. Usuarios y objetivos
[D] Uso personal inicial, especialmente personas con dificultades de organización y concentración. Español e inglés; web responsive y PWA instalable; cuenta Google o correo. No es tratamiento médico ni mide el valor personal. Futuro freemium y social.
- Persona ocupada: saber qué hacer ahora, cuánto queda y qué es prioritario.
- Persona que se distrae: tareas pequeñas, instrucciones concretas, descansos, replanificación y pocas notificaciones.
- Aprendiz adulto: avanzar por habilidades prácticas sin tener que diseñar su propio currículo.
- Amigo/pareja (V2): colaborar y compartir progreso elegido, no agenda privada.

## 3. Alcance por entrega
| Entrega | Incluye | Fuera de alcance |
|---|---|---|
| MVP personal | Autenticación, onboarding, personaje 2D básico, dos temas, misiones únicas/recurrentes, épicas por hitos, Today, calendario, XP/HP, IA con aprobación, notificaciones, Google Calendar bidireccional, pausas, ES/EN, PWA | Social, pagos, mundos construibles, apps nativas |
| V1 ampliación | Surprise Quests, Adulting Mode, Focus/Boss, estadísticas avanzadas, nuevos temas y recompensas temáticas | Chat grupal avanzado, compras reales |
| V2 social/comercial | Amigos, invitaciones, grupos y pareja, misiones cooperativas, mensajes cortos, visibilidad por dato, reportar/bloquear, temas por logros y compras, freemium | Mercado abierto de contenidos, red social pública, app nativa hasta nueva decisión |

## 4. Requisitos funcionales
| ID | Requisito | Prioridad |
|---|---|---|
| FR01 | Registro por correo/contraseña, Google, verificar correo, recuperar, cerrar sesión, eliminar cuenta. | MVP |
| FR02 | Onboarding editable: idioma, zona IANA, horas activas, descansos, energía, preferencias, espiritualidad cristiana/general/off, cuestionario de atributos. | MVP |
| FR03 | Personaje 2D por capas (base, cabello, rostro, ropa, accesorios), nivel inicial 1, siete atributos, XP, HP y rangos. | MVP |
| FR04 | Crear misión con nombre, descripción, pasos, categoría, prioridad, dificultad, XP confirmado, duración, hora/rango/flexible, recordatorio, fecha, recurrencia, épica opcional. | MVP |
| FR05 | Completar, deshacer, editar, archivar, omitir o posponer según tipo y estado; no duplicar XP. | MVP |
| FR06 | Épicas con hitos medibles, objetivos, fecha límite opcional y misiones relacionadas; progreso no depende solo de marcar tareas. | MVP |
| FR07 | Agenda hoy/mañana, semana/mes, horario y lista flexible, progreso temporal y de tareas independientes, vista de siguiente misión. | MVP |
| FR08 | Recurrencia diaria/semanal/mensual/personalizada, ocurrencias individuales, expiración al final del día, pausas por descanso/vacaciones/enfermedad. | MVP |
| FR09 | IA para completar datos, dividir tareas, generar agenda de hoy/mañana y campañas; sugerir reprogramación por retrasos/energía; aprobación explícita. | MVP |
| FR10 | IA con contexto y memoria autorizados; revisar/borrar preferencias, controlar uso de calendario y presupuesto. | MVP |
| FR11 | Centro de notificaciones, recordatorios, briefing y cierre diario configurables, horas silenciosas y push cuando esté disponible. | MVP |
| FR12 | Google Calendar con importación y exportación bidireccional, OAuth separado, mapeo de eventos y conflictos; desconectar sin borrar por defecto. | MVP |
| FR13 | Fantasy Quest y Modern Life seleccionables, progreso universal intacto y recompensas temáticas separadas. | MVP |
| FR14 | PWA HTTPS, instalación, caché de interfaz y agenda reciente, acciones offline en cola, estado de sincronización. | MVP |
| FR15 | Surprise Quests por frecuencia, tiempo, presupuesto y preferencias; aceptar/reemplazar/posponer/descartar sin penalización. | V1 |
| FR16 | Adulting: ramas independientes, misiones prácticas y cuestionarios opcionales; desbloqueo por evidencia práctica. | V1 |
| FR17 | Focus con temporizador recuperable, pasos pequeños y Boss Battle para tareas difíciles. | V1 |
| FR18 | Historial, estadísticas diarias/semanales/mensuales, atributos y progreso de habilidades; exportación de datos personales básica en MVP. | V1/MVP |
| FR19 | Amigos por invitación, aceptación/rechazo, retirar, bloquear y reportar. | V2 |
| FR20 | Grupos/pareja, roles, misiones grupales, aportes individuales y objetivos compartidos, salida del grupo. | V2 |
| FR21 | Mensajes cortos entre amigos autorizados o miembros de un mismo grupo, silenciar, bloquear, denunciar. | V2 |
| FR22 | Visibilidad granular de nivel, tareas completadas hoy (solo cantidad), Adulting, avatar/alias; privado por defecto. | V2 |
| FR23 | Temas adicionales por logros o compras, inventario y mundo temático independientes; sin pagar para recuperar HP. | V1/V2 |
| FR24 | Planes freemium, límites de IA, pagos verificados en servidor, restauración de compras. | V2 |
| FR25 | Ajustes de accesibilidad, privacidad, seguridad, exportación y borrado. | MVP/V2 |

## 5. Experiencia principal
Registrarse → onboarding breve → elegir tema → ver Today → crear misión manual o con IA → aceptar plan → realizar misión → recibir XP y actualizar progreso → revisar día → preparar mañana. En V1, aprender habilidades y recibir aventuras; en V2, colaborar con amigos.

## 6. Requisitos no funcionales y métricas
- NFR01: mobile-first 320–430 px, tablet 768 px, escritorio 1024–1440+; no desbordamiento horizontal involuntario; navegación por teclado, contraste WCAG 2.2 AA como objetivo, reduced motion y texto ampliado.
- NFR02: ninguna clave IA/OAuth ni token de terceros en cliente; autorización por propietario/membresía; validación de servidor; pruebas de aislamiento entre usuarios.
- NFR03: transacciones de recompensas idempotentes; eventos y estados históricos auditables; errores recuperables y estados de sincronización visibles.
- NFR04: interfaz ES/EN con fechas, números y monedas locales; zona IANA y cambio horario.
- NFR05: objetivos de rendimiento a medir: LCP ≤ 2.5 s e INP ≤ 200 ms p75 cuando haya datos suficientes; carga diferida de temas; pantallas principales sin dependencia de IA.
- NFR06: uso personal sin pagos iniciales; presupuestos y límites de API, sin prometer gratuidad de infraestructura; logs sin contenido sensible y backups con restauración probada.
- Indicadores de validación personal: uso durante 14 días, al menos 10 días con agenda utilizada (objetivo, no condición de salud), tareas completadas, facilidad de añadir misión (<30 s objetivo), errores de duplicación cero en pruebas, satisfacción y carga de notificaciones.

## 7. Trazabilidad de decisiones del usuario
| # | Decisión | Implementación |
|---|---|---|
|1|Uso personal inicial|Entrega MVP, sin cobros|
|2|Organización/concentración|Today, Focus, IA y UX|
|3|ES/EN|NFR04|
|4|Web + PWA|FR14|
|5|Google y correo|FR01|
|6|Nivel 1, atributos por cuestionario|FR02–03, BR01|
|7|Pérdida XP o HP|BR06: HP por defecto, XP opcional configurable [P]|
|8|Avatar 2D|FR03|
|9|Tareas y desafíos|BR04, FR16|
|10|Diaria vencida desaparece y se crea siguiente|BR09, historial preservado|
|11|IA sugiere dificultad/XP y usuario confirma|BR05, BR18|
|12|Máximo una épica por misión|BR12|
|13|Anticipación salvo hábitos fechados|BR10|
|14|Épica por hitos medibles|BR13|
|15|Fecha límite opcional|BR14|
|16|Exacta, rango, sin hora|BR15|
|17|Tiempo y cumplimiento separados|BR16|
|18|Cantidad de tareas|BR16|
|19|Calendario bidireccional autorizado|BR20|
|20|Descanso, vacaciones, enfermedad|BR11|
|21|IA plan con aprobación|BR18|
|22|Sugerencias por retraso|BR18|
|23|Contexto autorizado, presupuesto|BR19|
|24|Memoria autorizada|BR19|
|25|Ajustes por energía/disponibilidad|BR18|
|26|Frecuencia sorpresa configurable|BR22|
|27|Reemplazar/posponer/descartar sin castigo|BR22|
|28|Ramas independientes|BR23|
|29|Práctica y cuestionarios opcionales|BR23|
|30|Espiritualidad configurable|BR03|
|31|Fantasy + Modern al lanzamiento|FR13|
|32|Progreso universal + temático|BR24|
|33|Logros y compras|BR25|
|34|Freemium|FR24|
|35|Pareja después de MVP|FR20|
|Extra|Amigos, grupos, mensajes y progreso elegido|FR19–22, BR26–29|

## 8. Decisiones de diseño pendientes de validación
[P] Equilibrio XP/HP (valores iniciales configurables), límites de mensajes, plazo de sincronización, pesos de hitos, tipos de recurrencia, política de conservación y proveedor de pagos. Primera integración: Google Calendar, no Apple directo. Temas nuevos y monetización aplazados. No se han verificado nombres, costes ni habilitado servicios. Consultar BUSINESS_RULES y ROADMAP para decisiones concretas de trabajo.
