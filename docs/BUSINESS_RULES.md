# Reglas de agenda · S01

Estas decisiones concretan BR02, BR05, BR08–10 y BR15–16 de [product-v1](product-v1/docs/BUSINESS_RULES.md) para uso local. Las decisiones comerciales y de servidor quedan fuera de esta entrega.

## Datos y programación

- Título de 1 a 150 caracteres tras recortar espacios y descripción de hasta 3000. Una categoría universal. El vocabulario visible cambia con el universo. Las prioridades baja, media, alta y urgente expresan importancia.
- La dificultad indica esfuerzo. Trivial, fácil, normal, difícil y extraordinaria muestran respectivamente 5, 10, 25, 50 y 100 XP potenciales. Completar o deshacer no cambia XP, HP ni atributos.
- Duración entera de 1 a 1440 minutos, por defecto 30. Horas locales HH:MM. Un rango termina después de empezar en el mismo día. El rango reserva el bloque completo aunque la estimación sea distinta. Una hora exacta ocupa la duración estimada. Las flexibles no reservan tiempo. Se admiten solapamientos.
- Las puntuales sin fecha están en Misiones. Las vencidas abiertas aparecen separadas, sin traslado al día actual. Una puntual puede completarse antes y cuenta en su fecha programada. La fecha de finalización guarda el instante efectivo.
- La agenda fija la zona IANA local al crear el diario. No se cambia automáticamente durante viajes. Las fechas civiles AAAA-MM-DD se calculan por calendario, sin convertir la medianoche del dispositivo a UTC. Los instantes de horario se derivan de fecha, hora y zona. En un salto horario se usa el primer minuto válido y en una repetición el primer instante. Se avisa en la tarjeta.

## Series y cierres

La fecha inicial y el final opcional son inclusivos. Laborables significa lunes a viernes sin festivos. Semanal usa el día inicial. Mensual mantiene el día original o el último disponible y recupera el original al mes siguiente. Cada N días cuenta días civiles desde el inicio, con N de 1 a 365. La selección explícita usa domingo 0 a sábado 6. Una ventana que no contiene ningún día seleccionado se rechaza.

Una consulta genera como máximo 366 días. Al abrir, volver al primer plano o detectar el cambio de fecha, se cierran los días previos en bloques acotados. También se cierra antes de cada operación. Un hábito abierto queda incumplido, incluido si estaba en curso. Se conserva el historial. Nunca se completa anticipadamente. Una serie creada con inicio pasado reconstruye sus días anteriores.

En S01 la edición individual conservaba la fecha. S01.1 amplía esta regla para admitir excepciones de fecha. Esta y futuras sustituye la programación abierta desde la ocurrencia elegida. La nueva fecha inicial no puede precederla. Las excepciones abiertas de ese tramo se sustituyen y las cerradas se conservan. Para cambiar el futuro tras completar hoy, abrir una ocurrencia pendiente en Calendario. Archivar pide confirmación y retira toda la familia, conservando el historial.

## Estados y progreso

Pendiente permite empezar. Pendiente y en curso permiten completar, omitir justificadamente o cancelar. La omisión explícita se considera justificada. Deshacer restaura pendiente o en curso. Si el día del hábito ya cerró, se vuelve a aplicar el cierre y queda incumplido. Cada nueva finalización inicia otro ciclo. Los eventos de finalización y reversión tienen identificadores distintos. No hay recompensas todavía.

El porcentaje redondeado usa completadas programadas dividido por elegibles del día. Incluye opcionales e incumplidas. Excluye canceladas, omitidas y sin fecha. Sin elegibles se muestra estado vacío. Los filtros afectan la lista y mantienen el total diario. El tiempo activo permanece sin configurar. No se infiere a partir de las tareas ni se mezcla con el porcentaje de cumplimiento.

## S01.1 · Excepciones y decisiones

- Una puntual admite cambio de día, hora o eliminación de fecha. Solo esta ocurrencia permite mover un hábito abierto a hoy o a un día posterior libre de la misma familia. La excepción puede quedar fuera del intervalo original sin extender la serie. Se rechaza un destino ya ocupado, incluso si la otra ocurrencia está cerrada. Un hábito diario normalmente solo admite cambios de hora dentro de su intervalo. La restricción de completar únicamente el día correspondiente se evalúa sobre la fecha efectiva.
- La selección de fecha u hora es provisional hasta confirmar. Cancelar descarta la selección y conserva el formulario. Quitar fecha es una acción explícita que todavía exige guardar el formulario. Mediodía equivale a 12:00 y medianoche a 00:00.
- Cancelar esta ocurrencia exige confirmación. Conserva el registro y excluye esa fecha del denominador. Omitir requiere uno de seis motivos y Otro exige un comentario no vacío tras quitar espacios. Ambas decisiones conservan el historial y no conceden XP. Incumplida y omitida son estados distintos.
- Aplazar conserva el ID y la fecha, incluso si estaba en curso. Devuelve el estado a pendiente. Se puede dejar flexible o fijar otro horario válido en el mismo día. No se deduce una hora automáticamente ni se exige un motivo de omisión. Para cambiar de fecha se usa Reprogramar.
- Los cambios de programación se registran localmente. La justificación y la omisión se confirman juntas. No hay aprendizaje, penalizaciones, sincronización ni envíos externos.

