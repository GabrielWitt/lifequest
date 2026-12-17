# Verificación de S00

## Validación manual del usuario · COMPLETED · APPROVED

| Grupo | Pruebas aprobadas |
|---|---:|
| Web y diseño adaptable | 5/5 |
| iPhone físico | 5/5 |
| Temas e internacionalización | 6/6 |
| Persistencia de preferencias en web y iPhone | 2/2 |
| **Total** | **18/18** |

El usuario aprobó el diseño provisional por separado. El refinamiento artístico se realizará después de completar las funcionalidades del MVP.

## Protocolo de regresión

Los pasos siguientes sirven para repetir controles y cubrir [pendientes técnicos](sprints/S00.md#pendientes-técnicos). Las cifras anteriores proceden del informe del usuario por grupo y no acreditan cada paso de este protocolo.

1. Con dependencias instaladas, ejecutar `npx expo install --check`, `npx expo-doctor`, `npx expo lint`, `npx tsc --noEmit`, `npm test` y `npx expo export --platform all`. Doctor consulta metadatos externos. La exportación genera JS y bytecode, sin firmar ni compilar aplicaciones nativas.
2. En web probar 320, 390, 768, 1024 y 1440 px. Visitar todas las rutas con puntero y teclado. Comprobar foco visible, etiquetas, ausencia de recortes, desplazamiento y acceso a Ajustes desde Perfil.
3. Cambiar rápidamente universo, claro/oscuro e idioma. Recargar en el mismo origen y verificar las tres selecciones. Repetir con almacenamiento bloqueado y comprobar advertencia. No usar perfiles con información personal.
4. En iOS y Android comprobar toque, áreas seguras, orientación, fuentes grandes, VoiceOver/TalkBack y persistencia SQLite tras cierre completo. Con build autónoma probar arranque en modo avión.
5. Comprobar que las vistas pendientes no ofrecen acciones ficticias y que la IA no escribe. Jest cubre aprobación, rechazo, respuesta inesperada, preferencias, idiomas y tamaños.

Registrar plataforma y resultado por separado. Mantener pendiente cualquier revisión humana o dispositivo no probado.

# Verificación de S01

**COMPLETED — APPROVED**. El usuario aprobó 21/21 pruebas manuales de S01, incluida la reprogramación.

## Regresión inicial de S01

- `npm test` ejecutó 38 pruebas de tres suites. Incluyen las seis iniciales y casos de validación, estados, duplicados, cambios de fecha y DST, meses cortos, excepciones, progreso, historial, disponibilidad, corrupción y conflictos de revisión.
- `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `npx --yes expo-doctor` y `npx expo export --platform all`. La exportación no produce APK ni IPA.
- Chrome con Playwright Core temporal y origen aislado. Para repetir con Chrome instalado, exportar a dist y ejecutar `NODE_PATH=/ruta/externa/node_modules node scripts/verify-agenda.cjs dist` con playwright-core disponible en esa ruta. El script intercepta las solicitudes, prepara preferencias sintéticas v1 y comprueba migración, formulario, edición puntual y de serie, progreso, mañana, recarga, archivado, idioma, tema y navegación a 320, 390, 768, 1024 y 1440 px.
- En una copia temporal para Expo Go se cambió el nombre de SQLite, se preparó una fila de preferencias antes de migrar y se ejecutó el repositorio desde un controlador de prueba. Se creó una diaria, se completó, se terminó Expo Go y se abrió la misma copia. Se comprobó estado completed, un evento y presencia de preferencias. No se añadió instrumentación a la aplicación entregada.

## Guía para repetir la regresión manual de S01

Usar datos sintéticos, repetir en web y móvil. Registrar plataforma y resultado de cada caso.

- Crear una puntual para hoy con hora exacta y duración.
- Crear una diaria con rango e inicio hoy.
- Editar la puntual y cambiar solo el título de la ocurrencia diaria de hoy. Verificar el título original mañana.
- Completar hoy y comprobar fecha y estado en Historial.
- Deshacer y comprobar restauración del estado.
- Consultar mañana y cambiar la serie desde esa fecha.
- Comprobar 0%, 50% y 100% con dos actividades elegibles.
- Verificar independencia de la diaria de mañana y bloqueo de finalización anticipada.
- Seleccionar días marcados en Calendario, reprogramar la puntual y revisar el progreso del día correspondiente.
- Cerrar y volver a abrir para comprobar persistencia.
- Cambiar idioma y comprobar que el contenido personal se conserva.
- Cambiar universo y apariencia conservando historial y agenda.
- Usar la aplicación sin servicios externos. Comprobar arranque en modo avión con build autónoma cuando esté disponible.

Comprobaciones adicionales recomendadas: filtrar, buscar, archivar con confirmación, recuperar un conflicto entre pestañas, comprobar teclado móvil y lectores de pantalla.

# S01.1 · COMPLETED — APPROVED

El usuario aprobó las 20/20 pruebas manuales de S01.1 sin observaciones adicionales. También aprobó la reprogramación de S01, contabilizada en ese sprint.

## Evidencia automática inicial de S01.1

- Las 38 pruebas iniciales pasaron antes de modificar el proyecto. El conjunto final pasó 59/59 en cuatro suites. Se mantuvo la comprobación original de exclusión de omitidas y se proporcionó un motivo en su dato de prueba. Se añadieron validaciones de formatos, conflictos, edición de series después de mover excepciones, cierre de día, eventos, migración y temporizadores.
- TypeScript y Expo lint sin errores. Expo Doctor 20/20 y expo install --check sin discrepancias. Expo export --platform all generó paquetes web, Android e iOS. No se compilaron binarios nativos independientes.
- Chrome y Playwright Core temporal con solicitudes externas bloqueadas. scripts/verify-agenda.cjs comprueba cancelación y confirmación de fecha y hora, validación, traslado semanal a mañana, rechazo de un destino ocupado, calendario, aplazamiento sin hora, omisión con comentario obligatorio, recuperación en IndexedDB, cancelación individual y avisos. El recorrido incluye las seis rutas, selectores y control de desbordamiento a 320, 390, 768, 1024 y 1440 px.
- Simulador iPhone 17 Pro con Expo Go, copia temporal y base SQLite sintética. El controlador ejecutó migración de v1 a v2, cambio de día, aplazamiento sin hora y omisión con Otro. Tras terminar y reabrir Expo Go recuperó una sola ocurrencia en destino, el horario previo, la justificación y cero eventos de XP. Las dos regresiones adicionales sobre divisiones posteriores de serie se verificaron con Jest. No se realizó un recorrido táctil completo ni se ejecutó Android.

## Guía para repetir la regresión manual de S01.1

- Reprogramar una puntual desde Detalles → Editar misión → Reprogramar. Verificar origen y destino en Hoy y Calendario tras cerrar y reabrir.
- Mover Solo esta ocurrencia de una semanal a un día libre. Comprobar que la semana siguiente sigue igual y que una fecha ocupada muestra conflicto.
- Probar meses, años, Hoy, cancelar selección y quitar una fecha opcional.
- Probar 12:00 AM, 12:00 PM y 1:30 PM, cancelar la hora y corregir un rango invertido.
- Intentar guardar sin título, fecha de hábito ni días seleccionados. Revisar errores individuales y conservación del resto de datos.
- Cancelar primero el diálogo y después confirmar la cancelación de una sola ocurrencia. Comprobar progreso e historial.
- Omitir con Otro, exigir comentario, comprobar la justificación al reabrir y verificar que no cambia XP.
- Aplazar sin hora y con nuevo horario. Completar después y comprobar el historial de cambios.
- Verificar mensajes ES/EN, OK, cierre automático a los tres segundos, reducción de movimiento, contraste y áreas seguras en ambos universos.

## Regresión conjunta de cierre

**S01 y S01.1 · COMPLETED — APPROVED**. Los recuentos de 21/21 y 20/20 corresponden a los informes del usuario. Las guías anteriores permiten repetir escenarios y no constituyen el desglose individual de esos informes.

| Control repetido | Resultado |
|---|---|
| npm test | 59/59 en cuatro suites |
| npx expo lint y npx tsc --noEmit | Ambos terminaron sin errores |
| npx expo export --platform all | Web, Android e iOS exportados en una carpeta temporal |
| Chrome con scripts/verify-agenda.cjs | Correcto en 320, 390, 768, 1024 y 1440 px. Incluyó reprogramación, conflictos, aplazamiento, omisión, cancelación, avisos, navegación y persistencia |
| npx expo install --check y npx --yes expo-doctor | Ambos devolvieron código 1. Doctor pasó 19/20. El control de versiones detectó cuatro diferencias |
| git diff --check y git diff --cached --check | Sin errores |

### Migraciones revisadas en el cierre

- **SQLite 0 → 1.** Se ejecutaron las sentencias del adaptador en memoria con datos sintéticos. Se conservaron las preferencias y la agenda al repetir la creación de tablas. Se rechazaron la inserción duplicada y la actualización con revisión antigua.
- **IndexedDB 1 → 2.** Chrome inició con preferencias sintéticas de S00, recuperó la agenda al recargar y conservó los datos al cambiar tema e idioma.
- **Journal 1 → 2.** Jest comprobó que el repositorio conserva la ocurrencia completada y los eventos, inicializa changes vacío y guarda la revisión 5 a partir de la 4. No se abrió ninguna base personal.

La ejecución nativa en simulador iOS corresponde a la verificación anterior. En este cierre no se repitieron pruebas nativas ni se generaron APK o IPA.

### Seguimiento técnico

| Paquete | Instalado | Recomendado por Expo al cierre |
|---|---|---|
| @expo/ui | 58.1.2 | ~58.2.0 |
| expo | 58.1.3 | ~58.1.4 |
| expo-router | 58.1.0 | ~58.1.1 |
| react-native-worklets | 0.13.0 | 0.13.3 |

Revisar las actualizaciones compatibles en una tarea independiente. Se mantienen los [pendientes de S00](sprints/S00.md#pendientes-técnicos), incluida la ejecución y persistencia en Android, accesibilidad, arranque autónomo en modo avión, soporte web sin conexión, distribución y avisos transitivos de npm. Quedan por verificar los controles táctiles en hardware por plataforma. El diseño sigue aprobado como provisional.

## S02

**IMPLEMENTED — AWAITING MANUAL VALIDATION**. [Lista para el usuario](sprints/S02.md#validación-manual-pendiente). S00 18/18, S01 21/21 y S01.1 20/20 conservan su aprobación.

| Comprobación | Resultado |
|---|---|
| npm test | 59/59 antes de implementar y 95/95 al finalizar, cinco suites. Las 36 pruebas nuevas incluyen 40 conjuntos de datos para verificar ocupación, presupuesto y ausencia de solapamientos |
| npx tsc --noEmit y npx expo lint | Correctos sin diagnósticos finales |
| npx expo export --platform all | Exportación web, iOS y Android correcta |
| npx expo install --check y npx --yes expo-doctor | Ambos salen con código 1. Doctor 19/20, mismas cuatro diferencias de versiones de la tabla anterior |
| Chrome con scripts/verify-agenda.cjs | Correcto con IndexedDB de prueba y peticiones externas bloqueadas. Jornada por fecha, edición de hora, aprobación parcial, recarga, rechazo, preferencias y regresión de las seis vistas. Sin desbordamiento de página en la vista previa a 320, 390, 768, 1024 y 1440 px |
| Expo Go, simulador iPhone 17 Pro | Copia instrumentada con SQLite separado y diario sintético v2 sin planning. Se guardaron horas, propuesta y aprobación mediante el almacén real. Tras terminar y reabrir el proceso se confirmó inicio a las 08:00, historial, feedback y estado applied |
| git diff --check | Correcto |

La primera apertura del simulador agotó el tiempo de espera. Se reintentó y corrigió la preparación temporal del diario. Se repitieron escritura y lectura con la versión final. El recorrido de Chrome fija explícitamente hora y minutos de la edición. La cobertura de Jest incluye conflicto entre revisiones, fallo de escritura, reenvío, migración, descanso, zona, salto horario, límites y estimaciones. El simulador verifica integración programática. Quedan pendientes la revisión táctil, dispositivos físicos para S02, ejecución en Android, accesibilidad completa y arranque autónomo sin red. Siguen vigentes los pendientes técnicos anteriores.

## S02.1

S02 conserva 12/20 aprobaciones manuales. Las ocho restantes tienen cobertura automatizada. Jest comprueba vacaciones y enfermedad, presupuestos bajo, normal y alto, falta de espacio sin mutar pendientes, horarios editados, colisiones, rechazo sin cambiar misiones y revisiones desactualizadas. No se consideran fallos ni aprobaciones manuales.

- Referencia de 95/95. Primer pase ampliado 123/123. Regresión de 126/126 en seis suites tras añadir presupuesto personalizado, invalidación por contexto y migración con propuesta. TypeScript y ESLint sin diagnósticos finales. Exportación web, Android e iOS correcta.
- Chrome con IndexedDB aislado comprobó omisión, declaración, recarga, creación, extensión y cancelación de enfermedad, tareas laborales, aprobación parcial, rechazo, migración de preferencias y las seis rutas a 320, 390, 768, 1024 y 1440 px.
- Simulador iPhone 17 Pro con SQLite separado y copia instrumentada. Tras reintentar el arranque se verificó la migración de planning v1, energía baja, pausa, planificación laboral y recuperación de las decisiones tras reiniciar Expo Go. Sin revisión táctil física.
- Expo Doctor 19/20 y expo install --check con las cuatro diferencias de S02. Persisten los pendientes técnicos anteriores.

## S02.2

**IMPLEMENTED — AWAITING MANUAL VALIDATION**. [Checklist de descanso y Perfil](sprints/S02.2.md).

- Jest pasó 141/141 en siete suites. Se conservaron las 126 de S02.1 y se añadieron 15. Se actualizó una expectativa de S02.1 porque la puntual de un día de descanso también queda fuera del denominador de obligaciones.
- TypeScript estricto, ESLint y exportaciones Expo para web, Android e iOS pasaron. Expo Doctor 19/20 y el control de compatibilidad siguen señalando las cuatro versiones documentadas en S02. Sin cambios de dependencias.
- Chrome e IndexedDB con datos sintéticos. Se comprobó el acceso desde Perfil y desde el planificador sin horario, ausencia de edición duplicada en Ajustes y de vacaciones o enfermedad en el formulario horario. Se verificaron vacaciones, creación en otro contexto, propuesta voluntaria, rechazo, finalización, recuento y listado en Misiones sin el aviso. Control de ancho a 320, 390, 768, 1024 y 1440 px.
- iPhone 17 Pro simulado en Expo Go con base SQLite sintética independiente. Una enfermedad parcial previa de 08:00 a 09:00 mantuvo su duración. Se creó un descanso completo con horario laboral y se aprobó voluntariamente una actividad de estudio a las 09:00. Tras reiniciar el proceso se verificaron la hora, la regla original, la exención, required, la energía, el historial y el estado aplicado. Integración programática, pendiente de revisión táctil.
- Se revisaron los ocho casos pendientes de S02 y la lista de S02.1 contra la regresión de intervalos, energía, conflictos, falta de espacio, edición, reanudación, aprobación parcial, rechazo, migración y obsolescencia. La evidencia técnica no sustituye la validación manual de idiomas, temas, contraste, accesibilidad, cambio real de fecha y dispositivos. S02 sigue con 12/20 aprobados. S02.1 y S02.2 esperan revisión humana.

### S02.2 · Addendum de energía

Jest pasó 152/152 en siete suites, incluidas 11 pruebas nuevas sobre afinidad, urgencia, obligatoriedad, límites personalizados, protecciones, edición, traducciones, persistencia, aprobación parcial y propuestas antiguas. Pasaron TypeScript, Expo lint y la exportación para Android, iOS y web. La regresión de Chrome con IndexedDB verificó el encabezado de consejos en la revisión, edición, aprobación parcial, rechazo, recarga y anchos de 320, 390, 768, 1024 y 1440 px. Falta validación manual del addendum y ejecución nativa de estos cambios.

### S02.2 · Orden de Hoy y verificación final

- Base 152/152 y final 164/164 en siete suites. Pasaron TypeScript, Expo lint y exportación web, Android e iOS. Expo Doctor 19/20 mantiene las diferencias de @expo/ui, expo, expo-router y react-native-worklets. No se cambiaron versiones.
- El test de rechazo relee el Journal sintético antes y después. Solo varían revisión, estado de propuesta y feedback de rechazo y descartes. Permanecen idénticas las definiciones, ocurrencias, horarios, prioridades, dificultades, XP, eventos de finalización, cambios, preferencias y disponibilidad.
- Chrome e IndexedDB pasaron filtros, acordeón, Deshacer, descanso, aprobación parcial, rechazo, recarga y anchos de 320, 390, 768, 1024 y 1440 px. Con LQ_CAPTURES apuntando a una carpeta temporal, scripts/verify-agenda.cjs comprueba 24 combinaciones de energía, idioma, universo y apariencia a 320 px. Se inspeccionaron ocho capturas representativas, una por combinación de idioma, universo y apariencia. Se aisló esta matriz para conservar el idioma de la regresión principal.
- Expo Go en iPhone 17 Pro simulado, con copia instrumentada y SQLite sintético. Tras un timeout inicial, escritura y reinicio pasaron. Se verificaron la regla parcial antigua, descanso completo, actividad voluntaria programada, grupo por horario, energía, recomendaciones y estado aplicado. La ejecución fue programática. La aprobación del usuario en iPhone físico corresponde al addendum previo al orden nuevo.
- La [auditoría de S02.2](sprints/S02.2.md) distingue cobertura técnica de aprobación manual.

## S02.3

- Jest cubre la semana de referencia, cambio de año, propuestas, aprobación y rechazo, reinicio, feedback y escrituras con revisión anterior.
- scripts/verify-agenda.cjs usa un contexto separado para iniciar, reiniciar, navegar y salir. Compara el Journal personal y las preferencias en IndexedDB.
- Pendiente en dispositivo con datos sintéticos. Crear una propuesta personal, entrar en demo, elegir la semana actual y reiniciar. Cambiar energía, idioma y tema, completar una misión, aprobar y rechazar propuestas distintas. Salir desde Calendario y verificar perfil, ajustes, propuesta y eventos originales. Reiniciar la app y confirmar el arranque personal. Repetir sin red en iOS y Android y comprobar cambio de día según la zona.
