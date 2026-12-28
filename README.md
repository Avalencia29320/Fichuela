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

Todas tienen licencia SIL Open Font License 1.1. La lista está en `LETRAS`, en `lib/fichas/opciones.ts`. Los títulos usan Lilita One.

## Adaptaciones

El maestro elige una necesidad (TEA, TDA y TDAH, disgrafía o discalculia) y la app marca unos ajustes que puede cambiar. La necesidad no se guarda: solo los ajustes. Ni una ni otros aparecen escritos en la hoja, el PDF o el nombre del archivo.

Son puntos de partida, no un diagnóstico ni un tratamiento. Salen de estas guías:

- TDA y TDAH: [guía para el profesorado del Principado de Asturias y ANHIPA](https://redined.educacion.gob.es/xmlui/bitstream/handle/11162/107564/2014_pub_apoyo_orienta_guia_TDAH_profesorado.pdf?sequence=1).
- TEA: [guía para profesores de Federación Autismo Castilla y León](https://wp.catedu.es/inspeccioneducacionteruel/wp-content/uploads/sites/108/2023/03/guia_para_profesores_y_educadores_de_alumnos_con_autismo4.pdf).
- Disgrafía: [guía de orientación de Almería, Junta de Andalucía](https://blogsaverroes.juntadeandalucia.es/orientacionalmeria/files/2015/03/4-Guía-para-la-Intervencion-Tutoria-y-Equipo-Docente.pdf) y [Understood](https://www.understood.org/articles/at-a-glance-classroom-accommodations-for-dysgraphia).
- Discalculia: [Understood](https://www.understood.org/articles/at-a-glance-classroom-accommodations-for-dyscalculia). Afecta sobre todo a Matemáticas, que Fichuela no incluye.
