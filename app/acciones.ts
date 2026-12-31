"use server";

import { createClient, type AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { SUPABASE_CLAVE, SUPABASE_URL } from "@/lib/supabase/entorno";
import { crearCliente } from "@/lib/supabase/servidor";

export type EstadoAcceso = { error: string; correo: string } | null;
export type EstadoClave = { error: string; correo?: string; enviado?: boolean; caducado?: boolean } | null;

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

/** Pide el correo con el enlace. Contesta lo mismo haya o no una cuenta con ese correo. */
export async function pedirEnlace(_: EstadoClave, datos: FormData): Promise<EstadoClave> {
  const { email } = leer(datos);
  if (!email) return { error: "Escribe tu correo.", correo: email };
  // Sin cookies: el enlace tiene que servir también en otro navegador o en el móvil.
  const supabase = createClient(SUPABASE_URL, SUPABASE_CLAVE, { auth: { persistSession: false, flowType: "implicit" } });
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  // Pedirlo dos veces seguidas da este error solo si la cuenta existe: no se enseña.
  if (error && error.code !== "over_email_send_rate_limit") {
    console.error("No se ha podido enviar el enlace de contraseña:", error.code, error.status);
    return { error: explicar(error), correo: email };
  }
  return { error: "", correo: email, enviado: true };
}

/** Guarda la contraseña nueva. El enlace se gasta aquí y no al abrirlo: algunos correos abren los enlaces para revisarlos. */
export async function cambiarClave(token: string, _: EstadoClave, datos: FormData): Promise<EstadoClave> {
  const { password } = leer(datos);
  if (password.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };
  const supabase = await crearCliente();
  const { error: enlace } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: token });
  if (enlace) {
    if (enlace.code === "otp_expired" || enlace.status === 403) return { error: "Este enlace ha caducado o ya se ha usado.", caducado: true };
    return { error: explicar(enlace) };
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error && error.code !== "same_password") {
    await supabase.auth.signOut({ scope: "local" });
    return { error: `${explicar(error)} Para intentarlo de nuevo, pide otro enlace.`, caducado: true };
  }
  // Quien tuviera la sesión abierta en otro sitio tiene que volver a entrar.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/app");
}

export async function salir() {
  const supabase = await crearCliente();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
