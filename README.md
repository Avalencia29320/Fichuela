# Fichuela

Fichuela ayuda a maestros de 1.º a 3.º a crear fichas adaptadas a su clase para que recuperen sus tardes.

El maestro escribe un tema, la IA propone los ejercicios y la app los maqueta en A4 con letra escolar y pauta. Todo se puede corregir antes de imprimir. Cada usuario solo ve sus fichas.

Hecha con Next.js, Supabase y Claude.

## Ponerla en marcha

1. En Supabase, abre **SQL Editor > New query**, pega [`supabase/esquema.sql`](supabase/esquema.sql) y pulsa **Run**.
2. Copia `.env.ejemplo` como `.env.local` y pon tus valores.
3. `npm install` y `npm run dev`. La app se abre en http://localhost:3000.

Para probarla como un usuario nuevo: `npm run prueba -- https://tu-app.vercel.app`

## Letras

Andika, Lilita One y Playwrite España, con licencia SIL Open Font License 1.1.
