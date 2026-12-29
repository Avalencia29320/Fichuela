import type { Curso } from "./opciones";

// La cuadrícula no se guarda: sale siempre igual de las mismas palabras. Por eso, si se cambia este
// archivo, las sopas ya impresas dejan de coincidir con la solución de la ficha guardada.

export type Celda = [fila: number, columna: number];
export type Sopa = { letras: string[][]; sitios: { palabra: string; celdas: Celda[] }[] };

const LADO: Record<Curso, number> = { 1: 8, 2: 10, 3: 12 };
const LETRA_MAXIMA = 16;
const RELLENO = "AAEEIOUBCDFGHJLLMNÑPQRSTVZ";
const TODAS: Celda[] = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]]; // prettier-ignore
const FEAS =
  "ANO BOBA BOBO CABRON CACA CAGA CHOCHO COJON COÑO CULO DROGA FEA FEO FOLLA GORDA GORDO GUARRA GUARRO HOSTIA IDIOTA IMBECIL JODE MAMON MARICA MATA MEAR MIERDA MORIR MUERTE NAZI ORINA PEDO PENE PICHA PIPI PIS POLLA PORNO PUTA PUTO RABO SEXO SIDA SUICIDA TETA TONTA TONTO VAGINA VIOLA ZORRA".split(" ");

/** Como va en la cuadrícula: mayúsculas, sin tildes ni espacios. La Ñ se queda. */
export const enMayusculas = (palabra: string) =>
  palabra
    .toUpperCase()
    .replace(/Ñ/g, "\u0001")
    .normalize("NFD")
    .replace(/N\u0303/g, "\u0001")
    .replace(/[^A-Z\u0001]/g, "")
    .replace(/\u0001/g, "Ñ")
    .slice(0, LETRA_MAXIMA);

/** Las palabras que se pueden buscar: sin repetir y ninguna dentro de otra, que saldría dos veces. */
export function buscables(palabras: string[]): string[] {
  const claves = palabras.map(enMayusculas);
  return palabras.filter((_, i) => claves[i].length > 1 && !claves.some((otra, j) => i !== j && (otra === claves[i] ? j < i : otra.includes(claves[i])))).map((palabra) => palabra.trim());
}

/** Coloca las palabras y rellena los huecos. Solo hacia la derecha y hacia abajo; con `diagonal`, también en diagonal, siempre de izquierda a derecha. */
export function hacerSopa(lista: string[], curso: Curso, diagonal: boolean): Sopa {
  const palabras = buscables(lista);
  if (!palabras.length) return { letras: [], sitios: [] };
  const claves = palabras.map(enMayusculas);
  const largo = Math.max(LADO[curso], ...claves.map((clave) => clave.length));
  const azar = dado(`${claves.join()}|${curso}|${diagonal}`);
  for (let intento = 0; ; intento++) {
    // Si no caben o sale algo que no debe, se vuelve a empezar; cada pocos intentos, con más sitio.
    const crece = Math.floor(intento / 40);
    const columnas = largo + Math.ceil(crece / 2);
    const filas = Math.max(LADO[curso] - 1, ...claves.map((clave) => clave.length)) + crece;
    const sopa = colocar(claves, filas, columnas, diagonal, azar);
    if (!sopa) continue;
    const letras = sopa.letras.map((fila) => fila.map((letra) => letra || RELLENO[azar(RELLENO.length)]));
    if (intento < 400 && !limpia(letras, claves, sopa.celdas)) continue;
    return { letras, sitios: palabras.map((palabra, i) => ({ palabra, celdas: sopa.celdas[i] })) };
  }
}

function colocar(claves: string[], filas: number, columnas: number, diagonal: boolean, azar: (n: number) => number) {
  const letras = Array.from({ length: filas }, () => Array<string>(columnas).fill(""));
  const celdas: Celda[][] = [];
  const direcciones = TODAS.slice(0, diagonal ? 3 : 2);
  const orden = claves.map((_, i) => i).sort((a, b) => claves[b].length - claves[a].length || a - b);
  const giro = azar(direcciones.length);
  for (const [n, i] of orden.entries()) {
    const clave = claves[i];
    // Las direcciones se reparten; si en la que toca no cabe, vale cualquier otra.
    const caben = direcciones.map((direccion) => {
      const sitios: Celda[][] = [];
      for (let f = 0; f < filas; f++)
        for (let c = 0; c < columnas; c++) {
          const sitio = recorrer([f, c], direccion, clave.length);
          const [ff, cc] = sitio[sitio.length - 1];
          if (ff < 0 || ff >= filas || cc < 0 || cc >= columnas) continue;
          if (sitio.every(([y, x], k) => !letras[y][x] || letras[y][x] === clave[k])) sitios.push(sitio);
        }
      return sitios;
    });
    const sitios = caben.map((_, k) => caben[(n + giro + k) % caben.length]).find((lista) => lista.length);
    if (!sitios) return null;
    celdas[i] = sitios[azar(sitios.length)];
    celdas[i].forEach(([y, x], k) => (letras[y][x] = clave[k]));
  }
  return { letras, celdas };
}

const recorrer = ([f, c]: Celda, [df, dc]: Celda, n: number): Celda[] => Array.from({ length: n }, (_, k) => [f + df * k, c + dc * k]);

/** Cada palabra sale una sola vez, en cualquier dirección, y el relleno no forma ninguna palabra fea. */
function limpia(letras: string[][], claves: string[], celdas: Celda[][]): boolean {
  const firma = (sitio: Celda[]) => sitio.map(String).sort().join(" "); // «oso» se lee igual en los dos sentidos: es el mismo sitio
  return (
    claves.every((clave, i) => buscar(letras, clave).every((sitio) => firma(sitio) === firma(celdas[i]))) &&
    FEAS.every((fea) =>
      buscar(letras, fea).every((sitio) => {
        // «verano» contiene «ano»: dentro de una palabra de la lista no cuenta.
        const suyas = new Set(sitio.map(String));
        return celdas.some((palabra) => palabra.filter((celda) => suyas.has(String(celda))).length === suyas.size);
      }),
    )
  );
}

function buscar(letras: string[][], clave: string): Celda[][] {
  const hallados: Celda[][] = [];
  letras.forEach((fila, f) =>
    fila.forEach((letra, c) => {
      if (letra !== clave[0]) return;
      for (const [df, dc] of TODAS) {
        let k = 1;
        while (k < clave.length && letras[f + df * k]?.[c + dc * k] === clave[k]) k++;
        if (k === clave.length) hallados.push(recorrer([f, c], [df, dc], k));
      }
    }),
  );
  return hallados;
}

/** Números al azar que se repiten siempre para la misma semilla. */
function dado(semilla: string) {
  let n = 2166136261;
  for (const letra of semilla) n = Math.imul(n ^ letra.charCodeAt(0), 16777619);
  return (tope: number) => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % tope;
  };
}
