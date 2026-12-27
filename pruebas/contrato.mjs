// Prueba la app como lo hará el bot: npm run prueba -- https://mi-app.vercel.app
// Crea dos cuentas de prueba con correos inventados. Necesita Google Chrome instalado.
import { chromium } from "playwright-core";

const WEB = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const marca = Date.now().toString(36);
const cuenta = (n) => ({ correo: `prueba.${marca}.${n}@fichuela-pruebas.com`, clave: `Clave-${marca}-${n}` });
const [ana, luis] = [cuenta(1), cuenta(2)];
const TEXTO = `QA-${marca.toUpperCase()} grading bot test`;
const MOVIL = { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true };

const navegador = await chromium.launch({ channel: "chrome" });
let fallos = 0;
const comprobar = (nombre, bien, detalle = "") => {
  if (!bien) fallos++;
  console.log(`${bien ? "BIEN " : "FALLO"} ${nombre}${bien ? "" : ` ${detalle}`}`);
};
const abrir = async (opciones) => {
  const pagina = await (await navegador.newContext(opciones)).newPage();
  pagina.id = (id) => pagina.getByTestId(id);
  return pagina;
};
const acceder = async (pagina, modo, { correo, clave }) => {
  await pagina.goto(`${WEB}/${modo}`);
  await pagina.id(`${modo}-email`).fill(correo);
  await pagina.id(`${modo}-password`).fill(clave);
  await pagina.id(`${modo}-submit`).click();
};
const enApp = (pagina) => pagina.waitForURL(`${WEB}/app`, { timeout: 15000 }).then(() => true, () => false);
const sinDesborde = (pagina) => pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

try {
  const p1 = await abrir();
  await p1.goto(WEB);
  const boton = p1.getByRole("link", { name: "Crear cuenta" });
  comprobar("La portada lleva a /signup", (await boton.getAttribute("href")) === "/signup");
  const enlaces = await p1.locator("a").evaluateAll((lista) => lista.map((a) => a.href));
  for (const url of new Set(enlaces)) comprobar(`Enlace ${url}`, (await p1.request.get(url)).ok());

  await acceder(p1, "signup", ana);
  comprobar("El registro lleva a /app", await enApp(p1), p1.url());
  await p1.id("core-input").fill(TEXTO);
  await p1.id("core-submit").click();
  const guardada = p1.id("core-item").filter({ hasText: TEXTO });
  await guardada.first().waitFor({ timeout: 15000 }).catch(() => {});
  comprobar("Se guarda escribiendo solo el texto", (await guardada.count()) === 1);
  comprobar("El campo queda vacío", (await p1.id("core-input").inputValue()) === "");
  const ficha = await guardada.getByRole("link").first().getAttribute("href");
  await p1.id("logout").click();
  await p1.waitForURL(`${WEB}/`);
  await p1.goto(`${WEB}/app`);
  comprobar("Salir cierra la sesión", p1.url() === `${WEB}/login`, p1.url());

  const p2 = await abrir(MOVIL);
  await acceder(p2, "login", { ...ana, clave: "otra-clave-mala" });
  await p2.getByRole("alert").filter({ hasText: "no son correctos" }).waitFor({ timeout: 15000 }).catch(() => {});
  comprobar("Una contraseña mala se rechaza", p2.url().endsWith("/login"));
  await acceder(p2, "login", ana);
  comprobar("La contraseña buena entra en /app", await enApp(p2), p2.url());
  comprobar("La ficha sigue ahí desde otro navegador", (await p2.id("core-item").filter({ hasText: TEXTO }).count()) === 1);
  comprobar("Salir se ve en el móvil", await p2.id("logout").isVisible());
  comprobar("Mis fichas cabe en el móvil", await sinDesborde(p2));
  await p2.goto(WEB + ficha);
  comprobar("La ficha cabe en el móvil", await sinDesborde(p2));
  comprobar("Salir se ve dentro de la ficha", await p2.id("logout").isVisible());

  const p3 = await abrir();
  await acceder(p3, "signup", ana);
  await p3.getByRole("alert").filter({ hasText: "Ya hay una cuenta" }).waitFor({ timeout: 15000 }).catch(() => {});
  comprobar("No se puede repetir el correo", p3.url().endsWith("/signup"));
  await acceder(p3, "signup", luis);
  await enApp(p3);
  comprobar("Una segunda cuenta no ve nada de la primera", (await p3.id("core-item").count()) === 0);
  comprobar("Ni abriendo el enlace directo", (await p3.goto(WEB + ficha)).status() === 404);

  const p4 = await abrir(MOVIL);
  for (const ruta of ["/app", ficha]) {
    await p4.goto(WEB + ruta);
    comprobar(`Sin sesión, ${ruta === "/app" ? "/app" : "la ficha"} no enseña nada`, p4.url().endsWith("/login") && !(await p4.content()).includes(TEXTO));
  }
  for (const ruta of ["/", "/signup", "/login"]) {
    await p4.goto(WEB + ruta);
    comprobar(`${ruta} cabe en el móvil`, await sinDesborde(p4));
  }
} catch (error) {
  comprobar("La prueba ha llegado al final", false, error.message);
}
await navegador.close();
console.log(fallos ? `\n${fallos} fallos` : "\nTodo bien");
process.exit(fallos ? 1 : 0);
