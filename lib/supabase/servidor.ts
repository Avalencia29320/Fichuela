import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { SUPABASE_CLAVE, SUPABASE_URL } from "./entorno";

/** Cliente de Supabase con la sesión de quien hace la petición. */
export async function crearCliente() {
  const almacen = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_CLAVE, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(lista) {
        try {
          for (const { name, value, options } of lista) almacen.set(name, value, options);
        } catch {
          // Al pintar una página no se pueden escribir cookies: de eso se encarga proxy.ts.
        }
      },
    },
  });
}

/** Id de la persona con sesión iniciada, o null. */
export const idUsuario = cache(async (): Promise<string | null> => {
  const supabase = await crearCliente();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
});
