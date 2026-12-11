# SPEC 03 — Acerca de y formulario de contacto con Resend

> **Estado:** implemented
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-11
> **Objetivo:** Implementar la pantalla `/about` de `references/templates/home-about/about.jsx` y hacer que su formulario de contacto envíe un correo real con Resend mediante una Server Action.

## Alcance

**Dentro:**

- Nueva ruta `/about` con las secciones de `about.jsx`: hero «ACERCA DE ARCADE VAULT», tres highlights con icono, divisor de píxeles y sección de contacto.
- Formulario de contacto (nombre, correo, mensaje) con estados: inicial, enviando, éxito (terminal «VAULT-OS») y error.
- Envío del correo con el SDK `resend` desde una Server Action (`app/about/actions.ts`).
- Validación en servidor (campos obligatorios, formato de correo, longitudes máximas) y campo honeypot oculto anti-bots.
- `reply_to` = correo del visitante, para poder responder directamente.
- Destino y remitente configurables por variables de entorno: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`.
- Enlace «Acerca de» (`/about`) en el Nav, escritorio y panel móvil, activo en `/about`.
- Estilos de About/Contacto añadidos a `app/globals.css` (solo reglas faltantes).
- Reveal al hacer scroll reutilizando `app/_components/reveal.tsx` del SPEC 02.
- Metadata de `/about`.
- `.env.example` documentado, con excepción en `.gitignore`, y sección en `README.md` con la configuración de Resend.
- Verificación con Playwright y capturas en `.playwrite-screenshots/`.

**Fuera de alcance:**

- Rate limit por IP o servicio externo (queda como riesgo).
- Guardar los mensajes en base de datos o panel de administración.
- Correo de confirmación al visitante.
- CAPTCHA (Turnstile, reCAPTCHA).
- Plantillas de correo con React Email; el cuerpo es texto plano.
- Enlace a `/about` en el footer.
- Cambios a las pantallas de los specs 01 y 02 más allá del Nav.
- Reemplazar `globals.css` por `styles.css`.
- Tests automatizados persistentes.
- Importar nada desde `references/`.

## Modelo de datos

```ts
// app/about/actions.ts (nuevo, "use server")
interface ContactState {
  status: "idle" | "success" | "error";
  name?: string; // nombre ya recortado, para el mensaje de éxito
  error?: string; // mensaje legible en español
  fields?: Partial<Record<"name" | "email" | "msg", string>>; // error por campo
}

export async function sendContact(
  prev: ContactState,
  formData: FormData,
): Promise<ContactState>;
```

Campos del `FormData`: `name`, `email`, `msg`, `website` (honeypot; debe llegar vacío).

Límites: `name` ≤ 80, `email` ≤ 254, `msg` ≤ 2000 caracteres, todos tras `trim()`.

Variables de entorno (solo servidor, nunca `NEXT_PUBLIC_*`):

```
RESEND_API_KEY=
CONTACT_TO_EMAIL=
CONTACT_FROM_EMAIL=Arcade Vault <onboarding@resend.dev>
```

Sin persistencia nueva en cliente ni en servidor.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/` la guía de formularios/Server Actions y la de `cacheComponents` antes de escribir código. Instalar la dependencia: `npm i resend`.
2. Añadir a `app/globals.css` las reglas de About/Contacto presentes en `references/templates/home-about/styles.css` y ausentes en `globals.css` (`.about*`, `.highlight*`, `.hl-*`, `.about-divider`, `.div-*`, `.contact-*`, `.tip*`, `.field` si falta, `.terminal-success`, `.term-*`, `.shake`, `.caret` y keyframes asociados). Ante colisión, gana lo que ya existe.
3. Crear `app/_components/highlight-icon.tsx` con los tres iconos SVG (`HEART`, `BROWSER`, `PLANT`).
4. Crear `app/about/actions.ts` con `sendContact`: honeypot, validación, lectura de variables de entorno, `resend.emails.send({ from, to, replyTo, subject, text })`. Si falta alguna variable o Resend devuelve error, registrar en servidor y devolver `status: "error"` sin filtrar detalles internos.
5. Crear `app/_components/contact-form.tsx` (cliente): `useActionState(sendContact, ...)`, estado pendiente en el botón, `shake` ante error, terminal de éxito con «ENVIAR OTRO MENSAJE» y caja de error. Incluir el honeypot oculto con `tabIndex={-1}` y `autoComplete="off"`.
6. Crear `app/about/page.tsx` (servidor, `metadata.title = "Acerca de"`) que compone hero, highlights, divisor y contacto con `<ContactForm />`; las secciones `.reveal` usan el componente/hook del SPEC 02.
7. Añadir «Acerca de» a `app/_components/nav.tsx` (escritorio y panel móvil), activo con `pathname.startsWith("/about")`.
8. Crear `.env.example`, añadir `!.env.example` a `.gitignore` y documentar la configuración en `README.md` (en español).
9. Verificar con Playwright (ver criterios) y guardar capturas en `.playwrite-screenshots/`. Si el MCP de Playwright no conecta, usar `npx playwright` contra `npm run start`.
10. Correr `npm run lint` y `npm run build`.

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `/about` muestra el título «ACERCA DE ARCADE VAULT», el párrafo de misión, 3 highlights, el divisor de 24 píxeles y la sección «CONTÁCTANOS» con 3 tips.
- [ ] El Nav muestra «Acerca de» entre «Salón de la Fama» y los controles de sesión, activo solo en `/about`; el panel móvil también lo lista.
- [ ] Enviar el formulario con algún campo vacío no llama a Resend, aplica `shake` y muestra el error del campo.
- [ ] Un correo sin formato válido (`a@b`) es rechazado por el servidor con mensaje de error en el campo `email`.
- [ ] Un `msg` de más de 2000 caracteres es rechazado por el servidor.
- [ ] Con el honeypot `website` relleno, la acción devuelve `success` sin llamar a Resend.
- [ ] Con `.env.local` válido, enviar el formulario entrega un correo en `CONTACT_TO_EMAIL` con `reply_to` igual al correo del visitante, y la UI muestra la terminal con «MENSAJE RECIBIDO … GRACIAS, <NOMBRE EN MAYÚSCULAS>».
- [ ] Sin `RESEND_API_KEY` el formulario muestra el estado de error, conserva lo escrito y la consola del servidor registra la causa.
- [ ] Mientras se envía, el botón queda deshabilitado con texto «ENVIANDO…».
- [ ] «ENVIAR OTRO MENSAJE» vuelve al formulario vacío.
- [ ] `RESEND_API_KEY` no aparece en el HTML, en los chunks de cliente ni en la pestaña Network.
- [ ] `.env.local` no está versionado y `.env.example` sí.
- [ ] A 390 px no hay scroll horizontal en `/about`.
- [ ] Sin errores ni warnings de hidratación en la consola de `/about`.
- [ ] Capturas de `/about` (1280 px y 390 px), del estado de éxito y del de error guardadas en `.playwrite-screenshots/`.

