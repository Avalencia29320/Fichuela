"use client";

import Link from "next/link";
import { useActionState } from "react";
import { entrar, registrarse } from "@/app/acciones";
import { Enviar } from "./Enviar";

export function FormularioAcceso({ modo }: { modo: "signup" | "login" }) {
  const nuevo = modo === "signup";
  const [estado, accion] = useActionState(nuevo ? registrarse : entrar, null);
  return (
    <main className="acceso">
      <h1>{nuevo ? "Crear cuenta" : "Entrar"}</h1>
      <form action={accion}>
        <div>
          <label htmlFor="email">Correo</label>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="nombre@correo.es" defaultValue={estado?.correo} data-testid={`${modo}-email`} />
        </div>
        <div>
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={nuevo ? 8 : undefined}
            autoComplete={nuevo ? "new-password" : "current-password"}
            placeholder={nuevo ? "Mínimo 8 caracteres" : "Tu contraseña"}
            data-testid={`${modo}-password`}
          />
        </div>
        {estado && (
          <p className="error" role="alert">
            {estado.error}
          </p>
        )}
        <Enviar className="fuerte" espera={nuevo ? "Creando tu cuenta…" : "Entrando…"} data-testid={`${modo}-submit`}>
          {nuevo ? "Crear cuenta" : "Entrar"}
        </Enviar>
      </form>
      {nuevo ? (
        <p>
          ¿Ya tienes cuenta? <Link href="/login">Entrar</Link>
        </p>
      ) : (
        <>
          <p>
            <Link href="/recuperar">He olvidado mi contraseña</Link>
          </p>
          <p>
            ¿Aún no tienes cuenta? <Link href="/signup">Crear cuenta</Link>
          </p>
        </>
      )}
    </main>
  );
}
