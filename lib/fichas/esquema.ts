import { z } from "zod";
import { DIBUJOS, LISTA_LETRAS, type Dibujo, type Letra, type Tipo } from "./opciones";

// Forma de una ficha guardada. Admite textos vacíos porque el maestro puede estar escribiendo.
const corto = z.string().max(300);
const largo = z.string().max(2500);

const lectura = z.object({
  tipo: z.literal("lectura"),
  enunciado: corto,
  titulo: corto,
  texto: largo,
  preguntas: z.array(z.object({ pregunta: corto, respuesta: corto })).max(10),
});
const elegir = z.object({
  tipo: z.literal("elegir"),
  enunciado: corto,
  items: z
    .array(
      z.object({
        frase: corto,
        subrayada: corto,
        opciones: z.array(corto).min(2).max(4),
        correcta: z.number().int().min(0).max(3),
      }),
    )
    .max(12),
});
const completar = z.object({
  tipo: z.literal("completar"),
  enunciado: corto,
  items: z.array(z.object({ frase: corto, respuesta: corto })).max(12),
});
const clasificar = z.object({
  tipo: z.literal("clasificar"),
  enunciado: corto,
  grupos: z.array(z.object({ nombre: corto, palabras: z.array(corto).max(10) })).min(2).max(3),
});
const dictado = z.object({ tipo: z.literal("dictado"), enunciado: corto, texto: largo });

export const esquemaEjercicio = z.discriminatedUnion("tipo", [lectura, elegir, completar, clasificar, dictado]);
export const esquemaContenido = z.object({
  titulo: corto,
  subtitulo: corto,
  dibujo: z.enum(Object.keys(DIBUJOS) as [Dibujo, ...Dibujo[]]),
  letra: z.enum(LISTA_LETRAS).default("escolar"), // las fichas antiguas no la traen
  ejercicios: z.array(esquemaEjercicio).max(10),
});

export type Ejercicio = z.infer<typeof esquemaEjercicio>;
export type Contenido = z.infer<typeof esquemaContenido>;

/** La ficha antes de tener ejercicios. */
export const enBlanco = (tema: string, letra: Letra = "escolar"): Contenido => ({ titulo: tema.slice(0, 60), subtitulo: "", dibujo: "colegio", letra, ejercicios: [] });

/** El hueco de una frase de «completar». */
export const HUECO = "___";

/** Un ejercicio en blanco, para rellenar a mano. */
export function ejercicioVacio(tipo: Tipo): Ejercicio {
  switch (tipo) {
    case "lectura":
      return { tipo, enunciado: "Lee y contesta.", titulo: "", texto: "", preguntas: [{ pregunta: "", respuesta: "" }] };
    case "elegir":
      return { tipo, enunciado: "Rodea la respuesta correcta.", items: [itemElegir()] };
    case "completar":
      return { tipo, enunciado: "Completa las frases con estas palabras.", items: [{ frase: `Escribe aquí ${HUECO}.`, respuesta: "" }] };
    case "clasificar":
      return {
        tipo,
        enunciado: "Clasifica estas palabras.",
        grupos: [
          { nombre: "Grupo 1", palabras: [] },
          { nombre: "Grupo 2", palabras: [] },
        ],
      };
    case "dictado":
      return { tipo, enunciado: "Dictado.", texto: "" };
  }
}

export function itemElegir() {
  return { frase: "", subrayada: "", opciones: ["", "", ""], correcta: 0 };
}

/** Mezcla siempre igual para el mismo texto: la hoja no cambia al volver a abrirla. */
export function mezclar<T>(lista: T[], semilla: string): T[] {
  let n = 2166136261;
  for (const letra of semilla) n = Math.imul(n ^ letra.charCodeAt(0), 16777619);
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    n = Math.imul(n ^ (n >>> 15), 2246822507) + i;
    const j = (n >>> 0) % (i + 1);
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}
