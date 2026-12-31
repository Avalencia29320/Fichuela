import type { Metadata } from "next";
import { Cabecera } from "@/componentes/Cabecera";
import { NuevaClave } from "@/componentes/FormulariosClave";
import { idUsuario } from "@/lib/supabase/servidor";

// El enlace lleva un código secreto: que no salga en buscadores.
export const metadata: Metadata = { title: "Contraseña nueva", robots: { index: false } };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ token_hash?: string | string[] }> }) {
  const { token_hash } = await searchParams;
  return (
    <>
      <Cabecera sesion={Boolean(await idUsuario())} />
      <NuevaClave token={typeof token_hash === "string" ? token_hash : ""} />
    </>
  );
}
