import { esquemaPedido, type RespuestaPedido } from "@/lib/fichas/esquema";
import { generarOtros, hayClaveIA, type Encargo } from "@/lib/fichas/generar";
import { crearCliente, idUsuario } from "@/lib/supabase/servidor";

export const maxDuration = 90;

const responder = (cuerpo: RespuestaPedido, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "private, no-store" } });

/**
 * Pide a la IA otra versión de uno o varios ejercicios. No guarda nada: la mesa pone lo nuevo
 * en la ficha y lo guarda como cualquier cambio, así que si esto falla la ficha sigue igual.
 * Es una ruta y no una acción porque las acciones van en fila y frenaría el guardado.
 */
export async function POST(peticion: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await idUsuario())) return responder({ fallo: "sesion" }, 401);
  const pedido = esquemaPedido.safeParse(await peticion.json().catch(() => null)).data;
  const { id } = await params;
  if (!pedido) return responder({ fallo: "ia" }, 400);

  const supabase = await crearCliente();
  const { data: encargo } = await supabase.from("fichas").select("tema, curso, asignatura, nivel, tipos, nota").eq("id", id).maybeSingle<Encargo>();
  if (!encargo) return responder({ fallo: "ia" }, 404);
  if (!hayClaveIA()) return responder({ fallo: "sin_clave" }, 503);

  let { data: permitido, error } = await supabase.rpc("reservar_ejercicio_ia");
  // Mientras esa función no esté en Supabase, un ejercicio cuenta como una ficha entera.
  if (error?.code === "PGRST202") ({ data: permitido, error } = await supabase.rpc("reservar_uso_ia"));
  if (error) return responder({ fallo: "ia" }, 502);
  if (!permitido) return responder({ fallo: "limite" }, 429);

  try {
    return responder({ ejercicios: await generarOtros(encargo, pedido) });
  } catch (error) {
    console.error("La IA no ha cambiado el ejercicio:", error instanceof Error ? error.message : error);
    return responder({ fallo: "ia" }, 502);
  }
}
