import Image from "next/image";
import Link from "next/link";
import { Cabecera } from "@/componentes/Cabecera";
import { LETRAS, type Letra } from "@/lib/fichas/opciones";
import { idUsuario } from "@/lib/supabase/servidor";
import ejemplo from "@/public/ficha-ejemplo.png";

const MUESTRAS: [Letra, string][] = [
  ["escolar", "Escolar enlazada"],
  ["comic", "Parecida a Comic Sans"],
  ["andika", "Para aprender a leer"],
];

export default async function Portada() {
  const sesion = Boolean(await idUsuario());
  return (
    <>
      <Cabecera sesion={sesion} entrar />
      <main>
        <section className="presentacion">
          <div>
            <h1>Fichas de Lengua y Conocimiento del Medio listas para imprimir</h1>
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
        <section className="adaptadas">
          <h2>Adaptada a tu clase</h2>
          <div>
            <h3>La letra de tu cole</h3>
            <ul className="muestras">
              {MUESTRAS.map(([letra, texto]) => (
                <li key={letra} style={{ fontFamily: `"${LETRAS[letra].familia}", Andika, sans-serif`, fontSize: `${LETRAS[letra].talla}em` }}>
                  {texto}
                </li>
              ))}
            </ul>
            <p>Y cinco letras más.</p>
          </div>
          <div>
            <h3>Los ejercicios que quieras</h3>
            <p>Comprensión lectora, verdadero o falso, unir con flechas, completar, definiciones, dictado…</p>
          </div>
          <div>
            <h3>Otra versión para quien la necesita</h3>
            <p>El mismo contenido con pasos más claros, menos ejercicios o letra más grande. Pensada para TEA, TDAH o disgrafía.</p>
          </div>
        </section>
        <p className="pie">Tus fichas son privadas: solo las ves tú.</p>
      </main>
    </>
  );
}
