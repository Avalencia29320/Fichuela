import { redirect } from "next/navigation";
import { Cabecera } from "@/componentes/Cabecera";
import { sePuedeOpinar } from "@/lib/fichas/datos";
import { idUsuario } from "@/lib/supabase/servidor";

export default async function ZonaPrivada({ children }: { children: React.ReactNode }) {
  if (!(await idUsuario())) redirect("/login");
  return (
    <>
      <Cabecera sesion opinar={await sePuedeOpinar()} />
      <main>{children}</main>
    </>
  );
}
