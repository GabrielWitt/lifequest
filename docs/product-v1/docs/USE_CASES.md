# Casos de uso — LifeQuest
Formato de catálogo: actor, precondición, flujo principal, excepción y criterio verificable. U=usuario autenticado; S=sistema; IA=asistente; G=miembro de grupo; P=proveedor externo. Los casos V1/V2 se especifican para arquitectura futura, no se implementan en MVP. Los casos de seguridad no presuponen acceso a una cuenta ajena.

| ID / fase | Caso / actor y precondición | Flujo principal | Alternativas y criterio de aceptación |
|---|---|---|---|
| UC01 MVP | Registro / visitante | Elige correo, contraseña y consentimiento; verifica correo; entra a onboarding. | Correo existente → login; fallo de red reintento; una cuenta por identidad, sin datos ajenos. |
| UC02 MVP | Login Google / visitante | Autoriza proveedor; backend valida identidad; carga perfil o onboarding. | Cancelar no crea sesión; si hay cuenta con mismo correo, vincular tras reautenticación, no fusionar automáticamente. |
| UC03 MVP | Login correo y recuperación / visitante | Autentica; si olvidó clave solicita correo de recuperación. | Mensaje no revela existencia de cuenta; enlace vencido permite pedir otro; sesión inválida vuelve a login. |
| UC04 MVP | Onboarding / U nuevo | Idioma, zona, horas activas, descansos, espiritualidad, metas, cuestionario, tema. | Guardar avance; omitir opcionales; al terminar L1 XP0 HP100 y bases 1–10; no repetir al recargar. |
| UC05 MVP | Crear avatar / U | Selecciona capas 2D, previsualiza y guarda. | Solo recursos permitidos; tema alterno muestra equivalente o fallback; sin alterar XP. |
| UC06 MVP | Cambiar tema / U | Selecciona Fantasy o Modern; aplica configuración y conserva datos. | Fallo al cargar usa tema seguro; volver recupera configuración; mismos IDs y totales. |
| UC07 MVP | Crear misión / U | Formulario corto; define nombre, fecha, categoría, dificultad y XP, detalles opcionales; guarda. | Validación de horas/fecha y XP; sin hora va a flexible; doble submit una creación. |
| UC08 MVP | Completar datos con IA / U | Escribe título; IA propone descripción, pasos, duración, dificultad y XP; edita y acepta. | Rechazar no escribe; API falla → manual; XP fuera de catálogo se rechaza. |
| UC09 MVP | Crear misión recurrente / U | Elige frecuencia, fecha inicial, zona y hora/rango; vista previa; guarda. | Fecha inválida no guarda; ocurrencias únicas por serie/fecha; completar hoy no completa mañana. |
| UC10 MVP | Editar serie / U | Escoge esta ocurrencia o esta y futuras; cambia hora o contenido. | Historial completo no se sobrescribe; vista previa y confirmación; no se generan duplicados. |
| UC11 MVP | Completar misión / U | Marca ocurrencia; servidor valida propietario/estado y aplica XP, atributo, HP si corresponde y aportes. | Doble clic/dos dispositivos → una recompensa; offline queda provisional; fecha futura recurrente se rechaza. |
| UC12 MVP | Deshacer finalización / U | Solicita reabrir; sistema registra reversión exacta y recalcula hitos. | Si vencida requiere corrección explícita; repetir solicitud no resta doble; recalcular nivel si procede. |
| UC13 MVP | Posponer/omitir/cancelar / U | Escoge nuevo día/hora o motivo opcional; confirma impacto. | Hábitos no se mueven a otro día como duplicado, se omiten o cambia serie; omitidas no penalizan; histórico preservado. |
| UC14 MVP | Cerrar día / S | En zona de agenda marca recurrentes pendientes missed, calcula penalizaciones y asegura ocurrencias siguientes. | Reejecución idempotente, caída se reconcilia al volver; pausa omite; no acumular hábitos ni pérdida repetida. |
| UC15 MVP | Crear épica / U | Define meta, fecha opcional, capítulos y hitos con objetivo, unidad y peso; activa. | Sin hitos muestra 0/no iniciado; pesos inválidos se rechazan; puede guardar borrador. |
| UC16 MVP | Vincular misión a épica / U | Selecciona épica y hito compatible; guarda estrategia de aporte. | Ya pertenece a otra → confirmar traslado, no doble enlace; no contar aporte histórico sin confirmación. |
| UC17 MVP | Actualizar hito / U o S | Registra valor manual o aporte desde misión; recalcula porcentaje. | Aporte duplicado o incompatible se rechaza; undo revierte; porcentaje entre 0–100. |
| UC18 MVP | Cerrar/pausar/archivar épica / U | Revisa hitos; completa o pausa/archiva; decide tareas futuras. | Hitos requeridos incompletos no permiten cierre normal; bono único, reapertura auditada; no borrar historia. |
| UC19 MVP | Consultar Today / U | Carga agenda, siguiente tarea, tiempo activo, cumplimiento, XP y épicas; filtra. | Sin tareas muestra estado vacío; sin horario N/A; 320 px y desktop sin scroll horizontal. |
| UC20 MVP | Calendario interno / U | Alterna día/semana/mes; selecciona fecha y agrega/reprograma tarea. | Conflictos muestran aviso; teclado/táctil permiten mover sin depender de drag. |
| UC21 MVP | Planificar mañana / U | Abre mañana, revisa tareas recurrentes y puntuales, añade plan manual o IA. | No otorga XP por planificar; completar anticipadamente solo puntual; cambios visibles en Today del día correcto. |
| UC22 MVP | Configurar descanso / U | Selecciona patrón semanal o rango vacaciones/enfermedad; decide tareas voluntarias. | Pausa no causa penalidad; cancelar pausa no altera histórico; recuperación HP una vez/día. |
| UC23 MVP | Ver personaje / U | Consulta L, XP, HP, atributos, rango, historial; cambia avatar. | XP calculada, no editable; HP0 no bloquea uso; datos sincronizados. |
| UC24 MVP | Solicitar plan a IA / U con consentimiento | Escribe objetivo de hoy/mañana, energía; IA consulta disponibilidad autorizada y propone plan. | Sin permisos usa entrada manual; sin hueco ofrece reducir; propuestas no son tareas hasta aprobar. |
| UC25 MVP | Aprobar plan / U | Revisa lista, selecciona acciones, ajusta hora/XP, confirma; servidor valida y aplica. | Revisión obsoleta → conflicto y nueva aprobación; reintento no duplica; errores reportan acciones no aplicadas. |
| UC26 MVP | Replanificar atraso / U o S | Detecta tarea atrasada; sugiere nuevos bloques; usuario acepta/rechaza. | Rechazar mantiene plan; no mover compromisos fijos sin autorización; sin IA reprogramación manual. |
| UC27 MVP | Memoria y contexto IA / U | Autoriza categorías, revisa preferencias guardadas y edita/elimina. | Sin autorización no se incluyen; borrar impide uso futuro de dato; mensajes de amigos nunca se incluyen por defecto. |
| UC28 MVP | Configurar recordatorios / U | Elige hora, anticipación, briefing, cierre y quiet hours; concede permiso push. | Permiso denegado → centro interno; cambio de horario reprograma; mismo recordatorio no se envía dos veces desde servidor. |
| UC29 MVP | Conectar Google Calendar / U | Autoriza scopes mínimos; selecciona calendarios de lectura y dedicado de escritura; primera sync. | Rechazo no impide app; tokens privados; eventos externos no son misiones ni XP. |
| UC30 MVP | Sync bidireccional / S y U | Exporta misión con hora; al cambiar evento mapeado importa horario; conserva IDs. | Cambios simultáneos → conflicto y resolución; revocación → reconexión; no borrar tarea por borrar evento. |
| UC31 MVP | Desconectar calendario / U | Confirma desconexión y si desea borrar eventos exportados. | Sin permiso de borrado quedan intactos; detener sync y borrar tokens; agenda interna permanece. |
| UC32 MVP | Instalar PWA y usar offline / U | Instala desde navegador compatible; consulta caché y completa tareas en cola. | Primera visita offline no garantizada; estado pendiente visible; conflicto se resuelve al conectar; sin XP duplicada. |
| UC33 MVP | Exportar/eliminar datos / U | Exporta formato JSON; para borrar reautentica y confirma. | Revoca sesiones y tokens, purga caché local; error de proceso se registra y reintenta; no expone datos de terceros. |
| UC34 V1 | Recibir sorpresa / U | Configura frecuencia y presupuesto; recibe sugerencia; acepta, pospone, cambia o descarta. | No aceptar no crea tarea ni penalidad; acepta una vez; no exceder restricciones conocidas. |
| UC35 V1 | Aprender habilidad / U | Abre rama, consulta pasos y misiones prácticas, completa evidencia. | Cuestionario es opcional; sin evidencia no desbloquea; otra rama independiente. |
| UC36 V1 | Focus/Boss / U | Elige tarea, divide en fases, inicia/pausa sesión; vuelve al cerrar app. | Temporizador por timestamps, sin duplicar sesiones; XP de misión solo al completarla, no por dejar reloj correr. |
| UC37 V1 | Consultar estadísticas / U | Selecciona rango; revisa cumplimiento, XP, atributos, habilidades y tendencias. | Datos sin historial → vacío; distingue planned/completed/missed y fecha de obtención XP; no diagnóstico. |
| UC38 V1 | Recompensa temática / U | Cumple logro, obtiene objeto; cambia tema y vuelve. | Entrega idempotente; inventario por tema; no altera estadísticas universales. |
| UC39 V2 | Invitar amigo / U opt-in | Genera código o envía invitación a alias; receptor acepta. | Código vencido, duplicado, rechazo, bloqueo → sin amistad; no expone correo/agenda. |
| UC40 V2 | Configurar/consultar progreso social / U y amigo | El dueño elige campos y audiencia; amigo abre perfil compartido. | Campo privado jamás viaja al cliente; revocar corta lectura; bloquear invalida acceso; no títulos de tareas. |
| UC41 V2 | Crear grupo/pareja / U | Nombre, invitaciones, roles; invitados aceptan; owner puede transferir. | Rechazo no añade miembro; solo miembros leen; salida elimina acceso futuro. |
| UC42 V2 | Crear misión cooperativa / G autorizado | Define meta, ALL/SUM/ASSIGNED, participantes y aportes; activa. | Cambios de miembros no alteran meta sin revisión; participante acepta; no comparte agenda automáticamente. |
| UC43 V2 | Aportar y cerrar misión grupal / G | Participante registra su aporte; sistema recalcula; al cumplir objetivo cierra y premia elegibles. | Nadie completa por otro; duplicado idempotente; salida/reapertura auditadas; no penalidad colectiva. |
| UC44 V2 | Mensaje corto / amigo o G | Escribe ≤280 caracteres, envía y recibe; silencia si desea. | Sin amistad/membresía, bloqueo, límite o reporte → denegar según regla; no adjuntos; texto escapado. |
| UC45 V2 | Bloquear/reportar / U | Selecciona usuario o mensaje, bloquea/reportar; sistema revoca permisos relevantes. | No avisar al bloqueado con motivo privado; moderador solo acceso necesario; reporte no es sentencia automática. |
| UC46 V2 | Desbloquear/comprar tema / U | Logro o pago verificado; entitlement se activa; restaurar compras. | Fallo/pago pendiente no concede; webhook repetido no duplica; reembolso según política. |
| UC47 V2 | Gestionar plan / U | Consulta límites, contrata o cancela; servidor confirma estado. | Cuota IA agotada → manual funcional; cancelación no borra tareas; precios/proveedor por validar. |
| UC48 MVP | Cambiar idioma/zona / U | Ajustes, vista previa de cambios futuros; confirma. | Histórico conserva zona; idioma no traduce textos personales automáticamente; recurrencia futura sin duplicados. |

