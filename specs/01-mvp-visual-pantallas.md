# SPEC 01 — MVP visual de Arcade Vault

> **Estado:** Implemented
> **Depende de:** ninguna (el tema CSS ya está en `app/globals.css`)
> **Fecha:** 2026-12-09
> **Objetivo:** Portar a Next.js las cinco pantallas de `references/templates/` (Biblioteca, Detalle, Reproductor, Auth, Salón de la Fama) con navegación y datos mock, sin lógica real de juego ni backend.

## Alcance

**Dentro:**

- Rutas App Router: `/` (Biblioteca), `/juegos/[id]` (Detalle), `/juegos/[id]/jugar` (Reproductor), `/auth`, `/salon`.
- Nav (con menú móvil) y footer compartidos desde `app/layout.tsx`.
- Datos mock tipados: 8 juegos, categorías, nombres de jugadores y generador `seededScores`.
- Sesión mock en `localStorage` (`av_user`) vía un provider cliente.
- Reproductor simulado: HUD, pausa, FIN, modal de fin de partida; guardar puntuación persiste en `localStorage` (`av_scores`) sin afectar los rankings mock.
- Filtro por texto y categoría en la Biblioteca; tabs por juego en el Salón.
- Responsive según los media queries ya presentes en `globals.css`.

**Fuera de alcance (specs futuras):**

- Juegos jugables reales (cada juego tiene su propia spec).
- Backend, base de datos, autenticación real, OAuth (los botones Google/GitHub son decorativos).
- Rankings reales alimentados por `av_scores`.
- Contador de créditos funcional (se muestra `CRÉDITOS · 03` fijo).
- Tests automatizados.
- Cambios al tema/CSS salvo ajustes mínimos necesarios para el port.

## Modelo de datos

```ts
// app/_data/games.ts
type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
type GameColor = "cyan" | "magenta" | "yellow" | "green";

interface Game {
  id: string;            // slug: "bloque-buster"
  title: string;
  short: string;
  long: string;
  cat: GameCategory;
  cover: string;         // clase CSS "cover-bricks", ya en globals.css
  color: GameColor;
  best: number;
  plays: string;         // "12.4K"
}

interface ScoreRow { rank: number; name: string; score: number; date: string }  // date: "DD/MM/2026"

// app/_components/session.tsx (cliente)
interface SessionUser { name: string }   // máx. 10 chars, mayúsculas
```

Claves de `localStorage`: `av_user` (`SessionUser | null`), `av_scores` (`{ game, score, name, at }[]`).
Exports: `GAMES`, `CATS`, `seededScores(seed, count)`, `getGame(id)`.

## Plan de implementación

