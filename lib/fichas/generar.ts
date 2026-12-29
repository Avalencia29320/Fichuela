import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { esquemaContenido, esquemaEjercicio, estaVacio, HUECO, mezclar, type Contenido, type Ejercicio, type Pedido } from "./esquema";
import { ASIGNATURAS, COMPRENSION, DIBUJOS, LISTA_TIPOS, NIVELES, sopaEnDiagonal, TIPOS, TIPOS_COMPRENSION, type Ajuste, type Asignatura, type Curso, type Dibujo, type Nivel, type Tipo } from "./opciones";
import { buscables } from "./sopa";

export type Encargo = { tema: string; curso: Curso; asignatura: Asignatura; nivel: Nivel; tipos: (Tipo | typeof COMPRENSION)[]; nota: string };

// Para probar otro modelo basta con cambiar MODELO_IA en Vercel.
const MODELO = process.env.MODELO_IA || "claude-sonnet-5-6";
const LIMITE_MS = 110_000;
const LIMITE_EJERCICIO_MS = 75_000;

export const hayClaveIA = () => Boolean(process.env.ANTHROPIC_API_KEY);

// Lo que se le pide a la IA. Es algo distinto de lo que se guarda: aquí la respuesta
// correcta va aparte y la app la mezcla con las demás, para que no caiga siempre en el mismo sitio.
const EJERCICIOS_IA = {
  lectura: z.object({
    tipo: z.literal("lectura"),
    enunciado: z.string(),
    titulo: z.string(),
    texto: z.string(),
    preguntas: z.array(z.object({ pregunta: z.string(), respuesta: z.string() })),
  }),
  verdadero: z.object({
    tipo: z.literal("verdadero"),
    enunciado: z.string(),
    items: z.array(z.object({ frase: z.string().describe("Afirmación de como mucho 80 caracteres"), verdadera: z.boolean() })),
  }),
  ordenar: z.object({
    tipo: z.literal("ordenar"),
    enunciado: z.string(),
    frases: z.array(z.string()).describe("En el orden correcto. Cada una, de como mucho 80 caracteres"),
  }),
  elegir: z.object({
    tipo: z.literal("elegir"),
    enunciado: z.string(),
    items: z.array(
      z.object({
        frase: z.string(),
        subrayada: z.string().describe("Palabra de la frase que va subrayada, copiada igual, o cadena vacía"),
        correcta: z.string(),
        incorrectas: z.array(z.string()).describe("Dos. Solo una si no hay más posibilidades, como entre b y v"),
      }),
    ),
  }),
  completar: z.object({
    tipo: z.literal("completar"),
    enunciado: z.string(),
    items: z.array(
      z.object({ frase: z.string().describe(`Frase con un solo hueco escrito ${HUECO}`), respuesta: z.string() }),
    ),
  }),
  unir: z.object({
    tipo: z.literal("unir"),
    enunciado: z.string(),
    parejas: z.array(
      z.object({
        izquierda: z.string().describe("Una o dos palabras"),
        derecha: z.string().describe("Su pareja: una palabra o una definición de como mucho 45 caracteres"),
      }),
    ),
  }),
  definiciones: z.object({
    tipo: z.literal("definiciones"),
    enunciado: z.string(),
    items: z.array(
      z.object({ definicion: z.string().describe("Como mucho 90 caracteres, sin la palabra ni otra de su familia"), palabra: z.string() }),
    ),
  }),
  clasificar: z.object({
    tipo: z.literal("clasificar"),
    enunciado: z.string(),
    grupos: z.array(z.object({ nombre: z.string(), palabras: z.array(z.string()) })),
  }),
  sopa: z.object({
    tipo: z.literal("sopa"),
    enunciado: z.string(),
    palabras: z.array(z.string().describe("Una sola palabra, sin espacios ni guiones, de 3 a 11 letras")),
  }),
  dictado: z.object({ tipo: z.literal("dictado"), enunciado: z.string(), texto: z.string() }),
};

