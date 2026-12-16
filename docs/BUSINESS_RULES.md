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
