"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Resumen } from "@/lib/fichas/datos";
import { VERSIONES, type Nivel } from "@/lib/fichas/opciones";
import { Enviar } from "./Enviar";
import { Marca } from "./Marca";

const ESTADOS = { preparando: " (preparándose)", lista: "", sin_ejercicios: " (sin ejercicios)" };

/** Para pasar de una versión a otra de la misma ficha. */
export function OtrasVersiones({ serie, actual }: { serie: Resumen[]; actual: string }) {
  if (serie.length < 2) return null;
  return (
    <nav className="versiones" aria-label="Versiones de esta ficha">
      {serie.map((ficha) => (
        <Link key={ficha.id} href={`/app/ficha/${ficha.id}`} aria-current={ficha.id === actual ? "page" : undefined}>
          <Marca nivel={ficha.nivel} />
          {VERSIONES[ficha.nivel].nombre}
          {ESTADOS[ficha.estado]}
        </Link>
      ))}
    </nav>
  );
}

type Props = { nivel: Nivel; faltan: Nivel[]; quedan: number; accion: (anterior: string | null, datos: FormData) => Promise<string | null> };

/** El maestro elige qué niveles crear; el que no haga ahora lo puede añadir otro día. */
export function Niveles({ nivel, faltan, quedan, accion }: Props) {
  const [error, enviar] = useActionState(accion, null);
  const [marcados, setMarcados] = useState<Nivel[]>([]);
  if (!faltan.length) return null;
  const elegidos = faltan.length === 1 ? faltan : faltan.filter((uno) => marcados.includes(uno));
  const nombres = (lista: Nivel[], union: string) => lista.map((uno) => VERSIONES[uno].nombre.toLowerCase()).join(union);
  const n = elegidos.length;
  return (
    <details className="adaptada">
      <summary>
        <span>
          <b>Añadir otro nivel: {nombres(faltan, " o ")}</b>
          <small>Para repartir en clase según el ritmo de cada uno.</small>
        </span>
      </summary>
      {/* React vacía el formulario al contestar el servidor: así, tras un aviso, lo marcado sigue marcado. */}
      <form action={enviar} className="campos" onReset={(e) => e.preventDefault()}>
        <p>
          La IA prepara otra ficha con el mismo título, el mismo dibujo y los mismos tipos de ejercicio. Esta se queda como está, como versión {VERSIONES[nivel].de}.
        </p>
        {faltan.length > 1 && (
          <fieldset>
            <legend>¿Qué necesitas? Puedes marcar uno o los dos.</legend>
            <div className="casillas">
              {faltan.map((uno) => (
                <label key={uno}>
                  <input type="checkbox" checked={marcados.includes(uno)} onChange={(e) => setMarcados(e.target.checked ? [...marcados, uno] : marcados.filter((otro) => otro !== uno))} />
                  {VERSIONES[uno].nombre}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {elegidos.map((uno) => (
          <input key={uno} type="hidden" name="niveles" value={uno} />
        ))}
        <p className="nota">En la hoja no pone el nivel. Tú las distingues por la forma pequeña del pie: triángulo, refuerzo; círculo, normal; cuadrado, ampliación.</p>
        <p>
          <strong>
            {n ? `Usa ${n} de tus fichas con IA de hoy.` : "Cada nivel usa 1 de tus fichas con IA de hoy."} {quedan === 1 ? "Te queda 1." : `Te quedan ${quedan}.`}
          </strong>
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {quedan < Math.max(1, n) ? (
          <p className="error">{quedan ? "Hoy solo te queda una: elige un nivel y mañana haces el otro." : "Hoy no te queda ninguna. Mañana podrás hacerlo."}</p>
        ) : !n ? (
          <button type="button" className="boton" disabled>
            Marca un nivel para crearlo
          </button>
        ) : (
          <Enviar espera="Un momento…">Crear {nombres(elegidos, " y ")}</Enviar>
        )}
      </form>
    </details>
  );
}
