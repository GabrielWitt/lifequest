# LifeQuest

Agenda personal con presentación RPG opcional. Sprint 00 ofrece seis vistas navegables y ajustes locales. Las actividades, el progreso y el chat siguen en desarrollo.

## Desarrollo local

Entorno comprobado en macOS Intel con Node 24.21 y npm. Expo 58.1.3 y React Native 0.88.2. No se necesitan claves ni cuentas para la web.

```sh
npm ci
npx expo start --offline
```

Usa W para web o conecta un cliente compatible con SDK 58, SQLite y SVG. Si el cliente carece de módulos nativos, prepara una development build con el toolchain compatible. Metro necesita conexión local al dispositivo. Reinicia Metro tras cambiar rutas para regenerar los tipos.

En Ajustes cambia universo, modo e idioma. Cada instalación u origen web conserva su propia configuración. Para servir la exportación web configura fallback a index.html en las rutas de la aplicación. El modo offline presupone recursos instalados o servidos localmente. No hay service worker.

Consulta [arquitectura](docs/ARCHITECTURE.md), [datos](docs/DATA_MODEL.md), [IA](docs/AI_ARCHITECTURE.md), [plan](docs/ROADMAP.md), [pruebas](docs/TEST_PLAN.md) y [avance](docs/PROGRESS.md). La [plantilla inicial](docs/history/README-expo.md) y [product-v1](docs/product-v1/) se conservan como historial.