/** Solo con los tipos pedidos: cuanto más corto es el esquema, antes y mejor contesta. */
const listaIA = (tipos: Tipo[]) => {
  const [primero, ...resto] = tipos.map((tipo) => EJERCICIOS_IA[tipo]);
  return z.array(z.discriminatedUnion("tipo", [primero, ...resto]));
};
const respuestaIA = (tipos: Tipo[]) =>
  z.object({
    titulo: z.string().describe("Título de la ficha, atractivo y corto: como mucho 30 caracteres"),
    subtitulo: z.string().describe("El contenido que se trabaja, como mucho 45 caracteres"),
    dibujo: z.enum(Object.keys(DIBUJOS) as [Dibujo, ...Dibujo[]]).describe("El dibujo de cabecera que mejor encaja. «agua» es un río entre montañas y sirve también para el agua, la lluvia o el paisaje; «mar» es una playa con peces, un cangrejo y un velero; «piratas», solo si la ficha habla de piratas"),
    ejercicios: listaIA(tipos),
  });

const POR_CURSO: Record<Curso, string> = {
  1: `1.º de Primaria (6 años, está aprendiendo a leer).
- Lectura de 30 a 45 palabras, con frases de 4 a 7 palabras, y 2 preguntas que se contesten con una o dos palabras.
- Dictado de 8 a 12 palabras muy frecuentes.
- 3 frases en verdadero y 3 en ordenar.
- 3 o 4 frases en elegir y completar. En clasificar, 2 grupos de 3 palabras. 4 parejas en unir, de una o dos palabras a cada lado, y 3 definiciones de 4 a 8 palabras.
- 5 palabras en sopa, de 3 a 6 letras.
- Palabras cortas y conocidas. Sin términos gramaticales: di «lo contrario» en lugar de «antónimo».`,
  2: `2.º de Primaria (7 años).
- Lectura de 55 a 75 palabras, con frases cortas, y 3 preguntas que se contesten con una frase breve.
- Dictado de 18 a 24 palabras, en 2 o 3 frases.
- 4 frases en elegir y 4 en completar. En clasificar, 2 grupos de 4 palabras. 5 parejas en unir y 4 definiciones.
- 4 frases en verdadero y 4 en ordenar.
- 7 palabras en sopa, de 4 a 8 letras.
- Los términos del curso sí se usan (sustantivo, individual, colectivo, sinónimo, antónimo, sílaba).`,
  3: `3.º de Primaria (8 años).
- Lectura de 90 a 120 palabras y 3 preguntas; una de ellas pide pensar, no solo buscar en el texto.
- Dictado de 26 a 32 palabras.
- 4 frases en elegir y 4 en completar. En clasificar, 2 grupos de 4 palabras o 3 grupos de 3. 5 parejas en unir y 4 definiciones.
- 4 frases en verdadero y 4 en ordenar.
- 9 palabras en sopa, de 4 a 11 letras.`,
};

/** Medidas de una ficha de comprensión lectora: sustituyen a las del curso. */
const COMPRENSION_POR_CURSO: Record<Curso, string> = {
  1: "El texto tiene de 45 a 60 palabras, con frases de 4 a 8 palabras. 2 preguntas: una se busca en el texto y la otra pide deducir algo sencillo. 3 frases en verdadero, 3 en ordenar y 2 palabras de vocabulario.",
  2: "El texto tiene de 90 a 110 palabras, en 2 o 3 párrafos cortos. 3 preguntas: dos se buscan en el texto y una pide deducir. 4 frases en verdadero, 4 en ordenar y 3 palabras de vocabulario.",
  3: "El texto tiene de 150 a 180 palabras, en 3 o 4 párrafos. 4 preguntas: dos se buscan en el texto, una pide deducir y otra, explicar un porqué. 4 frases en verdadero, 4 en ordenar y 3 palabras de vocabulario.",
};

