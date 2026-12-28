import type { Curso } from "./opciones";

// Cómo se dicta un texto. El método es el de la evaluación oficial de 3.º de Primaria (INEE, 2015):
// una lectura para entender, otra por trozos para escribir y una última para repasar.

export type Paso = {
  fase: "escuchar" | "escribir" | "repasar";
  /** Lo que dice la voz, en frases cortas: algunos navegadores se callan si una dura más de 15 segundos. */
  frases: string[];
  conSignos: string[];
  /** Letras que tiene que escribir el niño. */
  letras: number;
};

const PALABRAS_POR_TROZO: Record<Curso, number> = { 1: 3, 2: 4, 3: 5 };
/** Milisegundos para escribir una letra. Son una estimación, sin comprobar en clase: por eso se puede cambiar la espera. */
export const MS_POR_LETRA: Record<Curso, number> = { 1: 1500, 2: 1000, 3: 700 };

// Palabras que no se separan de la que va detrás: «en el / mar» se dicta «en el mar».
const PEGADAS = new Set(
  "a al ante bajo con contra de del desde en entre hacia hasta para por según sin sobre tras el la los las lo un una unos unas y e o u ni que si como cuando mientras porque donde mi mis tu tus su sus nuestro nuestra nuestros nuestras este esta estos estas ese esa esos esas aquel aquella cada muy más tan no se me te le les nos es son era está están ha han hay".split(" "),
);

const CIERRES: Record<string, string> = {
  ",": "coma",
  ";": "punto y coma",
  ":": "dos puntos",
  "…": "puntos suspensivos",
  "?": "se cierra interrogación",
  "!": "se cierra exclamación",
  "»": "se cierran comillas",
  ")": "se cierra paréntesis",
};
const APERTURAS: Record<string, string> = { "¿": "se abre interrogación", "¡": "se abre exclamación", "«": "se abren comillas", "(": "se abre paréntesis", "—": "raya" };

const palabrasDe = (texto: string) => texto.split(/\s+/).filter(Boolean);

/** Reparte una frase en trozos parecidos, sin dejar un artículo o una preposición al final de ninguno. */
function repartir(palabras: string[], maximo: number): string[] {
  const n = palabras.length;
  const mejor: { coste: number; desde: number }[] = [{ coste: 0, desde: 0 }];
  for (let fin = 1; fin <= n; fin++) {
    mejor[fin] = { coste: Infinity, desde: fin - 1 };
    for (let desde = Math.max(0, fin - maximo - 1); desde < fin; desde++) {
      const largo = fin - desde;
      const pegada = fin < n && PEGADAS.has(palabras[fin - 1].toLowerCase());
      const coste = mejor[desde].coste + (largo - maximo) ** 2 + (largo > maximo ? 2 : 0) + (pegada ? 20 : 0);
      if (coste < mejor[fin].coste) mejor[fin] = { coste, desde };
    }
  }
  const trozos: string[] = [];
  for (let fin = n; fin > 0; fin = mejor[fin].desde) trozos.unshift(palabras.slice(mejor[fin].desde, fin).join(" "));
  return trozos;
}

/** El trozo con sus signos dichos en voz alta. `punto` es el nombre del punto que le toca. */
function decirSignos(trozo: string, punto: string): string {
  const inicio = [...(trozo.match(/^[¿¡«(—]+/)?.[0] ?? "")].map((signo) => APERTURAS[signo]);
  const cola = trozo.match(/[.,;:…?!»)]+$/)?.[0] ?? "";
  const final = [...cola].map((signo) => (signo === "." ? punto : CIERRES[signo]));
  // La interrogación y la exclamación se dejan también escritas: así la voz las entona.
  const cuerpo = trozo.slice(0, trozo.length - cola.length) + (cola.match(/[?!]/)?.[0] ?? "");
  // Si la frase sigue, una coma: la voz no baja como si hubiera terminado.
  // Entre medias también comas: con un punto, las voces de Windows callan un segundo entero.
  return [...inicio, cuerpo, ...final].join(", ").replace(/([?!…]), /g, "$1 ") + (final.length ? "." : ",");
}

export function prepararDictado(texto: string, curso: Curso): Paso[] {
  const parrafos = texto.replace(/\.{3}/g, "…").split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const oraciones: string[] = [];
  const trozos: { texto: string; dicho: string }[] = [];
  parrafos.forEach((parrafo, i) => {
    const suyas = parrafo.split(/(?<=[.?!…][»)]*)\s+/); // solo si detrás hay un espacio: «1.º» no se parte
    suyas.forEach((oracion, j) => {
      const punto = j < suyas.length - 1 ? "punto y seguido" : i < parrafos.length - 1 ? "punto y aparte" : "punto final";
      oraciones.push(oracion);
      const partes = oracion.split(/(?<=[,;:])\s+/).flatMap((parte) => repartir(palabrasDe(parte), PALABRAS_POR_TROZO[curso]));
      const suyos: typeof trozos = [];
      for (const parte of partes) {
        const previo = suyos.at(-1);
        const dicho = decirSignos(parte, punto);
        // «Hoy,» o «y tú.» no se dictan solos: van con el trozo de al lado si no queda demasiado largo.
        const [a, b] = [palabrasDe(previo?.texto ?? "").length, palabrasDe(parte).length];
        if (previo && Math.min(a, b) <= 2 && a + b <= PALABRAS_POR_TROZO[curso] + 1) {
          previo.texto += ` ${parte}`;
          previo.dicho += ` ${dicho}`;
        } else suyos.push({ texto: parte, dicho });
      }
      trozos.push(...suyos);
    });
  });
  if (!trozos.length) return [];
  return [
    { fase: "escuchar", frases: oraciones, conSignos: oraciones, letras: 0 },
    ...trozos.map(({ texto, dicho }): Paso => ({ fase: "escribir", frases: [texto], conSignos: [dicho], letras: texto.replace(/\s/g, "").length })),
    { fase: "repasar", frases: oraciones, conSignos: trozos.map((t) => t.dicho), letras: 0 },
  ];
}
