import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Cliente para el servidor (Server Components, Server Actions, Route Handlers).
// Se instancia dentro de la función, no a nivel de módulo, y se crea uno nuevo por petición.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Un Server Component no puede escribir cookies. Se ignora: el proxy refresca la sesión.
          }
        },
      },
    },
  );
}
