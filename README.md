# Chile Minero – Empleos

Base de datos de ofertas laborales de la minería en Chile para la app **Chile Minero 3D**. Sin fines de lucro.

- `empleos.json`: la base que leen todos los teléfonos.
- `recolector.mjs`: visita las fuentes, elige las ofertas vigentes y escribe la base.
- `reglas.mjs`: fechas, especialidad, región, turno, experiencia y duplicados.
- `.github/workflows/actualizar.yml`: ejecuta todo en GitHub los días 1 y 16 de cada mes. También se puede ejecutar a mano en **Actions → Actualizar empleos mineros → Run workflow**.

## Qué se publica
Solo avisos reales, leídos en su página original, con fecha de cierre comprobable y no vencida. Se descartan los cerrados, los repetidos, los que no son de minería y los que tienen fechas incoherentes. Si una fuente falla, se conservan sus avisos anteriores hasta su fecha de cierre.

## Fuentes
Codelco, Finning y Conecta CEIM (avisos de contratistas). Se respeta el `robots.txt` de cada sitio, con una página cada 1,5 segundos. Se guarda un resumen breve con enlace al aviso original. El contenido pertenece a cada empresa (© Codelco, Finning, CEIM y anunciantes). Las condiciones de Codelco solo permiten usos sin fines de lucro, con cita y enlace.

No se leen Chiletrabajos, BHP, LinkedIn ni Indeed, porque sus condiciones piden autorización o no está claro que lo permitan. La Bolsa Nacional de Empleo ofrece una API que exige autorización previa.

## Cifras de producción, leyes y feriados
- `datos.json`: producción de cobre por faena y región, cobre por producto, oro, plata y precio promedio del año en curso. Lo escribe `cifras.mjs` todos los lunes (**Actions → Actualizar cifras mineras**). No se edita a mano.
- `ajustes.json`: leyes, mutuales, exámenes, feriados adicionales y correcciones de las tablas anuales. Se edita a mano; al cambiarlo hay que poner la fecha nueva en `actualizado`.
- `prueba-cifras.mjs`: pruebas del robot, sin internet.

Fuentes: producción mensual por empresa y boletín electrónico de COCHILCO (oro y plata: INE), y precio diario del cobre en mindicador.cl (Banco Central de Chile). Las cifras del año en curso son provisorias. Si una fuente falla o trae un cambio sospechoso, se conserva la cifra anterior y la tarea termina con error.

Las leyes son un resumen en palabras simples. No reemplazan el texto oficial, a un abogado ni a un médico.
