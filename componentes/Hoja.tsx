"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HUECO, mezclar, ordenDerecha, type Contenido, type Ejercicio } from "@/lib/fichas/esquema";
import { LETRAS, MEDIDAS, type Curso, type Letra } from "@/lib/fichas/opciones";

const MM = 96 / 25.4;
const ALTO_UTIL = 272; // mm de una página sin márgenes ni pie
const AIRE = 5; // mm mínimos antes de cada ejercicio
const AIRE_COMPACTO = 3.5; // lo mismo en la versión compacta
const AIRE_EXTRA = 8; // mm que se pueden añadir para llenar la página
const RESPUESTA_CORTA = 32; // letras que caben de sobra en un renglón

type Bloque = { clave: string; nodo: ReactNode; inicio: boolean };
type Medida = (typeof MEDIDAS)[Curso];
type Pagina = { indices: number[]; aire: number };

/**
 * La ficha en páginas A4: mide cada bloque y lo reparte sin partir ejercicios por la mitad.
 * En 3.º se mide también con los renglones algo más juntos, y se usa así solo si ahorra una cara.
 */
export function Hoja({ contenido, curso }: { contenido: Contenido; curso: Curso }) {
  const medida = MEDIDAS[curso];
  const bloques: Bloque[] = [
    { clave: "cabecera", nodo: <Encabezado contenido={contenido} />, inicio: false },
    ...contenido.ejercicios.flatMap((ejercicio, i) =>
      trocear(ejercicio, i + 1, medida, contenido.letra).map((nodo, j) => ({ clave: `${i}-${j}`, nodo, inicio: j === 0 })),
    ),
  ];
  const conMaestro = contenido.ejercicios.length > 0;

  const medidor = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const [paginas, setPaginas] = useState<Pagina[]>([]);
  const [compacta, setCompacta] = useState(false);
  const [escala, setEscala] = useState(1);

  const repartir = useCallback(() => {
    if (!medidor.current) return;
    const [normal, junta] = Array.from(medidor.current.children, ({ children: cajas }, i) => {
      const altos = Array.from(cajas, (caja) => caja.getBoundingClientRect().height / MM);
      const inicios = Array.from(cajas, (caja) => caja.hasAttribute("data-inicio"));
      return paginar(altos, inicios, i ? AIRE_COMPACTO : AIRE);
    });
    const ahorra = Boolean(junta) && junta.length < normal.length;
    const nuevas = ahorra ? junta : normal;
    setCompacta(ahorra);
    setPaginas((antes) => (JSON.stringify(antes) === JSON.stringify(nuevas) ? antes : nuevas));
  }, []);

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

  const { familia, talla, ancho, fina, gruesa, interlinea } = LETRAS[contenido.letra];
  const letra = {
    "--letra": `${medida.letra * talla}pt`,
    "--fuente": `"${familia}"`,
    "--fina": fina,
    "--gruesa": gruesa,
    "--interlinea": interlinea,
    "--ancho": ancho,
  } as CSSProperties;
  return (
    <div ref={marco}>
      <div className="medidor no-imprimir" aria-hidden inert ref={medidor}>
        {(curso === 3 ? ["", " compacta"] : [""]).map((version) => (
          <div className={`escolar${version}`} style={letra} key={version}>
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
          <section className={`hoja escolar${compacta ? " compacta" : ""}`} key={n} style={{ ...letra, zoom: escala }} aria-label={`Página ${n + 1}`}>
            {indices.map((i, orden) =>
              bloques[i] ? (
                <div className="bloque" key={bloques[i].clave} style={bloques[i].inicio && orden ? { marginTop: `${aire}mm` } : undefined}>
                  {bloques[i].nodo}
                </div>
              ) : null,
            )}
            <footer>
              <span>Colorea la moneda de cada ejercicio que termines.</span>
              <span>{n + 1}</span>
            </footer>
          </section>
        ))}
        {conMaestro && (
          <section className="hoja maestro" style={{ zoom: escala }} aria-label="Hoja para el maestro">
            <HojaMaestro contenido={contenido} pauta={medida.pauta} />
          </section>
        )}
      </div>
    </div>
  );
}

