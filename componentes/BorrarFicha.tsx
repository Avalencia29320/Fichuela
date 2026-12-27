"use client";

import { Enviar } from "./Enviar";

export function BorrarFicha({ accion }: { accion: () => Promise<void> }) {
  return (
    <form action={accion} style={{ marginTop: "2rem" }} onSubmit={(e) => !confirm("¿Borrar esta ficha? No se puede recuperar.") && e.preventDefault()}>
      <Enviar className="menor" espera="Borrando…">
        Borrar la ficha
      </Enviar>
    </form>
  );
}
