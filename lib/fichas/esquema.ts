import { z } from "zod";
import { DIBUJOS, LISTA_AJUSTES, LISTA_LETRAS, type Ajuste, type Dibujo, type Letra, type Tipo } from "./opciones";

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
const verdadero = z.object({
  tipo: z.literal("verdadero"),
  enunciado: corto,
  items: z.array(z.object({ frase: corto, verdadera: z.boolean() })).max(10),
});
/** Las frases se guardan en su orden correcto; la hoja las desordena. */
const ordenar = z.object({ tipo: z.literal("ordenar"), enunciado: corto, frases: z.array(corto).max(8) });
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
const unir = z.object({
  tipo: z.literal("unir"),
  enunciado: corto,
  parejas: z.array(z.object({ izquierda: corto, derecha: corto })).max(8),
});
const definiciones = z.object({
  tipo: z.literal("definiciones"),
  enunciado: corto,
  items: z.array(z.object({ definicion: corto, palabra: corto })).max(10),
});
const clasificar = z.object({
  tipo: z.literal("clasificar"),
  enunciado: corto,
  grupos: z.array(z.object({ nombre: corto, palabras: z.array(corto).max(10) })).min(2).max(3),
});
/** Solo se guardan las palabras: la cuadrícula la hace siempre igual lib/fichas/sopa.ts. */
const sopa = z.object({ tipo: z.literal("sopa"), enunciado: corto, palabras: z.array(corto).max(12), diagonal: z.boolean() });
const dictado = z.object({ tipo: z.literal("dictado"), enunciado: corto, texto: largo });

export const esquemaEjercicio = z.discriminatedUnion("tipo", [lectura, verdadero, ordenar, elegir, completar, unir, definiciones, clasificar, sopa, dictado]);
export const esquemaContenido = z.object({
  titulo: corto,
  subtitulo: corto,
  dibujo: z.enum(Object.keys(DIBUJOS) as [Dibujo, ...Dibujo[]]),
  letra: z.enum(LISTA_LETRAS).default("escolar"), // las fichas antiguas no la traen
  tinta: z.enum(["color", "negra"]).default("color"), // «negra»: solo línea, para fotocopiar
  ajustes: z.array(z.enum(LISTA_AJUSTES)).max(LISTA_AJUSTES.length).default([]),
  origen: z.union([z.literal(""), z.uuid()]).default(""), // la ficha de la que es otro nivel
  ejercicios: z.array(esquemaEjercicio).max(10),
});

export type Ejercicio = z.infer<typeof esquemaEjercicio>;
export type Contenido = z.infer<typeof esquemaContenido>;

/** Lo que se envía para cambiar ejercicios de una ficha. «preguntas»: en una lectura, se conserva el texto. */
export const esquemaPedido = z
  .object({
    contenido: esquemaContenido,
    cambiar: z.array(z.number().int().min(0)).min(1).max(10),
    modo: z.enum(["todo", "preguntas"]),
    vistos: z.array(esquemaEjercicio).max(4),
  })
  .refine(({ contenido, cambiar }) => cambiar.every((i) => i < contenido.ejercicios.length));
export type Pedido = z.infer<typeof esquemaPedido>;
export type RespuestaPedido = { ejercicios: Ejercicio[] } | { fallo: "ia" | "limite" | "sin_clave" | "sesion" };

export const estaVacio = (e: Ejercicio) => JSON.stringify({ ...e, enunciado: "" }) === JSON.stringify({ ...ejercicioVacio(e.tipo), enunciado: "" });

/** Los ejercicios que preguntan por el texto de una lectura: si cambia el texto, dejan de encajar. */
export function dependientes(ejercicios: Ejercicio[], lectura: Ejercicio, comprension: boolean): Ejercicio[] {
  if (lectura.tipo !== "lectura" || estaVacio(lectura)) return [];
  const tipos: Tipo[] = comprension ? ["verdadero", "ordenar", "elegir"] : ["verdadero", "ordenar"];
  return ejercicios.filter((e) => tipos.includes(e.tipo) && !estaVacio(e));
}

/** La ficha antes de tener ejercicios. */
export const enBlanco = (tema: string, letra: Letra = "escolar", ajustes: Ajuste[] = []): Contenido => ({ titulo: tema.slice(0, 60), subtitulo: "", dibujo: "colegio", letra, tinta: "color", ajustes, origen: "", ejercicios: [] });

/** El hueco de una frase de «completar». */
export const HUECO = "___";

/** Un ejercicio en blanco, para rellenar a mano. */
export function ejercicioVacio(tipo: Tipo): Ejercicio {
  switch (tipo) {
    case "lectura":
      return { tipo, enunciado: "Lee y contesta.", titulo: "", texto: "", preguntas: [{ pregunta: "", respuesta: "" }] };
    case "verdadero":
      return { tipo, enunciado: "Rodea «Verdadero» o «Falso».", items: [{ frase: "", verdadera: true }] };
    case "ordenar":
      return { tipo, enunciado: "Escribe un número en cada recuadro para ordenar lo que pasa.", frases: ["", "", ""] };
    case "elegir":
      return { tipo, enunciado: "Rodea la respuesta correcta.", items: [itemElegir()] };
    case "completar":
      return { tipo, enunciado: "Completa las frases con estas palabras.", items: [{ frase: `Escribe aquí ${HUECO}.`, respuesta: "" }] };
    case "unir":
      return { tipo, enunciado: "Une cada palabra con su pareja.", parejas: [{ izquierda: "", derecha: "" }] };
    case "definiciones":
      return { tipo, enunciado: "Lee y escribe la palabra que corresponde.", items: [{ definicion: "", palabra: "" }] };
    case "clasificar":
      return {
        tipo,
        enunciado: "Clasifica estas palabras.",
        grupos: [
          { nombre: "Grupo 1", palabras: [] },
          { nombre: "Grupo 2", palabras: [] },
        ],
      };
    case "sopa":
      return { tipo, enunciado: "Busca estas palabras en la sopa de letras y rodéalas.", palabras: [], diagonal: false };
    case "dictado":
      return { tipo, enunciado: "Dictado.", texto: "" };
  }
}

export function itemElegir() {
  return { frase: "", subrayada: "", opciones: ["", "", ""], correcta: 0 };
}

/** El orden de la columna derecha de «unir». Ninguna pareja queda justo enfrente. */
export function ordenDerecha(parejas: { izquierda: string }[]): number[] {
  const orden = mezclar(parejas.map((_, i) => i), parejas.map((p) => p.izquierda).join());
  // Cada elemento pasa al sitio del siguiente de la lista mezclada: así nunca se queda en el suyo.
  const sitio: number[] = [];
  orden.forEach((i, k) => (sitio[i] = orden[(k + 1) % orden.length]));
  return sitio;
}

/** El orden en que salen las frases de «ordenar». Nunca es el correcto. */
export function desorden(frases: string[]): number[] {
  const orden = mezclar(frases.map((_, i) => i), frases.join());
  return orden.length > 1 && orden.every((n, i) => n === i) ? [...orden.slice(1), orden[0]] : orden;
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
