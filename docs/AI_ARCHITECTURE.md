# Asistente

DeterministicProvider recibe únicamente una señal de urgencia. Sugiere prioridad alta o normal sin consultar modelos. La función review valida la salida con Zod estricto, congela el objeto y lo muestra al consumidor de aprobación. Solo true devuelve la propuesta, el rechazo devuelve null y los datos inválidos producen error. No hay escritura ni chat en S00.

Antes de habilitar cambios reales, enlazar la revisión a tarea, versión y operación, mostrar diferencias exactas y exigir confirmación humana. Revalidar versión y permisos al aplicar. Cancelar ante conflicto. Sin memoria implícita, logs de texto ni envío automático de contexto.

OnDeviceAIProvider reserva disponibilidad y descarga de memoria. LocalServerProvider será optativo con destino local explícito. CloudAIProvider requerirá consentimiento independiente y credenciales en servidor. Sin fallback remoto automático.

## Prueba independiente futura con llama.rn

Usar rama y development build aisladas. Comprobar compatibilidad con Expo, arquitectura nativa e Intel como host. Cargar fuera de Git un modelo pequeño con licencia verificada y checksum. Medir primera respuesta, RAM máxima, temperatura, batería, cancelación y liberación en dispositivos físicos Android/iOS en modo avión. Comparar contra las reglas con entradas sintéticas, incluyendo JSON inválido. Deshabilitar si falta memoria o soporte. No se instala en S00.