## Escenarios críticos en Given/When/Then
### UC11 — concurrencia y recompensa
Given una ocurrencia normal pendiente de 25 XP y dos dispositivos de la misma cuenta; When ambos envían completar a la vez con claves distintas; Then una transacción gana, la otra devuelve estado completado, XP general y atributo aumentan 25 una sola vez. Given se deshace, Then se registra reversión −25 y nueva finalización válida vuelve a otorgar 25, nunca 50 netos. Given cliente sin red, When marca completa, Then la UI informa pendiente y al reconciliar usa el mismo operationId.

### UC14 — cierre diario
Given 3 tareas penalizables incumplidas y una sorpresa rechazada, modo HP; When el día termina y job se ejecuta dos veces; Then HP baja 15 total, no 30, y la sorpresa no existe como obligación. Given día de vacaciones, Then hábitos omitidos no bajan HP y el día siguiente se genera según recurrencia. Given la aplicación no se abre en tres días, Then reconciliación de servidor procesa días faltantes de forma acotada e idempotente.

### UC17 — avance de épica
Given hito A ahorrar 1000 con peso 60, actual 500; hito B entregar documento con peso 40, actual 1/1; Then progreso =70%. When se registran 200 adicionales en A, Then 82%. When se deshace el aporte, Then 70%. Completar tarea no vinculada no modifica el hito.

