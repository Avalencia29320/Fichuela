export const CURSOS = [1, 2, 3] as const;
export type Curso = (typeof CURSOS)[number];

export const ASIGNATURAS = { lengua: "Lengua", medio: "Medio" } as const;
export type Asignatura = keyof typeof ASIGNATURAS;

export const NIVELES = {
  sencillo: "Más sencillo",
  normal: "El normal del curso",
  avanzado: "Con más reto",
} as const;
export type Nivel = keyof typeof NIVELES;

export const TIPOS = {
  lectura: "Lectura con preguntas",
  elegir: "Elegir respuesta",
  completar: "Completar",
  clasificar: "Clasificar",
  dictado: "Dictado",
} as const;
export type Tipo = keyof typeof TIPOS;
export const LISTA_TIPOS = Object.keys(TIPOS) as Tipo[];

export const DIBUJOS = {
  piratas: "Piratas",
  animales: "Animales",
  espacio: "Espacio",
  bosque: "Bosque",
  colegio: "Colegio",
} as const;
export type Dibujo = keyof typeof DIBUJOS;

/**
 * Medidas por curso. `pauta` son los milímetros entre las dos líneas y `letra` el tamaño
 * del texto impreso en puntos. La de 2.º la vio una maestra; 1.º y 3.º están por confirmar en papel.
 */
export const MEDIDAS: Record<Curso, { pauta: number; letra: number; letrasPorRenglon: number; renglones: number }> = {
  1: { pauta: 4, letra: 13, letrasPorRenglon: 22, renglones: 1 },
  2: { pauta: 3.2, letra: 11, letrasPorRenglon: 30, renglones: 1 },
  3: { pauta: 2.8, letra: 10.5, letrasPorRenglon: 36, renglones: 2 },
};

/** Pasado este tiempo sin respuesta, la ficha se da por no completada. */
export const ESPERA_MAXIMA_MS = 120_000;
