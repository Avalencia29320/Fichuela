import Link from "next/link";
import { salir } from "@/app/acciones";
import { Enviar } from "./Enviar";
import { Opinion } from "./Opinion";

export function Cabecera({ sesion, entrar = false, opinar = false }: { sesion: boolean; entrar?: boolean; opinar?: boolean }) {
  return (
    <header className="cabecera">
      <Link className="marca" href={sesion ? "/app" : "/"}>
        Fichuela
      </Link>
      {sesion ? (
        <div className="cuenta">
          {opinar && <Opinion />}
          <form action={salir}>
            <Enviar data-testid="logout" espera="Saliendo…">
              Salir
            </Enviar>
          </form>
        </div>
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
