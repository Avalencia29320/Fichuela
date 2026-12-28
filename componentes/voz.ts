"use client";

import { useEffect, useState } from "react";

const idioma = (voz: SpeechSynthesisVoice) => voz.lang.replace("_", "-").toLowerCase(); // Android escribe es_ES
const deEspana = (voz: SpeechSynthesisVoice) => idioma(voz) === "es-es";
const buena = (voz: SpeechSynthesisVoice) => /natural|premium|enhanced|mejorada|google/i.test(voz.name);
// Las que se proponen de inicio: Helena en Windows y Mónica en Mac, iPhone y iPad. En los demás
// aparatos, cualquiera de España, mejor si es de las naturales, y si no hay, otra en español.
const preferida = (voz: SpeechSynthesisVoice) => /\bhelena\b|m[oó]nica/i.test(voz.name);
const puntos = (voz: SpeechSynthesisVoice) => (deEspana(voz) ? 4 : 0) + (preferida(voz) ? 2 : 0) + (buena(voz) ? 1 : 0);

/** Voces en español del aparato, las de España primero. `null` mientras el navegador las prepara. */
export function useVoces(): SpeechSynthesisVoice[] | null {
  const [voces, setVoces] = useState<SpeechSynthesisVoice[] | null>(null);
  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      const aviso = setTimeout(() => setVoces([]));
      return () => clearTimeout(aviso);
    }
    const leer = () => {
      const todas = speechSynthesis.getVoices();
      if (todas.length) setVoces(todas.filter((voz) => /^es\b/.test(idioma(voz))).sort((a, b) => puntos(b) - puntos(a)));
    };
    leer();
    // Safari no siempre avisa de que ya tiene las voces: se mira también cada poco.
    speechSynthesis.addEventListener?.("voiceschanged", leer);
    const mirar = setInterval(leer, 500);
    const rendirse = setTimeout(() => {
      clearInterval(mirar);
      setVoces((antes) => antes ?? []);
    }, 4000);
    return () => {
      speechSynthesis.removeEventListener?.("voiceschanged", leer);
      clearInterval(mirar);
      clearTimeout(rendirse);
    };
  }, []);
  return voces;
}

export const nombreDeVoz = (voz: SpeechSynthesisVoice) => `${voz.name.replace(/^Microsoft /, "").replace(/ - .*$/, "")}${deEspana(voz) ? "" : " (de América)"}`;

let enCurso: SpeechSynthesisUtterance | null = null; // sin guardarla, Chrome a veces no avisa del final

/** Dice una frase y espera a que termine. Devuelve false si no ha sonado. */
export function decir(frase: string, voz: SpeechSynthesisVoice, velocidad: number): Promise<boolean> {
  return new Promise((resolver) => {
    const locucion = new SpeechSynthesisUtterance(frase);
    enCurso = locucion;
    locucion.voice = voz;
    locucion.lang = voz.lang;
    locucion.rate = velocidad;
    let empezada = false;
    const acabar = (bien: boolean) => {
      clearTimeout(limite);
      if (enCurso === locucion) enCurso = null;
      resolver(bien);
    };
    // Si el navegador se queda mudo sin avisar, no se espera para siempre.
    let limite = setTimeout(() => acabar(false), 6000);
    locucion.onstart = () => {
      empezada = true;
      clearTimeout(limite);
      limite = setTimeout(() => {
        speechSynthesis.cancel();
        acabar(true);
      }, 4000 + (frase.length * 160) / velocidad);
    };
    locucion.onend = () => acabar(true);
    locucion.onerror = () => acabar(empezada);
    speechSynthesis.speak(locucion);
  });
}

/** Calla la voz. No se usa speechSynthesis.pause(): en Android equivale a cancelar. */
export async function callar() {
  if (!("speechSynthesis" in window) || !(speechSynthesis.speaking || speechSynthesis.pending)) return;
  speechSynthesis.cancel();
  await new Promise((seguir) => setTimeout(seguir, 150)); // Chrome pierde la frase si se pide justo después de cancelar
}
