// Comprueba, después de `npm run build`, que «Descargar PDF» funcionará en Vercel: copia aparte solo
// los ficheros que Next envía con esa ruta y crea allí un PDF.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

const raiz = resolve(import.meta.dirname, "..");
const ruta = join(raiz, ".next/server/app/app/ficha/[id]/pdf/route.js");
const copia = mkdtempSync(join(tmpdir(), "paquete-pdf-"));
const { files } = JSON.parse(readFileSync(`${ruta}.nft.json`, "utf8"));
for (const fichero of [ruta, ...files.map((f) => resolve(dirname(ruta), f))]) {
  const destino = join(copia, relative(raiz, fichero));
  mkdirSync(dirname(destino), { recursive: true });
  cpSync(fichero, destino, { recursive: true });
}
const guion = `
  const { chromium } = await import("playwright-core");
  const { default: ligero } = await import("@sparticuz/chromium");
  const navegador = await chromium.launch({ executablePath: await ligero.executablePath(), args: ligero.args, headless: true });
  const pagina = await navegador.newPage();
  await pagina.setContent("<h1>Prueba</h1>");
  const pdf = await pagina.pdf();
  await navegador.close();
  if (pdf.subarray(0, 4).toString() !== "%PDF") throw new Error("No es un PDF");
  console.log("BIEN  El paquete crea un PDF de", pdf.length, "bytes");
`;
try {
  execFileSync(process.execPath, ["--input-type=module", "-e", guion], { cwd: copia, stdio: "inherit" });
} finally {
  if (!process.env.CONSERVAR) rmSync(copia, { recursive: true, force: true });
  else console.log(copia);
}
