import { hacerSopa, type Celda } from "@/lib/fichas/sopa";
import type { Curso } from "@/lib/fichas/opciones";

type Props = { palabras: string[]; curso: Curso; diagonal: boolean; lado: number; resueltas?: "todas" | "primera" };

/** La cuadrícula, en letra de imprenta aunque la ficha use la enlazada. `lado` son los milímetros de cada letra. */
export function SopaLetras({ palabras, curso, diagonal, lado, resueltas }: Props) {
  const { letras, sitios } = hacerSopa(palabras, curso, diagonal);
  if (!letras.length) return null;
  const [filas, columnas] = [letras.length, letras[0].length];
  const marcadas = resueltas === "todas" ? sitios : resueltas ? sitios.slice(0, 1) : [];
  return (
    <svg className="sopa-letras" viewBox={`-0.3 -0.3 ${columnas + 0.6} ${filas + 0.6}`} style={{ width: `${(columnas + 0.6) * lado}mm` }} role="img" aria-label="Sopa de letras">
      {marcadas.map(({ palabra, celdas }) => (
        <Rodeada key={palabra} celdas={celdas} />
      ))}
      <rect x="-0.25" y="-0.25" width={columnas + 0.5} height={filas + 0.5} rx="0.4" fill="none" stroke="currentColor" strokeWidth="0.06" />
      {letras.map((fila, f) =>
        fila.map((letra, c) => (
          <text key={`${f}-${c}`} x={c + 0.5} y={f + 0.71} textAnchor="middle">
            {letra}
          </text>
        )),
      )}
    </svg>
  );
}

/** El óvalo con que se rodea una palabra. */
function Rodeada({ celdas }: { celdas: Celda[] }) {
  const [[f1, c1], [f2, c2]] = [celdas[0], celdas[celdas.length - 1]];
  const giro = (Math.atan2(f2 - f1, c2 - c1) * 180) / Math.PI;
  return <rect className="rodeada-sopa" x="-0.41" y="-0.41" width={Math.hypot(f2 - f1, c2 - c1) + 0.82} height="0.82" rx="0.41" transform={`translate(${c1 + 0.5} ${f1 + 0.5}) rotate(${giro})`} />;
}
