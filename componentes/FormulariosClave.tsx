"use client";

import Link from "next/link";
import { useActionState } from "react";
import { cambiarClave, pedirEnlace } from "@/app/acciones";
import { Enviar } from "./Enviar";

/** Primer paso: pedir el correo con el enlace. */
export function PedirEnlace() {
  const [estado, accion] = useActionState(pedirEnlace, null);
  if (estado?.enviado) {
    return (
      <main className="acceso">
        <h1>Mira tu correo</h1>
        <p role="status">
          Si hay una cuenta con <strong>{estado.correo}</strong>, te llegará un enlace para poner otra contraseña. Puede tardar unos minutos.
        </p>
        <p>Si no llega, mira en la carpeta de spam o prueba otra vez más tarde.</p>
        <p>
          <Link href="/login">Volver a Entrar</Link>
        </p>
      </main>
    );
  }
  return (
    <main className="acceso">
      <h1>He olvidado mi contraseña</h1>
      <form action={accion}>
        <div>
          <label htmlFor="email">Correo</label>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="nombre@correo.es" defaultValue={estado?.correo} />
        </div>
        {estado?.error && (
          <p className="error" role="alert">
            {estado.error}
          </p>
        )}
        <Enviar className="fuerte" espera="Enviando…">
          Enviarme un enlace
        </Enviar>
      </form>
      <p>
        <Link href="/login">Volver a Entrar</Link>
      </p>
    </main>
  );
}

/** Segundo paso, desde el enlace del correo: escribir la contraseña nueva. */
export function NuevaClave({ token }: { token: string }) {
  const [estado, accion] = useActionState(cambiarClave.bind(null, token), null);
  if (!token || estado?.caducado) {
    return (
      <main className="acceso">
        <h1>Hace falta otro enlace</h1>
        <p className="error" role="alert">
          {estado?.error ?? "Este enlace no está completo."}
        </p>
        <br />
        <Link className="boton fuerte" href="/recuperar">
          Pedir otro enlace
        </Link>
      </main>
    );
  }
  return (
    <main className="acceso">
      <h1>Pon una contraseña nueva</h1>
      <form action={accion}>
        <div>
          <label htmlFor="password">Contraseña nueva</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="Mínimo 8 caracteres" />
        </div>
        {estado?.error && (
          <p className="error" role="alert">
            {estado.error}
          </p>
        )}
        <Enviar className="fuerte" espera="Guardando…">
          Guardar y entrar
        </Enviar>
      </form>
    </main>
  );
}