function paginar(altos: number[], inicios: boolean[], minimo: number): Pagina[] {
  const paginas: { indices: number[]; alto: number; ejercicios: number }[] = [];
  let actual = { indices: [] as number[], alto: 0, ejercicios: 0 };
  const cerrar = () => {
    if (actual.indices.length) paginas.push(actual);
    actual = { indices: [], alto: 0, ejercicios: 0 };
  };
  altos.forEach((alto, i) => {
    if (inicios[i]) {
      // Un ejercicio que no cabe entero, pero ocupa menos de media página, pasa completo a la siguiente.
      let entero = alto;
      for (let j = i + 1; j < altos.length && !inicios[j]; j++) entero += altos[j];
      if (actual.alto + minimo + entero > ALTO_UTIL && entero < ALTO_UTIL / 2) cerrar();
    }
    const aire = inicios[i] && actual.indices.length ? minimo : 0;
    if (actual.alto + aire + alto > ALTO_UTIL) cerrar();
    const separado = inicios[i] && actual.indices.length > 0;
    actual.indices.push(i);
    actual.alto += alto + (separado ? minimo : 0);
    actual.ejercicios += separado ? 1 : 0;
  });
  cerrar();
  return paginas.map(({ indices, alto, ejercicios }) => ({
    indices,
    aire: minimo + (ejercicios ? Math.min(AIRE_EXTRA, Math.max(0, ALTO_UTIL - alto) / ejercicios) : 0),
  }));
}

