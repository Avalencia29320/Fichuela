"use client";

import Link from "next/link";
import { useActionState } from "react";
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

export function Niveles({ nivel, faltan, quedan, accion }: Props) {
  const [error, enviar] = useActionState(accion, null);
  if (!faltan.length) return null;
  const nombres = faltan.map((uno) => VERSIONES[uno].nombre.toLowerCase()).join(" y ");
  const n = faltan.length;
  return (
    <details className="adaptada">
      <summary>Hacer tres niveles para la clase</summary>
      <form action={enviar} className="campos">
        <p>
          La IA prepara {n === 1 ? "la versión que falta" : "las dos versiones que faltan"} ({nombres}), con el mismo título, el mismo dibujo y los mismos tipos de ejercicio. Esta se queda como está, como versión{" "}
          {VERSIONES[nivel].de}.
        </p>
        <p className="nota">En la hoja no pone el nivel. Tú las distingues por la forma pequeña del pie: triángulo, refuerzo; círculo, normal; cuadrado, ampliación.</p>
        <p>
          <strong>
            Usa {n} de tus fichas con IA de hoy. {quedan === 1 ? "Te queda 1." : `Te quedan ${quedan}.`}
          </strong>
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {quedan < n ? <p className="error">Hoy no te quedan suficientes. Mañana podrás hacerlo.</p> : <Enviar espera="Un momento…">Crear {nombres}</Enviar>}
      </form>
    </details>
  );
}
