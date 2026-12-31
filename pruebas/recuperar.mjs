// Prueba local de «He olvidado mi contraseña». Necesita un buzón de mentira que devuelva los correos en BUZON.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "http://localhost:3000";
const BUZON = process.argv[3] ?? "http://localhost:2526";
const MOVIL = { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true };
const navegador = await chromium.launch({ channel: "chrome" });
let fallos = 0;
const comprobar = (nombre, bien, detalle = "") => {
  if (!bien) fallos++;
  console.log(`${bien ? "BIEN " : "FALLO"} ${nombre}${bien ? "" : ` ${detalle}`}`);
};
const abrir = async (opciones) => (await navegador.newContext(opciones)).newPage();
const marca = Date.now().toString(36);
const correo = `olvido.${marca}@fichuela-pruebas.com`;
const correos = async (a = correo) => (await (await fetch(BUZON)).json()).filter((uno) => uno.includes(a));
const enlaceDe = (texto) => {
  const limpio = texto.replace(/=\n/g, "").replace(/=3D/g, "=").replace(/&amp;/g, "&");
  const url = new URL(/href="([^"]+)"/.exec(limpio)[1]);
  return WEB + url.pathname + url.search;
};
const acceder = async (p, modo, clave) => {
  await p.goto(`${WEB}/${modo}`);
  await p.getByTestId(`${modo}-email`).fill(correo);
  await p.getByTestId(`${modo}-password`).fill(clave);
  await p.getByTestId(`${modo}-submit`).click();
};
const enApp = (p) => p.waitForURL(`${WEB}/app`, { timeout: 15000 }).then(() => true, () => false);
const pedir = async (p, a) => {
  await p.goto(`${WEB}/recuperar`);
  await p.getByLabel("Correo").fill(a);
  await p.getByRole("button", { name: "Enviarme un enlace" }).click();
  await p.getByRole("status").waitFor({ timeout: 15000 });
  return (await p.locator("main").innerText()).replaceAll(a, "X");
};
const guardar = async (p, clave) => {
  await p.getByLabel("Contraseña nueva").fill(clave);
  await p.getByRole("button", { name: "Guardar y entrar" }).click();
};
const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

try {
  const vieja = await abrir();
  await acceder(vieja, "signup", "Clave-vieja-1");
  comprobar("La cuenta se crea como siempre", await enApp(vieja));
  await vieja.getByTestId("core-input").fill(`QA-${marca} ficha`);
  await vieja.getByTestId("core-submit").click();
  await vieja.getByTestId("core-item").first().waitFor();

  const p = await abrir(MOVIL);
  await p.goto(`${WEB}/login`);
  await p.getByRole("link", { name: "He olvidado mi contraseña" }).click();
  await p.waitForURL(`${WEB}/recuperar`);
  comprobar("Pedir el enlace cabe en el móvil", await cabe(p));
  const conCuenta = await pedir(p, correo);
  const sinCuenta = await pedir(p, `nadie.${marca}@fichuela-pruebas.com`);
  comprobar("Contesta igual haya o no cuenta", conCuenta === sinCuenta, `${conCuenta} / ${sinCuenta}`);
  comprobar("Y también al pedirlo dos veces seguidas", (await pedir(p, correo)) === conCuenta);
  const recibidos = await correos();
  comprobar("Llega un solo correo, y ninguno a quien no tiene cuenta", recibidos.length === 1 && !(await correos(`nadie.${marca}`)).length, String(recibidos.length));
  const enlace = enlaceDe(recibidos[0]);

  // Un antivirus de correo que abre el enlace antes que su dueño no lo gasta.
  const robot = await abrir();
  await robot.goto(enlace);
  await fetch(enlace);

  await p.goto(enlace);
  comprobar("La contraseña nueva cabe en el móvil", await cabe(p));
  await p.getByLabel("Contraseña nueva").evaluate((campo) => campo.removeAttribute("minlength"));
  await guardar(p, "corta");
  await p.getByRole("alert").filter({ hasText: "8 caracteres" }).waitFor();
  comprobar("Una contraseña corta se rechaza sin gastar el enlace", true);
  await guardar(p, "Clave-nueva-2");
  comprobar("Guarda y entra en /app", await enApp(p), p.url());
  comprobar("Las fichas siguen ahí", (await p.getByTestId("core-item").filter({ hasText: marca }).count()) === 1);

  await robot.getByLabel("Contraseña nueva").fill("Otra-clave-3");
  await robot.getByRole("button", { name: "Guardar y entrar" }).click();
  await robot.getByRole("alert").filter({ hasText: "ya se ha usado" }).waitFor({ timeout: 15000 });
  comprobar("El mismo enlace no sirve dos veces", await robot.getByRole("link", { name: "Pedir otro enlace" }).isVisible());

  const q = await abrir();
  await acceder(q, "login", "Clave-vieja-1");
  await q.getByRole("alert").filter({ hasText: "no son correctos" }).waitFor({ timeout: 15000 });
  comprobar("La contraseña vieja ya no entra", q.url().endsWith("/login"));
  await acceder(q, "login", "Clave-nueva-2");
  comprobar("La nueva sí entra", await enApp(q));

  for (const [ruta, texto] of [["/nueva-clave", "no está completo"], ["/nueva-clave?token_hash=inventado", null]]) {
    const r = await abrir();
    await r.goto(WEB + ruta);
    if (!texto) await guardar(r, "Clave-robada-4");
    await r.getByRole("alert").filter({ hasText: texto ?? "ha caducado" }).waitFor({ timeout: 15000 });
    await r.goto(`${WEB}/app`);
    comprobar(`${ruta} no deja entrar`, r.url().endsWith("/login"));
  }
  // Con la sesión de otra persona abierta, un enlace malo no le cambia la contraseña.
  await q.goto(`${WEB}/nueva-clave?token_hash=inventado`);
  comprobar("Con sesión, «Salir» sigue a la vista", await q.getByTestId("logout").isVisible());
  await guardar(q, "Clave-robada-4");
  await q.getByRole("alert").filter({ hasText: "ha caducado" }).waitFor({ timeout: 15000 });
  const s = await abrir();
  await acceder(s, "login", "Clave-nueva-2");
  comprobar("Un enlace malo no cambia la contraseña de quien tenga la sesión abierta", await enApp(s));
} catch (error) {
  comprobar("La prueba ha llegado al final", false, error.message);
}
await navegador.close();
console.log(fallos ? `\n${fallos} fallos` : "\nTodo bien");
process.exit(fallos ? 1 : 0);
