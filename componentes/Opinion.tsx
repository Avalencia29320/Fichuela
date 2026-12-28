"use client";

import { useActionState, useRef, useState } from "react";
import { enviarOpinion } from "@/app/app/acciones";
import { MAX_OPINION } from "@/lib/fichas/opciones";
import { Enviar } from "./Enviar";

/** «Danos tu opinión»: se escribe sin salir de donde se está. Lo escrito no se pierde si falla el envío. */
export function Opinion() {
  const ventana = useRef<HTMLDialogElement>(null);
  const [vez, setVez] = useState(0); // si ya se envió una, al abrir otra vez empieza limpio; si no, sigue lo escrito
  return (
    <>
      <button
        type="button"
        className="enlace"
        onClick={() => {
          if (!ventana.current?.querySelector("form")) setVez(vez + 1);
          ventana.current?.showModal();
        }}
      >
        Danos tu opinión
      </button>
      <dialog ref={ventana} className="opinion" aria-labelledby="titulo-opinion">
        {vez > 0 && <Formulario key={vez} cerrar={() => ventana.current?.close()} />}
      </dialog>
    </>
  );
}

function Formulario({ cerrar }: { cerrar: () => void }) {
  const [estado, enviar] = useActionState(enviarOpinion, null);
  const [texto, setTexto] = useState("");
  if (estado?.enviada) {
    return (
      <div className="campos" role="status">
        <h2 id="titulo-opinion">¡Gracias!</h2>
        <p>Hemos recibido tu opinión. Nos ayuda a mejorar Fichuela.</p>
        <button type="button" className="boton fuerte" onClick={cerrar} autoFocus>
          Cerrar
        </button>
      </div>
    );
  }
  return (
    <form action={enviar} className="campos">
      <h2 id="titulo-opinion">Danos tu opinión</h2>
      <div>
        <label htmlFor="opinion">¿Qué te ha servido, qué falla o qué echas en falta?</label>
        <textarea id="opinion" name="opinion" rows={6} required maxLength={MAX_OPINION} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <p className="nota">No escribas nombres ni datos de alumnos. Quien hace Fichuela verá tu correo junto al mensaje, por si necesita preguntarte algo.</p>
      </div>
      {estado?.error && (
        <p className="error" role="alert">
          {estado.error}
        </p>
      )}
      <div className="nuevos">
        <Enviar className="fuerte" espera="Enviando…">
          Enviar
        </Enviar>
        <button type="button" className="boton" onClick={cerrar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
