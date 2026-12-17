# SPEC 05 — Juego ASTEROIDES

> **Estado:** aproved
> **Depende de:** SPEC 01, SPEC 04 (solo por convención; no usa Supabase)
> **Fecha:** 2026-12-16
> **Objetivo:** Añadir «ASTEROIDES» como juego nuevo y jugable al catálogo, portando a TypeScript el motor canvas de `references/02-asteroids` y comunicándolo con React mediante callbacks para guardar la puntuación.

## Alcance

**Dentro:**

- Nueva entrada `asteroides` en `app/_data/games.ts` (categoría `SHOOTER`, color `cyan`, `cover: "cover-asteroides"`), con `best: 0` y `plays: "0"`.
- Portada CSS `.cover-asteroides` en `app/globals.css` (nave y rocas en línea, mismo estilo que las otras portadas).
- Port a TypeScript del motor de `references/02-asteroids/game.js` en `app/_games/asteroides/`: `Bullet`, `Asteroid`, `Ship`, `Particle`, `PowerUp` (triple disparo «3x»), 3 vidas, invencibilidad con parpadeo, niveles (`3 + level` asteroides), puntos 20/50/100, envolvimiento toroidal, canvas fijo 800×600.
- El canvas conserva su propio HUD (puntuación, nivel, vidas, contador del 3x). El overlay «GAME OVER» del canvas se elimina.
- Comunicación con React por callbacks: el motor emite `onGameOver(score)`; React guarda y reinicia.
- Componente cliente `app/_components/asteroids-canvas.tsx` que monta el motor en un `<canvas>`, limpia listeners y `requestAnimationFrame` al desmontar y expone pausa/reinicio.
- `GamePlayer` elige el contenido por `game.id` mediante un registro: `asteroides` usa el motor real; los otros 8 juegos conservan el simulador actual.
- Barra superior de la plataforma para `asteroides`: solo **Jugador**, **PAUSA**, **FIN** y **SALIR** (sin Puntuación, Vidas ni Nivel, que ya están en el canvas).
- Modal «FIN DEL JUEGO» existente con la puntuación real, `GUARDAR PUNTUACIÓN` (`localStorage` `av_scores`) y `JUGAR DE NUEVO`.
- Verificación con Playwright y capturas en `.playwrite-screenshots/`.

**Fuera de alcance:**

- Modificar o borrar `references/02-asteroids/` (queda como estaba) e importar desde `references/` en tiempo de ejecución: el código se copia y adapta a `app/`.
- Modificar «ROCAS» (`id: "rocas"`), que sigue siendo el simulador.
- OVNI y cualquier mecánica nueva no presente en `game.js`.
- Controles táctiles y soporte móvil de juego.
- Tecla `P` y pausa automática por visibilidad de pestaña; la pausa es solo el botón PAUSA.
- Sonido y música.
- Guardar puntuaciones en Supabase y Salón de la Fama real; sigue `localStorage` y datos semilla.
- Portar Tetris y Arkanoid (`references/03-tetris`, `references/04-arkanoid`).
- Corregir la descripción de «ROCAS» (menciona OVNIs).
- Tests automatizados persistentes.

## Modelo de datos

Entrada nueva del catálogo (`Game` ya existente; no se cambia el tipo):

```ts
{
  id: "asteroides",
  title: "ASTEROIDES",
  short: "...",     // una frase; se redacta en la implementación en español
  long: "...",      // descripción propia, sin mencionar OVNIs
  cat: "SHOOTER",
  cover: "cover-asteroides",
  color: "cyan",
  best: 0,
  plays: "0",
}
```

API del motor (`app/_games/asteroides/engine.ts`):

```ts
export interface AsteroidsCallbacks {
  onGameOver: (score: number) => void;
}

export interface AsteroidsEngine {
  start(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  getScore(): number; // para el botón FIN (añadido en el paso 4, previsto en el paso 7)
  destroy(): void; // cancela rAF y quita listeners
}

export function createAsteroids(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
): AsteroidsEngine;
```

Estado interno del motor (antes globales de `game.js`): `ship`, `bullets`, `asteroids`, `particles`, `powerUps`, `score`, `lives`, `level`, `state` (`'playing' | 'dead' | 'gameover'`), `deadTimer`, `powerUpSpawned`, `killsSinceSpawn`. Viven dentro de la clausura de `createAsteroids`.

Controles: `←` `→` rotar, `↑` propulsar, `Espacio` disparar. Los eventos de teclado se escuchan en `window` y se limpian en `destroy()`.

