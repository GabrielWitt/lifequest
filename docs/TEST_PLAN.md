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
