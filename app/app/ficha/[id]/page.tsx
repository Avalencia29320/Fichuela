import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { borrarFicha, crearAdaptada, reintentar } from "@/app/app/acciones";
import { Adaptar } from "@/componentes/Adaptar";
import { BorrarFicha } from "@/componentes/BorrarFicha";
import { Enviar } from "@/componentes/Enviar";
import { MesaFicha } from "@/componentes/MesaFicha";
import { Refrescar } from "@/componentes/Refrescar";
import { leerFicha } from "@/lib/fichas/datos";
import { enBlanco } from "@/lib/fichas/esquema";
import { ASIGNATURAS, COMPRENSION } from "@/lib/fichas/opciones";
import { idUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Ficha" };
export const maxDuration = 180;

export default async function PaginaFicha({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pdf?: string }> }) {
  if (!(await idUsuario())) redirect("/login");
  const { id } = await params;
  const ficha = await leerFicha(id);
  if (!ficha) notFound();

  const arriba = (
    <>
      <Link href="/app">Volver a Mis fichas</Link>
      <h1>{ficha.tema}</h1>
      <p className="nota">
        {ficha.curso}.º, {ASIGNATURAS[ficha.asignatura]}
      </p>
    </>
  );

  if (ficha.estado === "preparando") {
    return (
      <div className="mesa">
        <div>
          {arriba}
          <div className="aviso espera" role="status">
            <p>Preparando los ejercicios. Ya está guardada: puedes cerrar esta página y volver luego.</p>
          </div>
        </div>
        <Refrescar activo />
      </div>
    );
  }

  return (
    <MesaFicha
      id={ficha.id}
      curso={ficha.curso}
      comprension={ficha.tipos.includes(COMPRENSION)}
      falloPdf={(await searchParams).pdf === "fallo"}
      inicial={ficha.contenido ?? enBlanco(ficha.tema)}
      arriba={
        <>
          {arriba}
          {ficha.estado === "sin_ejercicios" && (
            <div className="aviso">
              <p>
                {ficha.motivo === "limite"
                  ? "Has llegado al límite de fichas con IA de hoy. Puedes escribir los ejercicios a mano o pedirlos mañana."
                  : ficha.motivo === "sin_clave"
                    ? "Tu ficha está guardada. Elige abajo un tipo de ejercicio y escríbelo; la hoja se maqueta sola."
                    : ficha.contenido?.ejercicios.length
                      ? "La IA no ha respondido. Tienes los textos de la ficha original con el formato nuevo. Prueba otra vez o cámbialos a mano."
                      : "La IA no ha respondido, pero tu ficha está guardada. Prueba otra vez o escribe los ejercicios a mano."}
              </p>
              {ficha.motivo !== "sin_clave" && (
                <form action={reintentar.bind(null, ficha.id)}>
                  <Enviar espera="Un momento…">Probar otra vez</Enviar>
                </form>
              )}
            </div>
          )}
        </>
      }
      abajo={
        <>
          {Boolean(ficha.contenido?.ejercicios.length) && <Adaptar accion={crearAdaptada.bind(null, ficha.id)} />}
          <BorrarFicha accion={borrarFicha.bind(null, ficha.id)} />
        </>
      }
    />
  );
}
