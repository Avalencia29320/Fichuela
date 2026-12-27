"use client";

import { useFormStatus } from "react-dom";

type Props = React.ComponentProps<"button"> & { espera: string };

/** Botón de formulario que avisa de que está trabajando y evita el doble clic. */
export function Enviar({ espera, children, className = "", ...resto }: Props) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`boton ${className}`} disabled={pending} {...resto}>
      {pending ? espera : children}
    </button>
  );
}
