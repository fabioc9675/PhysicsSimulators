# PhysicsSimulators
This repository was create to share the code of physics simulators developed by the Advanced Laboratory students at the Universidad de Antioquia

- **Página:** https://fabioc9675.github.io/simulaciones-fisica
- **Código de la página e instalación:** https://github.com/fabioc9675/simulaciones-fisica/tree/devFabian#readme

*English summary: each folder of `PhysicsProjects` has one student project with its p5.js code, a theory document and an activity, both in Spanish. The main branch is `main`; the page reads the simulations from the branch `devFabian`. To install or copy the whole web page, see the link above.*

La rama principal es `main`. La página lee las simulaciones desde la rama `devFabian`, donde se suben primero los cambios.

## Contenido

Los proyectos están en `PhysicsProjects/`, ordenados por semestre. La carpeta `examples/` tiene ejemplos sencillos para empezar. Cada proyecto tiene estos archivos:

| Archivo | Contenido |
|---|---|
| `sketch.js` | Código de la simulación en p5.js |
| `phy.pdf` | Fundamentos teóricos |
| `act.pdf` | Instrucciones y actividad para el aula |
| `icon.png` | Imagen de la tarjeta (en la mayoría de los proyectos) |
| `description.txt` | Nombre, descripción, autores y curso (en la mayoría de los proyectos) |

## Modificar una simulación

La forma más fácil es abrirla en la [página](https://fabioc9675.github.io/simulaciones-fisica) y cambiar el código en el panel izquierdo. Para guardar los cambios, copie el código en el [editor de p5.js](https://editor.p5js.org). Algunas simulaciones también necesitan otras librerías, como [grafica.js](https://github.com/jagracar/grafica.js), que la página carga automáticamente.

## Agregar un proyecto

1. Cree la carpeta `PhysicsProjects/AÑO_SEMESTRE/NombreDelProyecto`, sin espacios ni tildes.
2. Ponga los archivos de la tabla. Guarde las imágenes y los sonidos en la misma carpeta y no en otro repositorio.
3. Revise que los PDF no tengan cédulas, teléfonos ni otros datos personales.
4. Pruebe la simulación junto con su actividad.
5. Agréguela a la página con [estos pasos](https://github.com/fabioc9675/simulaciones-fisica/tree/devFabian#4-agregar-una-simulación).

## Créditos y licencia

Los autores están en el código o en los documentos de cada proyecto.

- **Código:** licencia [MIT](LICENSE).
- **Documentos de teoría y actividades (PDF y sus fuentes):** licencia [CC BY 4.0](LICENSE-docs.txt).

Puede usar, modificar y compartir el material, siempre que dé crédito a los autores del proyecto e indique los cambios que hizo en los documentos.

Estas licencias no cubren el material de terceros, que conserva la suya: las librerías incluidas (p5.js y grafica.js, con licencia LGPL), los logos de la Universidad de Antioquia y las imágenes o sonidos tomados de otras fuentes.

*License: code under MIT, documents under CC BY 4.0. Third-party material (libraries, logos, images and sounds from other sources) keeps its own license.*