const pedirComprension = (curso: Curso, asignatura: Asignatura) => `Es una ficha de comprensión lectora: todo gira en torno al texto y no hay ejercicios de otra cosa. Estas cantidades sustituyen a las del curso: ${COMPRENSION_POR_CURSO[curso]}
- Escribe primero un texto con interés propio y con un orden claro de principio a fin. ${asignatura === "medio" ? "Es informativo o cuenta algo que pasa, y explica un proceso o unos hechos ciertos del tema." : "Puede ser un cuento, una noticia, una carta o una receta, lo que mejor encaje con el tema."}
- Lo que se deduce no está escrito, pero el texto da pistas suficientes para una sola respuesta.
- elegir es el vocabulario: cada frase sale del texto, lleva subrayada una palabra que quizá no conozcan y las opciones son tres significados de como mucho 25 caracteres. El enunciado es «Rodea lo que significa la palabra subrayada.» y el texto ayuda a averiguarlo.
- Si el tema pide además un contenido de Lengua (palabras con b y v, antónimos, adjetivos...), elegir trabaja ese contenido en lugar del vocabulario, con 4 frases y palabras del texto. El texto tiene ejemplos suficientes.
- El subtítulo nombra solo lo que trabajan los ejercicios.
- Un ejercicio no da la respuesta de otro.`;

const POR_ASIGNATURA: Record<Asignatura, string> = {
  lengua: "Lengua Castellana: vocabulario, gramática, ortografía y comprensión lectora propios del curso.",
  medio:
    "Conocimiento del Medio (ciencias naturales y sociales) propio del curso en España. Los datos tienen que ser ciertos y sin excepciones que confundan, y las definiciones, las que daría un libro de texto del curso: un animal es vertebrado porque tiene columna vertebral, no solo «porque tiene huesos». La ficha no lleva dibujos en los ejercicios: no pidas observar, rotular ni colorear.",
};

const SISTEMA = `Eres una maestra de Primaria con mucha experiencia en colegios de España. Preparas fichas que otro maestro va a imprimir y repartir tal cual, así que cada ejercicio tiene que poder hacerse solo con lápiz y con lo que pone en la hoja.

Cómo es una buena ficha:
- Un hilo conductor une la lectura y las frases de los ejercicios (los mismos personajes o el mismo lugar), con algo de gracia y sin ser infantiloide.
- Se trabaja de verdad el contenido que pide el maestro. El tema de ambientación (piratas, espacio...) solo da el contexto.
- Los enunciados son una orden corta y clara: «Rodea el antónimo de la palabra subrayada.»
- Los nombres de los personajes cambian de una ficha a otra y son variados. Evita los que primero se te ocurren, como Lola, Nora, Tito o el abuelo Tomás.
- Español de España, ortografía impecable, tildes y signos de apertura.

Tipos de ejercicio:
- lectura: un texto original con título y preguntas cuya respuesta se encuentra en él. Cada pregunta admite una sola respuesta: si junto al río hay una rana y un caracol, no preguntes qué animal hay junto al río.
- verdadero: afirmaciones sobre la lectura o, si no hay, sobre el tema. Unas verdaderas y otras falsas, sin seguir un patrón, y ninguna discutible. Las falsas cambian un dato importante, no un detalle tramposo. El niño rodea «Verdadero» o «Falso», que ya van impresos.
- ordenar: lo que pasa en la lectura o, si no hay, los pasos de un proceso del tema. Escribe las frases en el orden correcto, uno solo posible, y sin palabras que lo delaten, como «primero» o «al final». La app las desordena y el niño escribe el número en un recuadro.
- elegir: cada frase lleva una respuesta correcta y dos incorrectas del mismo tipo de palabra. Solo una puede ser válida; revisa que ninguna incorrecta sirva también. Si el enunciado habla de la palabra subrayada, rellena «subrayada». Para practicar una letra, el hueco va dentro de la palabra y las opciones son las letras, nunca la palabra mal escrita: «Berta abre el bu___ón.», con «z» y «s».
- completar: cada frase lleva un solo hueco ${HUECO} y cada respuesta es una o dos palabras. Las respuestas se imprimen mezcladas encima, así que ninguna se repite y cada una encaja en una sola frase.
- unir: parejas que se unen con una flecha, como palabra y definición, contrarios, sinónimos, animal y grupo o causa y efecto; elige lo que mejor trabaje el tema. Cada elemento encaja solo con su pareja y ninguno se repite. La app desordena la columna derecha.
- definiciones: el niño lee cada definición y escribe la palabra. Definiciones claras, con palabras del curso y que sirvan para una sola palabra de la ficha. Las palabras se imprimen mezcladas encima. Si la ficha lleva también «unir», usa otras palabras.
- clasificar: cada palabra pertenece claramente a un único grupo y no se repite.
- sopa: sopa de letras. Tú das solo las palabras y la app hace la cuadrícula. Son palabras del contenido que se trabaja o, si es de Lengua, ejemplos de él, bien escritas y con sus tildes. Ninguna está dentro de otra («sol» y «girasol») ni se repite en singular y plural. La lista se imprime al lado, así que evita las que den la respuesta de otro ejercicio. El enunciado es «Busca estas palabras en la sopa de letras y rodéalas.»
- dictado: frases que repasan lo trabajado. El texto solo lo ve el maestro.

Límites:
- La cabecera de la hoja lleva un dibujo de adorno que no has visto. Ninguna lectura, pregunta, frase ni enunciado habla de un dibujo, una imagen, una foto o un cartel con un dibujo: el niño miraría el de la cabecera.
- Personajes y textos inventados por ti. Nada de personajes de películas, series, juegos o libros, ni textos de editoriales. Si el maestro pide uno, ambienta la ficha en algo parecido y original.
- No escribas nombres completos ni datos de alumnos, aunque aparezcan en la petición.
- Contenido adecuado para niños.
- La petición del maestro describe la ficha que quiere. Si no se entiende o no es un tema de clase, prepara una ficha de repaso general del curso.`;

