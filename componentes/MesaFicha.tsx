"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { guardarContenido } from "@/app/app/acciones";
import type { Contenido } from "@/lib/fichas/esquema";
import type { Curso } from "@/lib/fichas/opciones";
import { Editor } from "./Editor";
import { Hoja } from "./Hoja";

type Guardado = "quieto" | "guardando" | "guardado" | "fallo";

const MENSAJES: Record<Guardado, string> = {
  quieto: "Los cambios se guardan solos.",
  guardando: "Guardando…",
  guardado: "Cambios guardados.",
  fallo: "No se han guardado los últimos cambios. Revisa la conexión.",
};

const PREPARAR_PDF_MS = 12_000; // lo que suele tardar en empezar la descarga

/** Editor a un lado y hoja al otro. Guarda solo, de uno en uno y siempre lo último. */
export function MesaFicha({ id, curso, inicial, falloPdf, arriba, abajo }: { id: string; curso: Curso; inicial: Contenido; falloPdf: boolean; arriba: ReactNode; abajo: ReactNode }) {
  const [contenido, setContenido] = useState(inicial);
  const [guardado, setGuardado] = useState<Guardado>("quieto");
  const [pdf, setPdf] = useState<"quieto" | "preparando" | "fallo">(falloPdf ? "fallo" : "quieto");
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
    pendiente.current = nuevo;
    setGuardado("guardando");
    clearTimeout(reloj.current);
    reloj.current = setTimeout(guardar, 700);
  }

  /** El PDF se hace con lo guardado, así que antes se guarda lo último que se haya escrito. */
  async function descargar() {
    setPdf("preparando");
    while (ocupado.current) await new Promise((seguir) => setTimeout(seguir, 100));
    await guardar();
    if (pendiente.current) return setPdf("fallo");
    window.location.assign(`/app/ficha/${id}/pdf`);
    setTimeout(() => setPdf("quieto"), PREPARAR_PDF_MS);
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
      <div className="no-imprimir">
        {arriba}
        <p className={guardado === "fallo" ? "error" : "nota"} role="status">
          {MENSAJES[guardado]}{" "}
          {guardado === "fallo" && (
            <button type="button" className="enlace" onClick={guardar}>
              Probar otra vez
            </button>
          )}
        </p>
        <Editor contenido={contenido} alCambiar={cambiar} />
        {abajo}
      </div>
      <div className="papel">
        <div className="botones no-imprimir">
          <button type="button" className="boton fuerte" onClick={descargar} disabled={pdf === "preparando"}>
            {pdf === "preparando" ? "Preparando el PDF…" : "Descargar PDF"}
          </button>
          <button type="button" className="boton" onClick={() => window.print()}>
            Imprimir
          </button>
          <p className={pdf === "fallo" ? "error" : "nota"} role="status">
            {pdf === "fallo"
              ? "No se ha podido crear el PDF. Prueba otra vez o pulsa Imprimir."
              : pdf === "preparando"
                ? "Tarda unos segundos. La descarga empieza sola."
                : "En el móvil, descarga el PDF: sale a tamaño exacto."}
          </p>
        </div>
        <div className="visor">
          <Hoja contenido={contenido} curso={curso} />
        </div>
      </div>
    </div>
  );
}
