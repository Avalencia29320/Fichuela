// Comprueba miles de sopas de letras: npm run prueba:sopa
import { buscables, enMayusculas, hacerSopa } from "../lib/fichas/sopa.ts";

const BANCO = "barco ola arena faro ballena cangrejo camión niño piña verano mano sol girasol pez pulpo oso ojo murciélago árbol pingüino cigüeña montaña río nube lluvia volcán planeta estrella cohete luna tortuga delfín medusa coral ancla playa concha mariposa caracol hormiga castaño leña uña camaleón electricidad vertebrado invertebrado".split(" ");
let mal = 0;
let peor = 0;
let mayor = 0;
const exigir = (bien, que) => {
  if (!bien && mal++ < 10) console.log("MAL ", que);
};
exigir(enMayusculas("Piña") === "PIÑA" && enMayusculas("pin\u0303a") === "PIÑA" && enMayusculas("pingüino") === "PINGUINO" && enMayusculas("camión") === "CAMION", "tildes y eñes");
exigir(buscables(["sol", "girasol", "Sol", "", "pez"]).join() === "girasol,pez", "contenidas y repetidas");

const total = 3000;
for (let i = 0; i < total; i++) {
  const curso = ((i % 3) + 1);
  const diagonal = i % 2 === 0;
  const lista = [...BANCO].sort((a, b) => ((a.length * 7919 + a.charCodeAt(1) * i) % 101) - ((b.length * 7919 + b.charCodeAt(1) * i) % 101)).slice(i % 20, (i % 20) + 3 + (i % 10));
  const antes = performance.now();
  const sopa = hacerSopa(lista, curso, diagonal);
  peor = Math.max(peor, performance.now() - antes);
  mayor = Math.max(mayor, sopa.letras[0].length, sopa.letras.length);
  exigir(sopa.sitios.length === buscables(lista).length, `faltan palabras: ${lista}`);
  exigir(sopa.letras.flat().every((letra) => /^[A-ZÑ]$/.test(letra)), `huecos: ${lista}`);
  for (const { palabra, celdas } of sopa.sitios) {
    exigir(celdas.map(([f, c]) => sopa.letras[f][c]).join("") === enMayusculas(palabra), `mal escrita: ${palabra}`);
    const [df, dc] = [celdas[1][0] - celdas[0][0], celdas[1][1] - celdas[0][1]];
    exigir(df >= 0 && dc >= 0 && (diagonal || !df || !dc), `dirección: ${palabra}`);
    const filas = sopa.letras.map((f) => f.join(""));
    exigir(filas.filter((f) => f.includes(enMayusculas(palabra))).length <= 1, `repetida: ${palabra}`);
  }
  exigir(JSON.stringify(hacerSopa(lista, curso, diagonal)) === JSON.stringify(sopa), "no sale igual dos veces");
}
console.log(mal ? `${mal} fallos` : `Todo bien: ${total} sopas. La más lenta, ${peor.toFixed(1)} ms; la mayor, de ${mayor} letras de lado.`);
process.exit(mal ? 1 : 0);
