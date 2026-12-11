# SPEC 02 — Home (landing) de Arcade Vault

> **Estado:** Implemented
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-11
> **Objetivo:** Reemplazar la ruta `/` por la landing de `references/templates/home-about/home.jsx` y mover la Biblioteca a `/biblioteca`, verificándolo con Playwright.

## Alcance

**Dentro:**

- Nueva `/` con las secciones de `home.jsx`: hero con siluetas flotantes, «¿Por qué Arcade Vault?», juegos disponibles, stats, actividad en vivo + top jugadores, precios/FAQ y CTA final.
- Biblioteca movida a `/biblioteca` (mismo componente `Library`).
- Nav (escritorio y móvil): añadir «Inicio» (`/`); «Biblioteca» pasa a `/biblioteca`. Logo enlaza a `/`.
- Actualizar enlaces internos que apuntaban a `/` como Biblioteca.
- Reveal al hacer scroll (`.reveal` → `.in`) con `IntersectionObserver` en un hook cliente.
- Estilos de Home añadidos a `app/globals.css` (solo reglas faltantes).
- Metadata de `/` y `/biblioteca`.
- Verificación con Playwright y capturas en `.playwrite-screenshots/`.

**Fuera de alcance:**

- Pantalla Acerca de y formulario de contacto (`about.jsx`); no se añade «Acerca de» al Nav.
- Backend, actividad/top/stats reales, créditos funcionales.
- Cambios a las pantallas del spec 01 más allá de los enlaces y el Nav.
- Reemplazar `globals.css` por `styles.css`.
- Tests automatizados persistentes (la verificación Playwright es manual/puntual, sin dependencia nueva en `package.json` salvo decisión posterior).
- Importar nada desde `references/`.

## Modelo de datos

```ts
// app/_data/home.ts (nuevo, constantes mock tipadas)
type NeonColor = "cyan" | "magenta" | "yellow" | "green";

interface Feature {
  icon: "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";
  title: string;
  desc: string;
  color: NeonColor;
}
interface ActivityRow {
  player: string;
  gameId: string;
  score: number;
  ago: string;
  color: NeonColor;
} // gameId ∈ GAMES[].id
interface TopPlayer {
  rank: number;
  name: string;
  score: number;
}
interface HomeStat {
  n: string;
  unit: string;
  sub: string;
}
interface Faq {
  q: string;
  a: string;
}
```

Exports: `FEATURES`, `ACTIVITY`, `TOP_PLAYERS`, `HOME_STATS`, `FAQS`. Los nombres de juego en `ACTIVITY` se resuelven con `getGame(gameId)`, así quedan alineados con `GAMES`. Sin persistencia nueva.

## Plan de implementación

1. Añadir a `app/globals.css` las reglas de Home presentes en `references/templates/home-about/styles.css` y ausentes en `globals.css` (`.home*`, `.silo*`, `.feature-*`, `.mini-*`, `.stat-*`, `.activity-*`, `.tick*`, `.top-*`, `.price*`, `.pc-*`, `.faq*`, `.final*`, `.reveal`, keyframes asociados). Ante colisión, gana lo que ya existe.
2. Crear `app/_data/home.ts` con los tipos y constantes.
3. Mover la Biblioteca: crear `app/biblioteca/page.tsx` (con `metadata.title = "Biblioteca"`) que renderiza `<Library />`.
4. Crear componentes en `app/_components/`: `reveal.tsx` (hook/wrapper cliente de `IntersectionObserver`), `home-silhouettes.tsx`, `home-feature-icon.tsx`, `home-mini-card.tsx` (Link a `/juegos/[id]`).
5. Reemplazar `app/page.tsx` por la Home (componente servidor que compone las secciones; solo `reveal` es cliente). Botones de la plantilla pasan a `Link`: EXPLORAR JUEGOS / VER TODOS / INSERTAR MONEDA → `/biblioteca`; CREAR CUENTA / EMPEZAR GRATIS → `/auth`; VER SALÓN → `/salon`. Carrusel: `GAMES.slice(0, 6)`.
6. Actualizar `app/_components/nav.tsx`: enlace «Inicio» (activo solo en `/`), «Biblioteca» a `/biblioteca` (activa en `/biblioteca` y `/juegos*`), igual en el panel móvil.
7. Cambiar a `/biblioteca` los enlaces de `game-player.tsx`, `hall-of-fame.tsx` y `app/juegos/[id]/page.tsx`. `auth-form.tsx` sigue redirigiendo a `/` (la Home).
8. Verificar con Playwright (ver criterios) y guardar capturas en `.playwrite-screenshots/`. Si el MCP de Playwright no conecta, usar `npx playwright` contra `npm run dev`/`npm run start`.
9. Correr `npm run lint` y `npm run build`.

