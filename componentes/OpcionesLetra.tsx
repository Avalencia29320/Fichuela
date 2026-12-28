import { LETRAS, LISTA_LETRAS } from "@/lib/fichas/opciones";

const GRUPOS = ["Enlazadas", "De imprenta"] as const;

export function OpcionesLetra() {
  return GRUPOS.map((grupo) => (
    <optgroup key={grupo} label={grupo}>
      {LISTA_LETRAS.filter((letra) => LETRAS[letra].grupo === grupo).map((letra) => (
        <option key={letra} value={letra}>
          {LETRAS[letra].nombre}
        </option>
      ))}
    </optgroup>
  ));
}
