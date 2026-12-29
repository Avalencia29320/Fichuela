"use client";

import { useActionState, useState } from "react";
import type { Ajuste } from "@/lib/fichas/opciones";
import { Ajustes } from "./Ajustes";
import { Enviar } from "./Enviar";

export function Adaptar({ accion }: { accion: (anterior: string | null, datos: FormData) => Promise<string | null> }) {
  const [error, enviar] = useActionState(accion, null);
  const [ajustes, setAjustes] = useState<Ajuste[]>([]);
  return (
    <details className="adaptada">
      <summary>Hacer una versión adaptada</summary>
      <form action={enviar} className="campos" onReset={(e) => e.preventDefault()}>
        <p className="nota">Para una necesidad concreta, como TEA, TDAH o disgrafía. Se crea otra ficha con el mismo contenido. Esta se queda como está, y en la hoja no se indica que sea una adaptación.</p>
        <Ajustes marcados={ajustes} alCambiar={setAjustes} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <Enviar espera="Un momento…">Crear versión adaptada</Enviar>
      </form>
    </details>
  );
}
