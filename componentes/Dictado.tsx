"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Paso } from "@/lib/fichas/dictado";
import { LETRAS, type Letra } from "@/lib/fichas/opciones";
import { callar, decir, nombreDeVoz, useVoces } from "./voz";

const VELOCIDADES = { lenta: ["Lenta", 0.65], normal: ["Normal", 0.8], rapida: ["Rápida", 1] } as const;
const ESPERAS = { corta: ["Corta", 0.65], normal: ["Normal", 1], larga: ["Larga", 1.6], mano: ["Paso yo al siguiente", 0] } as const;
type Gustos = { voz: string; velocidad: keyof typeof VELOCIDADES; espera: keyof typeof ESPERAS; signos: boolean };
const GUSTOS: Gustos = { voz: "", velocidad: "normal", espera: "normal", signos: true };
const GUARDADO = "fichuela-dictado";

const FASES = {
  escuchar: ["Escucha", "Primero, solo escuchamos. Todavía no se escribe."],
  escribir: ["Escribe", "Cada trozo se dice dos veces."],
  repasar: ["Repasa", "Se lee todo otra vez. Comprueba lo que has escrito."],
} as const;

type Marcha = "quieto" | "sonando" | "esperando" | "pausa" | "fin";

export function Dictado({ volver, dictados, letra, msPorLetra }: { volver: string; dictados: { texto: string; pasos: Paso[] }[]; letra: Letra; msPorLetra: number }) {
  const voces = useVoces();
  const [cual, setCual] = useState(0);
  const [n, setN] = useState(0);
  const [marcha, setMarcha] = useState<Marcha>("quieto");
  const [espera, setEspera] = useState(0); // lo que dura la barra, en ms; 0 si pasa el maestro
  const [mudo, setMudo] = useState(false);
  const [visible, setVisible] = useState(false);
  const [gustos, setGustos] = useState(GUSTOS);
  const marco = useRef<HTMLDivElement>(null);
  const turno = useRef(0); // cada orden del maestro anula lo que estuviera sonando
  const { texto, pasos } = dictados[cual];
  const voz = voces?.find((v) => v.voiceURI === gustos.voz) ?? voces?.[0];
  // La velocidad, la espera y la voz se pueden cambiar con el dictado en marcha.
  const actual = useRef({ gustos, voz });
  useEffect(() => {
    actual.current = { gustos, voz };
  });

  const elegir = (cambios: Partial<Gustos>) => {
    const nuevos = { ...gustos, ...cambios };
    setGustos(nuevos);
    try {
      localStorage.setItem(GUARDADO, JSON.stringify(nuevos));
    } catch {} // en modo privado puede no dejar guardar
  };

  const sonar = useCallback(
    async (desde: number) => {
      const mio = ++turno.current;
      const sigue = () => turno.current === mio;
      setMudo(false);
      setVisible(false);
      setMarcha("sonando");
      setN(desde);
      if (speechSynthesis.speaking || speechSynthesis.pending) await callar();
      const reposo = (ms: number) => new Promise((seguir) => setTimeout(seguir, ms));
      for (let i = desde; i < pasos.length && sigue(); i++) {
        const paso = pasos[i];
        setN(i);
        for (let vez = 0; vez < (paso.fase === "escribir" ? 2 : 1); vez++) {
          setMarcha("sonando");
          const { signos } = actual.current.gustos;
          for (const frase of signos ? paso.conSignos : paso.frases) {
            const { voz, gustos } = actual.current;
            const bien = voz ? await decir(frase, voz, VELOCIDADES[gustos.velocidad][1]) : false;
            if (!sigue()) return;
            if (!bien) {
              setMudo(true);
              setMarcha("pausa");
              return;
            }
          }
          const { espera } = actual.current.gustos;
          const manual = espera === "mano";
          const escribir = Math.max(2500, paso.letras * msPorLetra * ESPERAS[espera][1]);
          // Entre las dos lecturas del trozo, un tercio de la espera; después, el resto.
          const ms = paso.fase !== "escribir" ? (manual ? 0 : 3500) : vez === 0 ? (manual ? 3000 : escribir / 3) : manual ? 0 : (escribir * 2) / 3;
          if (i === pasos.length - 1) break;
          setEspera(ms);
          setMarcha("esperando");
          if (!ms) return; // el maestro pasa al siguiente
          await reposo(ms);
          if (!sigue()) return;
        }
      }
      if (sigue()) setMarcha("fin");
    },
    [pasos, msPorLetra],
  );

  const parar = (como: Marcha) => {
    turno.current++;
    void callar();
    setMarcha(como);
  };
  const enMarcha = marcha === "sonando" || marcha === "esperando" || marcha === "pausa";
  const ir = (i: number) => (i >= pasos.length ? parar("fin") : void sonar(Math.max(0, i)));

  useEffect(() => {
    const leer = setTimeout(() => {
      try {
        const antes = JSON.parse(localStorage.getItem(GUARDADO) ?? "{}");
        setGustos({
          voz: typeof antes.voz === "string" ? antes.voz : "",
          velocidad: antes.velocidad in VELOCIDADES ? antes.velocidad : "normal",
          espera: antes.espera in ESPERAS ? antes.espera : "normal",
          signos: antes.signos !== false,
        });
      } catch {}
    });
    return () => clearTimeout(leer);
  }, []);
  useEffect(() => () => {
    turno.current++;
    void callar();
  }, []);

  // Los mandos de presentar envían avanzar y retroceder página.
  useEffect(() => {
    if (!enMarcha) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
      const salto = e.key === "ArrowRight" || e.key === "PageDown" ? 1 : e.key === "ArrowLeft" || e.key === "PageUp" ? -1 : 0;
      if (!salto) return;
      e.preventDefault();
      ir(n + salto);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  // Que la pizarra no se apague mientras los niños escriben.
  useEffect(() => {
    if (!enMarcha || !("wakeLock" in navigator)) return;
    const pantalla = navigator.wakeLock.request("screen").catch(() => null);
    return () => void pantalla.then((p) => p?.release());
  }, [enMarcha]);

  const paso = pasos[n];
  const trozos = pasos.length - 2;
  const [titulo, ayuda] = FASES[paso.fase];
  const sinVoz = voces?.length === 0;

  return (
    <div className="dictado" ref={marco}>
      <div className="barra">
        <Link href={volver}>Volver a la ficha</Link>
        <button type="button" className="enlace" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : marco.current?.requestFullscreen?.())?.catch(() => {})}>
          Pantalla completa
        </button>
      </div>

      <div className="centro">
        {marcha === "quieto" && (
          <>
            <h1>Dictado</h1>
            {dictados.length > 1 && (
              <div className="mandos">
                {dictados.map((_, i) => (
                  <button type="button" key={i} className={`boton${i === cual ? " fuerte" : ""}`} aria-pressed={i === cual} onClick={() => setCual(i)}>
                    Dictado {i + 1}
                  </button>
                ))}
              </div>
            )}
            {sinVoz ? (
              <div className="aviso">
                <p>
                  <strong>Este navegador no tiene ninguna voz en español.</strong>
                </p>
                <p>Prueba con Chrome o Edge. En Windows también puedes añadirla en Configuración, Hora e idioma, Voz, «Agregar voces». Después, vuelve a abrir esta página.</p>
              </div>
            ) : (
              <>
                <p>Se lee entero, se dicta por trozos y se repasa. El texto no sale en la pantalla hasta que tú quieras.</p>
                <button type="button" className="boton fuerte" disabled={!voz} onClick={() => ir(0)}>
                  {voces ? "Empezar" : "Buscando la voz…"}
                </button>
              </>
            )}
          </>
        )}

        {enMarcha && (
          <>
            <h1>{titulo}</h1>
            <p>{ayuda}</p>
            <div className="avance" role="status">
              {paso.fase === "escribir" && (
                <p>
                  Trozo {n} de {trozos}
                </p>
              )}
              <div className="tiempo">{marcha === "esperando" && espera > 0 && <span key={`${n}-${espera}`} style={{ animationDuration: `${espera}ms` }} />}</div>
              {mudo ? (
                <p className="error">La voz no ha sonado. Mira el volumen y la conexión, o elige otra voz abajo, y pulsa Seguir.</p>
              ) : (
                <p>{marcha === "sonando" ? "Escuchad…" : marcha === "pausa" ? "En pausa" : espera ? "Tiempo para escribir" : "Cuando estéis, pulsa Siguiente"}</p>
              )}
            </div>
            <div className="mandos">
              <button type="button" className="boton" disabled={n === 0} onClick={() => ir(n - 1)}>
                Anterior
              </button>
              <button type="button" className="boton" onClick={() => ir(n)}>
                Repetir
              </button>
              {marcha === "pausa" ? (
                <button type="button" className="boton fuerte" onClick={() => ir(n)}>
                  Seguir
                </button>
              ) : (
                <button type="button" className="boton fuerte" onClick={() => parar("pausa")}>
                  Pausa
                </button>
              )}
              <button type="button" className="boton" onClick={() => ir(n + 1)}>
                {n === pasos.length - 1 ? "Terminar" : "Siguiente"}
              </button>
            </div>
          </>
        )}

        {marcha === "fin" && (
          <>
            <h1>Fin del dictado</h1>
            {visible && (
              <p className="texto" style={{ fontFamily: `"${LETRAS[letra].familia}", Andika, sans-serif` }}>
                {texto}
              </p>
            )}
            <div className="mandos">
              <button type="button" className="boton fuerte" onClick={() => setVisible(!visible)}>
                {visible ? "Ocultar el texto" : "Mostrar el texto para corregir"}
              </button>
              <button type="button" className="boton" onClick={() => ir(pasos.length - 1)}>
                Repasar otra vez
              </button>
              <button type="button" className="boton" onClick={() => setMarcha("quieto")}>
                Volver a empezar
              </button>
            </div>
          </>
        )}
      </div>

      {!sinVoz && marcha !== "fin" && (
        <div className="gustos">
          {voces && voces.length > 1 && (
            <label>
              Voz
              <select value={voz?.voiceURI} onChange={(e) => elegir({ voz: e.target.value })}>
                {voces.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {nombreDeVoz(v)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Velocidad
            <select value={gustos.velocidad} onChange={(e) => elegir({ velocidad: e.target.value as Gustos["velocidad"] })}>
              {Object.entries(VELOCIDADES).map(([valor, [nombre]]) => (
                <option key={valor} value={valor}>
                  {nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tiempo para escribir
            <select value={gustos.espera} onChange={(e) => elegir({ espera: e.target.value as Gustos["espera"] })}>
              {Object.entries(ESPERAS).map(([valor, [nombre]]) => (
                <option key={valor} value={valor}>
                  {nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="casilla">
            <input type="checkbox" checked={gustos.signos} onChange={(e) => elegir({ signos: e.target.checked })} />
            Decir los signos: «punto», «coma»
          </label>
        </div>
      )}
    </div>
  );
}