function Encabezado({ contenido }: { contenido: Contenido }) {
  const largo = contenido.titulo.length;
  return (
    <>
      <div className="nombre">
        <span>Nombre:</span>
        <Pauta alto={3.2} arriba={3.7} abajo={1.6} style={{ flex: 2.4 }} />
        <span>Fecha:</span>
        <Pauta alto={3.2} arriba={3.7} abajo={1.6} style={{ flex: 1 }} />
      </div>
      <div className="rotulo-hoja">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/dibujos/${contenido.dibujo}.svg`} alt="" />
        <div>
          <strong style={{ fontSize: largo > 45 ? "18pt" : largo > 28 ? "25pt" : undefined }}>{contenido.titulo}</strong>
          <span>{contenido.subtitulo}</span>
        </div>
      </div>
    </>
  );
}

/** Dos líneas separadas `alto` mm: la letra pequeña cabe justo entre ellas. El aire de alrededor está en globals.css. */
function Pauta({ alto, arriba, abajo, style }: { alto: number; arriba?: number; abajo?: number; style?: CSSProperties }) {
  const aire: Record<string, string> = arriba === undefined ? {} : { "--arriba": `${arriba}mm`, "--abajo": `${abajo}mm` };
  const medidas: CSSProperties = { ...style, ...aire, ...({ "--alto": `${alto}mm` } as CSSProperties) };
  return (
    <div className="pauta" style={medidas}>
      <i />
      <i />
    </div>
  );
}

function Renglones({ n, alto }: { n: number; alto: number }) {
  return Array.from({ length: n }, (_, i) => <Pauta key={i} alto={alto} />);
}

function Enunciado({ n, texto }: { n: number; texto: string }) {
  return (
    <div className="enunciado">
      <svg className="moneda" viewBox="0 0 40 40" aria-hidden>
        <circle cx="20" cy="20" r="18" fill="#fff" stroke="#1f2a44" strokeWidth="2.4" />
        <circle cx="20" cy="20" r="14" fill="none" stroke="#1f2a44" strokeWidth="1.2" strokeDasharray="2 2.4" />
        <text x="20" y="27" textAnchor="middle">
          {n}
        </text>
      </svg>
      <span>{texto}</span>
    </div>
  );
}

/** Convierte un ejercicio en trozos que no se parten. El enunciado va siempre con el primero. */
function trocear(ejercicio: Ejercicio, n: number, medida: Medida, letra: Letra): ReactNode[] {
  const enunciado = <Enunciado n={n} texto={ejercicio.enunciado} />;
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
          <p className="lectura-texto">{ejercicio.texto}</p>
        </>,
        ejercicio.preguntas.map(({ pregunta, respuesta }, i) => (
          <div key={i}>
            <p className="pregunta">{pregunta}</p>
            <Renglones n={respuesta && respuesta.length <= RESPUESTA_CORTA ? 1 : medida.renglones} alto={medida.pauta} />
          </div>
        )),
      );
    case "elegir": {
      const { ancho } = LETRAS[letra];
      const ancha = ejercicio.items.some((item) => item.frase.length * ancho > 34 || item.opciones.some((o) => o.length * ancho > 13));
      const [primero, ...resto] = ejercicio.items.map((item, i) => (
        <div key={i} className={`elegir${ancha ? " ancha" : ""}`} style={{ "--n": item.opciones.length } as CSSProperties}>
          <p>{subrayar(item.frase, item.subrayada)}</p>
          {item.opciones.map((opcion, j) => (
            <b key={j}>{opcion}</b>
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
              {j > 0 && <span className="hueco" style={{ height: `${medida.pauta}mm` }} />}
              {parte}
            </Fragment>
          ))}
        </p>
      ));
      return juntar(
        <>
          {palabras.length > 0 && <Palabras lista={mezclar(palabras, palabras.join())} caja />}
          {primero}
        </>,
        resto,
      );
    }
    case "unir": {
      const { parejas } = ejercicio;
      // La flecha cruza el ejercicio entero: va en un solo bloque para que no se parta entre dos hojas.
      return juntar(
        <div className="unir">
          {ordenDerecha(parejas).map((j, i) => (
            <Fragment key={i}>
              <span>{parejas[i].izquierda}</span>
              <i />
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
          <Pauta alto={medida.pauta} />
        </div>
      ));
      return juntar(
        <>
          {palabras.length > 0 && <Palabras lista={mezclar(palabras, palabras.join())} caja />}
          {primero}
        </>,
        resto,
      );
    }
    case "clasificar": {
      const palabras = ejercicio.grupos.flatMap((grupo) => grupo.palabras).filter(Boolean);
      const lineas = Math.max(2, ...ejercicio.grupos.map((grupo) => grupo.palabras.length));
      const columnas = ejercicio.grupos.length === 2 && lineas > 2 ? 2 : 1;
      return juntar(
        <>
          <Palabras lista={mezclar(palabras, palabras.join())} />
          <div className="grupos" style={{ "--n": ejercicio.grupos.length } as CSSProperties}>
            {ejercicio.grupos.map((grupo, i) => (
              <div className="grupo" key={i}>
                <span>{grupo.nombre}</span>
                <div style={{ gridTemplateColumns: `repeat(${columnas}, 1fr)` }}>
                  <Renglones n={Math.ceil(lineas / columnas) * columnas} alto={medida.pauta} />
                </div>
              </div>
            ))}
          </div>
        </>,
      );
    }
    case "dictado": {
      const lineas = Math.min(12, Math.max(2, Math.ceil(ejercicio.texto.length / medida.letrasPorRenglon)));
      return juntar(<Renglones n={lineas} alto={medida.pauta} />);
    }
  }
}

function Palabras({ lista, caja = false }: { lista: string[]; caja?: boolean }) {
  return (
    <div className={`palabras${caja ? " caja" : ""}`}>
      {lista.map((palabra, i) => (
        <span key={i}>{palabra}</span>
      ))}
    </div>
  );
}

/** En la letra escolar varios guiones bajos se juntan en uno: el hueco se dibuja. */
function conHueco(texto: string) {
  return texto.split(/_{2,}/).map((parte, i) => (
    <Fragment key={i}>
      {i > 0 && <span className="raya" />}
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

function HojaMaestro({ contenido, pauta }: { contenido: Contenido; pauta: number }) {
  return (
    <>
      <h2>Hoja para el maestro</h2>
      <p>
        «{contenido.titulo}». Imprime en A4, a tamaño real (100 %). La pauta mide {String(pauta).replace(".", ",")} mm.
      </p>
      {contenido.ejercicios.map((ejercicio, i) => (
        <div key={i}>
          <h3>
            {i + 1}. {ejercicio.tipo === "dictado" ? "Texto del dictado" : ejercicio.enunciado}
          </h3>
          <p className="hecho">{solucion(ejercicio)}</p>
        </div>
      ))}
    </>
  );
}

function solucion(ejercicio: Ejercicio): string {
  switch (ejercicio.tipo) {
    case "lectura":
      return ejercicio.preguntas.map((p) => `${p.pregunta} ${p.respuesta}`).join("\n");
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
