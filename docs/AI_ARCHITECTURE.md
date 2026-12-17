# Asistente

En S00, DeterministicProvider recibe únicamente una señal de urgencia. Sugiere prioridad alta o normal sin consultar modelos. La función review valida la salida con Zod estricto, congela el objeto y lo muestra al consumidor de aprobación. Solo true devuelve la propuesta, el rechazo devuelve null y los datos inválidos producen error. No hay escritura ni chat en S00.

Para nuevos tipos de cambios, enlazar la revisión a tarea, versión y operación, mostrar diferencias exactas y exigir confirmación humana. Revalidar versión y permisos al aplicar. Cancelar ante conflicto. Sin memoria implícita, logs de texto ni envío automático de contexto.

OnDeviceAIProvider reserva disponibilidad y descarga de memoria. LocalServerProvider será optativo con destino local explícito. CloudAIProvider requerirá consentimiento independiente y credenciales en servidor. Sin fallback remoto automático.

## Prueba independiente futura con llama.rn

Usar rama y development build aisladas. Comprobar compatibilidad con Expo, arquitectura nativa e Intel como host. Cargar fuera de Git un modelo pequeño con licencia verificada y checksum. Medir primera respuesta, RAM máxima, temperatura, batería, cancelación y liberación en dispositivos físicos Android/iOS en modo avión. Comparar contra las reglas con entradas sintéticas, incluyendo JSON inválido. Deshabilitar si falta memoria o soporte. No se instala en S00.

## S02 · Herramientas del agente

`agentProposal` acepta el contrato anterior y PlanProposal. El proveedor determinístico delega en `planningTools` sobre una copia del diario. Expone getDailyContext, getAvailableSlots, getPendingOccurrences, generateDailyPlan y validatePlan. Los proveedores futuros podrán interpretar solicitudes y usar estas funciones. El servicio de aplicación conserva applyApprovedPlan y rejectPlan detrás del comando explícito de la interfaz. Ningún proveedor recibe el adaptador de base de datos.

Los eventos de planificación se registran dentro del mismo comando. En S03C Memory Agent podrá agrupar propuestas por ID y contrastar selecciones, motivos, descartes, cambios de hora, energía declarada y disponibilidad. Solo se retiene la última propuesta completa. Para propuestas anteriores los eventos permiten contar decisiones, sin reconstruir toda la agenda. Un rechazo no expresa por sí solo una preferencia duradera. Sin aprendizaje, diagnóstico, envío externo ni chat.

## S02.1 · Contexto declarado

getAvailableSlots acepta un filtro de contexto. El proveedor determinístico utiliza las mismas restricciones que la aprobación. Memory Agent podrá distinguir energy, energySkipped y availability de una elección implícita y consultar la fecha correspondiente. Una autorización puntual no establece una preferencia. Los comentarios de descanso y motivos de enfermedad se mantienen locales, sin copiarse al feedback ni enviarse a proveedores remotos. Sin aprendizaje ni inferencia médica.

## S02.2 · Consentimiento y horario

PlanRequest.voluntary habilita la propuesta voluntaria en descanso solo tras la acción explícita de la persona. El servicio conserva la restricción al validar. Una propuesta de horario futura debe ajustarse a scheduleProposal con acción proposeSchedule, revisión esperada, settings, motivo y requiresApproval verdadero. Esta bandera exige revisión humana y no constituye autorización. No existe una acción conversacional que modifique el horario. Los proveedores siguen sin acceso a los adaptadores. Perfil es el único editor del horario y Calendario administra los descansos por fecha.

## S02.2 · Consejos de energía

El motor determinístico produce claves de recomendación localizables. La vista resuelve el idioma y, para reviewEffort, el título de la ocurrencia. El evento generated registra el resultado original junto con la energía efectiva. planningTools.getEnergyAdviceHistory(date) permite al futuro AI Companion consultar fecha de generación, propuesta, energía y consejos locales. El registro describe lo generado, sin acreditar lectura, aceptación ni una preferencia permanente. Los consejos carecen de ID de acción y quedan fuera de la aprobación. El asistente futuro deberá respetar las áreas habilitadas y la suficiencia de datos descritas en el roadmap.
