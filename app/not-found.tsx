import Link from "next/link";
import { Cabecera } from "@/componentes/Cabecera";
import { idUsuario } from "@/lib/supabase/servidor";

export default async function NoEncontrada() {
  const sesion = Boolean(await idUsuario());
  return (
    <>
      <Cabecera sesion={sesion} />
      <main className="acceso">
        <h1>Esta página no existe</h1>
        <p>{sesion ? <Link href="/app">Volver a Mis fichas</Link> : <Link href="/">Volver a la portada</Link>}</p>
      </main>
    </>
  );
}
