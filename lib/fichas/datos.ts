import "server-only";
import { crearCliente } from "@/lib/supabase/servidor";
import { esquemaContenido, type Contenido } from "./esquema";
import { ESPERA_MAXIMA_MS, FICHAS_IA_AL_DIA, LISTA_NIVELES, type Asignatura, type Curso, type Letra, type Nivel } from "./opciones";

export type Estado = "preparando" | "lista" | "sin_ejercicios";
export type Motivo = "ia" | "limite" | "sin_clave";
export type Resumen = { id: string; tema: string; curso: Curso; asignatura: Asignatura; estado: Estado; motivo: Motivo | null; letra: Letra | null; nivel: Nivel; origen: string | null };
export type Ficha = Resumen & { tipos: string[]; contenido: Contenido | null };

type Fila = Resumen & { preparando_desde: string };

/** Si la IA lleva demasiado tiempo callada, la ficha deja de estar «preparando». */
function resumir(fila: Fila): Resumen {
  const { preparando_desde, ...ficha } = fila;
  const caducada = fila.estado === "preparando" && Date.now() - Date.parse(preparando_desde) > ESPERA_MAXIMA_MS;
  return caducada ? { ...ficha, estado: "sin_ejercicios", motivo: "ia" } : ficha;
}

const COLUMNAS = "id, tema, curso, asignatura, estado, motivo, preparando_desde, nivel, letra:contenido->>letra, origen:contenido->>origen";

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

/** Las versiones de una misma ficha comparten clave: la de la ficha de la que salieron. */
export const claveSerie = ({ id, origen }: Pick<Resumen, "id" | "origen">) => origen || id;

const porNivel = (a: Resumen, b: Resumen) => LISTA_NIVELES.indexOf(a.nivel) - LISTA_NIVELES.indexOf(b.nivel);

/** Junta en la lista las versiones de una misma ficha, en el sitio de la más reciente. */
export function agrupar(fichas: Resumen[]): Resumen[][] {
  const series = new Map<string, Resumen[]>();
  for (const ficha of fichas) {
    const clave = claveSerie(ficha);
    series.set(clave, [...(series.get(clave) ?? []), ficha]);
  }
  return [...series.values()].map((serie) => serie.sort(porNivel));
}

/** Todas las versiones de una ficha, ella incluida. */
export async function leerSerie(ficha: Resumen): Promise<Resumen[]> {
  const clave = claveSerie(ficha);
  const supabase = await crearCliente();
  const { data, error } = await supabase.from("fichas").select(COLUMNAS).or(`id.eq.${clave},contenido->>origen.eq.${clave}`).order("creada_en").returns<Fila[]>();
  if (error) throw new Error(`No se han podido leer las versiones: ${error.message}`);
  return data.map(resumir).sort(porNivel);
}

/** Cuántas fichas con IA le quedan hoy a quien pregunta. */
export async function fichasConIaQueQuedan(): Promise<number> {
  const supabase = await crearCliente();
  const hoy = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format();
  const { count } = await supabase.from("usos_ia").select("id", { count: "exact", head: true }).eq("dia", hoy).eq("clase", "ficha");
  return Math.max(0, FICHAS_IA_AL_DIA - (count ?? 0));
}

let hayTabla = false;

/** «Danos tu opinión» solo sale si la tabla `opiniones` ya está creada en Supabase. */
export async function sePuedeOpinar(): Promise<boolean> {
  if (hayTabla) return true;
  const supabase = await crearCliente();
  const { error } = await supabase.from("opiniones").select("id").limit(1);
  return (hayTabla = !error);
}