### UC25 — aprobación IA
Given plan P con dos tareas y una reprogramación, When el usuario aprueba solo una tarea, Then solo esa acción persiste. Given se cambió el evento de calendario desde la propuesta, Then servidor detecta revisión obsoleta y no aplica plan hasta nueva aprobación. Si Gemini no responde, las tareas existentes no se pierden.

### UC30 — conflicto con calendario
Given una misión sincronizada con versión base; When LifeQuest y Google cambian su horario independientemente; Then se crea conflicto con ambas versiones y no se sobreescribe silenciosamente. When usuario selecciona versión Google, Then actualizar ocurrencia y mapping sin crear evento adicional. Revocación de OAuth detiene trabajos de sync.

### UC40 — privacidad por campo
Given A y B son amigos, A comparte nivel pero no tareas ni Adulting; When B pide resumen, Then recibe solo nivel y alias permitido. When B modifica la URL para leer documento privado, Then 403 o rules denied. When A revoca nivel o bloquea B, Then el siguiente acceso se deniega; una suscripción abierta se invalida o termina. No prometer borrar capturas previas.

### UC43 — aportes cooperativos
Given grupo con A/B y meta SUM 60 min; When A aporta 20 y B 40, Then objetivo 100%, cada quien obtiene XP solo por aporte elegible; reintento de B no suma otros 40. When C entra después de activar, Then no se convierte automáticamente en participante. Si A abandona, se conserva historia sin acceso futuro al grupo.
