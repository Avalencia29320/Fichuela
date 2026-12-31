import type { Metadata } from "next";
import { Cabecera } from "@/componentes/Cabecera";
import { PedirEnlace } from "@/componentes/FormulariosClave";
import { idUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "He olvidado mi contraseña" };

export default async function Pagina() {
  return (
    <>
      <Cabecera sesion={Boolean(await idUsuario())} />
      <PedirEnlace />
    </>
  );
}
