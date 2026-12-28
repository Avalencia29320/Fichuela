"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { LETRAS, LISTA_LETRAS, type Letra } from "@/lib/fichas/opciones";

const GRUPOS = ["Enlazadas", "De imprenta"] as const;

/** La letra con su propio aspecto. `talla` hace que todas se vean igual de grandes. */
const muestra = (letra: Letra, peso: "fina" | "gruesa"): CSSProperties => ({
  fontFamily: `"${LETRAS[letra].familia}", Andika, sans-serif`,
  fontWeight: LETRAS[letra][peso],
  fontSize: `${LETRAS[letra].talla}em`,
});

/**
 * Lista de letras, cada una escrita con ella misma. Un <select> no sirve: el iPhone y otros
 * navegadores muestran todas sus opciones con la letra del sistema. Dentro van botones de radio, que
 * ya funcionan con teclado y lector de pantalla. Las letras se descargan al abrir la lista.
 */
export function SelectorLetra({ rotulo, valor, alCambiar }: { rotulo: string; valor: Letra; alCambiar: (letra: Letra) => void }) {
  const [abierta, setAbierta] = useState(false);
  const id = useId();
  const caja = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!lista.current) return;
    // Si la lista se sale por la derecha, se corre lo justo.
    const sobra = lista.current.getBoundingClientRect().right + 16 - document.documentElement.clientWidth;
    if (sobra > 0) lista.current.style.left = `${-sobra}px`;
  }, [abierta]);
  useEffect(() => {
    if (!abierta) return;
    caja.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    const alPulsarFuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierta(false);
    };
    document.addEventListener("pointerdown", alPulsarFuera);
    return () => document.removeEventListener("pointerdown", alPulsarFuera);
  }, [abierta]);

  const cerrar = () => {
    setAbierta(false);
    boton.current?.focus();
  };
  const alTeclear = (e: KeyboardEvent) => {
    if (!abierta || !["Enter", "Escape"].includes(e.key) || e.target === boton.current) return;
    e.preventDefault(); // Intro enviaría el formulario
    cerrar();
  };

  return (
    <div
      className="selector-letra"
      ref={caja}
      onKeyDown={alTeclear}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setAbierta(false);
      }}
    >
      <button type="button" ref={boton} aria-expanded={abierta} aria-controls={`${id}-lista`} onClick={() => setAbierta(!abierta)}>
        <span>{rotulo}</span> <span style={muestra(valor, "gruesa")}>{LETRAS[valor].nombre}</span>
      </button>
      {abierta && (
        <div className="lista" ref={lista} id={`${id}-lista`} role="radiogroup" aria-label={rotulo}>
          {GRUPOS.map((grupo) => (
            <div key={grupo} role="group" aria-label={grupo}>
              <p className="rotulo">{grupo}</p>
              {LISTA_LETRAS.filter((letra) => LETRAS[letra].grupo === grupo).map((letra) => (
                // Con las flechas del teclado también hay «click», pero sin pulsación: ahí la lista sigue abierta.
                <label key={letra} onClick={(e) => e.detail > 0 && e.target === e.currentTarget.querySelector("input") && cerrar()}>
                  <input type="radio" name={`${id}-letra`} checked={letra === valor} onChange={() => alCambiar(letra)} />
                  <span style={muestra(letra, "fina")}>{LETRAS[letra].nombre}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