## S02 · Horarios y energía

- Los minutos usan intervalos [inicio, fin) dentro de la fecha civil, con 1440 solo como fin. Para cruzar medianoche se crean dos tramos. Se unen bloques solapados o contiguos. Sin jornada, disponibilidad o descanso explícito se pide configurar el día.
- Una jornada fechada sustituye jornadas, ventanas y descanso semanal de esa fecha. Las pausas y protecciones siguen vigentes. Las fechas finales son inclusivas. Las ventanas disponibles acotan la jornada o la definen si se usan solas. Un día de descanso completo anula la disponibilidad. La clasificación determina el bloqueo, la actividad describe el propósito.
- Se conserva la zona IANA del diario hasta un cambio explícito. Se exige que ambas zonas compartan fecha al cambiar para evitar reabrir o cerrar días involuntariamente. Se mantienen horas civiles de las definiciones activas y registros abiertos. El historial cerrado conserva su zona.
- Progreso temporal = minutos activos transcurridos / minutos activos del día × 100, entre 0 y 100 con dos decimales como máximo. Descuenta pausas y descansos. Los compromisos protegidos y las misiones ocupadas cuentan como tiempo activo. El cumplimiento mantiene su propio denominador. Sin minutos activos se muestra descanso o falta de configuración.
- Para planificar se descuentan además protecciones, ocupación fija y tiempo pasado. Los rangos reservan su extensión completa hasta que se autoriza concretarlos. La hora exacta ocupa la duración indicada. Los horarios de omitidas y canceladas quedan libres. Los conflictos previos se muestran. En cambios de hora se descartan sugerencias con minutos inexistentes o duración real inconsistente.
- Energía baja, normal y alta permiten inicialmente 60%, 80% y 90% del tiempo libre restante redondeado hacia abajo. Porcentajes editables de 1 a 100 en orden ascendente. Normal es el valor implícito. Solo una declaración explícita al generar guarda energía diaria. No hay inferencia médica. Recolocar un compromiso existente no consume presupuesto nuevo, salvo los minutos extra de una ampliación.

## S02 · Puntuación y asignación

| Factor | Puntos |
|---|---|
| Baja, media, alta y urgente | 10, 20, 30 y 40 respectivamente |
| Obligatoria | +15 |
| Puntual vencida según fecha programada anterior a hoy | +15 |
| Límite independiente a las 23:59 locales dentro de 24 h | +20 |
| Límite a más de 24 h y hasta 72 h | +10 |

Los bonos de límite son excluyentes y se miden desde la generación. Pesos configurables en priority.ts. Desempate actualizado en S02.2 según las reglas de afinidad. XP no puntúa. La explicación enumera los factores usados.

Greedy-1 considera pendientes flexibles de la fecha, horarios autorizados y puntuales vencidas elegidas. No incorpora la bandeja sin fecha. Ordena por puntuación descendente y toma el primer hueco compatible. Para difícil y extraordinaria prioriza el hueco más amplio y desempata por inicio. Si el hueco empieza en el minuto actual redondeado hacia arriba y cabe, reserva cinco minutos para revisar. La duración inicial provisional de 30 minutos se puede corregir en la tarea o en la revisión. El horario aprobado concreta solo esa ocurrencia. Si se partió de un rango se conserva como restricción para nuevas propuestas hasta una reprogramación manual.

Cada paso reserva lo ya asignado y las demás citas aún fijas. Las exclusiones restauran su ocupación durante la validación. La estrategia es conservadora y puede dejar huecos. Se distingue falta de espacio, rango, descanso, presupuesto y horario ya adecuado. Dividir es una sugerencia manual. No se crean, omiten, penalizan ni trasladan hábitos automáticamente.

## S02.1 · Contextos, pausas y energía

- El contexto es independiente del atributo RPG. Disponible admite todos. Trabajo, Estudio y Personal reservan tiempo para su contexto. General usa tiempo sin restricciones. Una autorización explícita abre el tipo seleccionado a cualquier misión solo en esa propuesta. Las restricciones simultáneas se aplican juntas. Una protección o pausa siempre prevalece.
- Se unen los intervalos antes de calcular minutos. Greedy-1 filtra por contexto antes de elegir el hueco y vuelve a filtrar las ediciones al aprobar. Los horarios fijos incompatibles se advierten y se conservan por defecto.
- Calendario calcula el final inclusivo desplazando la fecha civil inicial tantos días como la duración menos uno. Una finalización anticipada reanuda hoy y conserva hasta ayer. Se bloquean nuevas pausas fechadas superpuestas hasta ajustar las fechas o cancelar la anterior.
- Un hábito abierto durante el descanso se excluye del cumplimiento y se puede completar voluntariamente. Al cierre se registra como skipped con pauseExcused. Se mantienen las puntuales y los registros completados. RPG Engine deberá ignorar las exenciones en futuras penalizaciones.
- El registro de Hoy se ofrece cuando faltan declaración y respuesta del día. Omitir deja Normal implícito. La declaración de mañana pertenece a mañana. El presupuesto se calcula una vez sobre el tiempo libre restante tras protecciones y reservas, incluidos los bloques contextuales. Se avisa cuando la ocupación supera el porcentaje recomendado del tiempo utilizable restante. No se desplazan horarios sin aprobación.

