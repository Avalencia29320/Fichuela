"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { dependientes, type Contenido, type Ejercicio, type Pedido, type RespuestaPedido } from "@/lib/fichas/esquema";

// Versiones de cada ejercicio mientras la ficha está abierta. Un cambio de la IA puede tocar
// varios a la vez (un texto y sus preguntas): comparten `lote` y van y vuelven juntos.
type Paso = { lote: number; a: Ejercicio };
const antes = new WeakMap<Ejercicio, Paso>();
const despues = new WeakMap<Ejercicio, Paso>();
let lotes = 0;

/** El maestro corrige un ejercicio a mano: la versión corregida conserva sus anteriores y siguientes. */
export function heredar(viejo: Ejercicio, nuevo: Ejercicio) {
  const [a, d] = [antes.get(viejo), despues.get(viejo)];
  if (a) antes.set(nuevo, a);
  if (d) despues.set(nuevo, d);
}

export const tieneAnterior = (e: Ejercicio) => antes.has(e);
export const tieneSiguiente = (e: Ejercicio) => despues.has(e);

/** Vuelve a como estaba antes del último cambio de la IA en este ejercicio. */
export function volver(ejercicios: Ejercicio[], elegido: Ejercicio): Ejercicio[] {
  const lote = antes.get(elegido)?.lote;
  return ejercicios.map((actual) => {
    // Uno del lote puede haber cambiado otra vez por su cuenta: se busca hacia atrás.
    for (let paso = antes.get(actual); paso; paso = antes.get(paso.a)) {
      if (paso.lote !== lote) continue;
      despues.set(paso.a, { lote, a: actual });
      return paso.a;
    }
    return actual;
  });
}

export function avanzar(ejercicios: Ejercicio[], elegido: Ejercicio): Ejercicio[] {
  const lote = despues.get(elegido)?.lote;
  return ejercicios.map((actual) => {
    const paso = despues.get(actual);
    if (!paso || paso.lote !== lote) return actual;
    if (antes.get(paso.a)?.lote === lote) antes.set(paso.a, { lote, a: actual });
    return paso.a;
  });
}

const FALLOS = {
  ia: "La IA no ha respondido. El ejercicio sigue como estaba: prueba otra vez.",
  limite: "Has llegado al límite de cambios con IA de hoy. El ejercicio sigue como estaba y puedes corregirlo a mano.",
  sin_clave: "Ahora mismo no se puede usar la IA. El ejercicio sigue como estaba y puedes corregirlo a mano.",
  sesion: "Tu sesión ha caducado. Vuelve a entrar para cambiar el ejercicio.",
};

export type Modo = Pedido["modo"];
export type OtroEjercicio = {
  ocupados: Ejercicio[];
  aviso: { ejercicio: Ejercicio; texto: string; fallo: boolean } | null;
  comprension: boolean;
  pedir: (ejercicio: Ejercicio, modo: Modo) => void;
};

/** `ultimo` es la ficha tal y como está en pantalla: el maestro puede seguir escribiendo mientras espera. */
export function useOtroEjercicio(id: string, comprension: boolean, ultimo: RefObject<Contenido>, cambiar: (nuevo: Contenido) => void): OtroEjercicio {
  const [ocupados, setOcupados] = useState<Ejercicio[]>([]);
  const [aviso, setAviso] = useState<OtroEjercicio["aviso"]>(null);
  const corte = useRef<AbortController>(undefined);
  useEffect(() => () => corte.current?.abort(), []);

  async function pedir(ejercicio: Ejercicio, modo: Modo) {
    const contenido = ultimo.current;
    const elegidos = [ejercicio, ...(modo === "todo" ? dependientes(contenido.ejercicios, ejercicio, comprension) : [])];
    const vistos: Ejercicio[] = [];
    for (let paso = antes.get(ejercicio); paso && vistos.length < 4; paso = antes.get(paso.a)) vistos.push(paso.a);

    setAviso(null);
    setOcupados(elegidos);
    const control = (corte.current = new AbortController());
    try {
      const pedido: Pedido = { contenido, cambiar: elegidos.map((e) => contenido.ejercicios.indexOf(e)), modo, vistos };
      const respuesta = await fetch(`/app/ficha/${id}/ejercicio`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pedido), signal: control.signal });
      // Sin sesión, proxy.ts manda a /login.
      const datos: RespuestaPedido = respuesta.redirected ? { fallo: "sesion" } : await respuesta.json();
      if ("fallo" in datos) {
        setAviso({ ejercicio, texto: FALLOS[datos.fallo], fallo: true });
        return;
      }
      const lote = ++lotes;
      elegidos.forEach((viejo, i) => antes.set(datos.ejercicios[i], { lote, a: viejo }));
      const ahora = ultimo.current;
      cambiar({ ...ahora, ejercicios: ahora.ejercicios.map((e) => datos.ejercicios[elegidos.indexOf(e)] ?? e) });
      setAviso({ ejercicio: datos.ejercicios[0], texto: "Cambiado. Si te gustaba más el de antes, puedes volver a él mientras tengas la ficha abierta.", fallo: false });
    } catch {
      if (!control.signal.aborted) setAviso({ ejercicio, texto: FALLOS.ia, fallo: true });
    } finally {
      if (!control.signal.aborted) setOcupados([]);
    }
  }

  return { ocupados, aviso, comprension, pedir };
}
