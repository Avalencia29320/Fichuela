"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { desorden, HUECO, mezclar, ordenDerecha, type Contenido, type Ejercicio } from "@/lib/fichas/esquema";
import { buscables, hacerSopa } from "@/lib/fichas/sopa";
import { LETRAS, MEDIDAS, VERSIONES, type Ajuste, type Curso, type Nivel } from "@/lib/fichas/opciones";
import { Marca } from "./Marca";
import { SopaLetras } from "./SopaLetras";

const MM = 96 / 25.4;
const ALTO_UTIL = 272; // mm de una página sin márgenes ni pie
const AIRE = 5; // mm mínimos antes de cada ejercicio
const AIRE_COMPACTO = 3.5; // lo mismo en la versión compacta
const CABECERA_BAJA = 11; // mm que se ahorran con el dibujo más bajo; el alto está en globals.css
const AIRE_EXTRA = 8; // mm que se pueden añadir para llenar la página
const LADO_SOPA: Record<Curso, number> = { 1: 9, 2: 8, 3: 7 }; // mm de cada letra de la sopa
const ANCHO_SOPA = 122; // mm; el resto es para la lista de palabras
const RESPUESTA_CORTA = 32; // letras que caben de sobra en un renglón

type Bloque = { clave: string; nodo: ReactNode; inicio: boolean };
type Medida = (typeof MEDIDAS)[Curso] & { ancho: number; talla: number; ajustes: Ajuste[]; curso: Curso };

/** Las medidas del curso con la letra y los ajustes de la ficha. */
function medir({ letra, ajustes }: Contenido, curso: Curso): Medida {
  const base = MEDIDAS[curso];
  const texto = ajustes.includes("grande") ? 1.2 : 1;
  const hueco = ajustes.includes("espacio") ? 1.25 : 1;
  return {
    pauta: base.pauta * hueco,
    letra: base.letra * texto,
    letrasPorRenglon: base.letrasPorRenglon / hueco,
    renglones: ajustes.includes("escribirMenos") ? 1 : base.renglones,
    ancho: LETRAS[letra].ancho * texto,
    talla: LETRAS[letra].talla,
    ajustes,
    curso,
  };
}
type Pagina = { indices: number[]; aire: number; suelta: boolean };

/**
 * La ficha en páginas A4: mide cada bloque y lo reparte sin partir ejercicios por la mitad.
 * `marca`: si la ficha tiene varios niveles, una forma al pie dice al maestro cuál es.
 * Si así se ahorra una cara, baja el dibujo de cabecera y, en 3.º, junta algo los renglones. La pauta no cambia.
 */
