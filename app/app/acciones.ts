"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { enBlanco, esquemaContenido, type Contenido } from "@/lib/fichas/esquema";
import { generarContenido, hayClaveIA, type Encargo } from "@/lib/fichas/generar";
import { ASIGNATURAS, ESPERA_MAXIMA_MS, LETRAS, LISTA_TIPOS, NIVELES, TIPOS_INICIALES, type Asignatura, type Curso, type Letra, type Nivel } from "@/lib/fichas/opciones";
import { crearCliente, idUsuario } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof crearCliente>>;
export type EstadoCrear = { error: string; tema: string } | null;

/** Guarda la ficha y, ya guardada, pide los ejercicios a la IA sin hacer esperar. */
export async function crearFicha(_: EstadoCrear, datos: FormData): Promise<EstadoCrear> {
  if (!(await idUsuario())) redirect("/login");
  const tema = String(datos.get("tema") ?? "").trim().slice(0, 200);
  if (!tema) return { error: "Escribe de qué quieres la ficha.", tema };

  const curso = Number(datos.get("curso"));
  const asignatura = String(datos.get("asignatura"));
  const nivel = String(datos.get("nivel"));
  const tipos = LISTA_TIPOS.filter((tipo) => datos.getAll("tipos").includes(tipo));
  const encargo: Encargo = {
    tema,
    curso: ([1, 2, 3].includes(curso) ? curso : 2) as Curso,
    asignatura: (asignatura in ASIGNATURAS ? asignatura : "lengua") as Asignatura,
    nivel: (nivel in NIVELES ? nivel : "normal") as Nivel,
    tipos: tipos.length ? tipos : TIPOS_INICIALES,
    nota: String(datos.get("nota") ?? "").trim().slice(0, 300),
  };

  const elegida = String(datos.get("letra"));
  const letra = (elegida in LETRAS ? elegida : "escolar") as Letra;

  const supabase = await crearCliente();
  const { data, error } = await supabase.from("fichas").insert({ ...encargo, contenido: enBlanco(tema, letra) }).select("id").single<{ id: string }>();
  if (error) {
    console.error("No se ha guardado la ficha:", error.message);
    return { error: "No hemos podido guardar la ficha. Prueba otra vez.", tema };
  }
  await prepararEjercicios(supabase, data.id, encargo, letra);
  revalidatePath("/app");
  return null;
}

/** «Probar otra vez» en una ficha que se quedó sin ejercicios. */
export async function reintentar(id: string) {
  const supabase = await crearCliente();
  const caducada = new Date(Date.now() - ESPERA_MAXIMA_MS).toISOString();
  const { data } = await supabase
    .from("fichas")
    .update({ estado: "preparando", motivo: null, preparando_desde: new Date().toISOString() })
    .eq("id", id)
    .or(`estado.eq.sin_ejercicios,and(estado.eq.preparando,preparando_desde.lt.${caducada})`)
    .select("tema, curso, asignatura, nivel, tipos, nota, letra:contenido->>letra")
    .maybeSingle<Encargo & { letra: Letra | null }>();
  if (data) await prepararEjercicios(supabase, id, data, data.letra ?? "escolar");
  revalidatePath("/app", "layout");
}

async function prepararEjercicios(supabase: Cliente, id: string, encargo: Encargo, letra: Letra) {
  if (!hayClaveIA()) return dejarSinEjercicios(supabase, id, "sin_clave");
  const { data: permitido, error } = await supabase.rpc("reservar_uso_ia");
  if (error) return dejarSinEjercicios(supabase, id, "ia");
  if (!permitido) return dejarSinEjercicios(supabase, id, "limite");
  after(async () => {
    try {
      const contenido = { ...(await generarContenido(encargo)), letra };
      const { error } = await supabase
        .from("fichas")
        .update({ contenido, estado: "lista", motivo: null })
        .eq("id", id)
        .eq("estado", "preparando");
      if (error) throw error;
    } catch (error) {
      console.error("La IA no ha completado la ficha:", error instanceof Error ? error.message : error);
      await dejarSinEjercicios(supabase, id, "ia");
    }
  });
}

async function dejarSinEjercicios(supabase: Cliente, id: string, motivo: "ia" | "limite" | "sin_clave") {
  await supabase.from("fichas").update({ estado: "sin_ejercicios", motivo }).eq("id", id).eq("estado", "preparando");
}

/** Guarda los cambios del editor. Devuelve false si no se han podido guardar. */
export async function guardarContenido(id: string, contenido: Contenido): Promise<boolean> {
  const valido = esquemaContenido.safeParse(contenido);
  if (!valido.success) return false;
  const supabase = await crearCliente();
  const { data, error } = await supabase
    .from("fichas")
    .update({ contenido: valido.data, estado: "lista", motivo: null })
    .eq("id", id)
    .select("id");
  return !error && data.length === 1;
}

export async function borrarFicha(id: string) {
  const supabase = await crearCliente();
  const { error } = await supabase.from("fichas").delete().eq("id", id);
  if (error) throw new Error("No se ha podido borrar la ficha");
  redirect("/app");
}
