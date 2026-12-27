"use client";

export default function Fallo({ reset }: { reset: () => void }) {
  return (
    <main className="acceso">
      <h1>Algo ha fallado</h1>
      <p>Lo que ya estaba guardado sigue en su sitio.</p>
      <br />
      <button className="boton fuerte" onClick={reset}>
        Probar otra vez
      </button>
    </main>
  );
}