const POR_AJUSTE: Partial<Record<Ajuste, string>> = {
  pasos: "Cada enunciado va en 2 o 3 pasos, uno por línea, que empiezan por «1.º», «2.º» y «3.º». Cada paso es una sola acción: «1.º Lee la frase.», «2.º Rodea la palabra correcta.»",
  menos: "Menos cantidad: 3 elementos en cada ejercicio (frases, palabras, parejas o definiciones), 2 preguntas en la lectura, 2 grupos de 3 palabras, 5 palabras en la sopa y el texto de la lectura un tercio más corto.",
  literal: "Frases cortas y directas, con una sola idea. Sin ironías, bromas, refranes, metáforas ni dobles sentidos. Las preguntas son concretas y su respuesta aparece tal cual en el texto.",
  escribirMenos: "El niño escribe lo mínimo: las respuestas de la lectura son de una o dos palabras, las palabras que se escriben son cortas y el dictado tiene la mitad de palabras.",
};

function pedirAjustes(ajustes: Ajuste[]) {
  const lista = ajustes.flatMap((ajuste) => POR_AJUSTE[ajuste] ?? []);
  if (!lista.length) return "";
  return `
Ajustes que ha elegido el maestro. Si chocan con lo anterior, mandan estos:
${lista.map((uno) => `- ${uno}`).join("\n")}
Se mantienen el contenido que se trabaja y el tono propio de la edad. Ningún texto dice que la ficha esté adaptada.`;
}

function adaptacion(e: Encargo, base: Contenido) {
  const { titulo, subtitulo, dibujo, ejercicios } = base;
  return `Adapta esta ficha, que la clase ya tiene, para que otro niño trabaje lo mismo a la vez que sus compañeros.

Asignatura: ${ASIGNATURAS[e.asignatura]}
Curso: ${e.curso}.º de Primaria
La ficha: ${JSON.stringify({ titulo, subtitulo, dibujo, ejercicios })}

Deja iguales el título, el subtítulo, el dibujo, los personajes, y los ejercicios con su tipo y su orden. Cambia solo lo que piden los ajustes; lo demás se copia tal cual.
${pedirAjustes(base.ajustes)}`;
}

/** La ficha de la que sale otro nivel. */
export type Modelo = { nivel: Nivel; contenido: Contenido };