Puntuación: se reutiliza `saveScore` de `game-player.tsx` (`{ game: "asteroides", score, name, at }` en `av_scores`). Sin persistencia nueva.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/` la guía de Client Components y la de `cacheComponents`, y la de `generateStaticParams`. Confirmar que añadir una entrada a `GAMES` regenera `/juegos/asteroides` y `/juegos/asteroides/jugar` sin cambios de rutas.
2. Añadir la entrada `asteroides` al final de `GAMES` en `app/_data/games.ts` y la portada `.cover-asteroides` en `app/globals.css`. Comprobar en `/biblioteca`, `/` y `/juegos/asteroides` que la tarjeta y la ficha se ven bien y revisar que ningún texto tenga fijado el número de juegos (por ejemplo «8»).
3. Crear `app/_games/asteroides/` con el motor en TypeScript: constantes y utilidades (`wrap`, `dist`, `rand`, `randInt`), clases `Bullet`, `Asteroid`, `PowerUp`, `Ship`, `Particle` y la función `createAsteroids`. Mantener valores del original (`RADII`, `SPEEDS`, `POINTS`, `ROT=3.5`, `THRUST=260`, `DRAG=0.987`, cooldown 0.2 s, `dt` máximo 50 ms). Sustituir el acceso global a `document.getElementById` por el `canvas` recibido; sustituir `window.addEventListener` anónimos por manejadores con referencia para poder quitarlos.
4. En el motor: eliminar el overlay «GAME OVER» y el reinicio con `Espacio`; al llegar `state = 'gameover'` llamar una sola vez a `callbacks.onGameOver(score)` y detener el update de la nave. Implementar `pause`/`resume` (detiene el loop y reinicia `lastTime` al reanudar para evitar un `dt` enorme), `restart` y `destroy`.
5. Crear `app/_components/asteroids-canvas.tsx` (`"use client"`): `<canvas width={800} height={600}>` con `ref`, `useEffect` que crea el motor y devuelve `destroy` en el cleanup, y props `paused`, `runId` (cambia para reiniciar) y `onGameOver`. Debe ser seguro bajo `StrictMode` (montaje doble en desarrollo no duplica loops ni listeners). Escalar el canvas con CSS (`max-width: 100%`, `aspect-ratio: 4/3`) dentro de `.crt-screen`, manteniendo la resolución interna 800×600.
6. Modificar `app/_components/game-player.tsx`: crear un registro por id (`asteroides` → `AsteroidsCanvas` con HUD reducido; resto → simulador actual). Para `asteroides`: no ejecutar el `setInterval` de puntuación aleatoria, mostrar solo Jugador y los botones PAUSA/FIN/SALIR, abrir el modal al `onGameOver` o al pulsar FIN, usar la puntuación recibida y `JUGAR DE NUEVO` reinicia el motor (`runId++`). Evitar la tecla `Espacio` y las flechas con scroll de página mientras el canvas esté montado y la partida activa (`preventDefault` solo para esas teclas).
7. Para FIN: el motor expone la puntuación actual; React la pide al pulsar FIN y abre el modal con ese valor. (Si la API necesita `getScore(): number`, se añade a `AsteroidsEngine` y a esta spec.)
8. Verificar con Playwright contra `npm run dev` o `npm run start` (ver criterios) y guardar capturas en `.playwrite-screenshots/`. Si el MCP de Playwright no conecta, usar `npx playwright`; si no se puede, avisar y no declarar la verificación hecha.
9. Correr `npm run lint` y `npm run build`. Confirmar que `references/02-asteroids/` no cambió con `git status`.

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `/biblioteca` y `/` muestran la tarjeta «ASTEROIDES» con su portada `cover-asteroides`; el filtro `SHOOTER` la incluye.
- [ ] `/juegos/asteroides` muestra la ficha con título, descripción propia, `plays` «0» y mejor puntuación 0, y un botón que lleva a `/juegos/asteroides/jugar`.
- [ ] En `/juegos/asteroides/jugar` el canvas de 800×600 se dibuja con nave, 4 asteroides y HUD propio (puntuación 0, nivel 1, 3 vidas).
- [ ] `←` `→` rotan, `↑` propulsa con inercia y `Espacio` dispara con cooldown de 0.2 s; la página no hace scroll al pulsarlos.
- [ ] Disparar a un asteroide grande suma 20, a uno mediano 50 y a uno pequeño 100; los grandes y medianos se parten en dos del tamaño inferior.
- [ ] Chocar con un asteroide fuera de invencibilidad resta una vida, y la nave reaparece a los 2 s con parpadeo durante 3 s.
- [ ] Al destruir todos los asteroides sube el nivel y aparecen `3 + nivel` asteroides.
- [ ] El power-up «3x» aparece tras 5 impactos como máximo, y al recogerlo dispara 3 balas durante 5 s con contador en el HUD.
- [ ] La barra superior solo muestra Jugador, PAUSA, FIN y SALIR; no muestra Puntuación, Vidas ni Nivel. No se ejecuta el `setInterval` de puntuación aleatoria.
- [ ] PAUSA detiene la simulación (asteroides y nave quietos) y REANUDAR continúa sin saltos bruscos de posición.
- [ ] Al perder la tercera vida se abre el modal «FIN DEL JUEGO» con la puntuación real, sin overlay «GAME OVER» en el canvas.
- [ ] `GUARDAR PUNTUACIÓN` añade `{ game: "asteroides", score, name, at }` a `localStorage["av_scores"]`.
- [ ] `JUGAR DE NUEVO` reinicia puntuación, nivel y vidas, y no queda más de un loop activo.
- [ ] `FIN` abre el modal con la puntuación actual.
- [ ] Al salir con `SALIR` o navegar a otra ruta no quedan listeners de teclado ni `requestAnimationFrame` activos.
- [ ] «ROCAS» y los otros 7 juegos siguen usando el simulador y se ven igual que antes.
- [ ] `git status` no muestra cambios en `references/`.
- [ ] Sin errores ni warnings de hidratación en la consola de `/juegos/asteroides/jugar`.
- [ ] Capturas de la ficha, el juego en curso, la pausa y el modal de fin guardadas en `.playwrite-screenshots/`.

## Decisiones tomadas y descartadas

- **Sí:** juego nuevo `asteroides`. **No:** reemplazar «ROCAS»; el usuario indicó que es un juego aparte y «ROCAS» sigue como simulador.
- **Sí:** port a TypeScript con `createAsteroids(canvas, callbacks)`. Sin globals, tipado y limpieza de recursos al desmontar. **No:** `<iframe>` ni `<Script src>` del `game.js`; no permiten comunicar puntuación sin `postMessage`, usan globals y duplican listeners.
- **Sí:** el juego conserva su canvas y HUD y se comunica con React por callbacks. **No:** HUD completo duplicado en la barra de la plataforma; la barra queda con acciones y jugador.
- **Sí:** modal de la plataforma para el fin de partida y guardado. Mantiene el flujo de puntuación del resto de juegos. **No:** overlay «GAME OVER» con `Espacio` del original; ese reinicio no guarda puntos.
- **Sí:** registro por `game.id` en `GamePlayer`; los 7 juegos restantes siguen con el simulador hasta su spec.
- **Sí:** port fiel, sin OVNI, sin táctil. **No:** mecánicas nuevas; cada una merece su spec.
- **Sí:** pausa solo por botón. **No:** tecla `P` ni pausa por visibilidad de pestaña; más simple, el usuario lo eligió así.
- **Sí:** portada CSS propia `cover-asteroides`. **No:** reutilizar `cover-rocas`; duplicaría imagen en la biblioteca.
- **Sí:** puntuación en `localStorage` `av_scores`, como ahora. **No:** Supabase; se hará en su propia spec.
- **Sí:** copiar y adaptar el código de `references/` a `app/_games/`. **No:** importar desde `references/` ni editarlo, conforme a `CLAUDE.md`.

## Riesgos

| Riesgo                                                                               | Mitigación                                                                                                                              |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `StrictMode` monta el efecto dos veces y duplica loop o listeners                    | `destroy()` en el cleanup; criterio de aceptación de un solo loop y revisión con Playwright                                             |
| Flechas y `Espacio` hacen scroll de la página o activan botones enfocados            | `preventDefault` solo para esas teclas mientras el juego está activo; quitar el foco del botón tras pulsar PAUSA si activa el `Espacio` |
| `dt` enorme al reanudar o al volver a la pestaña                                     | `lastTime = null` al reanudar y tope de 50 ms como en el original                                                                       |
| Canvas borroso o mal escalado dentro del marco CRT                                   | Resolución interna fija 800×600 y escalado solo con CSS; revisar a 1280 px y 390 px (no se garantiza jugabilidad móvil)                 |
| Texto monoespaciado del canvas distinto a la tipografía de la plataforma             | Se acepta el HUD original del canvas; unificar fuente queda para otra spec                                                              |
| El simulador de otros juegos depende de `setInterval` en `GamePlayer`                | Aislarlo en una rama por id para no alterar su comportamiento                                                                           |
| Conteos fijos en el texto («8 juegos») o filtros que asumen el catálogo actual       | Revisar en el paso 2 y corregir solo si afecta a la nueva entrada                                                                       |
| `cacheComponents`: componentes cliente con canvas y `performance.now()` en prerender | El motor se crea solo dentro de `useEffect`; la página sigue siendo estática                                                            |
| El MCP de Playwright no conectó antes (CONNECT_TIMEOUT)                              | Usar `npx playwright` con servidor local; si no se puede, avisar y no declarar la verificación hecha                                    |

## Qué **no** está en esta spec

- Cambios a «ROCAS», OVNI, sonido, controles táctiles, tecla `P` ni pausa automática.
- Puntuaciones en Supabase y Salón de la Fama real.
- Port de Tetris y Arkanoid.
- Modificar `references/`.
- Tests automatizados persistentes.
