import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Enviar } from "@/componentes/Enviar";
import { FormularioCrear } from "@/componentes/FormularioCrear";
import { Refrescar } from "@/componentes/Refrescar";
import { listarFichas, type Resumen } from "@/lib/fichas/datos";
import { ASIGNATURAS } from "@/lib/fichas/opciones";
import { idUsuario } from "@/lib/supabase/servidor";
import { reintentar } from "./acciones";

export const metadata: Metadata = { title: "Mis fichas" };
// La IA sigue trabajando después de contestar: hay que dejarle tiempo.
export const maxDuration = 180;

export default async function MisFichas() {
  if (!(await idUsuario())) redirect("/login");
  const fichas = await listarFichas();
  return (
    <>
      <FormularioCrear letra={fichas[0]?.letra ?? "escolar"} />
      <section className="fichas">
        <h2>Mis fichas</h2>
        {fichas.length === 0 && <p className="nota">Aquí aparecerán tus fichas. Escribe un tema y crea la primera.</p>}
        <ul>
          {fichas.map((ficha) => (
            <li key={ficha.id} className={ficha.estado} data-testid="core-item">
              <div className="datos">
                <p className="tema">{ficha.tema}</p>
                <p className="nota">
                  {ficha.curso}.º, {ASIGNATURAS[ficha.asignatura]}. {situacion(ficha)}
                </p>
              </div>
              <div className="botones">
                {ficha.estado === "sin_ejercicios" && ficha.motivo === "ia" && (
                  <form action={reintentar.bind(null, ficha.id)}>
                    <Enviar espera="Un momento…">Probar otra vez</Enviar>
                  </form>
                )}
                <Link className="boton" href={`/app/ficha/${ficha.id}`} aria-label={`Abrir ${ficha.tema}`}>
                  Abrir
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Refrescar activo={fichas.some((ficha) => ficha.estado === "preparando")} />
    </>
  );
}

function situacion({ estado, motivo }: Resumen) {
  if (estado === "preparando") return "Preparando los ejercicios. Ya está guardada.";
  if (estado === "lista") return "Lista para imprimir";
  if (motivo === "limite") return "Guardada, sin ejercicios: has llegado al límite de hoy. Mañana podrás completarla.";
  if (motivo === "sin_clave") return "Guardada. Ábrela para escribir los ejercicios.";
  return "Guardada, sin ejercicios: la IA no ha respondido.";
}
