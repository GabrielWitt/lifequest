# LifeQuest

Agenda personal con presentación RPG opcional. S01 incorpora misiones, hábitos, historial y calendario locales. No requiere cuentas, modelos ni un servidor de datos. El chat y el balance de personaje siguen pendientes.

Desde Hoy añade una actividad para el día seleccionado. Desde Misiones puedes crearla sin fecha, buscar, filtrar o abrir el historial. Usa Detalles para editar, reprogramar o archivar. Calendario marca días con actividad. Pulsa el campo para elegir fecha u hora y confirma la selección. En Detalles abre Editar misión para reprogramar, u Omitir misión para justificar o aplazar una actividad con horario. Consulta [S01.1](docs/sprints/S01.1.md). Las preferencias de presentación no alteran tu agenda.

Consulta el [estado de S01](docs/sprints/S01.md) y las [reglas de recurrencia](docs/BUSINESS_RULES.md). Los datos permanecen en el dispositivo u origen del navegador. No hay sincronización ni copia remota. Borrar el almacenamiento local puede eliminar la agenda.

## Organizar el día

En Perfil abre **Horario y disponibilidad**, añade una jornada para uno o más días, confirma el intervalo y guarda. Usa Protegido para compromisos y Pausa horaria para descansos breves. Si una jornada cruza medianoche, crea un tramo hasta medianoche y otro para el día siguiente.

En Calendario elige una fecha y pulsa **Programar descanso** para indicar los días de vacaciones, enfermedad o descanso. Las misiones siguen disponibles y son voluntarias. Para obtener sugerencias usa **Proponer actividades voluntarias**. Consulta [S02.2](docs/sprints/S02.2.md).

En Hoy o Mañana pulsa **Organizar mi día**. Puedes declarar tu energía, autorizar movimientos de horarios fijos e incluir puntuales vencidas. Genera la propuesta, ajusta las horas o duraciones provisionales y aprueba solo los cambios que quieras. La propuesta pendiente se puede reabrir en la fecha objetivo. Para recalcular usa **Reorganizar lo que queda del día**. El Asistente usa estas mismas reglas locales. Consulta [S02 y su lista de validación](docs/sprints/S02.md).

## Desarrollo local

Entorno comprobado en macOS Intel con Node 24.21 y npm. Expo 58.1.3 y React Native 0.88.2. No se necesitan claves ni cuentas para la web.

```sh
npm ci
npx expo start --offline
```

Usa W para web o conecta un cliente compatible con SDK 58, SQLite y SVG. Si el cliente carece de módulos nativos, prepara una development build con el toolchain compatible. Metro necesita conexión local al dispositivo. Reinicia Metro tras cambiar rutas para regenerar los tipos.

En Ajustes cambia universo, modo e idioma. Cada instalación u origen web conserva su propia configuración. Para servir la exportación web configura fallback a index.html en las rutas de la aplicación. El modo offline presupone recursos instalados o servidos localmente. No hay service worker.

Consulta [arquitectura](docs/ARCHITECTURE.md), [datos](docs/DATA_MODEL.md), [IA](docs/AI_ARCHITECTURE.md), [plan](docs/ROADMAP.md), [pruebas](docs/TEST_PLAN.md) y [avance](docs/PROGRESS.md). La [plantilla inicial](docs/history/README-expo.md) y [product-v1](docs/product-v1/) se conservan como historial.
