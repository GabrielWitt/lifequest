# Arquitectura local

Los requisitos de PRD, BUSINESS_RULES y USE_CASES de product-v1 se mantienen como backlog. Este diseño sustituye la arquitectura de AI Studio, web exclusiva, Firebase y dependencias remotas. El arranque personal no requiere sesión.

- src/app contiene Slot y rutas /, /quests, /calendar, /companion, /profile y /settings. Navigation adapta los enlaces de Expo Router a barra inferior, lateral compacta desde 700 px y lateral completa desde 1024. Page ofrece desplazamiento y limita la anchura.
- src/components reúne UI y arte vectorial. src/design define tokens y tamaños. src/themes combina paleta, tipografía y vocabulario de src/locales. i18next resuelve ES/EN. Zustand hidrata una vez y serializa las escrituras.
- src/domain contiene contratos puros. src/storage separa repositorios de adaptadores. Metro selecciona local.web.ts en navegador y local.ts en móvil. Solo preferencias tiene persistencia real.
- src/ai separa validación y proveedores. No hay red ni inferencia neuronal. tests contiene pruebas independientes de pantallas.

## Límites previstos

| Módulo reservado en src | Responsabilidad futura |
|---|---|
| engines/quests | Validar transiciones y relación con una sola épica |
| engines/recurrence | Generar ocurrencias idempotentes por zona y fecha, incluso con cambios de hora |
| engines/planner | Construir agenda con pausas, energía, disponibilidad y vencimientos |
| engines/gamification | Calcular recompensas y reversiones desde eventos únicos |
| ai/memory | Filtrar contexto según consentimiento granular y borrado |
| integrations | Adaptar calendarios y futura sincronización con autorización revocable |

Cada motor expondrá funciones TypeScript puras. Los casos de uso coordinarán transacciones mediante repositorios inyectados. Una futura sincronización consumirá operaciones identificables desde un adaptador opcional con secretos fuera del cliente. Ninguno de estos motores se ejecuta en S00.