## S02.2 · Descanso completo y actividad voluntaria

Estas reglas sustituyen el bloqueo total de planificación y la exención limitada a hábitos de S02.1. Un día completo abarca desde la medianoche civil local hasta la siguiente en la zona del diario, incluso si transcurren 23 o 25 horas. Se proyectan los períodos inclusivos sin crear una fila por fecha. Una regla fechada de descanso prevalece sobre la semanal. Una excepción activa fechada puede sustituir el descanso semanal habitual. La pausa horaria solo resta sus minutos.

La obligatoriedad efectiva equivale a required de la definición y ausencia de descanso en la fecha de la ocurrencia. Se deriva al consultar. Todas las misiones siguen visibles y operables según sus transiciones habituales. Hoy separa el recuento voluntario del cumplimiento y evita presentar 0% cuando no existen obligaciones. La agenda conserva sus fechas, horas y categorías. Las siguientes ocurrencias fuera del descanso recuperan su obligatoriedad.

Solo una petición voluntaria habilita propuestas en descanso. Se utilizan los intervalos de jornada o disponibilidad declarados para la fecha. Se permiten todos los contextos, se elimina el bono de obligatoriedad y se respetan la hora actual, pausas horarias, protecciones, citas existentes, rangos y duración. No se crea una ventana de 24 horas por defecto. Se mantienen los porcentajes y el cálculo de energía. La aprobación vuelve a validar los huecos y la revisión.

Al cierre se registra la exención de las pendientes. Los hábitos pendientes quedan omitidos por descanso y las puntuales siguen pendientes. Las completadas y las omisiones manuales se conservan. RPG Engine deberá atender la fecha de la exención para evitar penalizaciones sin extenderla a otras fechas.

## S02.2 · Afinidad entre energía y dificultad

El presupuesto sigue siendo la parte entera de los minutos libres utilizables por el porcentaje configurado, aplicado una sola vez. Los valores iniciales son 60 %, 80 % y 90 %. Se mantienen rangos, contextos, protecciones, pausas y tiempo de sueño reservado.

Greedy-1 ordena por puntuación descendente. En empate se preservan primero la urgencia y después la obligación efectiva. A continuación se compara la afinidad y finalmente la creación ascendente y el ID. La afinidad nunca suma puntos ni excluye candidatos.

| Energía | Preferencia | Intermedia | Menor preferencia |
| --- | --- | --- | --- |
| Baja | Trivial, Easy | Normal | Hard, Extraordinary |
| Normal | Normal | Todas las demás | — |
| Alta | Hard, Extraordinary | Todas las demás | — |

Con energía baja se sugiere atender lo esencial, reducir la carga opcional y considerar descansar antes si encaja en la rutina. Cada candidata exigente puede revisarse o dividirse manualmente, incluso si quedó sin espacio. Con normal se aconseja equilibrar el esfuerzo y preservar descansos y compromisos. Con alta se propone avanzar en algo importante y mantener las protecciones. Solo se sugiere una actividad extra voluntaria si no hay sobrecarga y quedan presupuesto y algún minuto libre válido. La revisión vuelve a comprobar ese margen. Ningún consejo crea actividades, restringe acciones manuales ni cambia dificultad, HP o XP.

## S02.2 · Orden visual de Hoy y Mañana

Los filtros se aplican antes de agrupar y el progreso se calcula sobre la fecha completa. Cada ocurrencia abierta aparece una vez. Se omiten las secciones vacías.

1. **Urgentes** por fecha límite ascendente, vencidas primero, luego inicio y finalmente ID. Los valores ausentes van al final de cada criterio. Una urgente flexible sigue en este grupo.
2. **Por horario** por inicio del intervalo u hora exacta, después prioridad descendente e ID.
3. **Sin horario** por prioridad descendente, límite más próximo, creación más antigua e ID.
4. El historial de omitidas, canceladas e incumplidas sigue visible cuando corresponde. **Completadas** cierra la lista en un acordeón inicialmente contraído con contador y Deshacer.

Una pendiente muestra un aviso tras la hora exacta o al superar el fin del rango según el reloj de la ocurrencia. No se presupone incumplimiento durante el rango. Las fechas de descanso usan el mismo orden. Estas reglas de presentación conservan horarios, flexibilidad, prioridades y orden de Greedy-1.
