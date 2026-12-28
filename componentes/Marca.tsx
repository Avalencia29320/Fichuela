import type { Nivel } from "@/lib/fichas/opciones";

/** La forma que distingue cada nivel. Va también en la hoja, donde nunca se dice qué significa. */
export function Marca({ nivel }: { nivel: Nivel }) {
  return (
    <svg className="marca-nivel" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
      {nivel === "sencillo" && <path d="M6 1.5 11 10.5H1z" />}
      {nivel === "normal" && <circle cx="6" cy="6" r="4.6" />}
      {nivel === "avanzado" && <rect x="1.6" y="1.6" width="8.8" height="8.8" />}
    </svg>
  );
}
