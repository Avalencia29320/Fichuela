"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Mientras haya fichas preparándose, vuelve a pedir la página cada pocos segundos. */
export function Refrescar({ activo }: { activo: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!activo) return;
    const reloj = setInterval(() => document.visibilityState === "visible" && router.refresh(), 4000);
    return () => clearInterval(reloj);
  }, [activo, router]);
  return null;
}
