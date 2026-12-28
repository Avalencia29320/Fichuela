"use client";

import { useId } from "react";
import { AJUSTES, LISTA_AJUSTES, NECESIDADES, type Ajuste } from "@/lib/fichas/opciones";

/** Casillas de ajustes. Elegir una necesidad marca las suyas; después se pueden cambiar. */
export function Ajustes({ marcados, alCambiar, soloHoja = false }: { marcados: Ajuste[]; alCambiar: (nuevos: Ajuste[]) => void; soloHoja?: boolean }) {
  const id = useId();
  const visibles = LISTA_AJUSTES.filter((ajuste) => !soloHoja || !AJUSTES[ajuste].ia);
  return (
    <>
      {!soloHoja && (
        <div>
          <label htmlFor={id}>Necesidad</label>
          <select id={id} defaultValue="" onChange={(e) => alCambiar(NECESIDADES[e.target.value] ?? [])}>
            <option value="">Ninguna en concreto</option>
            {Object.keys(NECESIDADES).map((necesidad) => (
              <option key={necesidad}>{necesidad}</option>
            ))}
          </select>
          <p className="nota">Marca los ajustes más habituales. Quita o añade los que quieras: cada niño es distinto.</p>
        </div>
      )}
      <div className="casillas">
        {visibles.map((ajuste) => (
          <label key={ajuste}>
            <input
              type="checkbox"
              checked={marcados.includes(ajuste)}
              onChange={(e) => alCambiar(LISTA_AJUSTES.filter((uno) => (uno === ajuste ? e.target.checked : marcados.includes(uno))))}
            />
            {AJUSTES[ajuste].nombre}
          </label>
        ))}
      </div>
      {marcados.map((ajuste) => (
        <input key={ajuste} type="hidden" name="ajustes" value={ajuste} />
      ))}
    </>
  );
}
