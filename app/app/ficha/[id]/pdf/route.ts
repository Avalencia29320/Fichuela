import { cookies } from "next/headers";
import { leerFicha } from "@/lib/fichas/datos";
import { fichaEnPdf } from "@/lib/fichas/pdf";
import { idUsuario } from "@/lib/supabase/servidor";

export const maxDuration = 60;

export async function GET(peticion: Request, { params }: { params: Promise<{ id: string }> }) {
  // La dirección propia sale de Vercel, no de la petición: ahí es donde se envía la sesión.
  const origen =
    process.env.VERCEL_ENV === "production" ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : new URL(peticion.url).origin;
  const ir = (ruta: string) => Response.redirect(new URL(ruta, origen), 303);

  if (!(await idUsuario())) return ir("/login");
  const { id } = await params;
  const ficha = await leerFicha(id); // solo devuelve las fichas de quien pregunta
  if (!ficha) return new Response("No existe", { status: 404 });
  if (ficha.estado === "preparando") return ir(`/app/ficha/${ficha.id}`);

  const todas = new URL(peticion.url).searchParams.has("todas");

  try {
    const pdf = await fichaEnPdf(`${origen}/app/ficha/${ficha.id}${todas ? "/niveles" : ""}`, (await cookies()).getAll());
    const nombre = encodeURIComponent(`${ficha.contenido?.titulo || ficha.tema}.pdf`).replace(/['()*]/g, "");
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="ficha.pdf"; filename*=UTF-8''${nombre}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("No se ha podido crear el PDF:", error);
    return ir(`/app/ficha/${ficha.id}?pdf=fallo`);
  }
}