1. Crear `app/_data/games.ts` con tipos, `GAMES`, `CATS`, `PLAYERS`, `seededScores`, `getGame`.
2. Crear `app/_components/session.tsx` (`SessionProvider` + `useSession`, lectura de `av_user` en `useEffect`) y envolverlo en `app/layout.tsx`.
3. Crear `app/_components/nav.tsx` (cliente, con menú móvil y resaltado por `usePathname`) y footer; montarlos en `layout.tsx` y reemplazar `<div id="root">` por estructura equivalente que conserve `#root`/`.av-main`.
4. Reemplazar `app/page.tsx` por la Biblioteca: `library.tsx` (cliente, búsqueda + chips) y `game-card.tsx` (tilt 3D, enlaza a `/juegos/[id]`).
5. Crear `app/juegos/[id]/page.tsx` (Detalle) con `generateStaticParams` y `notFound()` si el id no existe.
6. Crear `app/salon/page.tsx` + `hall-of-fame.tsx` (cliente: tabs, podio, tabla, fila "tu mejor marca" si hay sesión).
7. Crear `app/auth/page.tsx` + `auth-form.tsx` (cliente: tabs entrar/crear, invitado, login mock → redirige a `/`).
8. Crear `app/juegos/[id]/jugar/page.tsx` + `game-player.tsx` (cliente: HUD, pausa, FIN, modal, guardado en `av_scores`).
9. Pasada final de metadata (`title` por pantalla) y revisión responsive en 1280 px y 390 px.

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/` muestra 8 tarjetas; escribir "caída" deja 1; la categoría SHOOTER deja 2; una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Click en una tarjeta o en JUGAR navega a `/juegos/<id>` con título, descripción, 3 stats y 10 filas de ranking.
- [ ] `/juegos/no-existe` muestra la página 404 de Next con `<meta name="robots" content="noindex">`; el código HTTP es 404 salvo en la primera petición tras el build, que puede ser 200 (ver Riesgos).
- [ ] "JUGAR AHORA" lleva a `/juegos/<id>/jugar`; el puntaje sube solo, PAUSA lo detiene y REANUDAR lo retoma.
- [ ] FIN abre el modal; GUARDAR PUNTUACIÓN muestra "PUNTUACIÓN GUARDADA" y añade una entrada a `av_scores`; JUGAR DE NUEVO reinicia a 0.
- [ ] `/auth`: entrar con usuario "kai" guarda `av_user = {"name":"KAI"}`, redirige a `/` y el Nav muestra "KAI ▾" en vez de "Iniciar Sesión".
- [ ] "Jugar como invitado" redirige a `/` sin sesión; cerrar sesión borra `av_user`.
- [ ] `/salon` muestra podio (01/02/03), 12 filas y cambia al pulsar otro juego; la fila "TU MEJOR MARCA" solo aparece con sesión.
- [ ] El Nav marca "Biblioteca" activo en `/`, `/juegos/*` y `/juegos/*/jugar`, y "Salón de la Fama" en `/salon`.
- [ ] A 390 px de ancho el Nav muestra la hamburguesa y el panel lateral abre/cierra, sin scroll horizontal.
- [ ] Recargar la página con sesión iniciada no produce errores de hidratación en consola.

## Decisiones tomadas y descartadas

- **Sí:** App Router con rutas reales. URLs compartibles y aprovecha Next 16. **No:** SPA con hash de `app.jsx`, ignora el framework.
- **Sí:** sesión mock en `localStorage` con provider cliente, igual que la plantilla. **No:** cookie con Server Action, excede "solo visual".
- **Sí:** guardar puntuaciones del reproductor en `av_scores` sin mezclarlas con rankings mock. Deja el dato listo para una spec de rankings reales.
- **Sí:** datos en `app/_data/games.ts` y componentes en `app/_components/`, según la convención "el código vive en `app/`". **No:** `lib/` y `components/` en la raíz.
- **Sí:** mantener las clases CSS de `globals.css` tal cual (`av-*`). **No:** reescribir a utilidades Tailwind, duplicaría el trabajo del commit `01-styles`.
- **Sí:** diseño UI fiel a la plantilla; `/frontend-design` se usa solo si el port exige ajustes.
- **No:** importar desde `references/`; se usa solo como fuente de lectura.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` hace que lecturas dinámicas (params, `localStorage`) fallen en prerender | Leer `localStorage` solo en `useEffect`; `[id]` con `generateStaticParams`; verificar con `npm run build` |
| Hidratación: servidor renderiza sin sesión y cliente con sesión | Estado inicial `null` y actualizar en `useEffect`; sin lecturas de `localStorage` en render |
| `seededScores` y `Math.random` del reproductor causan mismatch SSR/cliente | `seededScores` es determinista; el puntaje aleatorio solo corre en `useEffect` |
| `#root` y `html, body, #root {height:100%}` del CSS asumen la estructura de la plantilla | Conservar `<div id="root">` en `layout.tsx` y montar Nav/main/footer dentro |
| Con `cacheComponents`, `dynamicParams` no está soportado y la primera petición a un id desconocido responde 200 (el streaming ya empezó) en vez de 404 | `notFound()` en la página: renderiza la página 404 con `noindex`; las peticiones siguientes ya responden 404. Si hiciera falta 404 siempre, añadir `app/proxy.ts` en otra spec |

## Qué **no** está en esta spec

- Juegos reales jugables.
- Backend, auth real, OAuth.
- Rankings reales y créditos funcionales.
- Tests automatizados.
