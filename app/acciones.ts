"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { crearCliente } from "@/lib/supabase/servidor";

export type EstadoAcceso = { error: string; correo: string } | null;

function leer(datos: FormData) {
  return { email: String(datos.get("email") ?? "").trim(), password: String(datos.get("password") ?? "") };
}

function explicar(error: AuthError) {
  switch (error.code) {
    case "invalid_credentials":
      return "El correo o la contraseña no son correctos.";
    case "user_already_exists":
    case "email_exists":
      return "Ya hay una cuenta con ese correo. Prueba a entrar.";
    case "weak_password":
      return "Esa contraseña es fácil de adivinar. Prueba con otra más larga.";
    case "email_address_invalid":
    case "validation_failed":
      return "Ese correo no parece válido. Revísalo.";
    case "over_request_rate_limit":
      return "Demasiados intentos seguidos. Espera unos minutos y prueba otra vez.";
    default:
      return "No hemos podido conectar. Prueba otra vez en un momento.";
  }
}

export async function registrarse(_: EstadoAcceso, datos: FormData): Promise<EstadoAcceso> {
  const { email, password } = leer(datos);
  if (!email) return { error: "Escribe tu correo.", correo: email };
  if (password.length < 8) return { error: "La contraseña necesita al menos 8 caracteres.", correo: email };
  const supabase = await crearCliente();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { error: explicar(error), correo: email };
  if (!data.session) return { error: "La cuenta está creada, pero no hemos podido abrirla. Prueba a entrar.", correo: email };
  redirect("/app");
}

export async function entrar(_: EstadoAcceso, datos: FormData): Promise<EstadoAcceso> {
  const { email, password } = leer(datos);
  if (!email || !password) return { error: "Escribe tu correo y tu contraseña.", correo: email };
  const supabase = await crearCliente();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: explicar(error), correo: email };
  redirect("/app");
}

export async function salir() {
  const supabase = await crearCliente();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
