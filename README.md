## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```

hola mundo

## Formulario de contacto (Resend)

El formulario de `/about` envía el correo con [Resend](https://resend.com) desde una Server Action.

1. Crea una API key en https://resend.com/api-keys.
2. Copia `.env.example` a `.env.local` y rellena las variables (solo se leen en el servidor):

   | Variable             | Descripción                                                                  |
   | -------------------- | ---------------------------------------------------------------------------- |
   | `RESEND_API_KEY`     | API key de Resend.                                                           |
   | `CONTACT_TO_EMAIL`   | Correo que recibe los mensajes.                                              |
   | `CONTACT_FROM_EMAIL` | Remitente. Por defecto `Arcade Vault <onboarding@resend.dev>` (solo pruebas). |

3. Reinicia `npm run dev` para que cargue las variables.

Sin un dominio verificado en Resend, el remitente de pruebas `onboarding@resend.dev` solo entrega al
correo con el que creaste tu cuenta de Resend. Para producción, verifica un dominio en Resend y usa una
dirección de ese dominio en `CONTACT_FROM_EMAIL`.

Si falta alguna variable, el formulario muestra un error genérico y la causa queda en la consola del servidor.
