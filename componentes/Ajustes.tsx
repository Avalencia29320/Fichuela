"use client";

import { useId, useState } from "react";
import { AJUSTES, LISTA_AJUSTES, NECESIDADES, type Ajuste } from "@/lib/fichas/opciones";

const OTRA = "otra";

/** Casillas de ajustes. Elegir una necesidad marca las suyas; después se pueden cambiar. */
export function Ajustes({ marcados, alCambiar, soloHoja = false }: { marcados: Ajuste[]; alCambiar: (nuevos: Ajuste[]) => void; soloHoja?: boolean }) {
  const id = useId();
  const [necesidad, setNecesidad] = useState("");
  const visibles = LISTA_AJUSTES.filter((ajuste) => !soloHoja || !AJUSTES[ajuste].ia);
  return (
    <>
      {!soloHoja && (
        <div>
          <label htmlFor={id}>Necesidades especiales</label>
          <select
            id={id}
            value={necesidad}
            onChange={(e) => {
              setNecesidad(e.target.value);
              alCambiar(NECESIDADES[e.target.value] ?? []);
            }}
          >
            <option value="">Ninguna</option>
            {Object.keys(NECESIDADES).map((nombre) => (
              <option key={nombre}>{nombre}</option>
            ))}
            <option value={OTRA}>Otra: elijo yo los ajustes</option>
          </select>
          {necesidad && necesidad !== OTRA && <p className="nota">Hemos marcado los ajustes más habituales. Quita o añade los que quieras: cada niño es distinto.</p>}
        </div>
      )}
      {(soloHoja || necesidad) && (
        <div className="casillas columnas">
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
      )}
      {marcados.map((ajuste) => (
        <input key={ajuste} type="hidden" name="ajustes" value={ajuste} />
      ))}
    </>
  );
}