export function Hoja({ contenido, curso, marca }: { contenido: Contenido; curso: Curso; marca?: Nivel }) {
  const medida = medir(contenido, curso);
  const con = (ajuste: Ajuste) => contenido.ajustes.includes(ajuste);
  // Juntar renglones solo tiene sentido si nadie ha pedido más aire.
  const compactable = curso === 3 && !con("espacio") && !con("grande") && !con("menos");
  const porHoja = con("menos") ? 2 : Infinity;
  const sinDibujo = con("limpia");
  const clase = `escolar${con("espacio") ? " holgada" : ""}${contenido.tinta === "negra" ? " negra" : ""}`;
  const bloques: Bloque[] = [
    { clave: "cabecera", nodo: <Encabezado contenido={contenido} />, inicio: false },
    ...contenido.ejercicios.flatMap((ejercicio, i) =>
      trocear(ejercicio, i + 1, medida).map((nodo, j) => ({ clave: `${i}-${j}`, nodo, inicio: j === 0 })),
    ),
  ];
  const conMaestro = contenido.ejercicios.length > 0;

  const medidor = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const [paginas, setPaginas] = useState<Pagina[]>([]);
  const [version, setVersion] = useState({ compacta: false, baja: false });
  const [escala, setEscala] = useState(1);

  const repartir = useCallback(() => {
    if (!medidor.current) return;
    const versiones = Array.from(medidor.current.children).flatMap(({ children: cajas }, i) => {
      const altos = Array.from(cajas, (caja) => caja.getBoundingClientRect().height / MM);
      const inicios = Array.from(cajas, (caja) => caja.hasAttribute("data-inicio"));
      return (sinDibujo ? [false] : [false, true]).map((baja) => ({
        compacta: i > 0,
        baja,
        paginas: paginar(baja ? [altos[0] - CABECERA_BAJA, ...altos.slice(1)] : altos, inicios, i ? AIRE_COMPACTO : AIRE, porHoja),
      }));
    });
    // Gana la que ocupa menos caras y, si empatan, la que no aparta preguntas de su texto. Si no, la que menos cambia.
    const coste = (paginas: Pagina[]) => paginas.length * 100 + paginas.filter((pagina) => pagina.suelta).length;
    const { paginas: nuevas, compacta, baja } = versiones.reduce((mejor, otra) => (coste(otra.paginas) < coste(mejor.paginas) ? otra : mejor));
    setVersion((antes) => (antes.compacta === compacta && antes.baja === baja ? antes : { compacta, baja }));
    setPaginas((antes) => (JSON.stringify(antes) === JSON.stringify(nuevas) ? antes : nuevas));
  }, [porHoja, sinDibujo]);

  useLayoutEffect(repartir, [contenido, curso, repartir]);
  useEffect(() => {
    // Las letras llegan después que el texto: al cargar, se mide otra vez.
    document.fonts.ready.then(repartir);
    document.fonts.addEventListener("loadingdone", repartir);
    return () => document.fonts.removeEventListener("loadingdone", repartir);
  }, [repartir]);

  useLayoutEffect(() => {
    const caja = marco.current;
    if (!caja) return;
    const ajustar = () => caja.clientWidth && setEscala(Math.min(1, caja.clientWidth / (210 * MM + 2)));
    ajustar();
    const vigia = new ResizeObserver(ajustar);
    vigia.observe(caja);
    return () => vigia.disconnect();
  }, []);

  const { familia, talla, fina, gruesa, interlinea } = LETRAS[contenido.letra];
  const letra = {
    "--letra": `${medida.letra * talla}pt`,
    "--fuente": `"${familia}"`,
    "--fina": fina,
    "--gruesa": gruesa,
    "--interlinea": interlinea,
    "--ancho": medida.ancho,
  } as CSSProperties;
  return (
    <div ref={marco}>
      <div className="medidor no-imprimir" aria-hidden inert ref={medidor}>
        {(compactable ? ["", " compacta"] : [""]).map((junta) => (
          <div className={`${clase}${junta}`} style={letra} key={junta}>
            {bloques.map(({ clave, nodo, inicio }) => (
              <div className="bloque" key={clave} data-inicio={inicio ? "" : undefined}>
                {nodo}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="hojas">
        {paginas.map(({ indices, aire }, n) => (
          <section className={`hoja ${clase}${version.compacta ? " compacta" : ""}${version.baja ? " baja" : ""}`} key={n} style={{ ...letra, zoom: escala }} aria-label={`Página ${n + 1}`}>
            {indices.map((i, orden) =>
              bloques[i] ? (
                <div className="bloque" key={bloques[i].clave} style={bloques[i].inicio && orden ? { marginTop: `${aire}mm` } : undefined}>
                  {bloques[i].nodo}
                </div>
              ) : null,
            )}
            <footer>
              <span>{sinDibujo ? "" : "Colorea la moneda de cada ejercicio que termines."}</span>
              <span>
                {marca && <Marca nivel={marca} />}
                {n + 1}
              </span>
            </footer>
          </section>
        ))}
        {conMaestro && (
          <section className="hoja maestro" style={{ zoom: escala }} aria-label="Hoja para el maestro">
            <HojaMaestro contenido={contenido} pauta={medida.pauta} curso={curso} marca={marca} />
          </section>
        )}
      </div>
    </div>
  );
}

function paginar(altos: number[], inicios: boolean[], minimo: number, porHoja: number): Pagina[] {
  const paginas: { indices: number[]; alto: number; ejercicios: number }[] = [];
  let enHoja = 0;
  let actual = { indices: [] as number[], alto: 0, ejercicios: 0 };
  const cerrar = () => {
    if (actual.indices.length) paginas.push(actual);
    actual = { indices: [], alto: 0, ejercicios: 0 };
    enHoja = 0;
  };
  altos.forEach((alto, i) => {
    if (inicios[i]) {
      if (enHoja >= porHoja) cerrar();
      // Un ejercicio que no cabe entero, pero ocupa menos de media página, pasa completo a la siguiente.
      let entero = alto;
      for (let j = i + 1; j < altos.length && !inicios[j]; j++) entero += altos[j];
      if (actual.alto + minimo + entero > ALTO_UTIL && entero < ALTO_UTIL / 2) cerrar();
    }
    const aire = inicios[i] && actual.indices.length ? minimo : 0;
    if (actual.alto + aire + alto > ALTO_UTIL) {
      // La última pregunta no pasa sola a la otra cara: se lleva a la anterior.
      const ultima = !inicios[i] && (i + 1 === altos.length || inicios[i + 1]);
      const compania = ultima && actual.indices.length > 1 && !inicios[i - 1] ? actual.indices.pop() : undefined;
      cerrar();
      if (compania !== undefined) {
        actual.indices.push(compania);
        actual.alto += altos[compania];
      }
    }
    const separado = inicios[i] && actual.indices.length > 0;
    actual.indices.push(i);
    actual.alto += alto + (separado ? minimo : 0);
    actual.ejercicios += separado ? 1 : 0;
    enHoja += inicios[i] ? 1 : 0;
  });
  cerrar();
  return paginas.map(({ indices, alto, ejercicios }) => ({
    indices,
    suelta: indices[0] > 0 && !inicios[indices[0]],
    aire: minimo + (ejercicios ? Math.min(AIRE_EXTRA, Math.max(0, ALTO_UTIL - alto) / ejercicios) : 0),
  }));
}

function Encabezado({ contenido }: { contenido: Contenido }) {
  const largo = contenido.titulo.length;
  const limpia = contenido.ajustes.includes("limpia");
  return (
    <>
      <div className="nombre">
        <span>Nombre:</span>
        <Pauta alto={3.2} arriba={3.7} abajo={1.6} style={{ flex: 2.4 }} />
        <span>Fecha:</span>
        <Pauta alto={3.2} arriba={3.7} abajo={1.6} style={{ flex: 1 }} />
      </div>
      <div className={`rotulo-hoja${limpia ? " limpia" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!limpia && <img src={`/dibujos/${contenido.tinta === "negra" ? "negro/" : ""}${contenido.dibujo}.svg`} alt="" />}
        <div>
          <strong style={{ fontSize: largo > 45 ? "18pt" : largo > 28 ? "25pt" : undefined }}>{contenido.titulo}</strong>
          <span>{contenido.subtitulo}</span>
        </div>
      </div>
    </>
  );
}

/** Dos líneas separadas `alto` mm: la letra pequeña cabe justo entre ellas. El aire de alrededor está en globals.css. */
function Pauta({ alto, arriba, abajo, style, children }: { alto: number; arriba?: number; abajo?: number; style?: CSSProperties; children?: ReactNode }) {
  const aire: Record<string, string> = arriba === undefined ? {} : { "--arriba": `${arriba}mm`, "--abajo": `${abajo}mm` };
  const medidas: CSSProperties = { ...style, ...aire, ...({ "--alto": `${alto}mm` } as CSSProperties) };
  return (
    <div className="pauta" style={medidas}>
      <i />
      <i />
      {children}
    </div>
  );
}

function Renglones({ n, alto }: { n: number; alto: number }) {
  return Array.from({ length: n }, (_, i) => <Pauta key={i} alto={alto} />);
}

/** Una palabra ya escrita sobre la pauta: la letra pequeña ocupa justo el espacio entre las dos líneas. */
function Escrito({ texto, medida, hasta }: { texto: string; medida: Medida; hasta: number }) {
  const cabe = hasta / (texto.length * 0.56 * medida.ancho);
  return (
    <svg className="escrito" aria-hidden>
      <text style={{ fontSize: `${Math.min((medida.pauta / 0.565) * medida.talla, cabe)}mm` }}>{texto}</text>
    </svg>
  );
}

/** Marca la primera palabra de cada paso, que es la acción: «Rodea», «Completa»… */
function destacar(texto: string) {
  return texto.split("\n").map((linea, i) => {
    const [, antes, accion, resto] = /^(\s*(?:\d+\.?º?\)?\s*)?)(\p{L}+)(.*)$/u.exec(linea) ?? [, "", "", linea];
    return (
      <Fragment key={i}>
        {i > 0 && "\n"}
        {antes}
        {accion && <mark>{accion}</mark>}
        {resto}
      </Fragment>
    );
  });
}

function Enunciado({ n, texto, marcado }: { n: number; texto: string; marcado: boolean }) {
  return (
    <div className={`enunciado${texto.includes("\n") ? " pasos-enunciado" : ""}`}>
      <svg className="moneda" viewBox="0 0 40 40" aria-hidden>
        <circle cx="20" cy="20" r="18" fill="#fff" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2.4" />
        <text x="20" y="27" textAnchor="middle">
          {n}
        </text>
      </svg>
      <span>{marcado ? destacar(texto) : texto}</span>
    </div>
  );
}

/** Convierte un ejercicio en trozos que no se parten. El enunciado va siempre con el primero. */
function trocear(ejercicio: Ejercicio, n: number, medida: Medida): ReactNode[] {
  const enunciado = <Enunciado n={n} texto={ejercicio.enunciado} marcado={medida.ajustes.includes("destacar")} />;
  const resuelto = (i: number, total: number) => i === 0 && total > 1 && medida.ajustes.includes("ejemplo");
  const juntar = (primero: ReactNode, resto: ReactNode[] = []) => [
    <Fragment key="inicio">
      {enunciado}
      {primero}
    </Fragment>,
    ...resto,
  ];

  switch (ejercicio.tipo) {
    case "lectura":
      return juntar(
        <>
          <p className="lectura-titulo">{ejercicio.titulo}</p>
          <div className="lectura-texto">
            {ejercicio.texto.split(/\n+/).map((parrafo, i) => (
              <p key={i}>{parrafo}</p>
            ))}
          </div>
        </>,
        ejercicio.preguntas.map(({ pregunta, respuesta }, i) => (
          <div key={i}>
            <p className="pregunta">{pregunta}</p>
            <Renglones n={respuesta && respuesta.length <= RESPUESTA_CORTA ? 1 : medida.renglones} alto={medida.pauta} />
          </div>
        )),
      );
    case "verdadero": {
      const [primero, ...resto] = ejercicio.items.map((item, i) => (
        <div key={i} className="verdadero">
          <p>{item.frase}</p>
          {["Verdadero", "Falso"].map((opcion) => (
            <b key={opcion}>{resuelto(i, ejercicio.items.length) && (opcion === "Verdadero") === item.verdadera ? <em className="rodeada">{opcion}</em> : opcion}</b>
          ))}
        </div>
      ));
      return juntar(primero, resto);
    }
    case "ordenar":
      // Se comparan unas frases con otras: van juntas en la misma hoja.
      return juntar(
        <div className="ordenar">
          {desorden(ejercicio.frases).map((j) => (
            <Fragment key={j}>
              <b>{resuelto(j, ejercicio.frases.length) ? 1 : ""}</b>
              <p>{ejercicio.frases[j]}</p>
            </Fragment>
          ))}
        </div>,
      );
    case "elegir": {
      const { ancho } = medida;
      const ancha = ejercicio.items.some((item) => item.frase.length * ancho > 34 || item.opciones.some((o) => o.length * ancho > 13));
      const [primero, ...resto] = ejercicio.items.map((item, i) => (
        <div key={i} className={`elegir${ancha ? " ancha" : ""}`} style={{ "--n": item.opciones.length } as CSSProperties}>
          <p>{subrayar(item.frase, item.subrayada)}</p>
          {item.opciones.map((opcion, j) => (
            <b key={j}>{resuelto(i, ejercicio.items.length) && j === item.correcta ? <em className="rodeada">{opcion}</em> : opcion}</b>
          ))}
        </div>
      ));
      return juntar(primero, resto);
    }
    case "completar": {
      const palabras = ejercicio.items.map((item) => item.respuesta).filter(Boolean);
      const [primero, ...resto] = ejercicio.items.map((item, i) => (
        <p key={i} className="completar">
          {item.frase.split(HUECO).map((parte, j) => (
            <Fragment key={j}>
              {j > 0 && <span className="hueco" style={{ height: `${medida.pauta}mm` }}>
                  {resuelto(i, ejercicio.items.length) && <Escrito texto={item.respuesta} medida={medida} hasta={32} />}
                </span>}
              {parte}
            </Fragment>
          ))}
        </p>
      ));
      return juntar(
        <>
          {palabras.length > 0 && <Palabras lista={mezclar(palabras, palabras.join())} caja usada={resuelto(0, palabras.length) && palabras[0]} />}
          {primero}
        </>,
        resto,
      );
    }
    case "unir": {
      const { parejas } = ejercicio;
      // Con ejemplo, la primera pareja va enfrente y ya unida; las demás se desordenan entre ellas.
      const derecha = resuelto(0, parejas.length) ? [0, ...ordenDerecha(parejas.slice(1)).map((j) => j + 1)] : ordenDerecha(parejas);
      // La flecha cruza el ejercicio entero: va en un solo bloque para que no se parta entre dos hojas.
      return juntar(
        <div className="unir">
          {derecha.map((j, i) => (
            <Fragment key={i}>
              <span>{parejas[i].izquierda}</span>
              <i />
              {resuelto(i, parejas.length) && <hr />}
              <i />
              <span>{parejas[j].derecha}</span>
            </Fragment>
          ))}
        </div>,
      );
    }
    case "definiciones": {
      const palabras = ejercicio.items.map((item) => item.palabra).filter(Boolean);
      const [primero, ...resto] = ejercicio.items.map((item, i) => (
        <div key={i} className="definicion">
          <p>{item.definicion}</p>
          <Pauta alto={medida.pauta}>{resuelto(i, ejercicio.items.length) && <Escrito texto={item.palabra} medida={medida} hasta={50} />}</Pauta>
        </div>
      ));
      return juntar(
        <>
          {palabras.length > 0 && <Palabras lista={mezclar(palabras, palabras.join())} caja usada={resuelto(0, palabras.length) && palabras[0]} />}
          {primero}
        </>,
        resto,
      );
    }
    case "clasificar": {
      const palabras = ejercicio.grupos.flatMap((grupo) => grupo.palabras).filter(Boolean);
      // Un renglón por palabra: si sobra alguno, el niño cree que le falta una respuesta.
      const huecos = ejercicio.grupos.map((grupo) => grupo.palabras.filter(Boolean).length || 1);
      const columnas = ejercicio.grupos.length === 2 && Math.max(...huecos) > 2 ? 2 : 1;
      return juntar(
        <>
          <Palabras lista={mezclar(palabras, palabras.join())} usada={resuelto(0, palabras.length) && palabras[0]} />
          <div className="grupos" style={{ "--n": ejercicio.grupos.length } as CSSProperties}>
            {ejercicio.grupos.map((grupo, i) => (
              <div className="grupo" key={i}>
                <span>{grupo.nombre}</span>
                <div style={{ gridTemplateColumns: `repeat(${columnas}, 1fr)` }}>
                  {Array.from({ length: huecos[i] }, (_, k) => (
                    <Pauta key={k} alto={medida.pauta}>
                      {k === 0 && i === 0 && resuelto(0, palabras.length) && <Escrito texto={grupo.palabras[0]} medida={medida} hasta={columnas === 2 ? 34 : 48} />}
                    </Pauta>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>,
      );
    }
    case "sopa": {
      const palabras = buscables(ejercicio.palabras);
      const columnas = hacerSopa(palabras, medida.curso, ejercicio.diagonal).letras[0]?.length ?? 1;
      const lado = Math.min(LADO_SOPA[medida.curso] * (medida.ajustes.includes("grande") ? 1.15 : 1), ANCHO_SOPA / columnas);
      return juntar(
        <div className="sopa">
          <SopaLetras palabras={palabras} curso={medida.curso} diagonal={ejercicio.diagonal} lado={lado} resueltas={resuelto(0, palabras.length) ? "primera" : undefined} />
          <ul>
            {palabras.map((palabra, i) => (
              <li key={palabra}>{resuelto(i, palabras.length) ? <s>{palabra}</s> : palabra}</li>
            ))}
          </ul>
        </div>,
      );
    }
    case "dictado": {
      const lineas = Math.min(12, Math.max(2, Math.ceil(ejercicio.texto.length / medida.letrasPorRenglon)));
      return juntar(<Renglones n={lineas} alto={medida.pauta} />);
    }
  }
}

function Palabras({ lista, caja = false, usada }: { lista: string[]; caja?: boolean; usada?: string | false }) {
  return (
    <div className={`palabras${caja ? " caja" : ""}`}>
      {lista.map((palabra, i) => (
        <span key={i}>{palabra === usada ? <s>{palabra}</s> : palabra}</span>
      ))}
    </div>
  );
}

/** En la letra escolar varios guiones bajos se juntan en uno: el hueco se dibuja. */
function conHueco(texto: string) {
  return texto.split(/_{2,}/).map((parte, i, partes) => (
    <Fragment key={i}>
      {/* Pegado a otra letra, el hueco es de una sola: «bu__ón». */}
      {i > 0 && <span className={/^\p{L}/u.test(parte) || /\p{L}$/u.test(partes[i - 1]) ? "raya letra" : "raya"} />}
      {parte}
    </Fragment>
  ));
}

function subrayar(frase: string, palabra: string) {
  const i = palabra ? frase.indexOf(palabra) : -1;
  if (i < 0) return conHueco(frase);
  return (
    <>
      {conHueco(frase.slice(0, i))}
      <u>{palabra}</u>
      {conHueco(frase.slice(i + palabra.length))}
    </>
  );
}

/** En la hoja del maestro cada ejercicio ya lleva su número: los pasos van seguidos, sin «1.º», «2.º»… */
const sinNumeros = (enunciado: string) => (enunciado.includes("\n") ? enunciado.replace(/^\s*\d+\.?º?\)?\s*/gm, "") : enunciado);

function HojaMaestro({ contenido, pauta, curso, marca }: { contenido: Contenido; pauta: number; curso: Curso; marca?: Nivel }) {
  return (
    <>
      <h2>Hoja para el maestro</h2>
      <p>
        «{contenido.titulo}». Imprime en A4, a tamaño real (100 %). La pauta mide {String(pauta).replace(".", ",")} mm.
      </p>
      {marca && (
        <p>
          <Marca nivel={marca} /> <strong>Versión {VERSIONES[marca].de}.</strong> Sus hojas llevan un {VERSIONES[marca].forma} al pie, junto al número.
        </p>
      )}
      {contenido.ejercicios.map((ejercicio, i) => (
        <div key={i}>
          <h3>
            {i + 1}. {ejercicio.tipo === "dictado" ? "Texto del dictado" : sinNumeros(ejercicio.enunciado)}
          </h3>
          {ejercicio.tipo === "sopa" ? (
            <SopaLetras palabras={ejercicio.palabras} curso={curso} diagonal={ejercicio.diagonal} lado={3.8} resueltas="todas" />
          ) : (
            <p className="hecho">{solucion(ejercicio)}</p>
          )}
        </div>
      ))}
    </>
  );
}

function solucion(ejercicio: Exclude<Ejercicio, { tipo: "sopa" }>): string {
  switch (ejercicio.tipo) {
    case "lectura":
      return ejercicio.preguntas.map((p) => `${p.pregunta} ${p.respuesta}`).join("\n");
    case "verdadero":
      return ejercicio.items.map((item) => `${item.frase} ${item.verdadera ? "VERDADERO" : "FALSO"}`).join("\n");
    case "ordenar":
      return ejercicio.frases.map((frase, i) => `${i + 1}. ${frase}`).join("\n");
    case "elegir":
      return ejercicio.items
        .map(({ frase, opciones, correcta }) => {
          const respuesta = (opciones[correcta] ?? "").toUpperCase();
          return /_{2,}/.test(frase) ? frase.replace(/_{2,}/, respuesta) : `${frase} ${respuesta}`;
        })
        .join("\n");
    case "completar":
      return ejercicio.items.map((item) => item.frase.replace(HUECO, item.respuesta.toUpperCase())).join("\n");
    case "unir":
      return ejercicio.parejas.map((pareja) => `${pareja.izquierda}: ${pareja.derecha}`).join("\n");
    case "definiciones":
      return ejercicio.items.map((item) => `${item.definicion} ${item.palabra.toUpperCase()}`).join("\n");
    case "clasificar":
      return ejercicio.grupos.map((grupo) => `${grupo.nombre}: ${grupo.palabras.join(", ")}`).join("\n");
    case "dictado":
      return ejercicio.texto;
  }
}
