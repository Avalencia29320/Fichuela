import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Hoja } from "@/componentes/Hoja";
import { leerFicha, leerSerie } from "@/lib/fichas/datos";
import { idUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Todas las versiones" };

/** Las versiones de una ficha, seguidas. De aquí sale el PDF con todas. */
export default async function PaginaNiveles({ params }: { params: Promise<{ id: string }> }) {
  if (!(await idUsuario())) redirect("/login");
  const { id } = await params;
  const ficha = await leerFicha(id);
  if (!ficha) notFound();
  const listas = (await leerSerie(ficha)).filter((una) => una.estado === "lista");
  const fichas = await Promise.all(listas.map((una) => leerFicha(una.id)));
  return (
    <div className="todas">
      <p className="no-imprimir">
        <Link href={`/app/ficha/${id}`}>Volver a la ficha</Link>
      </p>
      {fichas.map((una) => una?.contenido && <Hoja key={una.id} contenido={una.contenido} curso={una.curso} marca={una.nivel} />)}
    </div>
  );
}
