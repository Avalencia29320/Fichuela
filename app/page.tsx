import Image from "next/image";
import Link from "next/link";
import { Cabecera } from "@/componentes/Cabecera";
import { idUsuario } from "@/lib/supabase/servidor";
import ejemplo from "@/public/ficha-ejemplo.png";

export default async function Portada() {
  const sesion = Boolean(await idUsuario());
  return (
    <>
      <Cabecera sesion={sesion} entrar />
      <main>
        <section className="presentacion">
          <div>
            <h1>Fichas de Lengua y Medio listas para imprimir</h1>
            <p>
              Para maestros de 1.º a 3.º de Primaria. Escribe un tema, adapta la ficha a tu clase e imprímela con letra
              escolar y pauta.
            </p>
            {sesion ? (
              <Link className="boton fuerte" href="/app">
                Ir a Mis fichas
              </Link>
            ) : (
              <Link className="boton fuerte" href="/signup">
                Crear cuenta
              </Link>
            )}
          </div>
          <Image src={ejemplo} priority sizes="(max-width: 52rem) 92vw, 27rem" alt="Ficha de Lengua con una lectura de piratas y ejercicios, con letra escolar y pauta para escribir" />
        </section>
        <ol className="pasos">
          <li>
            <b>1. Escribe el tema</b>
            Por ejemplo, «Antónimos con piratas».
          </li>
          <li>
            <b>2. Revisa y cambia</b>
            Corrige cualquier pregunta.
          </li>
          <li>
            <b>3. Imprime</b>
            En A4, con letra escolar y pauta.
          </li>
        </ol>
        <p className="pie">Tus fichas son privadas: solo las ves tú.</p>
      </main>
    </>
  );
}
