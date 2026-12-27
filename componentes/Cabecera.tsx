import Link from "next/link";
import { salir } from "@/app/acciones";
import { Enviar } from "./Enviar";

export function Cabecera({ sesion, entrar = false }: { sesion: boolean; entrar?: boolean }) {
  return (
    <header className="cabecera">
      <Link className="marca" href={sesion ? "/app" : "/"}>
        Fichuela
      </Link>
      {sesion ? (
        <form action={salir}>
          <Enviar data-testid="logout" espera="Saliendo…">
            Salir
          </Enviar>
        </form>
      ) : (
        entrar && (
          <Link className="boton" href="/login">
            Entrar
          </Link>
        )
      )}
    </header>
  );
}