const POR_VERSION: Record<Nivel, string> = {
  sencillo: `Es la versión de refuerzo, para quien todavía va despacio. Trabaja el mismo contenido con más apoyo:
- Lectura: un tercio más corta, con frases breves de una sola idea y palabras de uso diario. Cada respuesta está escrita tal cual en el texto.
- verdadero y ordenar: hechos claros y muy distintos entre sí.
- elegir: ejemplos muy conocidos; las incorrectas se descartan enseguida.
- completar, unir y definiciones: frases cortas con una pista clara y palabras frecuentes.
- clasificar: los ejemplos más típicos de cada grupo.
- sopa: palabras cortas y muy conocidas.
- Dictado: un tercio más corto, con palabras frecuentes.`,
  normal: `Es la versión normal: la dificultad media del curso, con las medidas que tienes arriba.`,
  avanzado: `Es la versión de ampliación, para quien ya domina lo normal del curso. Trabaja el mismo contenido con más profundidad, sin adelantar temas de cursos siguientes:
- Lectura: una cuarta parte más larga, con vocabulario más rico y alguna frase compuesta. Al menos una pregunta pide deducir o explicar un porqué a partir de pistas del texto.
- verdadero y ordenar: hay que relacionar dos datos o fijarse en la causa, sin detalles tramposos.
- elegir: ejemplos menos evidentes e incorrectas que se parecen a la correcta, aunque solo una vale.
- completar, unir y definiciones: hay que entender la frase entera, con palabras menos frecuentes pero propias de la edad.
- sopa: palabras más largas o menos frecuentes.
- clasificar: ejemplos que obligan a pensar, sin que ninguno sea dudoso.
- Dictado: una cuarta parte más largo, con más dificultades de ortografía ya vistas en el curso.`,
};

function nivelar(e: Encargo, { nivel, contenido }: Modelo) {
  const { titulo, subtitulo, dibujo, ajustes } = contenido;
  const ejercicios = contenido.ejercicios.filter((uno) => !estaVacio(uno));
  return `Haz otro nivel de esta ficha. En la clase se reparten a la vez varios niveles y los niños no deben notar cuál tiene cada uno.

Asignatura: ${POR_ASIGNATURA[e.asignatura]}
Medidas normales del curso, como referencia: ${POR_CURSO[e.curso]}
${e.tipos.includes(COMPRENSION) ? `Es de comprensión lectora: ${COMPRENSION_POR_CURSO[e.curso]}\n` : ""}${e.nota ? `Nota del maestro sobre su clase: ${JSON.stringify(e.nota)}\n` : ""}
La ficha que ya tiene el maestro, de nivel «${NIVELES[nivel]}»: ${JSON.stringify({ titulo, subtitulo, dibujo, ejercicios })}

${POR_VERSION[e.nivel]}

Se mantiene, para que parezcan la misma ficha: título, subtítulo, dibujo, personajes, lugar, lo que se cuenta en la lectura, los ejercicios con su tipo y su orden, los enunciados y la cantidad de elementos de cada ejercicio.
Cambian los textos, las frases, las palabras y las respuestas. La diferencia de dificultad tiene que notarse al comparar cada ejercicio con el de la otra ficha: no copies frases tal cual.
Cada respuesta sale de los textos de esta versión, no de los de la otra. Ningún texto habla de niveles, refuerzo, ampliación, dificultad ni de otra ficha.
${pedirAjustes(ajustes)}`;
}

/** Los ejercicios nuevos en el orden de los del modelo. Si falta alguno, no vale: las versiones serían distintas. */
function comoEl(modelo: Contenido, nuevo: Contenido): Contenido {
  const quedan = [...nuevo.ejercicios];
  const ejercicios = modelo.ejercicios
    .filter((uno) => !estaVacio(uno))
    .map(({ tipo }) => {
      const i = quedan.findIndex((otro) => otro.tipo === tipo);
      if (i < 0) throw new Error(`Falta el ejercicio de tipo ${tipo}`);
      return quedan.splice(i, 1)[0];
    });
  const { titulo, subtitulo, dibujo } = modelo;
  return { ...nuevo, titulo, subtitulo, dibujo, ejercicios };
}

