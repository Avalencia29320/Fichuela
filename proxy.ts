import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_CLAVE, SUPABASE_URL } from "@/lib/supabase/entorno";

/** Renueva la sesión en cada petición y no deja entrar en /app sin haber accedido. */
export async function proxy(peticion: NextRequest) {
  let respuesta = NextResponse.next({ request: peticion });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_CLAVE, {
    cookies: {
      getAll: () => peticion.cookies.getAll(),
      setAll(lista, cabeceras) {
        for (const { name, value } of lista) peticion.cookies.set(name, value);
        respuesta = NextResponse.next({ request: peticion });
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
        for (const [clave, valor] of Object.entries(cabeceras ?? {})) respuesta.headers.set(clave, valor);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const conSesion = Boolean(data?.claims);
  const ruta = peticion.nextUrl.pathname;

  if (!conSesion && (ruta === "/app" || ruta.startsWith("/app/"))) return ir("/login");
  if (conSesion && (ruta === "/login" || ruta === "/signup")) return ir("/app");
  return respuesta;

  function ir(destino: string) {
    const salto = NextResponse.redirect(new URL(destino, peticion.url));
    for (const cookie of respuesta.cookies.getAll()) salto.cookies.set(cookie);
    salto.headers.set("Cache-Control", "private, no-store");
    return salto;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api/|dibujos/|.*\\.(?:svg|png|webp|ico|txt)$).*)"],
};
