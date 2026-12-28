import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Dictado } from "@/componentes/Dictado";
import { leerFicha } from "@/lib/fichas/datos";
import { MS_POR_LETRA, prepararDictado } from "@/lib/fichas/dictado";
import { idUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Dictado" };

/** El dictado con voz, para la pizarra digital. El texto no se ve hasta que el maestro lo enseña. */
export default async function PaginaDictado({ params }: { params: Promise<{ id: string }> }) {
  if (!(await idUsuario())) redirect("/login");
  const { id } = await params;
  const ficha = await leerFicha(id);
  if (!ficha) notFound();
  const dictados = (ficha.contenido?.ejercicios ?? []).flatMap((e) => (e.tipo === "dictado" && e.texto.trim() ? [{ texto: e.texto.trim(), pasos: prepararDictado(e.texto, ficha.curso) }] : []));
  if (!dictados.length || !ficha.contenido) redirect(`/app/ficha/${id}`);
  return <Dictado volver={`/app/ficha/${id}`} dictados={dictados} letra={ficha.contenido.letra} msPorLetra={MS_POR_LETRA[ficha.curso]} />;
}
