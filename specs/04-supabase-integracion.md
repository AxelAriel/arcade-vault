# SPEC 04 — Integración de Supabase

> **Estado:** implementado
> **Depende de:** SPEC 03
> **Fecha:** 2026-12-12
> **Objetivo:** Integrar Supabase en la app de Next.js con clientes de navegador y servidor, proxy de sesión y variables de entorno, sin cambiar ninguna pantalla.

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- `app/_lib/supabase/client.ts` (navegador) y `app/_lib/supabase/server.ts` (servidor, con cookies).
- Proxy de Next.js (`proxy.ts` en la raíz, nombre confirmado en la guía) que refresca la cookie de sesión de Supabase.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env.local`, documentadas en `.env.example` y `README.md`.
- Verificación de conexión puntual con el MCP de Supabase y con el servidor local.

**Fuera de alcance:**

- Autenticación (registro, login, `useSession` respaldado por Supabase); el login sigue simulado en localStorage.
- Tablas, migraciones, RLS y `profiles`.
- Puntuaciones y Salón de la Fama en base de datos.
- Tipos generados (`generate_typescript_types`), porque no hay tablas.
- Cambios a pantallas, componentes o rutas existentes.
- Tests automatizados persistentes.
- Importar nada desde `references/`.

## Modelo de datos

Esta spec no introduce estructuras de datos ni tablas. Solo añade configuración.

Variables de entorno (públicas por diseño; nunca la `service_role`):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Firmas de los clientes:

```ts
// app/_lib/supabase/client.ts
export function createClient(): SupabaseClient;

// app/_lib/supabase/server.ts
export async function createClient(): Promise<SupabaseClient>;
```

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/` la guía del proxy (reemplazo de middleware en esta versión) y la de `cacheComponents`; revisar con `search_docs` del MCP la guía de `@supabase/ssr` para App Router. Instalar `npm i @supabase/supabase-js @supabase/ssr`.
2. Obtener URL y clave publicable con `get_project_url` y `get_publishable_keys`; crearlas en `.env.local` (no versionado). Añadir los nombres, sin valores, a `.env.example` y documentarlos en `README.md` (en español).
3. Crear `app/_lib/supabase/client.ts` con `createBrowserClient`. Instanciar dentro de la función, no a nivel de módulo.
4. Crear `app/_lib/supabase/server.ts` con `createServerClient` y el manejo de cookies de `next/headers`.
5. Crear el proxy que llama a `auth.getUser()` para refrescar la cookie, con `matcher` que excluye estáticos e imágenes.
6. Verificar (ver criterios) y correr `npm run lint` y `npm run build`.

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr`.
- [ ] `.env.local` contiene las dos variables con valores y no está versionado; `.env.example` contiene los nombres sin valores y sí está versionado.
- [ ] `createClient()` de `server.ts` y de `client.ts` se instancian sin lanzar error con las variables definidas.
- [ ] Una llamada de prueba a `auth.getUser()` desde el servidor responde sin error de red ni de configuración (sin sesión devuelve `user: null`).
- [ ] Con `npm run dev`, `/`, `/biblioteca`, `/salon`, `/auth` y `/about` cargan igual que antes, con el proxy activo.
- [ ] El proxy no se ejecuta sobre `_next/static`, `_next/image` ni `favicon.ico`.
- [ ] Ninguna clave `service_role` aparece en el repo, en el HTML ni en los chunks de cliente.
- [ ] Sin errores ni warnings de hidratación en la consola de `/` y `/auth`.
- [ ] `git status` solo muestra archivos de esta spec; ninguna pantalla existente cambió.

## Decisiones tomadas y descartadas

- **Sí:** solo integración. **No:** auth, `profiles` ni puntuaciones; cada una va en su propia spec y esta deja la base lista.
- **Sí:** `@supabase/ssr`. Es el paquete oficial para cookies en App Router. **No:** solo `supabase-js` en cliente; no comparte sesión con el servidor.
- **Sí:** clave publicable en `NEXT_PUBLIC_…`. Está pensada para el cliente y depende de RLS. **No:** `service_role` en ningún archivo del repo.
- **Sí:** variables en `.env.local` y nombres en `.env.example`, como en el SPEC 03.
- **Sí:** instanciar los clientes dentro de funciones. Evita fallos de build si faltan variables. **No:** singleton a nivel de módulo.
- **Sí:** clientes en `app/_lib/supabase/`, junto a `_components` y `_data`. **No:** carpeta `lib/` en la raíz; el alias `@/*` apunta a la raíz pero el código vive en `app/`.
- **Sí:** proxy que refresca la sesión aunque aún no haya login, para que la próxima spec de auth no toque la infraestructura.
- **No:** importar desde `references/`.

## Riesgos

| Riesgo                                                         | Mitigación                                                                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `cacheComponents`: leer cookies en servidor falla en prerender | Los clientes no se usan en ninguna página todavía; confirmar con la guía del paso 1 antes de la próxima spec |
| El nombre y comportamiento del proxy difieren de lo conocido   | Leer `node_modules/next/dist/docs/` antes de crear el archivo                                                |
| El proxy añade una llamada de red a Supabase en cada petición  | Aceptado; `matcher` excluye estáticos. Si hay latencia, se revisa en la spec de auth                         |
| Variables ausentes rompen el proxy y toda la app               | El proxy debe dejar pasar la petición y registrar el error si faltan las variables                           |
| La clave publicable queda expuesta en el cliente               | Es su uso previsto; la protección real es RLS en las tablas futuras                                          |

## Qué **no** está en esta spec

- Registro, login y sesión real.
- Tablas, migraciones, RLS y tipos generados.
- Puntuaciones y Salón de la Fama en Supabase.
- Cambios a pantallas existentes.
- Tests automatizados persistentes.
