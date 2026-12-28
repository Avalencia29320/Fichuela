import "server-only";
import { crearCliente } from "@/lib/supabase/servidor";
import { esquemaContenido, type Contenido } from "./esquema";
import { ESPERA_MAXIMA_MS, type Asignatura, type Curso, type Letra } from "./opciones";

export type Estado = "preparando" | "lista" | "sin_ejercicios";
export type Motivo = "ia" | "limite" | "sin_clave";
export type Resumen = { id: string; tema: string; curso: Curso; asignatura: Asignatura; estado: Estado; motivo: Motivo | null; letra: Letra | null };
export type Ficha = Resumen & { tipos: string[]; contenido: Contenido | null };

type Fila = Resumen & { preparando_desde: string };

/** Si la IA lleva demasiado tiempo callada, la ficha deja de estar «preparando». */
function resumir(fila: Fila): Resumen {
  const { preparando_desde, ...ficha } = fila;
  const caducada = fila.estado === "preparando" && Date.now() - Date.parse(preparando_desde) > ESPERA_MAXIMA_MS;
  return caducada ? { ...ficha, estado: "sin_ejercicios", motivo: "ia" } : ficha;
}

const COLUMNAS = "id, tema, curso, asignatura, estado, motivo, preparando_desde, letra:contenido->>letra";

export async function listarFichas(): Promise<Resumen[]> {
  const supabase = await crearCliente();
  const { data, error } = await supabase
    .from("fichas")
    .select(COLUMNAS)
    .order("creada_en", { ascending: false })
    .limit(200)
    .returns<Fila[]>();
  if (error) throw new Error(`No se han podido leer las fichas: ${error.message}`);
  return data.map(resumir);
}

export async function leerFicha(id: string): Promise<Ficha | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await crearCliente();
  const { data, error } = await supabase
    .from("fichas")
    .select(`${COLUMNAS}, tipos, contenido`)
    .eq("id", id)
    .maybeSingle<Fila & { tipos: string[]; contenido: unknown }>();
  if (error) throw new Error(`No se ha podido leer la ficha: ${error.message}`);
  if (!data) return null;
  const { tipos, contenido, ...fila } = data;
  return { ...resumir(fila), tipos, contenido: esquemaContenido.safeParse(contenido).data ?? null };
}

let hayTabla = false;

/** «Danos tu opinión» solo sale si la tabla `opiniones` ya está creada en Supabase. */
export async function sePuedeOpinar(): Promise<boolean> {
  if (hayTabla) return true;
  const supabase = await crearCliente();
  const { error } = await supabase.from("opiniones").select("id").limit(1);
  return (hayTabla = !error);
}