## Decisiones tomadas y descartadas

- **Sí:** Server Action con `useActionState`. La clave nunca sale del servidor y es el mecanismo nativo de formularios en App Router. **No:** Route Handler `/api/contacto`; solo compensa si otro cliente lo consume.
- **Sí:** destino y remitente por variables de entorno. Cambiar a dominio propio no toca código. **No:** direcciones fijas en la action.
- **Sí:** remitente por defecto `onboarding@resend.dev` en desarrollo. Resend solo entrega con él al correo de la cuenta; en producción hay que verificar un dominio y cambiar `CONTACT_FROM_EMAIL`.
- **Sí:** revalidar en servidor aunque el cliente valide. El cliente se puede saltar.
- **Sí:** honeypot y `reply_to`. Frena bots básicos sin fricción y permite responder con un clic. **No:** rate limit en memoria; no es fiable en serverless.
- **Sí:** el honeypot relleno responde `success` sin enviar, para no darle señal al bot.
- **Sí:** ruta `/about`, como en la plantilla, y enlace en el Nav. Se aparta del español de `/biblioteca` y `/salon` por decisión del usuario. **No:** enlace en el footer.
- **Sí:** correo en texto plano con asunto `[Arcade Vault] Mensaje de <nombre>`. **No:** React Email; añade dependencia sin necesidad.
- **Sí:** error genérico al usuario («No pudimos enviar tu mensaje, inténtalo de nuevo») y detalle solo en el log del servidor.
- **Sí:** conservar las clases `av-*` y los nombres de la plantilla. **No:** reescribir a utilidades Tailwind.
- **No:** importar desde `references/`.
- Cierre de Phase 2 con supuestos explícitos: el estado de error reutiliza el estilo de terminal y la verificación del envío real depende de que el usuario aporte su `RESEND_API_KEY`.

## Riesgos

| Riesgo                                                                 | Mitigación                                                                                                                         |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `cacheComponents`: la página no debe leer datos dinámicos en prerender | `/about` es estática; `process.env` solo se lee dentro de la Server Action                                                         |
| Sin dominio verificado Resend solo entrega al correo de la cuenta      | Documentarlo en `README.md` y `.env.example`; en pruebas `CONTACT_TO_EMAIL` = correo de la cuenta Resend                           |
| Spam: sin rate limit un bot con POST directo puede agotar la cuota     | Honeypot + validación; si aparece abuso, spec aparte con Turnstile o rate limit externo                                            |
| Inyección de cabeceras vía `name` o `email` en asunto/`reply_to`       | Eliminar saltos de línea del `name` usado en el asunto y validar `email` con regex estricta                                        |
| `.env*` está ignorado por completo y `.env.example` no se versionaría  | Añadir `!.env.example` a `.gitignore`                                                                                              |
| Sin `RESEND_API_KEY` en CI/build, la importación falla                 | Instanciar `new Resend(key)` dentro de la action, no a nivel de módulo                                                             |
| El MCP de Playwright no conectó (CONNECT_TIMEOUT)                      | Usar `npx playwright` con servidor local; si no se puede, avisar y no declarar la verificación hecha                               |
| La verificación del correo real requiere credenciales del usuario      | Verificar el flujo con mock/errores sin clave y pedir al usuario la prueba con su clave; no declarar el envío real como verificado |

## Qué **no** está en esta spec

- Rate limit, CAPTCHA o moderación de mensajes.
- Almacenamiento de mensajes o panel de administración.
- Correo de confirmación al visitante y plantillas HTML.
- Enlace en el footer y cambios a otras pantallas.
- Tests automatizados persistentes.
