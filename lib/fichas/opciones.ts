export const CURSOS = [1, 2, 3] as const;
export type Curso = (typeof CURSOS)[number];

export const ASIGNATURAS = { lengua: "Lengua", medio: "Conocimiento del Medio" } as const;
export type Asignatura = keyof typeof ASIGNATURAS;

export const NIVELES = {
  sencillo: "Más sencillo",
  normal: "El normal del curso",
  avanzado: "Con más reto",
} as const;
export type Nivel = keyof typeof NIVELES;
export const LISTA_NIVELES = Object.keys(NIVELES) as Nivel[];

/** «Una ficha, tres niveles»: cómo ve el maestro cada versión. En la hoja del niño solo sale la forma. */
export const VERSIONES: Record<Nivel, { nombre: string; de: string; forma: string }> = {
  sencillo: { nombre: "Refuerzo", de: "de refuerzo", forma: "triángulo" },
  normal: { nombre: "Normal", de: "normal", forma: "círculo" },
  avanzado: { nombre: "Ampliación", de: "de ampliación", forma: "cuadrado" },
};

/** El mismo tope por persona que `reservar_uso_ia` en supabase/esquema.sql. */
export const FICHAS_IA_AL_DIA = 12;

export const TIPOS = {
  lectura: "Lectura con preguntas",
  verdadero: "Verdadero o falso",
  ordenar: "Ordenar lo que pasa",
  elegir: "Elegir respuesta",
  completar: "Completar",
  unir: "Unir con flechas",
  definiciones: "Definiciones",
  clasificar: "Clasificar",
  sopa: "Sopa de letras",
  dictado: "Dictado",
} as const;
export type Tipo = keyof typeof TIPOS;
export const LISTA_TIPOS = Object.keys(TIPOS) as Tipo[];
/** En qué fichas la sopa de letras lleva también palabras en diagonal. El maestro lo puede cambiar. */
export const sopaEnDiagonal = (curso: Curso, nivel: Nivel) => nivel !== "sencillo" && (curso === 3 || (curso === 2 && nivel === "avanzado"));

/** Los que lleva una ficha si el maestro no toca nada: con más, no cabría en dos caras. */
export const TIPOS_INICIALES: Tipo[] = ["lectura", "elegir", "completar", "clasificar", "dictado"];

export const MAX_OPINION = 1500;

/** Una ficha de comprensión lectora gira en torno a un texto más largo: la app elige los ejercicios. */
export const COMPRENSION = "comprension";
export const TIPOS_COMPRENSION: Tipo[] = ["lectura", "verdadero", "ordenar", "elegir"];

export const DIBUJOS = {
  piratas: "Piratas",
  animales: "Animales",
  espacio: "Espacio",
  bosque: "Bosque",
  agua: "Río y montaña",
  mar: "Mar y playa",
  colegio: "Colegio",
} as const;
export type Dibujo = keyof typeof DIBUJOS;

/**
 * Letras del texto impreso, todas con licencia libre (OFL). `talla` iguala la altura de la «x» con la
 * escolar, para que todas se vean del mismo tamaño y guarden proporción con la pauta. `ancho` compara
 * lo que ocupa una línea. `fina` y `gruesa` son los pesos de los textos y de los enunciados.
 */
export const LETRAS = {
  escolar: { nombre: "Escolar enlazada", grupo: "Enlazadas", familia: "Playwrite ES", talla: 1, ancho: 1, fina: 300, gruesa: 400, interlinea: 1.9 },
  adornada: { nombre: "Enlazada con mayúsculas adornadas", grupo: "Enlazadas", familia: "Playwrite ES Deco", talla: 1, ancho: 1, fina: 300, gruesa: 400, interlinea: 1.9 },
  comic: { nombre: "Comic (parecida a Comic Sans)", grupo: "De imprenta", familia: "Comic Neue", talla: 1.05, ancho: 0.9, fina: 400, gruesa: 700, interlinea: 1.7 },
  andika: { nombre: "Andika, para aprender a leer", grupo: "De imprenta", familia: "Andika", talla: 1.04, ancho: 0.95, fina: 400, gruesa: 700, interlinea: 1.7 },
  redonda: { nombre: "Redonda (Quicksand)", grupo: "De imprenta", familia: "Quicksand", talla: 1, ancho: 0.95, fina: 500, gruesa: 700, interlinea: 1.7 },
  manuscrita: { nombre: "Escrita a mano, sin enlazar", grupo: "De imprenta", familia: "Patrick Hand", talla: 1.11, ancho: 0.8, fina: 400, gruesa: 400, interlinea: 1.6 },
  lexend: { nombre: "Lexend, clara y espaciada", grupo: "De imprenta", familia: "Lexend", talla: 0.99, ancho: 1, fina: 300, gruesa: 500, interlinea: 1.7 },
  opendyslexic: { nombre: "OpenDyslexic, muy espaciada", grupo: "De imprenta", familia: "OpenDyslexic", talla: 0.93, ancho: 1.45, fina: 400, gruesa: 700, interlinea: 1.7 },
} as const;
export type Letra = keyof typeof LETRAS;
export const LISTA_LETRAS = Object.keys(LETRAS) as [Letra, ...Letra[]];

/**
 * Adaptaciones de una ficha. Las de `ia` cambian los textos; las demás, solo la maquetación.
 * Salen de guías de educación y asociaciones: ver README.
 */
export const AJUSTES = {
  pasos: { nombre: "Instrucciones paso a paso", ia: true },
  destacar: { nombre: "Destacar qué hay que hacer", ia: false },
  menos: { nombre: "Menos ejercicios por hoja", ia: true },
  ejemplo: { nombre: "Primera respuesta de ejemplo", ia: false },
  literal: { nombre: "Frases cortas, sin dobles sentidos", ia: true },
  escribirMenos: { nombre: "Escribir menos", ia: true },
  espacio: { nombre: "Más espacio y pauta más grande", ia: false },
  grande: { nombre: "Letra más grande", ia: false },
  limpia: { nombre: "Hoja sin dibujos", ia: false },
} as const;
export type Ajuste = keyof typeof AJUSTES;
export const LISTA_AJUSTES = Object.keys(AJUSTES) as [Ajuste, ...Ajuste[]];

/** Elegir una necesidad solo marca sus ajustes. No se guarda ni sale en la ficha. */
export const NECESIDADES: Record<string, Ajuste[]> = {
  TEA: ["pasos", "menos", "ejemplo", "literal", "limpia"],
  "TDA y TDAH": ["pasos", "destacar", "menos"],
  Disgrafía: ["escribirMenos", "espacio"],
  Discalculia: ["pasos", "destacar", "menos"],
};

/**
 * Medidas por curso. `pauta` son los milímetros entre las dos líneas y `letra` el tamaño
 * del texto impreso en puntos. La de 2.º la vio una maestra; 1.º y 3.º están por confirmar en papel.
 */
export const MEDIDAS: Record<Curso, { pauta: number; letra: number; letrasPorRenglon: number; renglones: number }> = {
  1: { pauta: 4, letra: 13, letrasPorRenglon: 22, renglones: 1 },
  2: { pauta: 3.2, letra: 11, letrasPorRenglon: 30, renglones: 1 },
  3: { pauta: 2.8, letra: 10.5, letrasPorRenglon: 40, renglones: 2 },
};

/** Pasado este tiempo sin respuesta, la ficha se da por no completada. */
export const ESPERA_MAXIMA_MS = 120_000;
