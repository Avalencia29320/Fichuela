"use client";

import { useId } from "react";
import { ejercicioVacio, itemElegir, HUECO, type Contenido, type Ejercicio } from "@/lib/fichas/esquema";
import { DIBUJOS, LISTA_TIPOS, TIPOS, type Dibujo, type Letra } from "@/lib/fichas/opciones";
import { Ajustes } from "./Ajustes";
import { OpcionesLetra } from "./OpcionesLetra";

type Cambio<T> = (nuevo: T) => void;

const cambiar = <T,>(lista: T[], i: number, valor: T) => lista.map((antes, j) => (j === i ? valor : antes));
const sin = <T,>(lista: T[], i: number) => lista.filter((_, j) => j !== i);

/** Los textos de la ficha. La maquetación no se toca: la pone la plantilla. */
export function Editor({ contenido, alCambiar }: { contenido: Contenido; alCambiar: Cambio<Contenido> }) {
  const { ejercicios } = contenido;
  const poner = (nuevos: Ejercicio[]) => alCambiar({ ...contenido, ejercicios: nuevos });
  return (
    <div className="editor">
      <label>
        Letra de la ficha
        <select value={contenido.letra} onChange={(e) => alCambiar({ ...contenido, letra: e.target.value as Letra })}>
          <OpcionesLetra />
        </select>
      </label>
      <details>
        <summary>Formato de la hoja</summary>
        <div className="campos">
          <Ajustes soloHoja marcados={contenido.ajustes} alCambiar={(ajustes) => alCambiar({ ...contenido, ajustes })} />
        </div>
      </details>
      <details open={ejercicios.length === 0}>
        <summary>Título y dibujo</summary>
        <div className="campos">
          <Campo rotulo="Título" valor={contenido.titulo} max={60} alCambiar={(titulo) => alCambiar({ ...contenido, titulo })} />
          <Campo rotulo="Qué se trabaja" valor={contenido.subtitulo} max={60} alCambiar={(subtitulo) => alCambiar({ ...contenido, subtitulo })} />
          <label>
            Dibujo
            <select value={contenido.dibujo} onChange={(e) => alCambiar({ ...contenido, dibujo: e.target.value as Dibujo })}>
              {Object.entries(DIBUJOS).map(([valor, nombre]) => (
                <option key={valor} value={valor}>
                  {nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>

      {ejercicios.map((ejercicio, i) => (
        <details key={`${i}-${ejercicio.tipo}`}>
          <summary>
            Ejercicio {i + 1}: {TIPOS[ejercicio.tipo].toLowerCase()}
          </summary>
          <div className="campos">
            <Campo rotulo="Enunciado" valor={ejercicio.enunciado} alto={ejercicio.enunciado.includes("\n")} alCambiar={(enunciado) => poner(cambiar(ejercicios, i, { ...ejercicio, enunciado }))} />
            <Campos ejercicio={ejercicio} alCambiar={(nuevo) => poner(cambiar(ejercicios, i, nuevo))} />
            <button type="button" className="boton menor" onClick={() => poner(sin(ejercicios, i))}>
              Quitar este ejercicio
            </button>
          </div>
        </details>
      ))}

      {ejercicios.length < 10 && (
        <div>
          <p className="rotulo">Añadir un ejercicio</p>
          <div className="nuevos">
            {LISTA_TIPOS.map((tipo) => (
              <button type="button" key={tipo} className="boton menor" onClick={() => poner([...ejercicios, ejercicioVacio(tipo)])}>
                {TIPOS[tipo]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Campos({ ejercicio: e, alCambiar }: { ejercicio: Ejercicio; alCambiar: Cambio<Ejercicio> }) {
  switch (e.tipo) {
    case "dictado":
      return <Campo rotulo="Texto del dictado (no se imprime en la hoja del alumno)" valor={e.texto} max={2500} alto alCambiar={(texto) => alCambiar({ ...e, texto })} />;
    case "lectura":
      return (
        <>
          <Campo rotulo="Título de la lectura" valor={e.titulo} alCambiar={(titulo) => alCambiar({ ...e, titulo })} />
          <Campo rotulo="Texto" valor={e.texto} max={2500} alto alCambiar={(texto) => alCambiar({ ...e, texto })} />
          {e.preguntas.map((item, i) => (
            <Item key={i} nombre="pregunta" quitar={() => alCambiar({ ...e, preguntas: sin(e.preguntas, i) })}>
              <Campo rotulo={`Pregunta ${i + 1}`} valor={item.pregunta} alCambiar={(pregunta) => alCambiar({ ...e, preguntas: cambiar(e.preguntas, i, { ...item, pregunta }) })} />
              <Campo rotulo="Respuesta, para tu hoja" valor={item.respuesta} alCambiar={(respuesta) => alCambiar({ ...e, preguntas: cambiar(e.preguntas, i, { ...item, respuesta }) })} />
            </Item>
          ))}
          {e.preguntas.length < 10 && <Otra nombre="pregunta" onClick={() => alCambiar({ ...e, preguntas: [...e.preguntas, { pregunta: "", respuesta: "" }] })} />}
        </>
      );
    case "verdadero":
      return (
        <>
          {e.items.map((item, i) => {
            const poner = (cambios: Partial<typeof item>) => alCambiar({ ...e, items: cambiar(e.items, i, { ...item, ...cambios }) });
            return (
              <Item key={i} nombre="frase" quitar={() => alCambiar({ ...e, items: sin(e.items, i) })}>
                <Campo rotulo={`Frase ${i + 1}`} valor={item.frase} max={160} alCambiar={(frase) => poner({ frase })} />
                <label>
                  Respuesta, para tu hoja
                  <select value={item.verdadera ? "si" : "no"} onChange={(evento) => poner({ verdadera: evento.target.value === "si" })}>
                    <option value="si">Verdadero</option>
                    <option value="no">Falso</option>
                  </select>
                </label>
              </Item>
            );
          })}
          {e.items.length < 10 && <Otra nombre="frase" onClick={() => alCambiar({ ...e, items: [...e.items, { frase: "", verdadera: true }] })} />}
        </>
      );
    case "ordenar":
      return (
        <>
          <p className="nota">Escribe las frases en su orden correcto. La hoja las desordena.</p>
          {e.frases.map((frase, i) => (
            <Item key={i} nombre="frase" quitar={() => alCambiar({ ...e, frases: sin(e.frases, i) })}>
              <Campo rotulo={`Frase ${i + 1}`} valor={frase} max={160} alCambiar={(nueva) => alCambiar({ ...e, frases: cambiar(e.frases, i, nueva) })} />
            </Item>
          ))}
          {e.frases.length < 8 && <Otra nombre="frase" onClick={() => alCambiar({ ...e, frases: [...e.frases, ""] })} />}
        </>
      );
    case "elegir":
      return (
        <>
          {e.items.map((item, i) => {
            const poner = (cambios: Partial<typeof item>) => alCambiar({ ...e, items: cambiar(e.items, i, { ...item, ...cambios }) });
            return (
              <Item key={i} nombre="frase" quitar={() => alCambiar({ ...e, items: sin(e.items, i) })}>
                <Campo rotulo={`Frase ${i + 1}`} valor={item.frase} alCambiar={(frase) => poner({ frase })} />
                <Campo rotulo="Palabra subrayada (opcional)" valor={item.subrayada} alCambiar={(subrayada) => poner({ subrayada })} />
                <Opciones opciones={item.opciones} correcta={item.correcta} alCambiar={poner} />
              </Item>
            );
          })}
          {e.items.length < 12 && <Otra nombre="frase" onClick={() => alCambiar({ ...e, items: [...e.items, itemElegir()] })} />}
        </>
      );
    case "completar":
      return (
        <>
          <p className="nota">Escribe {HUECO} donde va el hueco.</p>
          {e.items.map((item, i) => (
            <Item key={i} nombre="frase" quitar={() => alCambiar({ ...e, items: sin(e.items, i) })}>
              <Campo rotulo={`Frase ${i + 1}`} valor={item.frase} alCambiar={(frase) => alCambiar({ ...e, items: cambiar(e.items, i, { ...item, frase }) })} />
              <Campo rotulo="Palabra que falta" valor={item.respuesta} alCambiar={(respuesta) => alCambiar({ ...e, items: cambiar(e.items, i, { ...item, respuesta }) })} />
            </Item>
          ))}
          {e.items.length < 12 && <Otra nombre="frase" onClick={() => alCambiar({ ...e, items: [...e.items, { frase: `${HUECO}`, respuesta: "" }] })} />}
        </>
      );
    case "unir":
      return (
        <>
          <p className="nota">Escribe cada pareja junta. La hoja desordena la columna de la derecha.</p>
          {e.parejas.map((pareja, i) => {
            const poner = (cambios: Partial<typeof pareja>) => alCambiar({ ...e, parejas: cambiar(e.parejas, i, { ...pareja, ...cambios }) });
            return (
              <Item key={i} nombre="pareja" quitar={() => alCambiar({ ...e, parejas: sin(e.parejas, i) })}>
                <Campo rotulo={`Pareja ${i + 1}, a la izquierda`} valor={pareja.izquierda} max={60} alCambiar={(izquierda) => poner({ izquierda })} />
                <Campo rotulo="A la derecha" valor={pareja.derecha} max={90} alCambiar={(derecha) => poner({ derecha })} />
              </Item>
            );
          })}
          {e.parejas.length < 8 && <Otra nombre="pareja" onClick={() => alCambiar({ ...e, parejas: [...e.parejas, { izquierda: "", derecha: "" }] })} />}
        </>
      );
    case "definiciones":
      return (
        <>
          {e.items.map((item, i) => {
            const poner = (cambios: Partial<typeof item>) => alCambiar({ ...e, items: cambiar(e.items, i, { ...item, ...cambios }) });
            return (
              <Item key={i} nombre="definición" quitar={() => alCambiar({ ...e, items: sin(e.items, i) })}>
                <Campo rotulo={`Definición ${i + 1}`} valor={item.definicion} max={160} alCambiar={(definicion) => poner({ definicion })} />
                <Campo rotulo="Palabra" valor={item.palabra} max={40} alCambiar={(palabra) => poner({ palabra })} />
              </Item>
            );
          })}
          {e.items.length < 10 && <Otra nombre="definición" onClick={() => alCambiar({ ...e, items: [...e.items, { definicion: "", palabra: "" }] })} />}
        </>
      );
    case "clasificar":
      return e.grupos.map((grupo, i) => (
        <div className="item" key={i}>
          <Campo rotulo={`Nombre del grupo ${i + 1}`} valor={grupo.nombre} alCambiar={(nombre) => alCambiar({ ...e, grupos: cambiar(e.grupos, i, { ...grupo, nombre }) })} />
          <Campo
            rotulo="Palabras, una en cada línea"
            valor={grupo.palabras.join("\n")}
            max={600}
            alto
            alCambiar={(texto) => alCambiar({ ...e, grupos: cambiar(e.grupos, i, { ...grupo, palabras: texto.split("\n").slice(0, 10) }) })}
          />
        </div>
      ));
  }
}

function Opciones({ opciones, correcta, alCambiar }: { opciones: string[]; correcta: number; alCambiar: Cambio<{ opciones?: string[]; correcta?: number }> }) {
  const grupo = useId();
  return (
    <fieldset>
      <legend>Opciones (marca la correcta)</legend>
      <div className="campos">
        {opciones.map((opcion, j) => (
          <div className="opcion" key={j}>
            <input type="radio" name={grupo} checked={correcta === j} aria-label={`La opción ${j + 1} es la correcta`} onChange={() => alCambiar({ correcta: j })} />
            <input type="text" value={opcion} maxLength={60} aria-label={`Opción ${j + 1}`} onChange={(e) => alCambiar({ opciones: cambiar(opciones, j, e.target.value) })} />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function Item({ nombre, quitar, children }: { nombre: string; quitar: () => void; children: React.ReactNode }) {
  return (
    <div className="item">
      {children}
      <div>
        <button type="button" className="enlace" onClick={quitar}>
          Quitar esta {nombre}
        </button>
      </div>
    </div>
  );
}

function Otra({ nombre, onClick }: { nombre: string; onClick: () => void }) {
  return (
    <button type="button" className="boton menor" onClick={onClick}>
      Añadir otra {nombre}
    </button>
  );
}

function Campo({ rotulo, valor, alCambiar, max = 300, alto = false }: { rotulo: string; valor: string; alCambiar: Cambio<string>; max?: number; alto?: boolean }) {
  const id = useId();
  const comun = { id, value: valor, maxLength: max, onChange: (e: { target: { value: string } }) => alCambiar(e.target.value) };
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      {alto ? <textarea rows={4} {...comun} /> : <input type="text" {...comun} />}
    </div>
  );
}