## Criterios de aceptación

- [x] `npm run lint` y `npm run build` terminan sin errores.
- [x] `/` muestra el hero con el título «EL ARCADE / CLÁSICO ESTÁ / DE VUELTA», los dos CTA y las 8 siluetas flotantes.
- [x] `/` contiene las secciones 01 (4 tarjetas de features), 02 (6 mini-cards), stats (3 bloques), 03 (7 filas de actividad y 5 del top), 04 (tarjeta de precio y 3 FAQ) y el CTA final.
- [x] Las secciones `.reveal` quedan sin la clase `in` hasta hacer scroll y la reciben al entrar en viewport.
- [x] Los 6 mini-cards enlazan a `/juegos/<id>` de `GAMES`; cada juego de `ACTIVITY` existe en `GAMES`.
- [x] «EXPLORAR JUEGOS», «VER TODOS LOS JUEGOS →» e «INSERTAR MONEDA →» llevan a `/biblioteca`; «CREAR CUENTA» y «EMPEZAR GRATIS →» a `/auth`; «VER SALÓN →» a `/salon`.
- [x] `/biblioteca` muestra las 8 tarjetas y el filtro del spec 01 sigue funcionando (buscar «caída» deja 1).
- [x] El Nav marca «Inicio» activo solo en `/`, y «Biblioteca» en `/biblioteca` y `/juegos/*`; «Salón de la Fama» en `/salon`.
- [x] Ningún enlace interno de las pantallas del spec 01 apunta a `/` con el sentido de «Biblioteca».
- [x] A 390 px no hay scroll horizontal en `/`, y el menú hamburguesa muestra «Inicio» y «Biblioteca».
- [x] Sin errores ni warnings de hidratación en la consola de `/` y `/biblioteca`.
- [x] Capturas de `/` (1280 px y 390 px) y de `/biblioteca` guardadas en `.playwrite-screenshots/`.

## Decisiones tomadas y descartadas

- **Sí:** Biblioteca en `/biblioteca`, como en la plantilla. **No:** `/juegos`, se aparta de la plantilla.
- **Sí:** solo Home; Acerca de/Contacto en otra spec.
- **Sí:** añadir a `globals.css` solo lo que falta, conservando el aspecto del spec 01. **No:** reemplazarlo por `styles.css`, obligaría a revisar todas las pantallas.
- **Sí:** actividad, top y stats como mock fijo tipado; juegos desde `GAMES`. **No:** derivarlos de `seededScores`, cambia el contenido de la plantilla.
- **Sí:** Home como componente servidor con `Link`; solo el reveal es cliente. **No:** portar la navegación por `navigate({name})` de la plantilla.
- **Sí:** mantener `auth-form` redirigiendo a `/`. Tras iniciar sesión se cae en la landing; reversible en otra spec.
- **Sí:** conservar las clases `av-*` y los nombres de la plantilla. **No:** reescribir a utilidades Tailwind.
- **No:** importar desde `references/`.

## Riesgos

| Riesgo                                                                   | Mitigación                                                                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `cacheComponents`: lecturas dinámicas fallan en prerender                | La Home no lee `params` ni `localStorage`; solo el hook de reveal corre en `useEffect`                                   |
| Colisión de clases entre `styles.css` y `globals.css`                    | Añadir solo reglas ausentes; revisar a mano `/biblioteca`, `/salon` y `/auth` tras el cambio                             |
| `.reveal` oculta contenido si el observer no corre (JS desactivado, SSR) | Render inicial con la clase; verificar en Playwright que las secciones aparecen al hacer scroll                          |
| Mismatch de hidratación por `toLocaleString("es-ES")`                    | Formatear con `Intl.NumberFormat("es-ES")` en un helper determinista, o precalcular cadenas en `home.ts`                 |
| El MCP de Playwright no conectó (CONNECT_TIMEOUT)                        | Usar `npx playwright` con servidor local; si no se puede instalar, avisar al usuario y no declarar la verificación hecha |

## Qué **no** está en esta spec

- Pantalla Acerca de y contacto.
- Backend, rankings y créditos reales.
- Tests automatizados persistentes.
