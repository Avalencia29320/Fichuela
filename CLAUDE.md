## Contrato de evaluación — Startup Lab EMBA ESP (no quitar ni romper nunca)

Un bot automático evalúa esta app en su URL pública, como si fuera un desconocido.

Los textos de la app van en español; las rutas y los data-testid, exactamente como están aquí.

### Páginas
- `/` portada pública (sin iniciar sesión): qué hace la app, para quién es y un botón «Crear cuenta» que lleva a `/signup`.
- `/signup` registro con email y contraseña. `/login` acceso con email y contraseña.
- `/app` la función principal, solo para usuarios con sesión iniciada.
- Tras el registro y tras el acceso, llevar al usuario a `/app`.
- Sin confirmación por email, sin CAPTCHA, sin acceso «solo con Google» y sin pasos obligatorios antes de `/app`.

### Atributos data-testid (nombres exactos, no traducir)
- Formulario de registro: `signup-email`, `signup-password`, `signup-submit`
- Formulario de acceso: `login-email`, `login-password`, `login-submit`
- `logout`: el botón de salir, visible en todas las páginas con sesión iniciada (también en el móvil)
- En `/app`:
- `core-input`: un campo de TEXTO de la función principal (type="text" o textarea, por ejemplo el título; nunca un número ni una fecha). El bot escribe un texto corto como "QA-7F3K2A grading bot test"
- `core-submit`: el botón que lo guarda
- `core-item`: CADA elemento guardado de la lista, mostrando el texto escrito en `core-input`
- Escribir solo en `core-input` y pulsar `core-submit` tiene que guardar un elemento nuevo. Los demás campos llevan un valor por defecto válido.

### Datos y seguridad
- Usar Supabase Auth (email y contraseña) y guardar todos los datos en tablas de Supabase, nunca solo en el navegador (nada de localStorage para datos de usuario).
- Row Level Security ACTIVADO en todas las tablas, con políticas basadas en `auth.uid()`. Nadie lee nada sin iniciar sesión.
- Al navegador solo pueden llegar la URL de Supabase y la publishable key. Nunca poner la clave secreta/service_role ni ninguna clave de IA en el frontend ni en GitHub.
- Las claves van en `.env.local` (incluido en `.gitignore`) y en las variables de entorno de Vercel.

---

# Fichuela

Fichuela ayuda a maestros de 1.º a 3.º a crear fichas adaptadas a su clase para que recuperen sus tardes.

El contrato de arriba manda sobre todo lo demás. La persona dueña del proyecto no programa: explica cada paso con sencillez y en español.

## Reglas del proyecto

- La ficha se guarda SIEMPRE antes de llamar a la IA y sigue ahí aunque la IA falle.
- La clave de la IA (`ANTHROPIC_API_KEY`) solo se lee en el servidor. Nunca lleva el prefijo `NEXT_PUBLIC_`.
- Datos privados: cada usuario solo ve lo suyo. No se usa la clave secreta de Supabase en ningún sitio.
- Sin datos de alumnos, sin páginas de editoriales y sin personajes con derechos.
- Las cuentas de prueba del bot se tratan igual que las demás. Nunca detectarlas ni darles otro camino.
- Identidad propia: colores y letras en `app/globals.css`. No usar la marca de ninguna empresa.
- La portada solo nombra cursos y asignaturas que ya funcionen bien.

## Dónde está cada cosa

- `supabase/esquema.sql`: tablas y reglas de seguridad. Se pega en Supabase > SQL Editor. Se puede ejecutar más de una vez.
- `proxy.ts`: renueva la sesión y protege `/app`.
- `app/acciones.ts`: registro, acceso y salir. `app/app/acciones.ts`: crear, reintentar, guardar y borrar fichas.
- `lib/fichas/generar.ts`: la llamada a la IA. `lib/fichas/esquema.ts`: la forma de una ficha.
- `lib/fichas/pdf.ts` y `app/app/ficha/[id]/pdf/route.ts`: «Descargar PDF». Un Chromium en el servidor abre la ficha con la sesión de su autor y la imprime, así que la hoja se maqueta en un solo sitio: `componentes/Hoja.tsx`. En Vercel usa `@sparticuz/chromium`; en local, Chrome.
- `componentes/Hoja.tsx`: maqueta la ficha en páginas A4. `componentes/Editor.tsx`: cambia los textos.
- `lib/fichas/opciones.ts`: cursos, asignaturas y medidas de la pauta (la de 2.º la vio una maestra; las de 1.º y 3.º están por confirmar).
- Adaptaciones: `AJUSTES` y `NECESIDADES` en `lib/fichas/opciones.ts`. La necesidad elegida nunca se guarda ni sale en la hoja, el PDF o el nombre del archivo. Los ajustes van dentro de `contenido`, sin cambiar las tablas.
- Cambiar un ejercicio: `componentes/otroEjercicio.ts` (versiones y vuelta atrás, solo mientras la ficha está abierta) y `app/app/ficha/[id]/ejercicio/route.ts` (no guarda: guarda la mesa). Si cambia el texto de una lectura, cambian con él los `dependientes`.
- Dictado con voz: `lib/fichas/dictado.ts` reparte el texto en trozos, `componentes/Dictado.tsx` lo dicta y `componentes/voz.ts` usa la voz del navegador (sin servicio ni clave). El texto no se enseña hasta que el maestro lo pide.
- «Danos tu opinión»: `componentes/Opinion.tsx`, tabla `opiniones`. Solo sale si la tabla existe. Se leen en Supabase > Table Editor.
- Una ficha, tres niveles: cada nivel es una ficha aparte (`nivel`), unida a la primera por `contenido.origen`. `crearNiveles` hace solo las que elige el maestro y aún no existen y `nivelar` escribe el encargo. La hoja del niño nunca dice el nivel: lleva una forma al pie (`componentes/Marca.tsx`). `niveles/page.tsx` las junta para el PDF con todas.
- Sopa de letras: se guardan solo las palabras. `lib/fichas/sopa.ts` hace la cuadrícula, siempre igual para las mismas palabras; cambiar ese archivo cambia las sopas ya guardadas. Se prueba con `npm run prueba:sopa`.
- Comprensión lectora: en `tipos` se guarda `comprension` y la app elige los ejercicios (`TIPOS_COMPRENSION`). No es un tipo de ejercicio.
- Contraseña olvidada: `/recuperar` pide el correo y `/nueva-clave` guarda la contraseña nueva (`componentes/FormulariosClave.tsx`, `pedirEnlace` y `cambiarClave` en `app/acciones.ts`). El enlace se gasta al guardar, no al abrirlo. Necesita un servicio de correo (SMTP) en Supabase y la plantilla `supabase/correo-contrasena.html` en «Reset password».
- `app/api/latido/route.ts` y `vercel.json`: consulta programada para que Supabase no pause el proyecto.
- `herramientas/dibujos.py`: genera los dibujos de `public/dibujos` y su versión de solo línea, para fotocopiar.

## Antes de subir cambios

`npm run typecheck` y `npm run build`. Nunca subir `.env.local`.
