"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { guardarContenido } from "@/app/app/acciones";
import type { Contenido } from "@/lib/fichas/esquema";
import { VERSIONES, type Curso, type Nivel } from "@/lib/fichas/opciones";
import { Editor } from "./Editor";
import { Hoja } from "./Hoja";
import { useOtroEjercicio } from "./otroEjercicio";

type Guardado = "quieto" | "guardando" | "guardado" | "fallo";

const MENSAJES: Record<Guardado, string> = {
  quieto: "Los cambios se guardan solos.",
  guardando: "Guardando…",
  guardado: "Cambios guardados.",
  fallo: "No se han guardado los últimos cambios. Revisa la conexión.",
};

/** Editor a un lado y hoja al otro. Guarda solo, de uno en uno y siempre lo último. */
export function MesaFicha({ id, curso, comprension, marca, juntas, inicial, falloPdf, arriba, abajo }: { id: string; curso: Curso; comprension: boolean; marca?: Nivel; juntas: number; inicial: Contenido; falloPdf: boolean; arriba: ReactNode; abajo: ReactNode }) {
  const [contenido, setContenido] = useState(inicial);
  const [guardado, setGuardado] = useState<Guardado>("quieto");
  const [pdf, setPdf] = useState<"quieto" | "preparando" | "fallo">(falloPdf ? "fallo" : "quieto");
  const router = useRouter();
  const ultimo = useRef(inicial);
  const pendiente = useRef<Contenido | null>(null);
  const ocupado = useRef(false);
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);

  const guardar = useCallback(async () => {
    clearTimeout(reloj.current);
    if (ocupado.current) return;
    ocupado.current = true;
    while (pendiente.current) {
      const envio = pendiente.current;
      const bien = await guardarContenido(id, envio).catch(() => false);
      if (!bien) {
        setGuardado("fallo");
        break;
      }
      if (pendiente.current === envio) {
        pendiente.current = null;
        setGuardado("guardado");
      }
    }
    ocupado.current = false;
  }, [id]);

  function cambiar(nuevo: Contenido) {
    setContenido(nuevo);
    ultimo.current = nuevo;
    pendiente.current = nuevo;
    setGuardado("guardando");
    clearTimeout(reloj.current);
    reloj.current = setTimeout(guardar, 700);
  }

  const otro = useOtroEjercicio(id, comprension, ultimo, cambiar);

  /** El PDF y el dictado leen lo guardado, así que antes se guarda lo último que se haya escrito. */
  async function guardarYa() {
    while (ocupado.current) await new Promise((seguir) => setTimeout(seguir, 100));
    await guardar();
    return !pendiente.current;
  }

  /** `todas`: un solo PDF con todas las versiones de la ficha. */
  async function descargar(todas = false) {
    setPdf("preparando");
    if (!(await guardarYa())) return setPdf("fallo");
    // Se pide sin salir de la ficha: si algo falla, el maestro ve el aviso aquí y no una página de error.
    try {
      const respuesta = await fetch(`/app/ficha/${id}/pdf${todas ? "?todas=1" : ""}`);
      if (!respuesta.ok || respuesta.headers.get("Content-Type") !== "application/pdf") throw new Error(`PDF: ${respuesta.status}`);
      const enlace = document.createElement("a");
      enlace.href = URL.createObjectURL(await respuesta.blob());
      // El nivel no sale en el nombre, que puede verse en una pantalla compartida: solo la forma del pie.
      const cual = todas ? " (todas)" : marca ? ` (${VERSIONES[marca].forma})` : "";
      enlace.download = `${contenido.titulo.replace(/[\\/:*?"<>|]/g, " ").trim() || "ficha"}${cual}.pdf`;
      document.body.append(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000); // el iPhone pregunta antes de descargar
      setPdf("quieto");
    } catch {
      setPdf("fallo");
    }
  }

  useEffect(() => {
    const avisar = (e: BeforeUnloadEvent) => pendiente.current && e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => {
      window.removeEventListener("beforeunload", avisar);
      if (pendiente.current) void guardar(); // al volver a la lista, no se pierde lo último
    };
  }, [guardar]);

  return (
    <div className="mesa">
      <div className="textos no-imprimir">
        <div>
          {arriba}
          <p className={guardado === "fallo" ? "error" : "nota"} role="status">
            {MENSAJES[guardado]}{" "}
            {guardado === "fallo" && (
              <button type="button" className="enlace" onClick={guardar}>
                Probar otra vez
              </button>
            )}
          </p>
        </div>
        <Editor contenido={contenido} alCambiar={cambiar} otro={otro} />
        {abajo}
      </div>
      <div className="papel">
        <div className="botones no-imprimir">
          <button type="button" className="boton fuerte" onClick={() => descargar()} disabled={pdf === "preparando"}>
            {pdf === "preparando" ? "Preparando el PDF…" : "Descargar PDF"}
          </button>
          {juntas > 1 && (
            <button type="button" className="boton" onClick={() => descargar(true)} disabled={pdf === "preparando"}>
              Descargar las {juntas === 3 ? "tres" : "dos"} juntas
            </button>
          )}
          <button type="button" className="boton" onClick={() => window.print()}>
            Imprimir
          </button>
          {contenido.ejercicios.some((e) => e.tipo === "dictado" && e.texto.trim()) && (
            <button type="button" className="boton dictar" onClick={async () => (await guardarYa()) && router.push(`/app/ficha/${id}/dictado`)}>
              Dictar con voz en la pizarra
            </button>
          )}
          <a className="boton solo-movil" href="#hoja">
            Ver la hoja
          </a>
          <label className="tinta">
            <input type="checkbox" checked={contenido.tinta === "negra"} onChange={(e) => cambiar({ ...contenido, tinta: e.target.checked ? "negra" : "color" })} />
            En blanco y negro, para fotocopiar
          </label>
          <p className={pdf === "fallo" ? "error" : "nota"} role="status">
            {pdf === "fallo"
              ? "No se ha podido crear el PDF. Prueba otra vez o pulsa Imprimir."
              : pdf === "preparando"
                ? "Tarda unos segundos. La descarga empieza sola."
                : "En el móvil, descarga el PDF: sale a tamaño exacto."}
          </p>
        </div>
        <div className="visor" id="hoja">
          <Hoja contenido={contenido} curso={curso} marca={marca} />
        </div>
      </div>
    </div>
  );
}
