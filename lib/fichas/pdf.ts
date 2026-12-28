import "server-only";
import type { Cookie } from "playwright-core";

const ESPERA_MS = 30_000;

/** En Vercel no hay navegador instalado: se usa uno preparado para sus servidores. */
async function abrirNavegador() {
  // Se carga aquí, y no arriba, para que un fallo al cargarlo también acabe en aviso y no en un error 500.
  const { chromium } = await import("playwright-core");
  if (!process.env.VERCEL) return chromium.launch({ channel: "chrome" });
  const { default: ligero } = await import("@sparticuz/chromium");
  return chromium.launch({ executablePath: await ligero.executablePath(), args: ligero.args, headless: true });
}

/** Abre la ficha con la sesión de su autor y la imprime: el PDF sale igual que la hoja de la pantalla. */
export async function fichaEnPdf(url: string, sesion: Pick<Cookie, "name" | "value">[]): Promise<Buffer> {
  const navegador = await abrirNavegador();
  try {
    const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
    contexto.setDefaultTimeout(ESPERA_MS);
    await contexto.addCookies(sesion.map(({ name, value }) => ({ name, value, url: new URL(url).origin })));
    const pagina = await contexto.newPage();
    await pagina.goto(url);
    await pagina.locator(".hoja").first().waitFor();
    // Al llegar las letras la hoja se reparte otra vez: se espera a que acabe.
    await pagina.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, (imagen) => imagen.decode().catch(() => undefined)));
      await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
    });
    return await pagina.pdf({ preferCSSPageSize: true, printBackground: true });
  } finally {
    await navegador.close();
  }
}