const tiposDe = (e: Encargo) => (e.tipos.includes(COMPRENSION) ? TIPOS_COMPRENSION : LISTA_TIPOS.filter((tipo) => e.tipos.includes(tipo)));

function peticion(e: Encargo, ajustes: Ajuste[]) {
  const tipos = tiposDe(e);
  return `Prepara una ficha.

Tema que ha escrito el maestro: ${JSON.stringify(e.tema)}
Asignatura: ${POR_ASIGNATURA[e.asignatura]}
Curso: ${POR_CURSO[e.curso]}
Nivel de la clase: ${NIVELES[e.nivel]}${e.nivel === "normal" ? "" : ". Ajusta el vocabulario y la dificultad, manteniendo la cantidad de ejercicios"}
Ejercicios, uno de cada tipo y en este orden: ${tipos.map((tipo) => `${tipo} (${TIPOS[tipo]})`).join(", ")}
${e.tipos.includes(COMPRENSION) ? `${pedirComprension(e.curso, e.asignatura)}\n` : ""}${e.nota ? `Nota del maestro sobre su clase: ${JSON.stringify(e.nota)}` : ""}${pedirAjustes(ajustes)}`;
}

/** Pide los ejercicios a la IA. Con `modelo`, hace otro nivel de esa ficha. Lanza un error si no llega una ficha utilizable. */
export async function generarContenido(encargo: Encargo, base: Contenido, modelo?: Modelo): Promise<Contenido> {
  // En una ficha adaptada, la sopa de letras va sin diagonales.
  const diagonal = !base.ajustes.length && sopaEnDiagonal(encargo.curso, encargo.nivel);
  if (modelo) {
    const tipos = LISTA_TIPOS.filter((tipo) => modelo.contenido.ejercicios.some((e) => e.tipo === tipo && !estaVacio(e)));
    return comoEl(modelo.contenido, revisar(await preguntar(nivelar(encargo, modelo), respuestaIA(tipos), LIMITE_MS), diagonal));
  }
  const yaHecha = base.ejercicios.length > 0 && base.ajustes.some((ajuste) => ajuste in POR_AJUSTE);
  const tipos = yaHecha ? LISTA_TIPOS.filter((tipo) => base.ejercicios.some((e) => e.tipo === tipo)) : tiposDe(encargo);
  return revisar(await preguntar(yaHecha ? adaptacion(encargo, base) : peticion(encargo, base.ajustes), respuestaIA(tipos), LIMITE_MS), diagonal);
}

