import type { Metadata } from "next";
import { Cabecera } from "@/componentes/Cabecera";
import { FormularioAcceso } from "@/componentes/FormularioAcceso";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Pagina() {
  return (
    <>
      <Cabecera sesion={false} />
      <FormularioAcceso modo="signup" />
    </>
  );
}
