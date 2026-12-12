import { createBrowserClient } from "@supabase/ssr";

// Cliente para el navegador (componentes "use client").
// Se instancia dentro de la función, no a nivel de módulo, para no fallar en build si faltan variables.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