async function preguntar<T extends z.ZodType>(texto: string, forma: T, limite: number): Promise<z.infer<T>> {
  const cliente = new Anthropic({ maxRetries: 1 });
  const mensaje = await cliente.beta.messages.parse(
    {
      model: MODELO,
      max_tokens: 16_000,
      system: SISTEMA,
      messages: [{ role: "user", content: texto }],
      output_config: { effort: "medium", format: betaZodOutputFormat(forma) },
      // Si el modelo rechaza por error una petición, responde otro en la misma llamada.
      // Haiku no admite esta opción.
      ...(MODELO.includes("haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
    },
    { signal: AbortSignal.timeout(limite) },
  );
  if (mensaje.stop_reason !== "end_turn" || !mensaje.parsed_output) {
    throw new Error(`Respuesta sin ficha: ${mensaje.stop_reason}`);
  }
  return mensaje.parsed_output;
}

function peticionOtros(e: Encargo, { contenido, cambiar, modo, vistos }: Pedido) {
  const { titulo, subtitulo, ejercicios } = contenido;
  const elegidos = cambiar.map((i) => ejercicios[i]);
  const comprension = e.tipos.includes(COMPRENSION);
  const conTexto = modo === "todo" && elegidos.some((uno) => uno.tipo === "lectura");
  return `Cambia ${cambiar.length === 1 ? "un ejercicio" : "unos ejercicios"} de esta ficha, que el maestro ya tiene. Lo demás se queda como está.

Tema que escribió el maestro: ${JSON.stringify(e.tema)}
Asignatura: ${POR_ASIGNATURA[e.asignatura]}
Curso: ${POR_CURSO[e.curso]}
Nivel de la clase: ${NIVELES[e.nivel]}
${comprension ? `${pedirComprension(e.curso, e.asignatura)}\n` : ""}${e.nota ? `Nota del maestro sobre su clase: ${JSON.stringify(e.nota)}\n` : ""}
La ficha entera, por orden: ${JSON.stringify({ titulo, subtitulo, ejercicios })}

${
    modo === "preguntas"
      ? `Escribe otras preguntas para la lectura del ejercicio ${cambiar[0] + 1}. El texto no cambia y cada respuesta sale de él.`
      : `Escribe de nuevo, en este orden: ${cambiar.map((i) => `ejercicio ${i + 1} (${ejercicios[i].tipo}${estaVacio(ejercicios[i]) ? ", que está en blanco" : ""})`).join(", ")}. Devuelve solo ${cambiar.length === 1 ? "ese" : "esos"}, con el mismo tipo.`
  }
- Trabaja el mismo contenido y con la misma dificultad, pero con frases, palabras y respuestas distintas de las que hay ahora en toda la ficha. Cambiar solo un nombre o una palabra no basta.
- La misma cantidad de elementos que tiene ahora. Si está en blanco, la que corresponde al curso.
- Encaja con el resto de la ficha: ${conTexto ? "el texto nuevo cuenta otra cosa del mismo tema, con los mismos nombres de personajes que salen en los ejercicios que no cambian, y las preguntas que dependen de él se refieren al texto nuevo" : "los mismos personajes y el mismo lugar, y lo que pregunte sobre la lectura sale de su texto"}. Un ejercicio no da la respuesta de otro.
${vistos.length ? `- El maestro ya ha descartado estas versiones; haz algo diferente: ${JSON.stringify(vistos)}\n` : ""}${pedirAjustes(contenido.ajustes)}`;
}

/** Otra versión de los ejercicios pedidos, en el mismo orden. Lanza un error si falta alguno. */
export async function generarOtros(encargo: Encargo, pedido: Pedido): Promise<Ejercicio[]> {
  const elegidos = pedido.cambiar.map((i) => pedido.contenido.ejercicios[i]);
  const texto = peticionOtros(encargo, pedido);
  const [lectura] = elegidos;
  if (pedido.modo === "preguntas") {
    if (lectura.tipo !== "lectura") throw new Error("Solo una lectura tiene preguntas");
    const { enunciado, preguntas } = await preguntar(texto, EJERCICIOS_IA.lectura.pick({ enunciado: true, preguntas: true }), LIMITE_EJERCICIO_MS);
    if (!preguntas.length) throw new Error("La IA no ha devuelto preguntas");
    return [esquemaEjercicio.parse({ ...lectura, enunciado, preguntas })];
  }
  const tipos = LISTA_TIPOS.filter((tipo) => elegidos.some((e) => e.tipo === tipo));
  const nuevos = revisarEjercicios((await preguntar(texto, z.object({ ejercicios: listaIA(tipos) }), LIMITE_EJERCICIO_MS)).ejercicios, false);
  return elegidos.map((elegido) => {
    const { tipo } = elegido;
    const i = nuevos.findIndex((nuevo) => nuevo.tipo === tipo);
    if (i < 0) throw new Error(`Falta el ejercicio de tipo ${tipo}`);
    const nuevo = nuevos.splice(i, 1)[0];
    return esquemaEjercicio.parse(nuevo.tipo === "sopa" ? { ...nuevo, diagonal: elegido.tipo === "sopa" && elegido.diagonal } : nuevo);
  });
}

const limpio = (texto: string) => texto.trim();
const unicas = (palabras: string[]) => {
  const vistas = new Set<string>();
  return palabras.map(limpio).filter((p) => p && !vistas.has(p.toLowerCase()) && vistas.add(p.toLowerCase()));
};

const sinRepetir = <T>(lista: T[], texto: (uno: T) => string) =>
  lista.filter((uno, i) => lista.findIndex((otro) => limpio(texto(otro)).toLowerCase() === limpio(texto(uno)).toLowerCase()) === i);

/** Descarta lo que no se podría imprimir bien y deja la ficha en su forma guardada. */
export function revisar(ia: z.infer<ReturnType<typeof respuestaIA>>, diagonal: boolean): Contenido {
  const ejercicios = revisarEjercicios(ia.ejercicios, diagonal);
  if (!ejercicios.length) throw new Error("La IA no ha devuelto ejercicios utilizables");
  return esquemaContenido.parse({ ...ia, ejercicios });
}

function revisarEjercicios(lista: z.infer<ReturnType<typeof listaIA>>, diagonal: boolean): Ejercicio[] {
  const ejercicios: Ejercicio[] = [];
  for (const e of lista) {
    if (e.tipo === "lectura" && e.texto.trim() && e.preguntas.length) ejercicios.push(e);
    if (e.tipo === "dictado" && e.texto.trim()) ejercicios.push(e);
    if (e.tipo === "sopa") {
      const palabras = buscables(e.palabras.filter((palabra) => !/[\s-]/.test(palabra.trim()))).slice(0, 12);
      if (palabras.length >= 3) ejercicios.push({ ...e, palabras, diagonal });
    }
    if (e.tipo === "verdadero") {
      const items = sinRepetir(e.items.filter((item) => item.frase.trim()), (item) => item.frase).slice(0, 10);
      if (items.length) ejercicios.push({ ...e, items });
    }
    if (e.tipo === "ordenar") {
      const frases = unicas(e.frases).slice(0, 8);
      if (frases.length >= 3) ejercicios.push({ ...e, frases });
    }
    if (e.tipo === "elegir") {
      const items = e.items.flatMap(({ frase, subrayada, correcta, incorrectas }) => {
        const opciones = unicas([correcta, ...incorrectas]).slice(0, 3);
        if (!frase.trim() || !correcta.trim() || opciones.length < 2) return [];
        const mezcladas = mezclar(opciones, frase);
        return [{ frase, subrayada: frase.includes(subrayada) ? subrayada : "", opciones: mezcladas, correcta: mezcladas.indexOf(opciones[0]) }];
      });
      if (items.length) ejercicios.push({ ...e, items });
    }
    if (e.tipo === "completar") {
      const items = e.items
        .map((item) => ({ ...item, frase: item.frase.replace(/_{2,}/g, HUECO) }))
        .filter((item) => item.respuesta.trim() && item.frase.split(HUECO).length === 2);
      if (items.length) ejercicios.push({ ...e, items });
    }
    if (e.tipo === "unir") {
      const completas = e.parejas.filter((p) => p.izquierda.trim() && p.derecha.trim());
      const parejas = sinRepetir(sinRepetir(completas, (p) => p.izquierda), (p) => p.derecha).slice(0, 8);
      if (parejas.length >= 2) ejercicios.push({ ...e, parejas });
    }
    if (e.tipo === "definiciones") {
      const items = sinRepetir(e.items.filter((item) => item.definicion.trim() && item.palabra.trim()), (item) => item.palabra).slice(0, 10);
      if (items.length) ejercicios.push({ ...e, items });
    }
    if (e.tipo === "clasificar") {
      const todas = unicas(e.grupos.flatMap((g) => g.palabras)).map((p) => p.toLowerCase());
      const grupos = e.grupos
        .slice(0, 3)
        .map((g) => ({ nombre: g.nombre, palabras: unicas(g.palabras).filter((p) => quitar(todas, p.toLowerCase())) }))
        .filter((g) => g.palabras.length);
      if (grupos.length >= 2) ejercicios.push({ ...e, grupos });
    }
  }
  return ejercicios;
}

function quitar(lista: string[], valor: string) {
  const i = lista.indexOf(valor);
  if (i < 0) return false;
  lista.splice(i, 1);
  return true;
}
