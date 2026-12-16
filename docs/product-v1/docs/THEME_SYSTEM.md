# Multiverse Theme System (MTS)
[D] Lanzamiento: Fantasy Quest y Modern Life. Progreso universal y recompensas por universo separadas. Futuro por logros y compras. Todos los nombres provisionales; revisar marcas antes de comercializar. Inspiración en géneros, no reproducción de personajes, interfaces distintivas, música, logos, símbolos, tipografía propietaria o recursos identificables de franquicias.

| Tema | Identidad | Rango ejemplo | Recompensa futura |
|---|---|---|---|
| Fantasy Quest | Fantasía original, bosque, pergamino, verde/oro | Aventurero | Reino |
| Modern Life | Limpio, neutro, claro/oscuro | Nivel 12 | Colecciones minimalistas |
| Stellar Command | Ciencia ficción original, exploración estelar, azul/cian | Oficial | Nave |
| Wonder World | Plataformas coloridas, islas y caminos | Explorador | Mundos |
| Cozy Valley | Hogar, cultivo, naturaleza | Jardinero | Granja |
| Cyber Quest | Futurismo urbano, neón moderado | Operador | Base |
| Pilgrim's Journey | Paisajes antiguos, servicio y sabiduría | Peregrino | Refugio |
| Samurai Path | Montaña, jardín, disciplina | Discípulo | Dojo |
| Hero Academy | Cómic original, entrenamiento | Héroe | Cuartel |
| Retro Adventure | Pixel art original | Explorador | Colecciones |

```ts
interface ThemeDefinition {
 id: string; version: string; nameKey: string;
 tokens: { light: Record<string,string>; dark: Record<string,string> };
 assets: Record<string,string>; rankKeys: string[];
 terminology: Record<string,string>; // i18n keys, not domain values
 avatarParts: Record<string,string[]>;
 assistantToneKey: string; notificationTemplateKeys: Record<string,string>;
 entitlement: 'free'|'achievement'|'purchase'|'either';
 rewardRuleVersion?: string; soundManifest?: Record<string,string>;
}
```
Tokens: surface, text, muted, primary, danger, success, focus, xp, hp, spacing/radius/font. Map semantic keys to visual style; component logic only uses IDs, not labels. Theme lazy-load assets, fallback to Modern if invalid, persist active theme per account; preview without commit. User-generated titles never rewritten automatically. Assistant theme changes tone, not safety or actual data. Sounds off by default; honor reduced motion. Store per-theme inventory and ownership separately from universal rewards; immutable grant IDs. Check accessibility and identical domain results across themes. No need to build world simulation in MVP; extensible slots only.
