"use client";

import { useActionState, useState } from "react";
import { crearFicha } from "@/app/app/acciones";
import { ASIGNATURAS, COMPRENSION, CURSOS, NIVELES, TIPOS, TIPOS_INICIALES, type Ajuste, type Letra, type Tipo } from "@/lib/fichas/opciones";
import { Ajustes } from "./Ajustes";
import { Enviar } from "./Enviar";
import { SelectorLetra } from "./SelectorLetra";

/** `letra` es la de la última ficha: cada maestro suele usar siempre la misma. */
export function FormularioCrear({ letra: ultima }: { letra: Letra }) {
  const [estado, accion] = useActionState(crearFicha, null);
  const [ajustes, setAjustes] = useState<Ajuste[]>([]);
  const [letra, setLetra] = useState(ultima);
  const [comprension, setComprension] = useState(false);
  const [vez, setVez] = useState(0);
  const alVaciar = () => {
    setVez((antes) => antes + 1); // el selector de necesidades vuelve a empezar
    setAjustes([]);
    setComprension(false);
  };
  return (
    <form className="crear" action={accion} onReset={alVaciar}>
      <div className="principal">
        <label htmlFor="tema">¿De qué quieres la ficha?</label>
        <input id="tema" name="tema" type="text" required maxLength={200} autoComplete="off" placeholder="Por ejemplo: antónimos con piratas" defaultValue={estado?.tema} data-testid="core-input" />
        <Enviar className="fuerte" espera="Guardando…" data-testid="core-submit">
          Crear ficha
        </Enviar>
      </div>
      {estado && (
        <p className="error" role="alert">
          {estado.error}
        </p>
      )}
      <div className="opciones">
        <label>
          Curso:
          <select name="curso" defaultValue="2">
            {CURSOS.map((curso) => (
              <option key={curso} value={curso}>
                {curso}.º
              </option>
            ))}
          </select>
        </label>
        <label>
          Asignatura:
          <select name="asignatura" defaultValue="lengua">
            {Object.entries(ASIGNATURAS).map(([valor, nombre]) => (
              <option key={valor} value={valor}>
                {nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ficha:
          <select name="clase" defaultValue="" onChange={(e) => setComprension(e.target.value === COMPRENSION)}>
            <option value="">Ejercicios variados</option>
            <option value={COMPRENSION}>Comprensión lectora</option>
          </select>
        </label>
        <SelectorLetra rotulo="Letra:" valor={letra} alCambiar={setLetra} />
        <input type="hidden" name="letra" value={letra} />
      </div>
      <details>
        <summary>
          <span>
            <u>Elegir ejercicios y adaptar a mi clase</u> (opcional)
          </span>
        </summary>
        <div className="adaptar">
          <fieldset>
            <legend>Nivel</legend>
            <div className="casillas">
              {Object.entries(NIVELES).map(([valor, nombre]) => (
                <label key={valor}>
                  <input type="radio" name="nivel" value={valor} defaultChecked={valor === "normal"} />
                  {nombre}
                </label>
              ))}
            </div>
          </fieldset>
          {comprension && <p>Comprensión lectora: un texto más largo con preguntas, verdadero o falso, ordenar lo que pasa y vocabulario.</p>}
          <fieldset hidden={comprension}>
            <legend>Ejercicios</legend>
            <div className="casillas columnas">
              {Object.entries(TIPOS).map(([valor, nombre]) => (
                <label key={valor}>
                  <input type="checkbox" name="tipos" value={valor} defaultChecked={TIPOS_INICIALES.includes(valor as Tipo)} />
                  {nombre}
                </label>
              ))}
            </div>
            <p className="nota">Con más de cinco, la ficha puede pasar de dos caras.</p>
          </fieldset>
          <Ajustes key={vez} marcados={ajustes} alCambiar={setAjustes} />
          <div>
            <label htmlFor="nota">Algo más sobre tu clase</label>
            <textarea id="nota" name="nota" rows={2} maxLength={300} placeholder="Por ejemplo: les cuesta leer frases largas" aria-describedby="aviso-nota" />
            <p className="nota" id="aviso-nota">
              No escribas nombres ni datos de alumnos.
            </p>
          </div>
        </div>
      </details>
    </form>
  );
}
