/*************************************************************
******** GEOMETRÍA DIFERENCIAL PARA FÍSICA **********************
*************************************************************
** Autor: Santiago Eduardo Aristizabal Montoya                          **
** Institución: Universidad de Antioquia                                **
** Curso: Laboratorio avanzado 3  2026-2                            **
*************************************************************/

/* Librerías necesarias: p5.js (la que trae por defecto el editor web).
   El código usa solo funciones comunes a p5.js 1.x y 2.x.
   Librerías adicionales: ninguna.
   Imágenes y recursos externos: ninguno (todo se genera por código). */

/* ------------------------------------------------------------------
   GUÍA RÁPIDA PARA QUIEN VIENE DE PYTHON
   - `const` y `let` declaran variables (const no se puede reasignar).
   - Un vector 3D es aquí un arreglo [x, y, z], como una lista de Python.
   - Un objeto { a: 1, b: 2 } equivale a un dict; se lee con obj.a.
   - `(u, v) => expr` es una función anónima, como `lambda u, v: expr`.
   - Las funciones matemáticas viven en Math: Math.sin, Math.sqrt, Math.PI.
   - `x === y` es la comparación estricta (equivale a `==` de Python).
   - `for (const item of lista)` recorre una lista como `for item in lista`.
   - `{ ...obj }` copia un objeto, como `dict(obj)` en Python.

   ORGANIZACIÓN DEL ARCHIVO
     1. CONFIGURACIÓN
     2. NÚCLEO MATEMÁTICO   (sin p5)
     3. GEOMETRÍA           (sin p5)
     4. VALIDACIÓN          (sin p5)
     5. ESCENAS             (sin p5: tabla de preajustes; aplicaciones
                             físicas A1 gravedad, A2 Foucault, A3 Flamm,
                             A4 desviación geodésica, A5 peonza asimétrica,
                             A6 películas de jabón: helicoide ↔ catenoide)
     6. ESTADO              (sin p5: datos de la sesión y su recálculo)
     7. RENDERIZADO         (p5: solo dibuja datos ya calculados)
     8. INTERFAZ            (p5/DOM: controles que modifican el estado)
     9. CICLO DE VIDA DE P5 (setup, draw, eventos)

   REGLAS DE ARQUITECTURA
   - Entre las marcas BEGIN CORE y END CORE no se llama a ninguna
     función de p5: la matemática se prueba fuera del navegador.
   - Ningún cálculo geométrico ocurre en draw() ni en los callbacks de
     los controles: los controles llaman a funciones de la sección 6,
     que recalculan el estado, y draw() solo pinta lo ya calculado.

   CÓMO SE USA (resumen; la guía completa está en act.pdf)
   - Elige una escena en las tarjetas de la parte superior.
   - Arrastra con el ratón sobre el lienzo para girar; rueda para zoom.
   - Clic (sin arrastrar) sobre la superficie: mueve allí el punto de
     sondeo.
   - Teclas: L = lanzar (según el tipo elegido), B = borrar trayectoria,
             S = guardar imagen del lienzo, R = reiniciar la vista.
   ------------------------------------------------------------------ */

// ====================================================================
// 1. CONFIGURACIÓN
// ====================================================================

const APP_VERSION = "0.8 (helicoide en lugar del catenoide, colores vivos y escala de K, D28)";

// Tamaño de REFERENCIA del lienzo en píxeles. El lienzo real se adapta
// al ancho de la ventana (función fitCanvas, sección 9); para que la
// figura ocupe la misma fracción del lienzo, la escena se amplía con el
// factor state.view.fit = min(ancho/CANVAS_W, alto/CANVAS_H) (sección 6).
const CANVAS_W = 640;
const CANVAS_H = 440;
// Límites del lienzo adaptable (píxeles CSS) y su proporción alto/ancho.
const CANVAS_MIN_W = 320;
const CANVAS_MAX_W = 980;
const CANVAS_MIN_H = 300;
const CANVAS_MAX_H = 660;
const CANVAS_ASPECT = 0.66;

// Radio en píxeles que ocupa la superficie en pantalla (se ajusta la
// escala de cada superficie para que su punto más lejano quede ahí).
const VIEW_RADIUS_PX = 170;

// Orientación inicial de la vista (radianes): primero se gira alrededor
// del eje vertical (acimut) y luego se inclina para mirar desde arriba.
const VIEW_YAW = -0.6;
const VIEW_TILT = -0.5;

// Cámara propia (sustituye a orbitControl; ver D21 en DECISIONS.md).
// Se fija explícitamente para que la proyección a píxeles sea conocida y
// sirva para saber qué punto de la superficie está bajo el ratón.
const CAM_FOV = Math.PI / 3; // apertura vertical de la perspectiva
const ZOOM_MIN = 0.3;
const ZOOM_MAX = 6;
const DRAG_SENSITIVITY = 0.01; // radianes por píxel arrastrado
const CLICK_TOLERANCE_PX = 4; // menos movimiento que esto = clic

// Rangos de los deslizadores de cada parámetro, por superficie.
// (Los valores por defecto están en el catálogo SURFACES del núcleo.)
// En el toro, r_max < R_min garantiza siempre r < R (toro sin
// autointersección).
const PARAM_UI = {
  plane: {},
  sphere: { R: { label: "R (radio)", min: 0.5, max: 2, step: 0.05 } },
  cylinder: { R: { label: "R (radio)", min: 0.5, max: 2, step: 0.05 } },
  torus: {
    R: { label: "R (radio mayor)", min: 1.2, max: 3, step: 0.05 },
    r: { label: "r (radio del tubo)", min: 0.2, max: 1.1, step: 0.05 },
  },
  helicoid: {
    c: { label: "c (escala)", min: 0.5, max: 2, step: 0.05 },
    theta: { label: "θ (° hacia el catenoide)", min: 0, max: 90, step: 2.5 },
  },
  saddle: { a: { label: "a  (z = a(x² − y²))", min: 0.1, max: 1.5, step: 0.05 } },
  flamm: { rs: { label: "rₛ (radio de Schwarzschild)", min: 0.5, max: 2, step: 0.05 } },
};

// Colores (RGB 0–255). Cada color tiene además un NOMBRE que aparece en
// el panel: la información nunca depende solo del color.
const COLORS = {
  background: [244, 246, 249], // color de respaldo (bajo el degradado)
  bgTop: [250, 251, 253], // degradado del fondo del visor: arriba…
  bgBottom: [214, 222, 234], // …y abajo (gris azulado suave)
  plain: [110, 168, 240], // superficie sin mapa de curvatura (azul cielo)
  singular: [150, 150, 150], // vértices donde la carta es singular
  // Mapa de curvatura (v0.8: colores vivos). Escala divergente y LINEAL en
  // t = K / max|K| ∈ [−1, 1], con cinco colores de referencia; entre ellos
  // se interpola linealmente. La barra de color de la página y la de las
  // figuras guardadas usan exactamente estos colores.
  kStops: [
    [-1, [30, 60, 210]], // azul intenso: K < 0 máxima en valor absoluto
    [-0.5, [40, 150, 250]], // azul celeste
    [0, [247, 247, 242]], // casi blanco: K = 0
    [0.5, [255, 165, 40]], // naranja
    [1, [220, 30, 60]], // carmesí: K > 0 máxima
  ],
  wire: [70, 78, 92], // curvas coordenadas (gris pizarra)
  axisX: [220, 40, 40],
  axisY: [30, 150, 60],
  axisZ: [40, 80, 220],
  Xu: [235, 125, 0], // naranja
  Xv: [140, 60, 200], // morado
  normal: [20, 20, 20], // negro
  probe: [240, 200, 0], // amarillo
  plane: [255, 215, 0], // plano tangente (semitransparente)
  trajectory: [0, 165, 70], // verde: partícula y estela (contrasta con azul, blanco y rojo)
  trajectoryPath: [70, 195, 120], // el mismo verde, más claro: recorrido completo
  transport: [95, 25, 200], // violeta: vector transportado en paralelo
  fan: [30, 30, 45], // casi negro: abanico de geodésicas vecinas
  polhode: [90, 90, 90], // gris: familia de polhodias
  separatrix: [200, 30, 30], // rojo: separatriz (eje intermedio)
};

// Dirección de la luz (coordenadas matemáticas) para sombrear la
// superficie. No se usan las luces de p5: el sombreado se "hornea" en el
// color de cada vértice, una sola vez, al reconstruir la malla.
const LIGHT_DIR = [0.4, -0.3, 0.85];

// Paso de tiempo de las trayectorias y cuántos puntos avanza la
// animación por cuadro.
const TRAJ_DT = 0.01;
const TRAJ_POINTS_PER_FRAME = 3;

// Estela que sigue a la partícula: los últimos TRAIL_POINTS puntos de la
// trayectoria, en TRAIL_CHUNKS tramos que se aclaran y adelgazan hacia
// atrás (el recorrido completo queda debajo, en un tono claro).
const TRAIL_POINTS = 150;
const TRAIL_CHUNKS = 10;

// Flechas con punta cónica (vectores Xu, Xv, N, ejes y vector
// transportado). Medidas en unidades de pantalla de referencia.
const ARROW_HEAD_LEN = 13; // largo de la punta
const ARROW_HEAD_RADIUS = 4.5; // radio de la base del cono
const ARROW_SEGMENTS = 12; // caras laterales del cono

// ===== BEGIN CORE =====
// ====================================================================
// 2. NÚCLEO MATEMÁTICO  (sin p5)
// ====================================================================

// Tolerancias y pasos numéricos del núcleo.
// - H1_REL, H2_REL: paso de las diferencias centrales, como fracción del
//   ancho del dominio. Para primeras derivadas el error es ~h² + eps/h,
//   y para segundas ~h² + eps/h² (eps ≈ 1e-16), de ahí los dos valores.
// - REG_TOL: umbral adimensional para declarar singular una carta.
const CORE_TOL = {
  H1_REL: 1e-5,
  H2_REL: 1e-4,
  REG_TOL: 1e-6,
  DET_TOL: 1e-14,
};

// ---------- Vectores 3D como arreglos [x, y, z] ----------
// El prefijo v3 evita chocar con nombres globales de p5 (dist, mag, ...).

function v3add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function v3sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function v3scale(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}

// Combinación lineal a*s + b*t (muy usada: w = a·Xu + b·Xv).
function v3comb(a, s, b, t) {
  return [a[0] * s + b[0] * t, a[1] * s + b[1] * t, a[2] * s + b[2] * t];
}

function v3dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function v3cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function v3len(a) {
  return Math.sqrt(v3dot(a, a));
}

function v3isFinite(a) {
  return Number.isFinite(a[0]) && Number.isFinite(a[1]) && Number.isFinite(a[2]);
}

// ---------- Sistema lineal 2×2 ----------
// Resuelve  [a b; c d] · [x; y] = [r1; r2]  por la regla de Cramer.
// Devuelve null si el determinante es despreciable frente al tamaño de
// la matriz (así nunca se divide por ~0 en silencio).
function solve2x2(a, b, c, d, r1, r2) {
  const det = a * d - b * c;
  const size = Math.max(Math.abs(a * d), Math.abs(b * c), 1e-300);
  if (!Number.isFinite(det) || Math.abs(det) < CORE_TOL.DET_TOL * size) {
    return null;
  }
  return [(r1 * d - b * r2) / det, (a * r2 - r1 * c) / det];
}

// ---------- Integrador Runge–Kutta de orden 4 ----------
// f(t, y) devuelve dy/dt como arreglo, o null si no puede evaluarse
// (por ejemplo, al llegar a una singularidad de la carta).
// rk4Step devuelve el nuevo estado, o null si alguna etapa falló.
function rk4Step(f, t, y, dt) {
  const n = y.length;
  const k1 = f(t, y);
  if (k1 === null) return null;

  const y2 = new Array(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
  const k2 = f(t + 0.5 * dt, y2);
  if (k2 === null) return null;

  const y3 = new Array(n);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
  const k3 = f(t + 0.5 * dt, y3);
  if (k3 === null) return null;

  const y4 = new Array(n);
  for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
  const k4 = f(t + dt, y4);
  if (k4 === null) return null;

  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    if (!Number.isFinite(out[i])) return null;
  }
  return out;
}

// ====================================================================
// 3. GEOMETRÍA  (sin p5)
// ====================================================================

/* --------------------------------------------------------------------
   CONVENCIONES (se usan en todo el archivo y en phy.pdf)

   Parametrización:  X : U ⊂ R² → R³,  (u, v) ↦ X(u, v), con U abierto.
   La malla muestrea también el borde de U; la carta solo es válida en
   el interior. Eje z hacia arriba (coordenadas matemáticas).

   Normal unitaria:        N = (Xu × Xv) / |Xu × Xv|
   Operador de forma:      S = −dN
   Primera forma:          E = <Xu,Xu>, F = <Xu,Xv>, G = <Xv,Xv>
   Segunda forma:          e = <Xuu,N>, f = <Xuv,N>, g = <Xvv,N>
   Curvatura gaussiana:    K = (eg − f²) / (EG − F²) = k1·k2
   Curvatura media:        H = (eG − 2fF + gE) / (2(EG − F²)) = (k1+k2)/2

   K no depende de la orientación. El signo de H y de k1, k2 SÍ: cambia
   si se intercambian u y v. Cada superficie declara hacia dónde apunta
   su normal.

   Una malla NO es la superficie, y comprobar una propiedad en puntos
   muestreados NO la demuestra en todo el dominio.
   -------------------------------------------------------------------- */

// ---------- Catálogo de superficies ----------
// Cada superficie es un objeto con:
//   name         nombre para la interfaz
//   uName, vName nombre de cada parámetro
//   params       valores por defecto de sus constantes
//   domain(p)    dominio rectangular { u: [uMin, uMax], v: [vMin, vMax] }
//   periodicU/V  true si ese parámetro es un ángulo que se cierra
//   normalNote   hacia dónde apunta N con el orden (u, v) elegido
//   X(u, v, p)   la parametrización: devuelve [x, y, z]
//   K(u, v, p)   curvatura gaussiana EXACTA (solo para validar)
//   H(u, v, p)   curvatura media EXACTA con esta orientación (solo validar)
// Las curvaturas que muestra la simulación se calculan numéricamente a
// partir de X; las fórmulas exactas sirven para medir el error.
const SURFACES = {
  plane: {
    name: "Plano",
    uName: "x",
    vName: "y",
    params: {},
    domain: (p) => ({ u: [-2, 2], v: [-2, 2] }),
    periodicU: false,
    periodicV: false,
    normalNote: "N apunta hacia +z",
    X: (u, v, p) => [u, v, 0],
    K: (u, v, p) => 0,
    H: (u, v, p) => 0,
  },

  sphere: {
    name: "Esfera",
    uName: "θ (colatitud)",
    vName: "φ (longitud)",
    params: { R: 1 },
    // u = 0 y u = π son los polos: allí Xv = 0 y la CARTA es singular,
    // aunque la esfera como superficie es regular en todos sus puntos.
    domain: (p) => ({ u: [0, Math.PI], v: [0, 2 * Math.PI] }),
    periodicU: false,
    periodicV: true,
    normalNote: "N apunta hacia fuera; por eso H = −1/R",
    X: (u, v, p) => [
      p.R * Math.sin(u) * Math.cos(v),
      p.R * Math.sin(u) * Math.sin(v),
      p.R * Math.cos(u),
    ],
    K: (u, v, p) => 1 / (p.R * p.R),
    H: (u, v, p) => -1 / p.R,
  },

  cylinder: {
    name: "Cilindro",
    uName: "φ (ángulo)",
    vName: "z (altura)",
    params: { R: 1 },
    domain: (p) => ({ u: [0, 2 * Math.PI], v: [-2, 2] }),
    periodicU: true,
    periodicV: false,
    normalNote: "N apunta hacia fuera; por eso H = −1/(2R)",
    X: (u, v, p) => [p.R * Math.cos(u), p.R * Math.sin(u), v],
    K: (u, v, p) => 0,
    H: (u, v, p) => -1 / (2 * p.R),
  },

  torus: {
    name: "Toro",
    uName: "φ (alrededor del eje)",
    vName: "ψ (alrededor del tubo)",
    params: { R: 2, r: 0.7 }, // R: radio mayor, r: radio del tubo (R > r)
    domain: (p) => ({ u: [0, 2 * Math.PI], v: [0, 2 * Math.PI] }),
    periodicU: true,
    periodicV: true,
    normalNote: "N apunta hacia fuera del tubo",
    X: (u, v, p) => {
      const rho = p.R + p.r * Math.cos(v); // distancia al eje z
      return [rho * Math.cos(u), rho * Math.sin(u), p.r * Math.sin(v)];
    },
    // K > 0 en la parte exterior (cos ψ > 0) y K < 0 en la interior.
    K: (u, v, p) => Math.cos(v) / (p.r * (p.R + p.r * Math.cos(v))),
    H: (u, v, p) =>
      -(p.R + 2 * p.r * Math.cos(v)) / (2 * p.r * (p.R + p.r * Math.cos(v))),
  },

  // Helicoide y su FAMILIA ASOCIADA (v0.8, sustituye al catenoide).
  // Con θ = p.theta (en grados):
  //   X_θ(u, v) = c [ cos θ · senh v · sen u + sen θ · cosh v · cos u,
  //                  −cos θ · senh v · cos u + sen θ · cosh v · sen u,
  //                   cos θ · u + sen θ · v ]
  // θ = 0° es el helicoide (escalera de caracol: rectas horizontales que
  // giran al subir) y θ = 90° es el catenoide. Para TODO θ:
  //   E = G = c² cosh² v,  F = 0   ⇒  la primera forma no depende de θ:
  //   la deformación es una ISOMETRÍA (dobla sin estirar), y por el
  //   Theorema Egregium K = −1/(c² cosh⁴ v) tampoco depende de θ.
  //   Además H = 0 para todo θ: son superficies MÍNIMAS (películas de
  //   jabón). Referencia: do Carmo, cap. 3 (superficies mínimas) y
  //   cap. 4 (isometrías y Theorema Egregium).
  // La curva v = 0 es una geodésica para todo θ: el eje z del helicoide y
  // la garganta del catenoide (se usa en las pruebas de Jacobi).
  helicoid: {
    name: "Helicoide",
    uName: "u (giro)",
    vName: "v (a lo largo de la recta)",
    params: { c: 1, theta: 0 }, // c: escala; theta: grados hacia el catenoide
    domain: (p) => ({ u: [-Math.PI, Math.PI], v: [-1.5, 1.5] }),
    periodicU: false, // solo con θ = 90° se cierra; la carta no lo supone
    periodicV: false,
    normalNote: "superficie mínima (H = 0); con θ = 90° es el catenoide",
    X: (u, v, p) => {
      const th = (p.theta * Math.PI) / 180;
      const ct = Math.cos(th);
      const st = Math.sin(th);
      const sh = Math.sinh(v);
      const ch = Math.cosh(v);
      return [
        p.c * (ct * sh * Math.sin(u) + st * ch * Math.cos(u)),
        p.c * (-ct * sh * Math.cos(u) + st * ch * Math.sin(u)),
        p.c * (ct * u + st * v),
      ];
    },
    K: (u, v, p) => -1 / (p.c * p.c * Math.pow(Math.cosh(v), 4)),
    H: (u, v, p) => 0,
  },

  saddle: {
    name: "Paraboloide hiperbólico",
    uName: "x",
    vName: "y",
    params: { a: 0.5 }, // z = a (x² − y²)
    domain: (p) => ({ u: [-1.5, 1.5], v: [-1.5, 1.5] }),
    periodicU: false,
    periodicV: false,
    normalNote: "N apunta hacia +z",
    X: (u, v, p) => [u, v, p.a * (u * u - v * v)],
    K: (u, v, p) => {
      const w = 1 + 4 * p.a * p.a * (u * u + v * v);
      return (-4 * p.a * p.a) / (w * w);
    },
    H: (u, v, p) => {
      const w = 1 + 4 * p.a * p.a * (u * u + v * v);
      return (4 * p.a * p.a * p.a * (v * v - u * u)) / Math.pow(w, 1.5);
    },
  },

  flamm: {
    name: "Paraboloide de Flamm",
    uName: "φ (ángulo)",
    vName: "z (altura)",
    params: { rs: 1 }, // radio de Schwarzschild
    // Se parametriza por la altura z y no por r: así la carta es regular
    // también en la garganta r = rs (z = 0). La relación es
    //   r(z) = rs + z² / (4 rs)   ⇔   z = ±2 √(rs (r − rs)).
    // z > 0 y z < 0 son las dos hojas (puente de Einstein–Rosen).
    domain: (p) => ({ u: [0, 2 * Math.PI], v: [-3 * p.rs, 3 * p.rs] }),
    periodicU: true,
    periodicV: false,
    normalNote: "N apunta alejándose del eje",
    X: (u, v, p) => {
      const r = p.rs + (v * v) / (4 * p.rs);
      return [r * Math.cos(u), r * Math.sin(u), v];
    },
    K: (u, v, p) => {
      const r = p.rs + (v * v) / (4 * p.rs);
      return -p.rs / (2 * r * r * r);
    },
    H: (u, v, p) => {
      const r = p.rs + (v * v) / (4 * p.rs);
      return -0.25 * Math.sqrt(p.rs / (r * r * r));
    },
  },
};

// ---------- Derivadas parciales por diferencias centrales ----------
// Devuelve el "jet" de segundo orden de X en (u, v):
//   { X, Xu, Xv, Xuu, Xuv, Xvv }
// Son APROXIMACIONES numéricas. Fórmulas (h pequeño):
//   Xu  ≈ [X(u+h) − X(u−h)] / (2h)
//   Xuu ≈ [X(u+h) − 2X(u) + X(u−h)] / h²
//   Xuv ≈ [X(u+h,v+k) − X(u+h,v−k) − X(u−h,v+k) + X(u−h,v−k)] / (4hk)
// Cerca del borde del dominio se evalúa X un paso h fuera de él; es
// válido porque las fórmulas del catálogo están definidas también ahí.
// `opts` permite cambiar los pasos (lo usa el estudio de convergencia).
function surfaceJet(surf, p, u, v, opts) {
  const dom = surf.domain(p);
  const spanU = dom.u[1] - dom.u[0];
  const spanV = dom.v[1] - dom.v[0];
  const h1Rel = opts && opts.h1Rel ? opts.h1Rel : CORE_TOL.H1_REL;
  const h2Rel = opts && opts.h2Rel ? opts.h2Rel : CORE_TOL.H2_REL;

  const X = (a, b) => surf.X(a, b, p);
  const X0 = X(u, v);

  // Primeras derivadas (paso pequeño).
  const hu = h1Rel * spanU;
  const hv = h1Rel * spanV;
  const Xu = v3scale(v3sub(X(u + hu, v), X(u - hu, v)), 1 / (2 * hu));
  const Xv = v3scale(v3sub(X(u, v + hv), X(u, v - hv)), 1 / (2 * hv));

  // Segundas derivadas (paso mayor: dividir por h² amplifica el redondeo).
  const ku = h2Rel * spanU;
  const kv = h2Rel * spanV;
  const Xup = X(u + ku, v);
  const Xum = X(u - ku, v);
  const Xvp = X(u, v + kv);
  const Xvm = X(u, v - kv);
  const Xuu = v3scale(v3add(v3sub(Xup, v3scale(X0, 2)), Xum), 1 / (ku * ku));
  const Xvv = v3scale(v3add(v3sub(Xvp, v3scale(X0, 2)), Xvm), 1 / (kv * kv));
  const Xuv = v3scale(
    v3add(
      v3sub(X(u + ku, v + kv), X(u + ku, v - kv)),
      v3sub(X(u - ku, v - kv), X(u - ku, v + kv))
    ),
    1 / (4 * ku * kv)
  );

  return { X: X0, Xu: Xu, Xv: Xv, Xuu: Xuu, Xuv: Xuv, Xvv: Xvv };
}

// ---------- Análisis local de la superficie en un punto ----------
// Devuelve SIEMPRE un objeto con el campo `status`:
//   "ok"        punto regular: todos los campos numéricos son válidos
//   "singular"  la carta degenera aquí (Xu × Xv ≈ 0): N, e, f, g, K, H,
//               k1 y k2 valen null (nunca NaN)
//   "invalid"   X o sus derivadas no son números finitos
// `warnings` es una lista de mensajes legibles para la interfaz.
//
// Criterio de regularidad (adimensional, no depende de la escala):
//   |Xu × Xv| / max(|Xu|, |Xv|)²  <  REG_TOL   ⇒  singular
// Detecta tanto Xu ∥ Xv como que uno de los dos se anule (polos).
function analyzePoint(surf, p, u, v, opts) {
  const jet = surfaceJet(surf, p, u, v, opts);
  const res = {
    status: "ok",
    warnings: [],
    tolerance: CORE_TOL.REG_TOL,
    u: u,
    v: v,
    X: jet.X,
    Xu: jet.Xu,
    Xv: jet.Xv,
    Xuu: jet.Xuu,
    Xuv: jet.Xuv,
    Xvv: jet.Xvv,
    E: null,
    F: null,
    G: null,
    areaElement: null, // √(EG − F²) = |Xu × Xv|
    N: null,
    e: null,
    f: null,
    g: null,
    K: null,
    H: null,
    k1: null,
    k2: null,
  };

  const allFinite =
    v3isFinite(jet.X) &&
    v3isFinite(jet.Xu) &&
    v3isFinite(jet.Xv) &&
    v3isFinite(jet.Xuu) &&
    v3isFinite(jet.Xuv) &&
    v3isFinite(jet.Xvv);
  if (!allFinite) {
    res.status = "invalid";
    res.warnings.push("X o sus derivadas no son finitas en este punto.");
    return res;
  }

  // Primera forma fundamental (existe aunque la carta sea singular).
  res.E = v3dot(jet.Xu, jet.Xu);
  res.F = v3dot(jet.Xu, jet.Xv);
  res.G = v3dot(jet.Xv, jet.Xv);

  const cr = v3cross(jet.Xu, jet.Xv);
  const crLen = v3len(cr);
  res.areaElement = crLen;

  const big = Math.max(v3len(jet.Xu), v3len(jet.Xv));
  if (big === 0 || crLen / (big * big) < CORE_TOL.REG_TOL) {
    res.status = "singular";
    res.warnings.push(
      "Carta singular: Xu × Xv ≈ 0. La normal y las curvaturas no están " +
        "definidas en esta parametrización."
    );
    return res;
  }

  // Normal unitaria y segunda forma fundamental.
  res.N = v3scale(cr, 1 / crLen);
  res.e = v3dot(jet.Xuu, res.N);
  res.f = v3dot(jet.Xuv, res.N);
  res.g = v3dot(jet.Xvv, res.N);

  // Curvaturas. det = EG − F² = |Xu × Xv|² > 0 en un punto regular.
  const det = res.E * res.G - res.F * res.F;
  res.K = (res.e * res.g - res.f * res.f) / det;
  res.H = (res.e * res.G - 2 * res.f * res.F + res.g * res.E) / (2 * det);

  // Curvaturas principales: raíces de k² − 2Hk + K = 0.
  // H² − K ≥ 0 en teoría; el max(…, 0) absorbe el redondeo en umbílicos.
  const disc = Math.sqrt(Math.max(res.H * res.H - res.K, 0));
  res.k1 = res.H + disc;
  res.k2 = res.H - disc;

  return res;
}

// ---------- Malla: muestreo discreto de la superficie ----------
// Evalúa la superficie en una rejilla de (nu+1) × (nv+1) puntos.
// Devuelve arreglos planos indexados por  idx = i * (nv + 1) + j,
// con i el índice en u y j el índice en v:
//   pos[idx] = [x, y, z],  nrm[idx] = N o null,  K[idx] = número o null
// kMin y kMax son los extremos de K entre los puntos regulares (para la
// escala de color). singularCount cuenta los puntos donde la carta falla.
// IMPORTANTE: esto es un MUESTREO; la malla no es la superficie.
function buildMesh(surf, p, nu, nv) {
  const dom = surf.domain(p);
  const count = (nu + 1) * (nv + 1);
  const mesh = {
    nu: nu,
    nv: nv,
    us: new Array(nu + 1),
    vs: new Array(nv + 1),
    pos: new Array(count),
    nrm: new Array(count),
    K: new Array(count),
    kMin: Infinity,
    kMax: -Infinity,
    singularCount: 0,
  };

  for (let i = 0; i <= nu; i++) {
    mesh.us[i] = dom.u[0] + ((dom.u[1] - dom.u[0]) * i) / nu;
  }
  for (let j = 0; j <= nv; j++) {
    mesh.vs[j] = dom.v[0] + ((dom.v[1] - dom.v[0]) * j) / nv;
  }

  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const idx = i * (nv + 1) + j;
      const a = analyzePoint(surf, p, mesh.us[i], mesh.vs[j]);
      mesh.pos[idx] = a.X;
      mesh.nrm[idx] = a.N; // null si el punto no es regular
      mesh.K[idx] = a.K; // null si el punto no es regular
      if (a.status === "ok") {
        if (a.K < mesh.kMin) mesh.kMin = a.K;
        if (a.K > mesh.kMax) mesh.kMax = a.K;
      } else {
        mesh.singularCount++;
      }
    }
  }

  // Si ningún punto fue regular, se dejan extremos neutros (no ±Infinity).
  if (mesh.kMin > mesh.kMax) {
    mesh.kMin = 0;
    mesh.kMax = 0;
  }
  return mesh;
}

/* --------------------------------------------------------------------
   DINÁMICA SOBRE LA SUPERFICIE

   Una curva sobre la superficie es γ(t) = X(u(t), v(t)). Su aceleración
   en R³ es
       γ'' = Xu u'' + Xv v'' + Xuu u'² + 2 Xuv u'v' + Xvv v'².
   Una partícula ligada a la superficie, sometida a una fuerza por unidad
   de masa A, cumple que la parte TANGENTE de γ'' es igual a la parte
   tangente de A (la reacción de la superficie es normal). Proyectando
   sobre Xu y Xv:

       [E F] [u'']   [ <A, Xu> − Q(Xu) ]
       [F G] [v''] = [ <A, Xv> − Q(Xv) ]

   con  Q(Xl) = <Xuu,Xl> u'² + 2<Xuv,Xl> u'v' + <Xvv,Xl> v'².

   - Con A = 0 la aceleración es puramente normal: es una GEODÉSICA
     (trayectoria de una partícula libre sobre la superficie).
   - Es la misma ecuación que u''^k + Γ^k_ij u'^i u'^j = 0, porque
     <X_ij, X_l> = Γ^k_ij g_kl; así no hace falta derivar la métrica.
   -------------------------------------------------------------------- */

// Forma bilineal  B_l(a, b) = <X_ij, X_l> a^i b^j  para l = u, v.
// a y b son pares [componente u, componente v]. Devuelve [B_u, B_v].
function christoffelForm(jet, a, b) {
  const c = v3add(
    v3add(v3scale(jet.Xuu, a[0] * b[0]), v3scale(jet.Xuv, a[0] * b[1] + a[1] * b[0])),
    v3scale(jet.Xvv, a[1] * b[1])
  );
  return [v3dot(c, jet.Xu), v3dot(c, jet.Xv)];
}

// Aceleración paramétrica [u'', v''] de la partícula ligada.
// accelFn(X, V) devuelve la fuerza por unidad de masa en R³ (o es null
// para una partícula libre). Devuelve null si la carta es singular.
function surfaceAcceleration(surf, p, u, v, du, dv, accelFn) {
  const jet = surfaceJet(surf, p, u, v);
  const E = v3dot(jet.Xu, jet.Xu);
  const F = v3dot(jet.Xu, jet.Xv);
  const G = v3dot(jet.Xv, jet.Xv);
  const q = christoffelForm(jet, [du, dv], [du, dv]);
  let r1 = -q[0];
  let r2 = -q[1];
  if (accelFn) {
    const vel = v3comb(jet.Xu, du, jet.Xv, dv);
    const A = accelFn(jet.X, vel);
    r1 += v3dot(A, jet.Xu);
    r2 += v3dot(A, jet.Xv);
  }
  return solve2x2(E, F, F, G, r1, r2);
}

// Integra la trayectoria de una partícula sobre la superficie.
//   start    { u, v, du, dv }  posición y velocidad paramétricas iniciales
//   dt       paso de tiempo (fijo);  nSteps  número de pasos
//   accelFn  fuerza por unidad de masa (null ⇒ geodésica)
// Devuelve arreglos con un elemento por paso:
//   t, u, v, du, dv, pos (punto en R³), vel (velocidad en R³), speed
// y `status`: "ok" o "stopped" (se detuvo antes por una singularidad).
// La trayectoria es una APROXIMACIÓN numérica (RK4 de paso fijo).
function integrateTrajectory(surf, p, start, dt, nSteps, accelFn) {
  const out = {
    status: "ok",
    warnings: [],
    t: [],
    u: [],
    v: [],
    du: [],
    dv: [],
    pos: [],
    vel: [],
    speed: [],
  };

  // Estado y = [u, v, u', v'];  y' = [u', v', u'', v''].
  const rhs = (t, y) => {
    const acc = surfaceAcceleration(surf, p, y[0], y[1], y[2], y[3], accelFn);
    if (acc === null) return null;
    return [y[2], y[3], acc[0], acc[1]];
  };

  const record = (t, y) => {
    const jet = surfaceJet(surf, p, y[0], y[1]);
    const vel = v3comb(jet.Xu, y[2], jet.Xv, y[3]);
    out.t.push(t);
    out.u.push(y[0]);
    out.v.push(y[1]);
    out.du.push(y[2]);
    out.dv.push(y[3]);
    out.pos.push(jet.X);
    out.vel.push(vel);
    out.speed.push(v3len(vel));
  };

  let y = [start.u, start.v, start.du, start.dv];
  let t = 0;
  record(t, y);
  for (let k = 0; k < nSteps; k++) {
    const yNew = rk4Step(rhs, t, y, dt);
    if (yNew === null) {
      out.status = "stopped";
      out.warnings.push(
        "La integración se detuvo en t = " + t.toFixed(3) +
          ": la carta es singular o el estado dejó de ser finito."
      );
      break;
    }
    y = yNew;
    t += dt;
    record(t, y);
  }
  return out;
}

/* --------------------------------------------------------------------
   TRANSPORTE PARALELO

   Un campo tangente w(t) = a(t) Xu + b(t) Xv a lo largo de una curva es
   PARALELO si su derivada no tiene componente tangente (Dw/dt = 0).
   Proyectando w' sobre Xu y Xv se obtiene

       [E F] [a']     [ B_u(γ', w) ]
       [F G] [b'] = − [ B_v(γ', w) ]

   con B la misma forma bilineal de arriba y γ' = (u', v').
   Al recorrer un lazo cerrado, el vector vuelve girado un cierto ángulo
   (holonomía). Si el lazo es el borde de una región con forma de disco,
   recorrido dejándola a la izquierda (según N), ese ángulo es la
   integral de K sobre la región, módulo 2π (Gauss–Bonnet). Un paralelo
   del toro o del cilindro NO encierra un disco: allí la holonomía se
   calcula con la curvatura geodésica (ver holonomyExpected, sección 6).
   -------------------------------------------------------------------- */

// curveFn(t) devuelve { u, v, du, dv }: la curva y su velocidad.
// w0 = [a, b] son las componentes iniciales del vector en la base
// {Xu, Xv}. Devuelve la historia de componentes (w), los puntos (pos)
// y los vectores en R³ (vec), más `status`.
function parallelTransport(surf, p, curveFn, w0, t0, t1, nSteps) {
  const out = { status: "ok", warnings: [], t: [], w: [], pos: [], vec: [] };

  const rhs = (t, w) => {
    const c = curveFn(t);
    const jet = surfaceJet(surf, p, c.u, c.v);
    const E = v3dot(jet.Xu, jet.Xu);
    const F = v3dot(jet.Xu, jet.Xv);
    const G = v3dot(jet.Xv, jet.Xv);
    const b = christoffelForm(jet, [c.du, c.dv], w);
    return solve2x2(E, F, F, G, -b[0], -b[1]);
  };

  const record = (t, w) => {
    const c = curveFn(t);
    const jet = surfaceJet(surf, p, c.u, c.v);
    out.t.push(t);
    out.w.push([w[0], w[1]]);
    out.pos.push(jet.X);
    out.vec.push(v3comb(jet.Xu, w[0], jet.Xv, w[1]));
  };

  const dt = (t1 - t0) / nSteps;
  let w = [w0[0], w0[1]];
  let t = t0;
  record(t, w);
  for (let k = 0; k < nSteps; k++) {
    const wNew = rk4Step(rhs, t, w, dt);
    if (wNew === null) {
      out.status = "stopped";
      out.warnings.push("El transporte se detuvo: carta singular.");
      break;
    }
    w = wNew;
    t = t0 + (k + 1) * dt;
    record(t, w);
  }
  return out;
}

// Ángulo con signo, en (−π, π], que hay que girar el vector tangente A
// para llevarlo sobre B, medido alrededor de la normal N (regla de la
// mano derecha). A y B deben ser tangentes en el MISMO punto.
function signedAngle(A, B, N) {
  return Math.atan2(v3dot(N, v3cross(A, B)), v3dot(A, B));
}

// Lleva un ángulo al intervalo (−π, π].
function wrapAngle(x) {
  let y = x % (2 * Math.PI);
  if (y > Math.PI) y -= 2 * Math.PI;
  if (y <= -Math.PI) y += 2 * Math.PI;
  return y;
}

/* --------------------------------------------------------------------
   ECUACIÓN DE JACOBI (DESVIACIÓN GEODÉSICA)        [añadido en F4, v0.5]

   Dos geodésicas que salen del mismo punto con direcciones que difieren
   un ángulo pequeño δ se separan, a primer orden en δ, una distancia
   |J(t)|, donde J es el campo de Jacobi normal a la geodésica. En una
   superficie (dimensión 2) su magnitud con signo j(t) cumple

       j'' + K(γ(t)) |γ'|² j = 0,     j(0) = 0,   j'(0) = |γ'| δ,

   (con parámetro de longitud de arco: j'' + K j = 0). Convención fijada
   aquí: K > 0 enfoca (las geodésicas vuelven a juntarse: punto
   conjugado), K < 0 desenfoca. Es la misma convención de do Carmo
   (campos de Jacobi, cap. 5).

   De dónde sale el factor |γ'|²: la ecuación general es
   D²J/dt² + R(J, γ')γ' = 0; en dimensión 2, con J = j·n (n unitario y
   normal a γ'), R(n, γ')γ' = K |γ'|² n. Si la geodésica se recorre con
   rapidez c, j(t) = j_arco(c·t), y cada derivada aporta un factor c.

   Es el análogo matemático, en una superficie, de la ecuación de
   desviación geodésica de la relatividad general. Allí las geodésicas
   son las líneas de universo de partículas en caída libre (curvas del
   espacio-tiempo, no del espacio) y la curvatura que las separa o
   acerca se percibe como fuerza de marea.
   Se integra junto con la geodésica: estado [u, v, u', v', j, j'].
   -------------------------------------------------------------------- */
function integrateGeodesicJacobi(surf, p, start, dt, nSteps, j0, dj0) {
  const out = { status: "ok", t: [], u: [], v: [], pos: [], j: [], dj: [], K: [] };
  const rhs = (t, y) => {
    const acc = surfaceAcceleration(surf, p, y[0], y[1], y[2], y[3], null);
    if (acc === null) return null;
    const a = analyzePoint(surf, p, y[0], y[1]);
    if (a.status !== "ok") return null;
    const c2 = a.E * y[2] * y[2] + 2 * a.F * y[2] * y[3] + a.G * y[3] * y[3]; // |γ'|²
    return [y[2], y[3], acc[0], acc[1], y[5], -a.K * c2 * y[4]];
  };
  const record = (t, y) => {
    const a = analyzePoint(surf, p, y[0], y[1]);
    out.t.push(t);
    out.u.push(y[0]);
    out.v.push(y[1]);
    out.pos.push(a.X);
    out.j.push(y[4]);
    out.dj.push(y[5]);
    out.K.push(a.K);
  };
  let y = [start.u, start.v, start.du, start.dv, j0, dj0];
  let t = 0;
  record(t, y);
  for (let k = 0; k < nSteps; k++) {
    const yNew = rk4Step(rhs, t, y, dt);
    if (yNew === null) {
      out.status = "stopped";
      break;
    }
    y = yNew;
    t += dt;
    record(t, y);
  }
  return out;
}

// Primer instante t > 0 en que j cambia de signo (primer punto conjugado).
// Devuelve null si j no cambia de signo en el tramo.
// - Si el cambio ocurre entre dos muestras consecutivas, se interpola
//   linealmente dónde está el cero.
// - Si entre un valor positivo y uno negativo hay muestras exactamente
//   nulas, el cero es la primera de ellas.
// - Los ceros del principio (j(0) = 0 es el dato inicial) no cuentan, y
//   una serie idénticamente nula devuelve null (antes de la auditoría T2
//   devolvía NaN por una división 0/0).
function firstConjugate(t, j) {
  let prev = -1; // índice de la última muestra NO nula (−1: aún ninguna)
  for (let k = 1; k < j.length; k++) {
    if (j[k] === 0) continue; // los ceros exactos se resuelven al salir de ellos
    if (prev >= 0 && j[prev] * j[k] < 0) {
      if (k - prev > 1) return t[prev + 1]; // pasó por un cero exacto
      const a = j[prev];
      const b = j[k];
      return t[prev] + ((t[k] - t[prev]) * a) / (a - b);
    }
    prev = k;
  }
  return null;
}

/* --------------------------------------------------------------------
   CUERPO RÍGIDO LIBRE: ECUACIONES DE EULER          [añadido en F4, v0.5]

   En el sistema de los ejes principales del cuerpo, con momentos de
   inercia I = (I1, I2, I3) y momento angular M, la velocidad angular es
   Ω = (M1/I1, M2/I2, M3/I3) y, sin torque,

       dM/dt = M × Ω            (ecuaciones de Euler).

   Se conservan |M|² y la energía E = ½ Σ Mi²/Ii. Por eso M(t) se mueve
   sobre la intersección de la esfera |M| = cte con el elipsoide de
   energía: la POLHODIA (Landau y Lifshitz, Mecánica, §36 "Ecuaciones de
   Euler" y §37 "La peonza asimétrica"). Con I1 < I2 < I3, las rotaciones
   alrededor de los ejes 1 y 3 son estables y la del eje 2 (intermedio)
   es inestable.

   Sobre el signo: Landau escribe dM/dt + Ω × M = 0 en los ejes del
   cuerpo, que es lo mismo que dM/dt = M × Ω (el producto vectorial
   cambia de signo al permutar los factores). El autotest lo comprueba
   con la peonza simétrica (I1 = I2), cuya solución exacta es conocida:
   M3 es constante y (M1, M2) gira con velocidad angular
   ω = M3 (1/I1 − 1/I3) = Ω3 (I3 − I1)/I1  (Landau, §36). Con el signo
   contrario, (M1, M2) giraría al revés y esa prueba fallaría.
   -------------------------------------------------------------------- */
function rigidBodyRHS(I) {
  return (t, M) => v3cross(M, [M[0] / I[0], M[1] / I[1], M[2] / I[2]]);
}

function rigidBodyEnergy(I, M) {
  return 0.5 * (M[0] * M[0] / I[0] + M[1] * M[1] / I[1] + M[2] * M[2] / I[2]);
}

// Integra M(t) con RK4. Devuelve { t, M, energy, M2, status }.
function integrateRigidBody(I, M0, dt, nSteps) {
  const out = { status: "ok", t: [], M: [], energy: [], M2: [] };
  const rhs = rigidBodyRHS(I);
  const record = (t, M) => {
    out.t.push(t);
    out.M.push(M);
    out.energy.push(rigidBodyEnergy(I, M));
    out.M2.push(v3dot(M, M));
  };
  let M = [M0[0], M0[1], M0[2]];
  let t = 0;
  record(t, M);
  for (let k = 0; k < nSteps; k++) {
    const Mn = rk4Step(rhs, t, M, dt);
    if (Mn === null) {
      out.status = "stopped";
      break;
    }
    M = Mn;
    t += dt;
    record(t, M);
  }
  return out;
}

// ====================================================================
// 4. VALIDACIÓN  (sin p5)
// ====================================================================

/* Cada prueba compara un valor NUMÉRICO con una referencia EXACTA
   (fórmula cerrada) o con una ley de conservación. Que todas pasen
   verifica los puntos y trayectorias probados; no demuestra nada sobre
   el resto del dominio. */

// Error entre un valor y su referencia: relativo si la referencia no es
// (casi) cero, absoluto en caso contrario.
function errorMetric(value, ref) {
  if (Math.abs(ref) > 1e-9) return Math.abs(value - ref) / Math.abs(ref);
  return Math.abs(value - ref);
}

// Máxima desviación relativa de una serie respecto de su primer valor.
function maxRelDrift(series) {
  const ref = series[0];
  let worst = 0;
  for (let i = 1; i < series.length; i++) {
    const d = Math.abs(series[i] - ref) / Math.max(Math.abs(ref), 1e-12);
    if (d > worst) worst = d;
  }
  return worst;
}

// Ejecuta todas las pruebas. Devuelve { rows, passed, failed, allPass }.
// Cada fila: { group, name, value, ref, err, tol, pass }.
function runSelfTest() {
  const rows = [];
  const add = (group, name, value, ref, err, tol) => {
    rows.push({
      group: group,
      name: name,
      value: value,
      ref: ref,
      err: err,
      tol: tol,
      pass: Number.isFinite(err) && err <= tol,
    });
  };

  // --- 1. Álgebra vectorial ---
  {
    const a = [1.3, -0.7, 2.1];
    const b = [-0.4, 1.9, 0.6];
    const c = v3cross(a, b);
    add("Vectores", "(a×b)·a = 0", v3dot(c, a), 0, Math.abs(v3dot(c, a)), 1e-12);
    add("Vectores", "(a×b)·b = 0", v3dot(c, b), 0, Math.abs(v3dot(c, b)), 1e-12);
    // Identidad de Lagrange: |a×b|² = |a|²|b|² − (a·b)²
    const lhs = v3dot(c, c);
    const rhs = v3dot(a, a) * v3dot(b, b) - v3dot(a, b) * v3dot(a, b);
    add("Vectores", "identidad de Lagrange", lhs, rhs, errorMetric(lhs, rhs), 1e-12);
  }

  // --- 2. Curvaturas K y H frente a las fórmulas exactas ---
  // Dos puntos interiores por superficie, dados como fracciones del dominio.
  const fractions = [
    [0.31, 0.27],
    [0.72, 0.64],
  ];
  const ids = Object.keys(SURFACES); // como list(dict.keys()) en Python
  for (let s = 0; s < ids.length; s++) {
    const surf = SURFACES[ids[s]];
    const p = surf.params;
    const dom = surf.domain(p);
    for (let k = 0; k < fractions.length; k++) {
      const u = dom.u[0] + fractions[k][0] * (dom.u[1] - dom.u[0]);
      const v = dom.v[0] + fractions[k][1] * (dom.v[1] - dom.v[0]);
      const a = analyzePoint(surf, p, u, v);
      const tag = surf.name + " P" + (k + 1);
      if (a.status !== "ok") {
        add("Curvatura", tag + ": punto regular", NaN, 0, NaN, 0);
        continue;
      }
      const Kref = surf.K(u, v, p);
      const Href = surf.H(u, v, p);
      add("Curvatura", tag + ": K", a.K, Kref, errorMetric(a.K, Kref), 1e-5);
      add("Curvatura", tag + ": H", a.H, Href, errorMetric(a.H, Href), 1e-5);
    }
  }

  // --- 3. Detección de singularidades de la carta ---
  {
    const a = analyzePoint(SURFACES.sphere, SURFACES.sphere.params, 0, 1.0);
    const ok = a.status === "singular" && a.K === null && a.N === null;
    add("Regularidad", "polo de la esfera marcado singular", ok ? 1 : 0, 1, ok ? 0 : 1, 0);

    // La garganta de Flamm debe ser REGULAR con la carta por altura.
    const b = analyzePoint(SURFACES.flamm, SURFACES.flamm.params, 1.0, 0);
    const ok2 = b.status === "ok";
    add("Regularidad", "garganta de Flamm regular", ok2 ? 1 : 0, 1, ok2 ? 0 : 1, 0);
    if (ok2) {
      const Kref = SURFACES.flamm.K(1.0, 0, SURFACES.flamm.params);
      add("Regularidad", "K en la garganta = −1/(2 rs²)", b.K, Kref, errorMetric(b.K, Kref), 1e-5);
    }
  }

  // --- 4. Geodésica en la esfera: debe ser un círculo máximo ---
  {
    const surf = SURFACES.sphere;
    const p = surf.params;
    // Sale del ecuador con rapidez 1, a 45° del paralelo.
    const s = Math.SQRT1_2;
    const start = { u: Math.PI / 2, v: 0, du: -s / p.R, dv: s / p.R };
    const dt = 0.005;
    const nSteps = Math.round((2 * Math.PI * p.R) / dt); // una vuelta
    const tr = integrateTrajectory(surf, p, start, dt, nSteps, null);
    // Un círculo máximo yace en el plano por el origen normal a X0 × V0.
    const n = v3cross(tr.pos[0], tr.vel[0]);
    const nHat = v3scale(n, 1 / v3len(n));
    let dev = 0;
    for (let i = 0; i < tr.pos.length; i++) {
      const d = Math.abs(v3dot(tr.pos[i], nHat)) / p.R;
      if (d > dev) dev = d;
    }
    add("Geodésica", "esfera: desviación del círculo máximo", dev, 0, dev, 1e-6);
    const drift = maxRelDrift(tr.speed);
    add("Geodésica", "esfera: rapidez constante", drift, 0, drift, 1e-6);
    // Tras una vuelta debe regresar al punto de partida.
    const last = tr.pos[tr.pos.length - 1];
    const gap = v3len(v3sub(last, tr.pos[0])) / p.R;
    add("Geodésica", "esfera: cierre tras una vuelta", gap, 0, gap, 5e-3);
    add("Geodésica", "esfera: integración completa", tr.status === "ok" ? 1 : 0, 1, tr.status === "ok" ? 0 : 1, 0);
  }

  // --- 5. Geodésica en el toro: invariante de Clairaut ---
  // En una superficie de revolución con u = ángulo alrededor del eje, se
  // conserva  p_φ = E u' + F v'  (momento angular por unidad de masa).
  {
    const surf = SURFACES.torus;
    const p = surf.params;
    const start = { u: 0, v: 0.3, du: 0.25, dv: 0.6 };
    const tr = integrateTrajectory(surf, p, start, 0.005, 4000, null);
    const clairaut = [];
    for (let i = 0; i < tr.u.length; i++) {
      const a = analyzePoint(surf, p, tr.u[i], tr.v[i]);
      clairaut.push(a.E * tr.du[i] + a.F * tr.dv[i]);
    }
    const d1 = maxRelDrift(clairaut);
    add("Geodésica", "toro: invariante de Clairaut", d1, 0, d1, 1e-6);
    const d2 = maxRelDrift(tr.speed);
    add("Geodésica", "toro: rapidez constante", d2, 0, d2, 1e-6);
  }

  // --- 6. Partícula con gravedad en el embudo de Flamm ---
  // Con gravedad uniforme −g ẑ se conservan la energía por unidad de masa
  // ½|v|² + g z  y el momento angular respecto del eje z.
  {
    const surf = SURFACES.flamm;
    const p = surf.params;
    const g = 1.0;
    const gravity = (X, V) => [0, 0, -g];
    const start = { u: 0, v: 1.5, du: 0.45, dv: 0 };
    const tr = integrateTrajectory(surf, p, start, 0.002, 10000, gravity);
    const energy = [];
    const Lz = [];
    for (let i = 0; i < tr.pos.length; i++) {
      const X = tr.pos[i];
      const V = tr.vel[i];
      energy.push(0.5 * v3dot(V, V) + g * X[2]);
      Lz.push(X[0] * V[1] - X[1] * V[0]);
    }
    const dE = maxRelDrift(energy);
    const dL = maxRelDrift(Lz);
    add("Gravedad", "embudo: energía conservada (20 s)", dE, 0, dE, 1e-4);
    add("Gravedad", "embudo: Lz conservado (20 s)", dL, 0, dL, 1e-4);
  }

  // --- 7. Transporte paralelo y holonomía (péndulo de Foucault) ---
  // Al transportar un vector alrededor del paralelo de colatitud θ0 hacia
  // el este, vuelve girado  2π(1 − cos θ0) = área del casquete (R = 1).
  // En términos de la latitud λ: 2π(1 − sen λ), que módulo 2π es
  // −2π sen λ, la precesión diaria del péndulo de Foucault.
  {
    const surf = SURFACES.sphere;
    const p = surf.params;
    const lats = [20, 45, 70]; // latitudes en grados
    for (let k = 0; k < lats.length; k++) {
      const theta0 = Math.PI / 2 - (lats[k] * Math.PI) / 180;
      const parallelCircle = (t) => ({ u: theta0, v: t, du: 0, dv: 1 });
      const tp = parallelTransport(surf, p, parallelCircle, [1, 0], 0, 2 * Math.PI, 2000);
      const a0 = analyzePoint(surf, p, theta0, 0);
      const first = tp.vec[0];
      const last = tp.vec[tp.vec.length - 1];
      const angle = signedAngle(first, last, a0.N);
      const ref = wrapAngle(2 * Math.PI * (1 - Math.cos(theta0)));
      const err = Math.abs(wrapAngle(angle - ref));
      add("Holonomía", "Foucault, latitud " + lats[k] + "°", angle, ref, err, 1e-3);
      // El transporte paralelo conserva la longitud del vector.
      const dl = Math.abs(v3len(last) - v3len(first)) / v3len(first);
      add("Holonomía", "norma conservada, latitud " + lats[k] + "°", dl, 0, dl, 1e-6);
    }
  }

  // --- 8. Ecuación de Jacobi (añadido en la auditoría T2, v0.6) ---
  // Tres casos con solución exacta, uno por signo de K. Se usa rapidez
  // c ≠ 1 en la esfera para comprobar el factor |γ'|² de la ecuación:
  // con j(0) = 0 y j'(0) = c·δ, la solución es la de parámetro de arco
  // evaluada en s = c·t.
  {
    const delta = 1e-4;
    // (a) Esfera de radio R, rapidez c:  j = δ R sen(c t / R); el primer
    //     punto conjugado está en t = πR/c (el punto antípoda).
    const pS = { R: 1.5 };
    const c = 2;
    const startS = { u: Math.PI / 2, v: 0.3, du: 0, dv: c / pS.R }; // por el ecuador
    const jS = integrateGeodesicJacobi(SURFACES.sphere, pS, startS, 0.005, 600, 0, c * delta);
    let eS = 0;
    for (let k = 0; k < jS.j.length; k++) {
      const exact = delta * pS.R * Math.sin((c * jS.t[k]) / pS.R);
      eS = Math.max(eS, Math.abs(jS.j[k] - exact));
    }
    eS = eS / (delta * pS.R);
    add("Jacobi", "esfera, rapidez 2: j = δ R sen(c t/R)", eS, 0, eS, 1e-6);
    const tc = firstConjugate(jS.t, jS.j);
    const tcRef = (Math.PI * pS.R) / c;
    add("Jacobi", "esfera, rapidez 2: conjugado en πR/c", tc, tcRef, tc === null ? NaN : errorMetric(tc, tcRef), 1e-6);

    // (b) Curva v = 0 del helicoide y de su familia asociada: geodésica
    //     con K = −1/c² constante a lo largo de ella. Con rapidez 1,
    //     j = δ c senh(t/c), que crece sin volver a anularse. Se prueba
    //     con θ = 0° (el eje z, una recta) y θ = 45° (una hélice): la
    //     ecuación de Jacobi solo depende de la métrica, que es la misma.
    for (const thetaDeg of [0, 45]) {
      const pH = { c: SURFACES.helicoid.params.c, theta: thetaDeg };
      const startH = { u: 0, v: 0, du: 1 / pH.c, dv: 0 };
      const jH = integrateGeodesicJacobi(SURFACES.helicoid, pH, startH, 0.005, 600, 0, delta);
      let eH = 0;
      for (let k = 0; k < jH.j.length; k++) {
        const exact = delta * pH.c * Math.sinh(jH.t[k] / pH.c);
        eH = Math.max(eH, Math.abs(jH.j[k] - exact));
      }
      eH = eH / (delta * pH.c * Math.sinh(jH.t[jH.t.length - 1] / pH.c));
      add("Jacobi", "helicoide θ = " + thetaDeg + "°, v = 0: j = δ c senh(t/c)", eH, 0, eH, 1e-6);
    }

    // (c) Plano (K = 0): j = δ t (las rectas se separan linealmente).
    const startP = { u: -1, v: -1, du: 0.6, dv: 0.8 };
    const jP = integrateGeodesicJacobi(SURFACES.plane, SURFACES.plane.params, startP, 0.005, 400, 0, delta);
    let eP = 0;
    for (let k = 0; k < jP.j.length; k++) eP = Math.max(eP, Math.abs(jP.j[k] - delta * jP.t[k]));
    eP = eP / (delta * jP.t[jP.t.length - 1]);
    add("Jacobi", "plano: j = δ t", eP, 0, eP, 1e-9);

    // (d) firstConjugate en casos límite: interpolación, cero exacto y
    //     series sin cambio de signo (incluida la idénticamente nula).
    const fcA = firstConjugate([0, 1, 2, 3], [0, 1, -1, -2]); // cero en t = 1,5
    const fcB = firstConjugate([0, 1, 2, 3], [0, 1, 0, -1]); // cero exacto en t = 2
    const fcC = firstConjugate([0, 1, 2, 3], [0, 0, 0, 0]); // sin cambio: null
    const fcD = firstConjugate([0, 1, 2, 3], [0, 1, 2, 3]); // sin cambio: null
    const okFc = fcA === 1.5 && fcB === 2 && fcC === null && fcD === null;
    add("Jacobi", "firstConjugate: casos límite", okFc ? 1 : 0, 1, okFc ? 0 : 1, 0);
  }

  // --- 9. Cuerpo rígido libre (añadido en la auditoría T2, v0.6) ---
  {
    // (a) Peonza SIMÉTRICA, I = (1, 1, 2): solución exacta. M3 es constante
    //     y (M1, M2) gira con ω = M3 (1/I1 − 1/I3). Esta prueba fija el
    //     SIGNO de las ecuaciones de Euler (dM/dt = M × Ω).
    const Is = [1, 1, 2];
    const M0 = [0.6, 0, 0.8];
    const trS = integrateRigidBody(Is, M0, 0.01, 2000); // 20 unidades de tiempo
    const w = M0[2] * (1 / Is[0] - 1 / Is[2]);
    let eM = 0;
    for (let k = 0; k < trS.M.length; k++) {
      const exact = [M0[0] * Math.cos(w * trS.t[k]), M0[0] * Math.sin(w * trS.t[k]), M0[2]];
      eM = Math.max(eM, v3len(v3sub(trS.M[k], exact)));
    }
    add("Euler", "peonza simétrica: M(t) exacto (signo)", eM, 0, eM, 1e-8);

    // (b) Peonza ASIMÉTRICA: se conservan la energía y |M|².
    const trA = integrateRigidBody([1, 1.6, 2.2], [0.6, 0.5, 0.62], 0.01, 4000);
    const dE = maxRelDrift(trA.energy);
    const dM2 = maxRelDrift(trA.M2);
    add("Euler", "peonza asimétrica: energía conservada", dE, 0, dE, 1e-9);
    add("Euler", "peonza asimétrica: |M|² conservado", dM2, 0, dM2, 1e-9);
  }

  // --- 10. Isometría de la familia asociada (añadido en v0.8) ---
  // Theorema Egregium en acción: al deformar el helicoide (θ = 0°) hacia
  // el catenoide (θ = 90°), la primera forma y K en el MISMO (u, v) no
  // cambian, aunque la forma en R³ (y la segunda forma) sí. Se miden las
  // diferencias numéricas frente a la métrica y la K exactas en tres
  // puntos y cuatro valores de θ; también se comprueba H = 0.
  {
    const surf = SURFACES.helicoid;
    const pts = [[-2.1, -0.9], [0.4, 0.3], [2.6, 1.2]];
    let eMetric = 0;
    let eK = 0;
    let eH = 0;
    for (const thetaDeg of [0, 30, 60, 90]) {
      const p = { c: 1.3, theta: thetaDeg };
      for (const uv of pts) {
        const a = analyzePoint(surf, p, uv[0], uv[1]);
        const g = p.c * p.c * Math.pow(Math.cosh(uv[1]), 2); // E = G exactos
        eMetric = Math.max(eMetric, Math.abs(a.E - g) / g, Math.abs(a.G - g) / g, Math.abs(a.F) / g);
        eK = Math.max(eK, errorMetric(a.K, surf.K(uv[0], uv[1], p)));
        eH = Math.max(eH, Math.abs(a.H));
      }
    }
    add("Isometría", "familia asociada: E = G = c² cosh² v, F = 0 (θ = 0°…90°)", eMetric, 0, eMetric, 1e-6);
    add("Isometría", "familia asociada: K independiente de θ", eK, 0, eK, 1e-5);
    add("Isometría", "familia asociada: H = 0 (superficie mínima)", eH, 0, eH, 1e-5);
  }

  let passed = 0;
  for (let i = 0; i < rows.length; i++) if (rows[i].pass) passed++;
  return {
    rows: rows,
    passed: passed,
    failed: rows.length - passed,
    allPass: passed === rows.length,
  };
}

// Estudio de convergencia: error relativo de K en un punto del toro al
// variar el paso relativo h de las segundas derivadas. Debe verse que el
// error baja como h² y luego SUBE por el redondeo (~eps/h²).
function convergenceTable() {
  const surf = SURFACES.torus;
  const p = surf.params;
  const u = 1.1;
  const v = 0.8;
  const Kref = surf.K(u, v, p);
  const steps = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7];
  const rows = [];
  for (let i = 0; i < steps.length; i++) {
    const a = analyzePoint(surf, p, u, v, { h2Rel: steps[i] });
    rows.push({ h: steps[i], K: a.K, err: errorMetric(a.K, Kref) });
  }
  return { surface: surf.name, Kref: Kref, rows: rows };
}

// ---------- Formato de texto para la consola ----------

function fmtNum(x) {
  if (x === null || x === undefined) return "null";
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return "0";
  return x.toExponential(3);
}

function formatSelfTest(result) {
  const lines = [];
  lines.push("AUTOTEST DEL NÚCLEO MATEMÁTICO");
  lines.push(
    "Prueba".padEnd(52) + "valor".padEnd(13) + "referencia".padEnd(13) +
      "error".padEnd(12) + "tol".padEnd(11) + "estado"
  );
  lines.push("-".repeat(107));
  for (let i = 0; i < result.rows.length; i++) {
    const r = result.rows[i];
    lines.push(
      ("[" + r.group + "] " + r.name).padEnd(52) +
        fmtNum(r.value).padEnd(13) +
        fmtNum(r.ref).padEnd(13) +
        fmtNum(r.err).padEnd(12) +
        fmtNum(r.tol).padEnd(11) +
        (r.pass ? "OK" : "FALLA")
    );
  }
  lines.push("-".repeat(107));
  lines.push(
    "RESULTADO: " + result.passed + " de " + result.rows.length + " pruebas correctas" +
      (result.allPass ? " — TODO OK" : " — HAY FALLAS")
  );
  return lines.join("\n");
}

function formatConvergence(conv) {
  const lines = [];
  lines.push("CONVERGENCIA DE K (" + conv.surface + ", K exacta = " + fmtNum(conv.Kref) + ")");
  lines.push("h relativo".padEnd(14) + "K numérica".padEnd(16) + "error relativo");
  for (let i = 0; i < conv.rows.length; i++) {
    const r = conv.rows[i];
    lines.push(fmtNum(r.h).padEnd(14) + fmtNum(r.K).padEnd(16) + fmtNum(r.err));
  }
  return lines.join("\n");
}
// ===== END CORE =====

// ====================================================================
// 5. ESCENAS  (sin p5)
// ====================================================================
/* Una escena es un PREAJUSTE reproducible: qué superficie, con qué
   parámetros, qué capas, dónde está el punto de sondeo y cómo se lanza
   la trayectoria. Elegir una escena copia estos valores al estado.
   Además de la exploración libre hay ocho aplicaciones físicas (A1–A6).
   `tag` y `blurb` son la etiqueta y la línea de descripción de la tarjeta
   de la escena en la página; `note` es el texto guía completo.

   Sobre los textos (`note`): cada afirmación física se revisó en la
   auditoría T2 (D26). Distinguen lo que es un resultado demostrado
   (teoremas citados), un cálculo exacto (fórmulas cerradas) y lo que
   calcula el programa (aproximaciones numéricas). */
const SCENES = {
  free: {
    name: "Exploración libre",
    tag: "Libre", // etiqueta de la tarjeta
    blurb: "Siete superficies: K, H, curvaturas principales y vectores en cualquier punto.",
    surfaceId: "torus",
    params: null, // null ⇒ valores por defecto de la superficie
    res: 48, // 48 × 48: buen compromiso entre detalle y fluidez
    layers: {
      surface: true,
      wire: true,
      axes: false,
      probe: true,
      tangents: true,
      normal: true,
      tangentPlane: false,
      trajectory: true,
    },
    colorMode: "K",
    probe: { fu: 0.12, fv: 0.15 },
    launch: { kind: "geodesic", angleDeg: 60, speed: 1, g: 1, duration: 20 },
    autoLaunch: false,
    note:
      "Elige una superficie, mueve el punto de sondeo (clic sobre la figura) y " +
      "lanza geodésicas: trayectorias de una partícula libre sobre la superficie.",
  },

  // A1 · Mecánica clásica: partícula ligada a una superficie con gravedad.
  pendulum: {
    name: "A1 · Péndulo esférico",
    tag: "A1", // etiqueta de la tarjeta
    blurb: "Masa en una esfera con gravedad: la órbita precesa; E y Lz se conservan.",
    surfaceId: "sphere",
    params: { R: 1 },
    res: 48,
    layers: {
      surface: true, wire: true, axes: true, probe: true,
      tangents: false, normal: false, tangentPlane: false, trajectory: true,
    },
    colorMode: "K",
    probe: { fu: 0.72, fv: 0.0 }, // colatitud 0,72π: hemisferio inferior
    cam: { yaw: -0.6, pitch: 0.45, zoom: 1 }, // vista desde abajo: la órbita está en el fondo
    launch: { kind: "gravity", angleDeg: 90, speed: 0.9, g: 1, duration: 30 },
    autoLaunch: true,
    note:
      "Una masa que desliza sin fricción por dentro de una esfera, con gravedad −g ẑ: " +
      "el péndulo esférico (Lagrange con ligadura). Se conservan la energía y Lz; la " +
      "órbita precesa. Con g = 0 la trayectoria es una geodésica: un círculo máximo.",
  },
  funnel: {
    name: "A1 · Embudo con gravedad («sábana elástica»)",
    tag: "A1", // etiqueta de la tarjeta
    blurb: "La «sábana elástica»: órbitas que existen por una gravedad externa, no por la curvatura.",
    surfaceId: "flamm",
    params: { rs: 1 },
    res: 48,
    layers: {
      surface: true, wire: true, axes: false, probe: true,
      tangents: false, normal: false, tangentPlane: false, trajectory: true,
    },
    colorMode: "K",
    probe: { fu: 0.0, fv: 0.75 }, // z = 1,5 rₛ, hoja superior
    cam: { yaw: -0.6, pitch: -0.95, zoom: 1.25 }, // vista desde arriba, dentro del embudo
    launch: { kind: "gravity", angleDeg: 0, speed: 1.6, g: 1, duration: 30 },
    autoLaunch: true,
    note:
      "Una partícula que desliza sin fricción en un embudo, con gravedad −g ẑ, describe " +
      "órbitas que precesan: es la imagen de la «sábana elástica» de la divulgación. Es " +
      "mecánica clásica, NO relatividad: la órbita existe porque hay una gravedad externa, " +
      "no por la curvatura de la superficie. Compara con la escena A3, que tiene la misma " +
      "forma y ninguna gravedad.",
  },

  // A2 · Mecánica clásica: transporte paralelo y péndulo de Foucault.
  foucault: {
    name: "A2 · Péndulo de Foucault (holonomía)",
    tag: "A2", // etiqueta de la tarjeta
    blurb: "Transporte paralelo a lo largo de un paralelo: el giro del plano es la holonomía.",
    surfaceId: "sphere",
    params: { R: 1 },
    res: 48,
    layers: {
      surface: true, wire: true, axes: true, probe: true,
      tangents: false, normal: false, tangentPlane: false, trajectory: true,
    },
    colorMode: "K",
    probe: { fu: 0.25, fv: 0.0 }, // colatitud 45° ⇒ latitud 45°
    launch: { kind: "transport", angleDeg: 0, speed: 1, g: 1, duration: 20 },
    autoLaunch: true,
    note:
      "Mientras la Tierra gira, el plano de oscilación del péndulo se transporta en paralelo " +
      "a lo largo del paralelo de latitud λ (aproximación válida porque el péndulo oscila " +
      "muchas veces por día). Tras un día sideral queda girado −2π sen λ respecto del suelo. " +
      "El ángulo entre el vector inicial y el final es la holonomía del paralelo: " +
      "2π(1 − sen λ), el área del casquete ∬K dA (R = 1), que es −2π sen λ módulo 2π. " +
      "Haz clic en otra latitud y vuelve a lanzar (L).",
  },

  // A4 · Relatividad general (análogo 2D): desviación geodésica.
  deviationSphere: {
    name: "A4 · Desviación geodésica: enfoque (K > 0)",
    tag: "A4", // etiqueta de la tarjeta
    blurb: "Geodésicas vecinas que vuelven a juntarse: punto conjugado en la esfera.",
    surfaceId: "sphere",
    params: { R: 1 },
    res: 48,
    layers: {
      surface: true, wire: true, axes: false, probe: true,
      tangents: false, normal: false, tangentPlane: false, trajectory: true,
    },
    colorMode: "K", // K = 1/R² constante: toda la esfera del color de K > 0
    probe: { fu: 0.5, fv: 0.125 }, // ecuador
    // Vista calculada para mirar de frente el punto medio del abanico
    // (t = π/2): se ven a la vez la salida y el foco (t = π).
    cam: { yaw: 2.358, pitch: -1.047, zoom: 1 },
    launch: { kind: "fan", angleDeg: 150, speed: 1, g: 1, duration: 3.3 },
    autoLaunch: true,
    note:
      "Un abanico de geodésicas que salen del mismo punto con direcciones casi iguales. " +
      "Con K > 0 vuelven a juntarse (punto conjugado, a distancia πR en la esfera). La " +
      "separación j entre vecinas cumple la ecuación de Jacobi j'' + K j = 0: es el análogo, " +
      "en una superficie, de la desviación geodésica de la relatividad general, donde la " +
      "curvatura del espacio-tiempo se manifiesta como fuerzas de marea. Compara con el " +
      "helicoide (K < 0).",
  },
  deviationHelicoid: {
    name: "A4 · Desviación geodésica: desenfoque (K < 0)",
    tag: "A4", // etiqueta de la tarjeta
    blurb: "En el helicoide (K < 0) las geodésicas vecinas se separan cada vez más.",
    surfaceId: "helicoid",
    params: { c: 1, theta: 0 },
    res: 48,
    layers: {
      surface: true, wire: true, axes: false, probe: true,
      tangents: false, normal: false, tangentPlane: false, trajectory: true,
    },
    colorMode: "K",
    probe: { fu: 0.5, fv: 0.5 }, // origen, sobre el eje del helicoide
    cam: { yaw: -0.35, pitch: -0.3, zoom: 1.15 },
    launch: { kind: "fan", angleDeg: 20, speed: 1, g: 1, duration: 3 },
    autoLaunch: true,
    note:
      "El mismo abanico en el helicoide, donde K < 0: las geodésicas vecinas se separan " +
      "cada vez más rápido y no hay puntos conjugados. El eje del helicoide es una geodésica " +
      "(una recta, con K = −1/c² a lo largo de ella) y las que salen casi paralelas a él se " +
      "alejan como c·senh(t/c). El panel compara la separación medida con la que predice la " +
      "ecuación de Jacobi j'' + K j = 0.",
  },

  // A5 · Mecánica clásica: cuerpo rígido libre (peonza asimétrica).
  top: {
    name: "A5 · Peonza asimétrica: polhodias",
    tag: "A5", // etiqueta de la tarjeta
    blurb: "Polhodias del momento angular; el giro alrededor del eje intermedio es inestable.",
    surfaceId: "sphere",
    params: { R: 1 },
    res: 48,
    layers: {
      surface: true, wire: false, axes: true, probe: true,
      tangents: false, normal: false, tangentPlane: false, trajectory: true,
    },
    colorMode: "plain", // esfera |M| = cte del espacio de momentos: su K no es física
    probe: { fu: 0.5, fv: 0.258 }, // M inicial casi sobre el eje 2 (intermedio)
    // Vista oblicua: se ven a la vez el eje 2 (y, verde; punto de silla de
    // las polhodias) y el extremo negativo del eje 1 (centro estable).
    cam: { yaw: 2.4, pitch: -0.35, zoom: 1 },
    launch: { kind: "polhode", angleDeg: 0, speed: 1, g: 1, duration: 40 },
    autoLaunch: true,
    note:
      "El momento angular M de un cuerpo rígido libre, visto desde el cuerpo, recorre una " +
      "polhodia: la intersección de la esfera |M| = cte con el elipsoide de energía. " +
      "Ejes x, y, z = ejes principales 1, 2, 3 con I₁ < I₂ < I₃. Cerca de los ejes 1 y 3 " +
      "el movimiento es estable; cerca del eje 2 (intermedio) M da la vuelta (efecto " +
      "Dzhanibekov). En rojo, la separatriz. Haz clic sobre la esfera para elegir M inicial " +
      "y pulsa Lanzar (L).",
  },

  // A6 · Películas de jabón: superficies mínimas e isometría (v0.8).
  soap: {
    name: "A6 · Película de jabón: helicoide ↔ catenoide",
    tag: "A6", // etiqueta de la tarjeta
    blurb: "Superficie mínima (H = 0) que se dobla en catenoide sin estirarse: K no cambia.",
    surfaceId: "helicoid",
    params: { c: 1, theta: 0 },
    res: 48,
    layers: {
      surface: true, wire: true, axes: false, probe: true,
      tangents: true, normal: true, tangentPlane: false, trajectory: true,
    },
    colorMode: "K",
    probe: { fu: 0.62, fv: 0.72 },
    cam: { yaw: -0.6, pitch: -0.35, zoom: 1.15 },
    // Dirección 270° desde Xu = a lo largo de la recta generatriz (−Xv),
    // cruzando el eje: una recta contenida en la superficie es geodésica.
    // Longitud hasta el borde: c(senh 0,66 + senh 1,5) ≈ 2,84.
    launch: { kind: "geodesic", angleDeg: 270, speed: 1, g: 1, duration: 2.8 },
    autoLaunch: true,
    note:
      "Una película de jabón tiene la misma presión a ambos lados y, por la ecuación de " +
      "Laplace–Young, la diferencia de presión es proporcional a la curvatura media: H = 0, es " +
      "una superficie mínima. El helicoide (θ = 0°) y el catenoide (θ = 90°) lo son. Mueve θ " +
      "o pulsa «Animar θ»: la superficie se dobla SIN estirarse (E, F y G no cambian) y, por el " +
      "Theorema Egregium, K en el punto de sondeo tampoco, aunque la forma en el espacio y la " +
      "segunda forma sí. La trayectoria sigue una recta del helicoide: las rectas contenidas en " +
      "una superficie son geodésicas.",
  },

  // A3 · Relatividad general: geometría espacial de Schwarzschild.
  flamm: {
    name: "A3 · Paraboloide de Flamm (Schwarzschild)",
    tag: "A3", // etiqueta de la tarjeta
    blurb: "Geometría espacial de Schwarzschild: geodésicas que cruzan la garganta.",
    surfaceId: "flamm",
    params: { rs: 1 },
    res: 48,
    layers: {
      surface: true, wire: true, axes: false, probe: true,
      tangents: false, normal: true, tangentPlane: false, trajectory: true,
    },
    colorMode: "K",
    probe: { fu: 0.0, fv: 0.6 }, // z = 0,6 rₛ, hoja superior
    cam: { yaw: -0.6, pitch: -0.3, zoom: 1.15 },
    launch: { kind: "geodesic", angleDeg: 330, speed: 1, g: 1, duration: 7 },
    autoLaunch: true,
    note:
      "Inmersión del plano ecuatorial (t = cte) de la métrica de Schwarzschild. K < 0 en " +
      "todas partes y |K| es máxima en la garganta r = rₛ. La curva es una geodésica ESPACIAL " +
      "(localmente, el camino más corto en el espacio a t fijo): cruza la garganta hacia la " +
      "otra hoja y se aleja. Por la relación de Clairaut (r cos ψ = cte), toda geodésica " +
      "acaba alejándose por sus dos extremos, salvo la circunferencia de la garganta y las " +
      "que se enrollan hacia ella sin alcanzarla (caso límite r cos ψ = rₛ). NO son órbitas " +
      "de planetas ni rayos de luz, que dependen también de g_tt.",
  },
};

// ====================================================================
// 6. ESTADO DE LA APLICACIÓN  (sin p5)
// ====================================================================
/* Todo lo que la simulación "sabe" en un momento dado vive en un único
   objeto `state`. Los controles de la interfaz solo llaman a las
   funciones de esta sección; estas recalculan lo necesario y dejan los
   resultados listos para dibujar en `state.buffers`, `state.probeDraw`
   y `state.trajDraw`. draw() nunca recalcula geometría.

   Qué se recalcula y cuándo:
     rebuildMesh()        superficie, parámetros o resolución
     rebuildDrawBuffers() modo de color (y tras rebuildMesh)
     updateProbe()        punto de sondeo (y tras rebuildMesh)
     launchTrajectory()   botón "Lanzar" (cualquiera de los cinco tipos)
   Girar la cámara NO llama a ninguna: el contador meshBuilds del panel
   permite comprobarlo. */

const state = {
  sceneId: "free",
  surfaceId: "torus",
  params: {},
  res: 64,
  layers: {},
  colorMode: "K",
  probe: { fu: 0.5, fv: 0.5 },
  probeResult: null, // salida de analyzePoint en el punto de sondeo
  probeDraw: null, // puntos en pantalla de vectores y plano tangente
  launch: { kind: "geodesic", angleDeg: 0, speed: 1, g: 1, duration: 10 },
  transportArrows: null, // flechas del vector transportado (solo "transport")
  mesh: null, // salida de buildMesh (coordenadas matemáticas)
  view: { s: 1, extent: 1, fit: 1 }, // escala px/unidad, tamaño de la superficie y
  //                                     ampliación del lienzo adaptable (setViewport)
  buffers: null, // malla lista para pintar (coordenadas de pantalla)
  traj: null, // trayectoria (salida de integrateTrajectory, recortada)
  trajDraw: null, // puntos de la trayectoria en pantalla (todos), cara +N
  trajDrawInner: null, // los mismos puntos levantados hacia −N (otra cara), o null
  trail: null, // puntos de la estela: { outer, inner }, algo más separados de la superficie
  trajLine: null, // subconjunto de trajDraw para dibujar la línea
  trajInfo: null, // resumen numérico de la trayectoria
  trajIndex: 0, // posición de la animación sobre la trayectoria
  counters: { meshBuilds: 0, trajBuilds: 0 },
  buffersVersion: 0, // aumenta cada vez que cambian los buffers de dibujo
  trajVersion: 0, // aumenta cada vez que cambia la trayectoria
  extraGroups: null, // líneas adicionales (abanico, polhodias): [{ lines, rgb, weight }]
  cam: { yaw: VIEW_YAW, pitch: VIEW_TILT, zoom: 1 }, // cámara propia
  drag: null, // arrastre en curso: { startX, startY, lastX, lastY, moved }
  lastTest: null, // resumen del último autotest
  messages: [], // avisos generales para el panel
  panelDirty: true, // true ⇒ el panel debe reescribirse
};

// Paso de coordenadas MATEMÁTICAS (z hacia arriba) a coordenadas de p5
// WEBGL (x a la derecha, y hacia abajo, z hacia quien mira):
//     pantalla(x, y, z) = [ s·x, −s·z, −s·y ]
// El eje z matemático queda hacia arriba y el y matemático "hacia
// dentro" de la pantalla. Es una transformación que CONSERVA la
// orientación visual: los ejes x, y, z se ven con la regla de la mano
// derecha (x × y = z), así que los sentidos de giro (holonomía,
// orientación de la normal) se ven correctos.
function toScreen(P, s) {
  return [s * P[0], -s * P[2], -s * P[1]];
}

function currentSurface() {
  return SURFACES[state.surfaceId];
}

// Copia superficial de un objeto (como dict(obj) en Python).
function copyObject(obj) {
  return { ...obj };
}

// Convierte fracciones (fu, fv) ∈ [0, 1] en parámetros (u, v) del dominio.
function fractionToUV(surf, p, fu, fv) {
  const dom = surf.domain(p);
  return [dom.u[0] + fu * (dom.u[1] - dom.u[0]), dom.v[0] + fv * (dom.v[1] - dom.v[0])];
}

// ---------- Cambios de escena, superficie y parámetros ----------

function applyScene(sceneId) {
  const sc = SCENES[sceneId];
  state.sceneId = sceneId;
  state.surfaceId = sc.surfaceId;
  state.params = copyObject(sc.params ? sc.params : SURFACES[sc.surfaceId].params);
  state.res = sc.res;
  state.layers = copyObject(sc.layers);
  state.colorMode = sc.colorMode;
  state.probe = copyObject(sc.probe);
  state.launch = copyObject(sc.launch);
  state.messages = [];
  resetView();
  if (sc.cam) Object.assign(state.cam, sc.cam); // vista propia de la escena
  rebuildMesh();
  if (sc.autoLaunch) launchTrajectory();
}

function setSurface(surfaceId) {
  state.surfaceId = surfaceId;
  state.params = copyObject(SURFACES[surfaceId].params);
  state.messages = [];
  rebuildMesh();
}

function setParam(name, value) {
  state.params[name] = value;
  rebuildMesh();
}

function setResolution(n) {
  state.res = n;
  rebuildMesh();
}

function setColorMode(mode) {
  state.colorMode = mode;
  rebuildDrawBuffers();
  state.panelDirty = true;
}

function setLayer(name, visible) {
  state.layers[name] = visible;
  state.panelDirty = true;
}

function setProbe(fu, fv) {
  state.probe.fu = fu;
  state.probe.fv = fv;
  updateProbe();
}

// Cambia un dato del lanzamiento: kind, angleDeg, speed, g o duration.
function setLaunchField(name, value) {
  state.launch[name] = value;
  state.panelDirty = true;
}

// Atajo: ángulo y duración a la vez (lo usan las pruebas automáticas).
function setLaunch(angleDeg, duration) {
  state.launch.angleDeg = angleDeg;
  state.launch.duration = duration;
  state.panelDirty = true;
}

// ---------- Reconstrucción de la malla ----------

function rebuildMesh() {
  const surf = currentSurface();
  state.mesh = buildMesh(surf, state.params, state.res, state.res);
  state.counters.meshBuilds++;

  // Tamaño de la superficie: máxima distancia de un vértice al origen.
  let extent = 0;
  for (const P of state.mesh.pos) {
    const d = v3len(P);
    if (d > extent) extent = d;
  }
  if (!(extent > 0)) extent = 1;
  if (VIEW_EXTENT[state.surfaceId]) extent = VIEW_EXTENT[state.surfaceId](state.params);
  state.view.extent = extent;
  state.view.s = VIEW_RADIUS_PX / extent;

  rebuildDrawBuffers();
  updateProbe();
  clearTrajectory();
}

// Color de la escala en t ∈ [−1, 1]: interpolación lineal entre los dos
// colores de referencia de COLORS.kStops que rodean a t.
function scaleColor(t) {
  const st = COLORS.kStops;
  if (t <= st[0][0]) return st[0][1].slice();
  for (let i = 1; i < st.length; i++) {
    if (t <= st[i][0]) {
      const w = (t - st[i - 1][0]) / (st[i][0] - st[i - 1][0]);
      const c0 = st[i - 1][1];
      const c1 = st[i][1];
      return [c0[0] + (c1[0] - c0[0]) * w, c0[1] + (c1[1] - c0[1]) * w, c0[2] + (c1[2] - c0[2]) * w];
    }
  }
  return st[st.length - 1][1].slice();
}

// Color del mapa de curvatura: azul (K < 0) – blanco (K = 0) – naranja y
// carmesí (K > 0), con escala simétrica ±kAbs. Devuelve [r, g, b].
function curvatureColor(K, kAbs) {
  if (K === null) return COLORS.singular.slice();
  if (!(kAbs > 1e-9)) return scaleColor(0);
  return scaleColor(Math.max(-1, Math.min(1, K / kAbs)));
}

// Escala de la vista: tamaño de referencia de la superficie. En general
// es la distancia máxima de un vértice al origen; en el helicoide se usa
// una cota que no depende de θ (|X|² ≤ c²[cosh²1,5 + π² + 1,5²]) para que
// la figura no "respire" al animar la deformación hacia el catenoide.
const VIEW_EXTENT = {
  helicoid: (p) => p.c * Math.sqrt(Math.pow(Math.cosh(1.5), 2) + Math.PI * Math.PI + 2.25),
};

// Prepara todo lo que draw() necesita para pintar la malla:
//   strips: una tira de triángulos por cada par de filas i, i+1; cada
//           vértice es [x, y, z, r, g, b] ya en coordenadas de pantalla
//   wire:   polilíneas de las curvas coordenadas u = cte y v = cte,
//           desplazadas un poco a lo largo de N para que no queden
//           tapadas por la propia superficie
//   axes:   segmentos de los ejes x, y, z
function rebuildDrawBuffers() {
  const m = state.mesh;
  const s = state.view.s;
  const nv = m.nv;
  const kAbs = Math.max(Math.abs(m.kMin), Math.abs(m.kMax));
  const L = v3scale(LIGHT_DIR, 1 / v3len(LIGHT_DIR));

  // Color de cada vértice con sombreado suave: factor 0.72 + 0.28·|N·L|
  // (v0.8: más claro que antes, para que los colores se vean vivos).
  const colors = new Array(m.pos.length);
  for (let k = 0; k < m.pos.length; k++) {
    const base = state.colorMode === "K" ? curvatureColor(m.K[k], kAbs) : COLORS.plain.slice();
    const N = m.nrm[k];
    const shade = N ? 0.72 + 0.28 * Math.abs(v3dot(N, L)) : 1;
    colors[k] = [base[0] * shade, base[1] * shade, base[2] * shade];
  }

  // Tiras de triángulos.
  const strips = [];
  for (let i = 0; i < m.nu; i++) {
    const strip = [];
    for (let j = 0; j <= nv; j++) {
      for (let d = 0; d <= 1; d++) {
        const k = (i + d) * (nv + 1) + j;
        const P = toScreen(m.pos[k], s);
        const c = colors[k];
        strip.push([P[0], P[1], P[2], c[0], c[1], c[2]]);
      }
    }
    strips.push(strip);
  }

  // Curvas coordenadas: 8 + 8 curvas (una de cada `every` filas o
  // columnas), muestreadas con `along` saltos a lo largo de cada curva.
  // Se dibujan pocas porque las líneas son costosas en p5.js 2.x.
  const every = Math.max(1, Math.round(m.nu / 8));
  const along = Math.max(1, Math.round(m.nu / 32));
  const lift = 0.004 * state.view.extent; // desplazamiento a lo largo de N
  const lifted = (k) => {
    const N = m.nrm[k];
    const P = N ? v3add(m.pos[k], v3scale(N, lift)) : m.pos[k];
    return toScreen(P, s);
  };
  const wire = [];
  for (let i = 0; i <= m.nu; i += every) {
    const poly = []; // curva u = us[i] (varía v)
    for (let j = 0; j <= nv; j += along) poly.push(lifted(i * (nv + 1) + j));
    if (nv % along !== 0) poly.push(lifted(i * (nv + 1) + nv)); // cierra en el borde
    wire.push(poly);
  }
  for (let j = 0; j <= nv; j += every) {
    const poly = []; // curva v = vs[j] (varía u)
    for (let i = 0; i <= m.nu; i += along) poly.push(lifted(i * (nv + 1) + j));
    if (m.nu % along !== 0) poly.push(lifted(m.nu * (nv + 1) + j));
    wire.push(poly);
  }

  // Ejes: desde el origen hasta 1.2 veces el tamaño de la superficie.
  const a = 1.2 * state.view.extent;
  const O = toScreen([0, 0, 0], s);
  const axes = [
    { from: O, to: toScreen([a, 0, 0], s), color: COLORS.axisX },
    { from: O, to: toScreen([0, a, 0], s), color: COLORS.axisY },
    { from: O, to: toScreen([0, 0, a], s), color: COLORS.axisZ },
  ];
  axes.forEach((ax) => (ax.glyph = arrowGlyph(ax.from, ax.to))); // puntas cónicas

  // Rejilla plana de posiciones en pantalla (para elegir con el ratón).
  const grid = m.pos.map((P) => toScreen(P, s));

  state.buffers = { strips: strips, wire: wire, axes: axes, grid: grid };
  state.buffersVersion++;
}

// ---------- Flechas con punta cónica ----------
/* Una flecha se dibuja como un segmento (el "asta") y un cono en la punta.
   Los triángulos del cono se calculan AQUÍ, una sola vez, cuando cambian
   los datos (no en draw()). Todo está en coordenadas de pantalla.
     from, to   extremos de la flecha
   Devuelve { shaftEnd, tris } con tris = [[x, y, z, sombra], …] (tres
   vértices por triángulo). La sombra ∈ [0.55, 1] imita una luz fija,
   como el sombreado "horneado" de la superficie. Devuelve null si la
   flecha tiene longitud ~0. */
function arrowGlyph(from, to) {
  const d = v3sub(to, from);
  const len = v3len(d);
  if (!(len > 1e-9)) return null;
  const dir = v3scale(d, 1 / len);
  const head = Math.min(ARROW_HEAD_LEN, 0.45 * len); // punta ≤ 45 % del largo
  const rad = ARROW_HEAD_RADIUS * (head / ARROW_HEAD_LEN);
  const base = v3sub(to, v3scale(dir, head));
  // Base ortonormal {e1, e2} perpendicular a dir: se parte del eje
  // cartesiano menos alineado con dir.
  const ax = Math.abs(dir[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e1 = v3scale(v3cross(dir, ax), 1 / v3len(v3cross(dir, ax)));
  const e2 = v3cross(dir, e1);
  const light = toScreen(v3scale(LIGHT_DIR, 1 / v3len(LIGHT_DIR)), 1);
  const ring = [];
  for (let k = 0; k <= ARROW_SEGMENTS; k++) {
    const th = (2 * Math.PI * k) / ARROW_SEGMENTS;
    ring.push(v3comb(e1, Math.cos(th), e2, Math.sin(th)));
  }
  const tris = [];
  const vtx = (P, sh) => tris.push([P[0], P[1], P[2], sh]);
  for (let k = 0; k < ARROW_SEGMENTS; k++) {
    const r0 = ring[k];
    const r1 = ring[k + 1];
    // Normal aproximada de la cara lateral: radial·head + eje·rad.
    const mid = v3scale(v3add(r0, r1), 0.5);
    const n = v3comb(mid, head, dir, rad);
    const sh = 0.55 + 0.45 * Math.abs(v3dot(n, light)) / v3len(n);
    vtx(to, sh);
    vtx(v3add(base, v3scale(r0, rad)), sh);
    vtx(v3add(base, v3scale(r1, rad)), sh);
    // Tapa de la base del cono (más oscura).
    vtx(base, 0.5);
    vtx(v3add(base, v3scale(r1, rad)), 0.5);
    vtx(v3add(base, v3scale(r0, rad)), 0.5);
  }
  return { shaftEnd: base, tris: tris };
}

// ---------- Punto de sondeo ----------
// Analiza la superficie en el punto de sondeo y prepara los extremos de
// los vectores Xu, Xv, N y las esquinas del plano tangente. Los vectores
// se DIBUJAN con una longitud visual fija; sus tamaños reales están en
// el panel.
function updateProbe() {
  const surf = currentSurface();
  const uv = fractionToUV(surf, state.params, state.probe.fu, state.probe.fv);
  const a = analyzePoint(surf, state.params, uv[0], uv[1]);
  state.probeResult = a;

  const s = state.view.s;
  const pd = { point: toScreen(a.X, s), ok: a.status === "ok" }; // datos de dibujo del sondeo
  if (pd.ok) {
    const Lvis = 0.3 * state.view.extent;
    const e1 = v3scale(a.Xu, 1 / v3len(a.Xu)); // dirección de Xu
    const e2 = v3cross(a.N, e1); // perpendicular a Xu dentro del plano tangente
    const ev = v3scale(a.Xv, 1 / v3len(a.Xv)); // dirección de Xv
    pd.Xu = toScreen(v3add(a.X, v3scale(e1, Lvis)), s);
    pd.Xv = toScreen(v3add(a.X, v3scale(ev, Lvis)), s);
    pd.N = toScreen(v3add(a.X, v3scale(a.N, Lvis)), s);
    // Puntas cónicas de las tres flechas (sección 7 solo las pinta).
    pd.glyphXu = arrowGlyph(pd.point, pd.Xu);
    pd.glyphXv = arrowGlyph(pd.point, pd.Xv);
    pd.glyphN = arrowGlyph(pd.point, pd.N);
    const h = 0.8 * Lvis; // semilado del cuadrado del plano tangente
    pd.plane = [
      toScreen(v3add(a.X, v3comb(e1, h, e2, h)), s),
      toScreen(v3add(a.X, v3comb(e1, -h, e2, h)), s),
      toScreen(v3add(a.X, v3comb(e1, -h, e2, -h)), s),
      toScreen(v3add(a.X, v3comb(e1, h, e2, -h)), s),
    ];
  }
  state.probeDraw = pd;
  state.panelDirty = true;
}

// ---------- Cámara propia y selección con el ratón ----------
/* La escena se ve con una cámara FIJA en (0, 0, eyeZ) que mira al origen,
   con perspectiva de apertura CAM_FOV. Lo que gira es el modelo:
       W = Rx(pitch) · Ry(yaw) · (zoom · P)
   con P en coordenadas de pantalla de p5 (las de state.buffers); desde
   v0.7 el factor es viewScale() = zoom · fit (lienzo adaptable).
   Con eyeZ = (alto/2) / tan(CAM_FOV/2), un punto W se ve en el píxel
       px = ancho/2 + eyeZ · Wx / (eyeZ − Wz)
       py = alto/2  + eyeZ · Wy / (eyeZ − Wz)
   (a profundidad Wz = 0 la escala es 1 píxel por unidad).
   Las rotaciones son las de rotateX/rotateY de p5 (regla de la mano
   derecha en sus coordenadas). La prueba tools/test_ui.js compara esta
   fórmula con el píxel donde p5 dibuja realmente un marcador. */

function cameraEyeZ(h) {
  return h / 2 / Math.tan(CAM_FOV / 2);
}

function rotX(a, P) {
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return [P[0], c * P[1] - sn * P[2], sn * P[1] + c * P[2]];
}

function rotY(a, P) {
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return [c * P[0] + sn * P[2], P[1], -sn * P[0] + c * P[2]];
}

// Escala total del modelo: zoom del usuario × ampliación del lienzo.
// La usan applyCamera() (sección 7), la proyección y la selección con el
// ratón, así que el clic sigue siendo exacto con cualquier tamaño.
function viewScale() {
  return state.cam.zoom * state.view.fit;
}

// Se llama cada vez que cambia el tamaño del lienzo (sección 9). Con la
// cámara fija, 1 unidad a profundidad 0 ocupa 1 píxel; al agrandar el
// lienzo se amplía la escena para que ocupe la misma fracción que en el
// tamaño de referencia CANVAS_W × CANVAS_H.
function setViewport(w, h) {
  state.view.fit = Math.min(w / CANVAS_W, h / CANVAS_H);
}

// Coordenadas de "mundo" (después de girar y escalar el modelo).
function modelToWorld(P) {
  const cam = state.cam;
  return rotX(cam.pitch, rotY(cam.yaw, v3scale(P, viewScale())));
}

// Inversa de modelToWorld (las rotaciones son ortogonales: R⁻¹ = Rᵀ).
function worldToModel(W) {
  const cam = state.cam;
  return v3scale(rotY(-cam.yaw, rotX(-cam.pitch, W)), 1 / viewScale());
}

// Píxel [px, py] y profundidad (distancia a la cámara a lo largo del eje)
// de un punto P en coordenadas de pantalla de p5.
function projectToPixel(P, w, h) {
  const eyeZ = cameraEyeZ(h);
  const W = modelToWorld(P);
  const depth = eyeZ - W[2];
  return [w / 2 + (eyeZ * W[0]) / depth, h / 2 + (eyeZ * W[1]) / depth, depth];
}

// Intersección rayo–triángulo (algoritmo de Möller–Trumbore).
// Devuelve { t, b1, b2 } con el punto  O + t·D = (1−b1−b2)A + b1·B + b2·C,
// o null si no se cortan.
function rayTriangle(O, D, A, B, C) {
  const e1 = v3sub(B, A);
  const e2 = v3sub(C, A);
  const pv = v3cross(D, e2);
  const det = v3dot(e1, pv);
  if (Math.abs(det) < 1e-12) return null; // rayo paralelo al triángulo
  const inv = 1 / det;
  const tv = v3sub(O, A);
  const b1 = v3dot(tv, pv) * inv;
  if (b1 < 0 || b1 > 1) return null;
  const qv = v3cross(tv, e1);
  const b2 = v3dot(D, qv) * inv;
  if (b2 < 0 || b1 + b2 > 1) return null;
  const t = v3dot(e2, qv) * inv;
  if (t <= 0) return null;
  return { t: t, b1: b1, b2: b2 };
}

// ¿Qué punto de la MALLA está bajo el píxel (px, py)? Se lanza un rayo
// desde la cámara, se lleva a coordenadas del modelo y se corta con los
// triángulos de la malla; gana el corte más cercano a la cámara (el
// visible). Devuelve las fracciones { fu, fv } del dominio, interpoladas
// dentro del triángulo, o null si el clic cae fuera de la superficie.
// Es una aproximación: se corta la MALLA, no la superficie exacta; el
// error es del orden del tamaño de una celda.
function pickSurface(px, py, w, h) {
  if (!state.layers.surface) return null; // sin superficie visible no se elige
  const eyeZ = cameraEyeZ(h);
  const O = worldToModel([0, 0, eyeZ]);
  const D = worldToModel([(px - w / 2) / eyeZ, (py - h / 2) / eyeZ, -1]);
  const m = state.mesh;
  const G = state.buffers.grid;
  const nv = m.nv;
  let best = null;
  // Recorrido de celdas con forEach (ver nota sobre la protección de
  // bucles del editor en la sección 7).
  m.us.slice(0, m.nu).forEach((uu, i) => {
    m.vs.slice(0, nv).forEach((vv, j) => {
      const k00 = i * (nv + 1) + j;
      const k10 = (i + 1) * (nv + 1) + j;
      const k01 = k00 + 1;
      const k11 = k10 + 1;
      // Dos triángulos por celda, con sus coordenadas (fu, fv) de malla.
      const tris = [
        [k00, k10, k11, [i, j], [i + 1, j], [i + 1, j + 1]],
        [k00, k11, k01, [i, j], [i + 1, j + 1], [i, j + 1]],
      ];
      tris.forEach((tr) => {
        const hit = rayTriangle(O, D, G[tr[0]], G[tr[1]], G[tr[2]]);
        if (hit && (best === null || hit.t < best.t)) {
          const w0 = 1 - hit.b1 - hit.b2;
          const ii = w0 * tr[3][0] + hit.b1 * tr[4][0] + hit.b2 * tr[5][0];
          const jj = w0 * tr[3][1] + hit.b1 * tr[4][1] + hit.b2 * tr[5][1];
          best = { t: hit.t, fu: ii / m.nu, fv: jj / nv };
        }
      });
    });
  });
  return best;
}

// Clic en (px, py): si cae sobre la superficie, mueve allí el sondeo.
function pickAt(px, py, w, h) {
  const hit = pickSurface(px, py, w, h);
  if (hit === null) return false;
  setProbe(Math.min(Math.max(hit.fu, 0), 1), Math.min(Math.max(hit.fv, 0), 1));
  return true;
}

function rotateView(dx, dy) {
  const cam = state.cam;
  cam.yaw += dx * DRAG_SENSITIVITY;
  cam.pitch -= dy * DRAG_SENSITIVITY;
  cam.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, cam.pitch));
}

function zoomView(factor) {
  const cam = state.cam;
  cam.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, cam.zoom * factor));
}

function resetView() {
  state.cam.yaw = VIEW_YAW;
  state.cam.pitch = VIEW_TILT;
  state.cam.zoom = 1;
}

// ---------- Trayectorias y transporte paralelo ----------
/* Cinco tipos de "lanzamiento" desde el punto de sondeo (state.launch.kind):
     "geodesic"   partícula libre: sobre ella solo actúa la reacción normal
                  de la superficie ⇒ su trayectoria es una GEODÉSICA.
     "gravity"    partícula con gravedad uniforme −g ẑ además de la
                  reacción normal. Con g = 0 coincide con la geodésica.
     "transport"  transporte paralelo de un vector tangente alrededor del
                  paralelo que pasa por el sondeo (superficies de
                  revolución): holonomía y péndulo de Foucault.
     "fan"        abanico de geodésicas vecinas y ecuación de Jacobi (A4).
     "polhode"    polhodia de la peonza asimétrica sobre la esfera (A5).
   La dirección inicial es el ángulo α respecto de Xu, medido en el plano
   tangente desde Xu hacia N × Xu (sentido positivo según N).
   Todas son APROXIMACIONES numéricas (RK4 de paso fijo). */

// Superficies de revolución alrededor del eje z: qué parámetro es el
// ángulo alrededor del eje (el que recorre un "paralelo").
const ROTATION_PARAM = { sphere: "v", cylinder: "u", torus: "u", flamm: "u" };

const TRANSPORT_STEPS = 720; // pasos de RK4 para una vuelta completa

const KIND_LABELS = {
  geodesic: "geodésica (partícula libre)",
  gravity: "partícula con gravedad −g ẑ",
  transport: "transporte paralelo alrededor de un paralelo",
  fan: "abanico de geodésicas (desviación geodésica)",
  polhode: "polhodia de la peonza asimétrica (ecuaciones de Euler)",
};

// A4: abanico de 2·FAN_HALF + 1 geodésicas separadas FAN_STEP_DEG grados,
// y ángulo pequeño para comparar con la ecuación de Jacobi.
const FAN_HALF = 4;
const FAN_STEP_DEG = 5;
const JACOBI_DELTA = 1e-4; // radianes

// A5: momentos principales de inercia (I1 < I2 < I3; cumplen I1 + I2 ≥ I3,
// como todo cuerpo real) y pasos de integración.
const TOP_INERTIA = [1, 1.6, 2.2];
const TOP_DT = 0.01;
// Familia de polhodias de fondo: cada una se integra TOP_FAMILY_T unidades
// de tiempo hacia delante y otras tantas hacia atrás (con |M| = 1).
const TOP_FAMILY_T = 30;
const TOP_FAMILY_DT = 0.02;

function clearTrajectory() {
  state.traj = null;
  state.trajDraw = null;
  state.trajDrawInner = null;
  state.trail = null;
  state.trajLine = null;
  state.trajInfo = null;
  state.transportArrows = null;
  state.extraGroups = null;
  state.trajIndex = 0;
  state.trajVersion++;
  state.panelDirty = true;
}

// Vector tangente unitario V a ángulo α de Xu en el punto analizado `a`, y
// sus componentes (a, b) en la base {Xu, Xv}, que salen de resolver
//     [E F; F G] · [a; b] = [<V, Xu>; <V, Xv>].
// Devuelve null si el sistema es singular.
function tangentDirection(a, angleDeg) {
  const launchAngle = (angleDeg * Math.PI) / 180;
  const e1 = v3scale(a.Xu, 1 / v3len(a.Xu));
  const e2 = v3cross(a.N, e1);
  const V = v3comb(e1, Math.cos(launchAngle), e2, Math.sin(launchAngle));
  const comp = solve2x2(a.E, a.F, a.F, a.G, v3dot(V, a.Xu), v3dot(V, a.Xv));
  if (comp === null) return null;
  return { V: V, comp: comp };
}

// Gravedad uniforme por unidad de masa: A = (0, 0, −g).
function gravityField(g) {
  return (X, V) => [0, 0, -g];
}

// Movimiento sobre la superficie (geodésica o con gravedad) desde (u, v).
// Devuelve { status, messages, tr, info } con la trayectoria recortada al
// dominio de la carta y sus magnitudes de control. Sin p5: lo usan tanto
// el botón "Lanzar" como las pruebas de escenas.
function computeMotion(surf, p, u, v, opts) {
  const out = { status: "ok", messages: [], tr: null, info: null };
  const a = analyzePoint(surf, p, u, v);
  if (a.status !== "ok") {
    out.status = "singular";
    out.messages.push("No se puede lanzar: la carta es singular en el punto de sondeo.");
    return out;
  }
  const dir = tangentDirection(a, opts.angleDeg);
  if (dir === null) {
    out.status = "singular";
    out.messages.push("No se puede lanzar: la primera forma es singular aquí.");
    return out;
  }
  const isGravity = opts.kind === "gravity";
  const accel = isGravity ? gravityField(opts.g) : null;
  const nSteps = Math.max(1, Math.round(opts.duration / TRAJ_DT));
  const start = { u: u, v: v, du: opts.speed * dir.comp[0], dv: opts.speed * dir.comp[1] };
  const tr = integrateTrajectory(surf, p, start, TRAJ_DT, nSteps, accel);
  for (const w of tr.warnings) out.messages.push(w);

  // Recorte: si un parámetro NO periódico sale de su dominio, la
  // trayectoria abandona la región que cubre esta carta. Se corta ahí.
  const dom = surf.domain(p);
  const eps = 1e-9;
  let end = tr.u.length;
  for (let k = 0; k < tr.u.length; k++) {
    const outU = !surf.periodicU && (tr.u[k] < dom.u[0] - eps || tr.u[k] > dom.u[1] + eps);
    const outV = !surf.periodicV && (tr.v[k] < dom.v[0] - eps || tr.v[k] > dom.v[1] + eps);
    if (outU || outV) {
      end = k;
      out.messages.push(
        "La trayectoria salió del dominio de la carta en t = " +
          tr.t[Math.max(k - 1, 0)].toFixed(2) + "; se muestra hasta ahí."
      );
      break;
    }
  }
  const fields = ["t", "u", "v", "du", "dv", "pos", "vel", "speed"];
  for (const field of fields) tr[field] = tr[field].slice(0, Math.max(end, 1));

  // Magnitudes de control (deben conservarse):
  //   geodésica:  rapidez |γ'|
  //   gravedad:   energía por unidad de masa  E = ½|V|² + g z
  //               momento angular  Lz = x Vy − y Vx  (solo si la
  //               superficie es de revolución alrededor de z)
  const info = {
    kind: opts.kind,
    points: tr.pos.length,
    duration: tr.t[tr.t.length - 1],
    status: tr.status,
    speedDrift: maxRelDrift(tr.speed),
    energyDrift: null,
    LzDrift: null,
    zMin: Infinity,
    zMax: -Infinity,
  };
  if (isGravity) {
    const energy = [];
    const Lz = [];
    for (let k = 0; k < tr.pos.length; k++) {
      const X = tr.pos[k];
      const W = tr.vel[k];
      energy.push(0.5 * v3dot(W, W) + opts.g * X[2]);
      Lz.push(X[0] * W[1] - X[1] * W[0]);
    }
    info.energyDrift = maxRelDrift(energy);
    if (ROTATION_PARAM[opts.surfaceId]) info.LzDrift = maxRelDrift(Lz);
  }
  for (const X of tr.pos) {
    if (X[2] < info.zMin) info.zMin = X[2];
    if (X[2] > info.zMax) info.zMax = X[2];
  }
  out.tr = tr;
  out.info = info;
  return out;
}

// Valor esperado de la holonomía alrededor del paralelo que pasa por el
// punto analizado `a` (superficie de revolución alrededor de z), SIN
// integrar el transporte:
//   - T = tangente unitaria del paralelo (sentido del parámetro de giro)
//   - el paralelo es una circunferencia de radio ρ = √(x² + y²), cuya
//     aceleración (rapidez unitaria) es A = −(x, y, 0)/ρ²
//   - curvatura geodésica  κg = <A, N × T>
//   - un vector paralelo gira, respecto de la tangente, −∮κg ds; como T
//     vuelve a sí misma, el ángulo entre el vector inicial y el final
//     (medido alrededor de N) es  Δ = −2π ρ κg  (módulo 2π).
// En la esfera de radio 1 con colatitud θ: κg = cot θ y Δ ≡ 2π(1 − cos θ).
function holonomyExpected(a, rot) {
  const T0 = rot === "u" ? a.Xu : a.Xv;
  const T = v3scale(T0, 1 / v3len(T0));
  const rho = Math.hypot(a.X[0], a.X[1]);
  const A = [-a.X[0] / (rho * rho), -a.X[1] / (rho * rho), 0];
  const kg = v3dot(A, v3cross(a.N, T));
  return { kg: kg, rho: rho, value: wrapAngle(-2 * Math.PI * rho * kg) };
}

// Transporte paralelo alrededor del paralelo que pasa por (u, v).
// Devuelve { status, messages, tp, a, info }.
function computeHolonomy(surfaceId, p, u, v, angleDeg) {
  const surf = SURFACES[surfaceId];
  const out = { status: "ok", messages: [], tp: null, a: null, info: null };
  const rot = ROTATION_PARAM[surfaceId];
  if (!rot) {
    out.status = "unsupported";
    out.messages.push(
      "El transporte alrededor de un paralelo solo está definido en superficies " +
        "de revolución (esfera, cilindro, toro, Flamm)."
    );
    return out;
  }
  const a = analyzePoint(surf, p, u, v);
  if (a.status !== "ok") {
    out.status = "singular";
    out.messages.push("No se puede transportar: la carta es singular en el punto de sondeo.");
    return out;
  }
  const dir = tangentDirection(a, angleDeg);
  if (dir === null) {
    out.status = "singular";
    out.messages.push("No se puede transportar: la primera forma es singular aquí.");
    return out;
  }
  // El paralelo: el parámetro de giro avanza de 0 a 2π; el otro se fija.
  const parallelCurve =
    rot === "u"
      ? (t) => ({ u: u + t, v: v, du: 1, dv: 0 })
      : (t) => ({ u: u, v: v + t, du: 0, dv: 1 });
  const tp = parallelTransport(surf, p, parallelCurve, dir.comp, 0, 2 * Math.PI, TRANSPORT_STEPS);
  for (const w of tp.warnings) out.messages.push(w);
  if (tp.status !== "ok") {
    out.status = tp.status;
    return out;
  }
  const first = tp.vec[0];
  const last = tp.vec[tp.vec.length - 1];
  const measured = signedAngle(first, last, a.N);
  const expHol = holonomyExpected(a, rot);
  const norms = tp.vec.map((w) => v3len(w));
  const info = {
    kind: "transport",
    points: tp.pos.length,
    measured: measured,
    expected: expHol.value,
    kg: expHol.kg,
    rho: expHol.rho,
    err: Math.abs(wrapAngle(measured - expHol.value)),
    normDrift: maxRelDrift(norms),
    foucault: null,
  };
  // Esfera: latitud λ = π/2 − θ y la fórmula clásica 2π(1 − sen λ).
  if (surfaceId === "sphere") {
    const lat = Math.PI / 2 - u;
    info.foucault = { lat: lat, ref: wrapAngle(2 * Math.PI * (1 - Math.sin(lat))) };
  }
  out.tp = tp;
  out.a = a;
  out.info = info;
  return out;
}

// Puntos en pantalla de una lista de puntos de la superficie, levantados
// un poco a lo largo de la normal para que la superficie no los tape.
// Devuelve DOS listas: `outer` (levantada hacia +N) e `inner` (hacia −N).
// Hacen falta las dos porque la superficie se puede mirar por cualquiera
// de sus caras: en el embudo visto desde dentro, N apunta hacia el lado
// que no se ve y una línea levantada solo hacia +N quedaba oculta
// (defecto visible en la figura del embudo; corregido en la auditoría T2).
function liftedScreenPoints(surf, p, us, vs, pos) {
  const s = state.view.s;
  const lift = 0.006 * state.view.extent;
  const outer = [];
  const inner = [];
  for (let k = 0; k < pos.length; k++) {
    const b = analyzePoint(surf, p, us[k], vs[k]);
    if (b.status === "ok") {
      outer.push(toScreen(v3add(pos[k], v3scale(b.N, lift)), s));
      inner.push(toScreen(v3add(pos[k], v3scale(b.N, -lift)), s));
    } else {
      // Carta singular (por ejemplo, un polo): no hay normal; sin levantar.
      outer.push(toScreen(pos[k], s));
      inner.push(toScreen(pos[k], s));
    }
  }
  return { outer: outer, inner: inner };
}

// Subconjunto de ≤ 600 puntos para dibujar la línea (las líneas son
// costosas); la animación recorre todos.
function decimate(pts) {
  const stride = Math.max(1, Math.ceil(pts.length / 600));
  const poly = [];
  for (let k = 0; k < pts.length; k += stride) poly.push(pts[k]);
  if ((pts.length - 1) % stride !== 0) poly.push(pts[pts.length - 1]);
  return poly;
}


// ---------- A4: abanico de geodésicas y ecuación de Jacobi ----------
// Devuelve { status, messages, base, rays, info }:
//   base  geodésica central (salida de computeMotion)
//   rays  geodésicas del abanico (ángulos α ± k·FAN_STEP_DEG)
//   info  comparación de la separación medida (δ = JACOBI_DELTA) con la
//         solución de j'' + K|γ'|² j = 0, y primer punto conjugado.
function computeFan(surf, p, u, v, angleDeg, duration) {
  const out = { status: "ok", messages: [], base: null, rays: [], info: null };
  const base = computeMotion(surf, p, u, v, { kind: "geodesic", angleDeg: angleDeg, speed: 1, g: 0, duration: duration });
  for (const m of base.messages) out.messages.push(m);
  if (base.status !== "ok") {
    out.status = base.status;
    return out;
  }
  out.base = base;
  for (let k = -FAN_HALF; k <= FAN_HALF; k++) {
    if (k === 0) continue;
    const r = computeMotion(surf, p, u, v, { kind: "geodesic", angleDeg: angleDeg + k * FAN_STEP_DEG, speed: 1, g: 0, duration: duration });
    if (r.status === "ok") out.rays.push(r);
  }

  // Comparación cuantitativa con δ pequeño.
  const deltaDeg = (JACOBI_DELTA * 180) / Math.PI;
  const near = computeMotion(surf, p, u, v, { kind: "geodesic", angleDeg: angleDeg + deltaDeg, speed: 1, g: 0, duration: duration });
  const a = analyzePoint(surf, p, u, v);
  const dir = tangentDirection(a, angleDeg);
  const nSteps = Math.max(1, Math.round(duration / TRAJ_DT));
  const jac = integrateGeodesicJacobi(surf, p, { u: u, v: v, du: dir.comp[0], dv: dir.comp[1] }, TRAJ_DT, nSteps, 0, JACOBI_DELTA);
  const n = Math.min(base.tr.pos.length, near.tr ? near.tr.pos.length : 0, jac.j.length);
  let jMax = 0;
  for (let k = 0; k < n; k++) jMax = Math.max(jMax, Math.abs(jac.j[k]));
  let errMax = 0;
  const sep = [];
  for (let k = 0; k < n; k++) {
    const d = v3len(v3sub(near.tr.pos[k], base.tr.pos[k]));
    sep.push(d);
    errMax = Math.max(errMax, Math.abs(d - Math.abs(jac.j[k])));
  }
  let Kmin = Infinity;
  let Kmax = -Infinity;
  for (let k = 0; k < n; k++) {
    if (jac.K[k] === null) continue;
    Kmin = Math.min(Kmin, jac.K[k]);
    Kmax = Math.max(Kmax, jac.K[k]);
  }
  out.info = {
    kind: "fan",
    points: base.tr.pos.length,
    duration: base.tr.t[base.tr.t.length - 1],
    rays: out.rays.length + 1,
    compared: n,
    jacobiErr: jMax > 0 ? errMax / jMax : null, // error relativo al máximo de |j|
    sepEnd: n ? sep[n - 1] / JACOBI_DELTA : null, // separación final / δ
    jEnd: n ? jac.j[n - 1] / JACOBI_DELTA : null, // j final / δ (con signo)
    conjugate: firstConjugate(jac.t.slice(0, n), jac.j.slice(0, n)),
    Kmin: Kmin,
    Kmax: Kmax,
    jac: jac,
  };
  return out;
}

// ---------- A5: polhodias de la peonza asimétrica ----------
// Momento angular inicial: dirección del punto de sondeo sobre la esfera
// de radio R = |M|. Devuelve { status, messages, main, family, info }.
function polhodeSeeds() {
  // Puntos del círculo M2 = 0 (plano de los ejes 1 y 3): cubren las dos
  // familias de polhodias. Más las cuatro semillas de la separatriz:
  // cos²a/I1 + sin²a/I3 = 1/I2.
  const I = TOP_INERTIA;
  const seeds = [];
  for (let k = 0; k < 18; k++) {
    const ang = (k * Math.PI) / 9 + 0.09;
    seeds.push({ dir: [Math.cos(ang), 0, Math.sin(ang)], separatrix: false });
  }
  const c2 = (1 / I[1] - 1 / I[2]) / (1 / I[0] - 1 / I[2]);
  const as = Math.acos(Math.sqrt(c2));
  for (const ang of [as, -as, Math.PI - as, Math.PI + as]) {
    seeds.push({ dir: [Math.cos(ang), 0, Math.sin(ang)], separatrix: true });
  }
  return seeds;
}

function computePolhode(surfaceId, p, a, duration) {
  const out = { status: "ok", messages: [], main: null, family: [], info: null };
  if (surfaceId !== "sphere") {
    out.status = "unsupported";
    out.messages.push("La polhodia se dibuja sobre la esfera |M| = R (escena A5).");
    return out;
  }
  const R = p.R;
  const I = TOP_INERTIA;
  const dirM = v3scale(a.X, 1 / v3len(a.X));
  const M0 = v3scale(dirM, R);
  const nMain = Math.max(1, Math.round(duration / TOP_DT));
  const main = integrateRigidBody(I, M0, TOP_DT, nMain);
  // Familia de fondo. Cada curva se integra desde su semilla hacia delante
  // y hacia atrás en el tiempo (paso negativo) y se unen las dos mitades:
  //   - una polhodia cerrada queda completa si su período es ≤ 2·T;
  //   - una rama de la separatriz tarda un tiempo infinito en llegar al
  //     eje 2; partiendo de su punto medio (M2 = 0) solo hacia delante se
  //     dibujaba media rama. Con las dos mitades une −e₂ con +e₂.
  // Las ecuaciones de Euler son invariantes bajo M → R·M, t → t/R; por eso
  // el paso se divide por R: las curvas son las mismas para cualquier |M|.
  const nFam = Math.round(TOP_FAMILY_T / TOP_FAMILY_DT);
  for (const seed of polhodeSeeds()) {
    const seedM = v3scale(seed.dir, R);
    const fwd = integrateRigidBody(I, seedM, TOP_FAMILY_DT / R, nFam);
    const bwd = integrateRigidBody(I, seedM, -TOP_FAMILY_DT / R, nFam);
    // bwd.M[0] es la semilla (ya está en fwd): se quita, se invierte el
    // orden y se pega delante, para tener una sola curva continua.
    const Ms = bwd.M.slice(1).reverse().concat(fwd.M);
    out.family.push({ M: Ms, separatrix: seed.separatrix });
  }
  // Clasificación por la energía: 2E frente a M²/I2 (separatriz).
  const E0 = main.energy[0];
  const sepE = (R * R) / (2 * I[1]);
  const rel = (E0 - sepE) / sepE;
  let regime = "sobre la separatriz (eje intermedio 2)";
  if (rel > 1e-4) regime = "polhodia alrededor del eje 1 (I₁ mínimo)";
  else if (rel < -1e-4) regime = "polhodia alrededor del eje 3 (I₃ máximo)";
  // Si arrancó cerca del eje 2, el giro es inestable: M se aleja y vuelve
  // por el lado opuesto (efecto Dzhanibekov o "de la raqueta de tenis").
  const angleTo2 = Math.acos(Math.min(1, Math.abs(dirM[1])));
  if (angleTo2 < 0.2) regime += "; arrancó a " + (angleTo2 * 180 / Math.PI).toFixed(1) +
    "° del eje intermedio 2: giro inestable, M da la vuelta (efecto Dzhanibekov)";
  let flips = 0;
  for (let k = 1; k < main.M.length; k++) if (main.M[k - 1][1] * main.M[k][1] < 0) flips++;
  out.main = main;
  out.info = {
    kind: "polhode",
    points: main.M.length,
    duration: main.t[main.t.length - 1],
    M0: M0,
    energyDrift: maxRelDrift(main.energy),
    M2Drift: maxRelDrift(main.M2),
    energy: E0,
    sepEnergy: sepE,
    regime: regime,
    flipsM2: flips,
  };
  return out;
}

// Puntos de pantalla de una lista de vectores M sobre la esfera, apenas
// por fuera de ella (para que no queden tapados).
function sphereScreenPoints(Ms) {
  const s = state.view.s;
  return Ms.map((M) => toScreen(v3scale(M, 1.006), s));
}

// Botón "Lanzar": según el tipo elegido.
function launchTrajectory() {
  state.messages = [];
  clearTrajectory();
  const surf = currentSurface();
  const p = state.params;
  const a = state.probeResult;
  const L = state.launch;

  if (L.kind === "transport") {
    const h = computeHolonomy(state.surfaceId, p, a.u, a.v, L.angleDeg);
    for (const m of h.messages) state.messages.push(m);
    if (h.status !== "ok") return;
    const tp = h.tp;
    const us = tp.t.map((t) => (ROTATION_PARAM[state.surfaceId] === "u" ? a.u + t : a.u));
    const vs = tp.t.map((t) => (ROTATION_PARAM[state.surfaceId] === "v" ? a.v + t : a.v));
    const lifted = liftedScreenPoints(surf, p, us, vs, tp.pos);
    const pts = lifted.outer;
    // Extremos de las flechas del vector transportado (longitud visual fija).
    const s = state.view.s;
    const Lvis = 0.3 * state.view.extent;
    const ends = tp.vec.map((w, k) => toScreen(v3add(tp.pos[k], v3scale(w, Lvis / v3len(w))), s));
    const every = Math.max(1, Math.round(tp.vec.length / 24));
    const samples = [];
    for (let k = 0; k < tp.vec.length; k += every) samples.push(k);
    state.traj = tp;
    state.trajDraw = pts;
    state.trajLine = decimate(pts);
    // Punta cónica de la flecha transportada en CADA punto (la flecha
    // gruesa avanza con la animación; draw() solo elige cuál pintar).
    const glyphs = ends.map((E, k) => arrowGlyph(pts[k], E));
    state.transportArrows = { ends: ends, samples: samples, glyphs: glyphs };
    state.trajDrawInner = lifted.inner;
    // El mismo paralelo por la otra cara de la superficie.
    state.extraGroups = [{ lines: [decimate(lifted.inner)], rgb: COLORS.trajectoryPath, weight: 2 }];
    state.trajInfo = h.info;
  } else if (L.kind === "polhode") {
    if (!a || a.status !== "ok") {
      state.messages.push("Elige un punto regular de la esfera (no un polo de la carta).");
      return;
    }
    const ph = computePolhode(state.surfaceId, p, a, L.duration);
    for (const m of ph.messages) state.messages.push(m);
    if (ph.status !== "ok") return;
    const pts = sphereScreenPoints(ph.main.M);
    const fam = [];
    const sep = [];
    for (const f of ph.family) (f.separatrix ? sep : fam).push(decimate(sphereScreenPoints(f.M)));
    state.traj = ph.main;
    state.trajDraw = pts;
    state.trajLine = decimate(pts);
    state.extraGroups = [
      { lines: fam, rgb: COLORS.polhode, weight: 1 },
      { lines: sep, rgb: COLORS.separatrix, weight: 2 },
    ];
    state.trajInfo = ph.info;
  } else if (L.kind === "fan") {
    if (!a || a.status !== "ok") {
      state.messages.push("No se puede lanzar: la carta es singular en el punto de sondeo.");
      return;
    }
    const fanRes = computeFan(surf, p, a.u, a.v, L.angleDeg, L.duration);
    for (const m of fanRes.messages) state.messages.push(m);
    if (fanRes.status !== "ok") return;
    const tr = fanRes.base.tr;
    const lifted = liftedScreenPoints(surf, p, tr.u, tr.v, tr.pos);
    const pts = lifted.outer;
    // Rayos del abanico: se decima ANTES de levantar (más rápido). Cada
    // rayo se dibuja por las dos caras de la superficie.
    const rays = [];
    fanRes.rays.forEach((r) => {
      const st = Math.max(1, Math.ceil(r.tr.pos.length / 300));
      const idx = [];
      for (let k = 0; k < r.tr.pos.length; k += st) idx.push(k);
      const both = liftedScreenPoints(surf, p, idx.map((k) => r.tr.u[k]), idx.map((k) => r.tr.v[k]), idx.map((k) => r.tr.pos[k]));
      rays.push(both.outer);
      rays.push(both.inner);
    });
    state.traj = tr;
    state.trajDraw = pts;
    state.trajLine = decimate(pts);
    state.extraGroups = [
      { lines: rays, rgb: COLORS.fan, weight: 2 },
      { lines: [decimate(lifted.inner)], rgb: COLORS.trajectoryPath, weight: 2 },
    ];
    state.trajDrawInner = lifted.inner;
    state.trajInfo = fanRes.info;
  } else {
    if (!a || a.status !== "ok") {
      state.messages.push("No se puede lanzar: la carta es singular en el punto de sondeo.");
      return;
    }
    const opts = {
      kind: L.kind,
      surfaceId: state.surfaceId,
      angleDeg: L.angleDeg,
      speed: L.speed,
      g: L.g,
      duration: L.duration,
    };
    const res = computeMotion(surf, p, a.u, a.v, opts);
    for (const m of res.messages) state.messages.push(m);
    if (res.status !== "ok") return;
    const tr = res.tr;
    const lifted = liftedScreenPoints(surf, p, tr.u, tr.v, tr.pos);
    const pts = lifted.outer;
    state.traj = tr;
    state.trajDraw = pts;
    state.trajLine = decimate(pts);
    // La misma curva por la otra cara (visible al mirar la superficie
    // "por dentro", como en el embudo).
    state.extraGroups = [{ lines: [decimate(lifted.inner)], rgb: COLORS.trajectoryPath, weight: 2 }];
    state.trajDrawInner = lifted.inner;
    state.trajInfo = res.info;
  }
  state.trail = trailPoints(state.trajDraw, state.trajDrawInner);
  // Copia de los datos con los que se lanzó: el panel describe ESTA
  // trayectoria aunque después se muevan los deslizadores.
  state.trajInfo.launch = copyObject(L);
  state.trajIndex = 0;
  state.counters.trajBuilds++;
  state.trajVersion++;
  state.panelDirty = true;
}

// Puntos de la ESTELA (v0.7). La estela se pinta encima del recorrido
// completo; si ocupara exactamente los mismos puntos, las dos líneas
// tendrían la misma profundidad y se verían "a trozos" (conflicto de
// profundidad). Por eso se separa un poco más de la superficie:
//   - con dos caras: P + 0,6·(P − Q), donde P y Q son el mismo punto
//     levantado hacia +N y hacia −N (la estela queda al 1,6 × de altura);
//   - sin otra cara (polhodia sobre la esfera, centrada en el origen):
//     P · 1,006 (un 0,6 % más lejos del centro).
function trailPoints(outer, inner) {
  if (!outer) return null;
  if (!inner) return { outer: outer.map((P) => v3scale(P, 1.006)), inner: null };
  return {
    outer: outer.map((P, k) => v3comb(P, 1.6, inner[k], -0.6)),
    inner: inner.map((Q, k) => v3comb(Q, 1.6, outer[k], -0.6)),
  };
}

// Avanza la animación de la trayectoria (solo cambia un índice; no
// calcula geometría).
function advanceAnimation() {
  if (!state.trajDraw) return;
  state.trajIndex += TRAJ_POINTS_PER_FRAME;
  if (state.trajIndex >= state.trajDraw.length) state.trajIndex = 0;
}

// ---------- Física del paraboloide de Flamm ----------
/* Sección espacial (t = cte, plano ecuatorial) de la métrica de
   Schwarzschild:  dl² = dr² / (1 − rₛ/r) + r² dφ².
   Su inmersión en R³ es la superficie de revolución con
   r(z) = rₛ + z²/(4rₛ). Aquí se comparan:
   - K numérica con la exacta  K = −rₛ/(2r³)  (K < 0: "silla" en todas
     partes; es la curvatura de un plano ecuatorial, no la de las órbitas)
   - la distancia PROPIA radial desde la garganta,
       s(r) = ∫ dr/√(1 − rₛ/r) = √(r(r − rₛ)) + rₛ ln[(√r + √(r − rₛ))/√rₛ],
     con la longitud de arco del meridiano de la inmersión
       s(z) = rₛ [w√(1 + w²) + asinh w],  w = |z|/(2rₛ),
     y con una integración numérica (Simpson) de √(1 + (dr/dz)²).
   s > Δr = r − rₛ: el espacio está "estirado" en la dirección radial. */
function flammPhysics(a, p) {
  const rs = p.rs;
  const r = Math.hypot(a.X[0], a.X[1]);
  const z = Math.abs(a.X[2]);
  const Kexact = -rs / (2 * r * r * r);
  const w = z / (2 * rs);
  const sEmbedding = rs * (w * Math.sqrt(1 + w * w) + Math.asinh(w));
  const dr = Math.max(r - rs, 0);
  const sSchwarzschild = Math.sqrt(r * dr) + rs * Math.log((Math.sqrt(r) + Math.sqrt(dr)) / Math.sqrt(rs));
  // Simpson con 200 subintervalos (número par).
  const n = 200;
  const hz = z / n;
  const f = (zz) => Math.sqrt(1 + Math.pow(zz / (2 * rs), 2));
  let acc = f(0) + f(z);
  for (let k = 1; k < n; k++) acc += (k % 2 === 1 ? 4 : 2) * f(k * hz);
  const sSimpson = (hz / 3) * acc;
  return {
    r: r,
    Kexact: Kexact,
    Knum: a.K,
    Kerr: a.K === null ? null : Math.abs(a.K - Kexact) / Math.abs(Kexact),
    deltaR: dr,
    sEmbedding: sEmbedding,
    sSchwarzschild: sSchwarzschild,
    sSimpson: sSimpson,
    grr: dr > 1e-12 ? 1 / (1 - rs / r) : Infinity,
  };
}

// ---------- Pruebas de las escenas (complementan el autotest del núcleo) ----------
// Mismo formato de filas que runSelfTest. Sin p5 y sin tocar `state`.
function runSceneChecks() {
  const rows = [];
  const add = (group, name, value, ref, err, tol) => {
    rows.push({ group, name, value, ref, err, tol, pass: Number.isFinite(err) && err <= tol });
  };
  const sceneStart = (id) => {
    const sc = SCENES[id];
    const surf = SURFACES[sc.surfaceId];
    const p = copyObject(sc.params ? sc.params : surf.params);
    const uv = fractionToUV(surf, p, sc.probe.fu, sc.probe.fv);
    return { sc, surf, p, u: uv[0], v: uv[1] };
  };

  // A1: partícula con gravedad (péndulo esférico y embudo).
  const shortName = { pendulum: "péndulo esférico", funnel: "embudo" };
  for (const id of ["pendulum", "funnel"]) {
    const S = sceneStart(id);
    const tag = shortName[id];
    const opts = { ...S.sc.launch, surfaceId: S.sc.surfaceId, duration: Math.max(20, S.sc.launch.duration) };
    const res = computeMotion(S.surf, S.p, S.u, S.v, opts);
    const ok = res.status === "ok" && res.tr.t[res.tr.t.length - 1] >= 20 - 1e-9;
    add("A1", tag + ": ≥ 20 s dentro del dominio", ok ? 1 : 0, 1, ok ? 0 : 1, 0);
    if (res.info) {
      add("A1", tag + ": energía conservada", res.info.energyDrift, 0, res.info.energyDrift, 1e-4);
      add("A1", tag + ": Lz conservado", res.info.LzDrift, 0, res.info.LzDrift, 1e-4);
    }
  }
  {
    // Con g = 0 la partícula con "gravedad" sigue exactamente la geodésica.
    const S = sceneStart("pendulum");
    const base = { ...S.sc.launch, surfaceId: S.sc.surfaceId, duration: 10 };
    const g0 = computeMotion(S.surf, S.p, S.u, S.v, { ...base, kind: "gravity", g: 0 });
    const geo = computeMotion(S.surf, S.p, S.u, S.v, { ...base, kind: "geodesic" });
    let d = 0;
    const n = Math.min(g0.tr.pos.length, geo.tr.pos.length);
    for (let k = 0; k < n; k++) d = Math.max(d, v3len(v3sub(g0.tr.pos[k], geo.tr.pos[k])));
    add("A1", "g = 0 coincide con la geodésica", d, 0, d, 1e-12);
  }

  // A2: holonomía (Foucault) en la esfera y en otras superficies de revolución.
  for (const latDeg of [20, 45, 70]) {
    const theta = Math.PI / 2 - (latDeg * Math.PI) / 180;
    const h = computeHolonomy("sphere", SURFACES.sphere.params, theta, 0, 0);
    add("A2", "Foucault λ = " + latDeg + "°: medido vs −∮κg", h.info.measured, h.info.expected, h.info.err, 1e-3);
    const e2 = Math.abs(wrapAngle(h.info.measured - h.info.foucault.ref));
    add("A2", "Foucault λ = " + latDeg + "°: vs 2π(1 − sen λ)", h.info.measured, h.info.foucault.ref, e2, 1e-3);
  }
  const others = [
    ["torus", 0, 0.6],
    ["torus", 0, 2.4],
    ["flamm", 0, 1.2],
    ["cylinder", 0, 0.5],
  ];
  for (const o of others) {
    const h = computeHolonomy(o[0], SURFACES[o[0]].params, o[1], o[2], 30);
    add("A2", SURFACES[o[0]].name + " v = " + o[2] + ": vs −∮κg", h.info.measured, h.info.expected, h.info.err, 1e-3);
  }

  // A3: Flamm.
  for (const z of [0, 0.8, 2.0]) {
    const p = SURFACES.flamm.params;
    const a = analyzePoint(SURFACES.flamm, p, 0.4, z);
    const f = flammPhysics(a, p);
    add("A3", "Flamm z = " + z + ": K vs −rₛ/(2r³)", f.Knum, f.Kexact, f.Kerr, 1e-5);
    const e1 = Math.abs(f.sEmbedding - f.sSchwarzschild) / Math.max(f.sSchwarzschild, 1e-12);
    const e2 = Math.abs(f.sSimpson - f.sSchwarzschild) / Math.max(f.sSchwarzschild, 1e-12);
    add("A3", "Flamm z = " + z + ": s inmersión vs Schw.", f.sEmbedding, f.sSchwarzschild, z === 0 ? f.sEmbedding : e1, 1e-10);
    add("A3", "Flamm z = " + z + ": s Simpson vs Schw.", f.sSimpson, f.sSchwarzschild, z === 0 ? f.sSimpson : e2, 1e-8);
  }

  // A4: desviación geodésica.
  {
    const S = SURFACES.sphere;
    const p = { R: 1 };
    const fanRes = computeFan(S, p, Math.PI / 2, 0.8, 30, 2 * Math.PI);
    const fi = fanRes.info;
    add("A4", "esfera: separación medida vs Jacobi", fi.jacobiErr, 0, fi.jacobiErr, 1e-3);
    const ce = fi.conjugate === null ? Infinity : Math.abs(fi.conjugate - Math.PI) / Math.PI;
    add("A4", "esfera: punto conjugado en t = πR", fi.conjugate, Math.PI, ce, 1e-3);
    // En la esfera j(t) = δ R sen(t/R) exactamente.
    let ej = 0;
    fi.jac.j.forEach((jv, k) => {
      ej = Math.max(ej, Math.abs(jv - JACOBI_DELTA * Math.sin(fi.jac.t[k])));
    });
    add("A4", "esfera: j(t) vs δ R sen(t/R)", ej / JACOBI_DELTA, 0, ej / JACOBI_DELTA, 1e-6);
    const Hs = SURFACES.helicoid;
    const fc = computeFan(Hs, Hs.params, 0, 0, 20, 3).info;
    add("A4", "helicoide: separación medida vs Jacobi", fc.jacobiErr, 0, fc.jacobiErr, 1e-3);
    const noConj = fc.conjugate === null;
    add("A4", "helicoide: sin punto conjugado (K < 0)", noConj ? 1 : 0, 1, noConj ? 0 : 1, 0);
  }

  // A6: película de jabón (helicoide y su familia asociada).
  {
    const Hs = SURFACES.helicoid;
    // (a) Geodésica a lo largo de la recta generatriz (dirección Xv,
    //     90° desde Xu): debe ser una recta. Se mide la distancia máxima
    //     de los puntos a la recta inicial X0 + t·V0.
    const p0 = { c: 1, theta: 0 };
    const res = computeMotion(Hs, p0, 0.7, 0, { kind: "geodesic", surfaceId: "helicoid", angleDeg: 90, speed: 1, g: 0, duration: 1.4 });
    const X0 = res.tr.pos[0];
    const V0 = v3scale(res.tr.vel[0], 1 / v3len(res.tr.vel[0]));
    let dLine = 0;
    res.tr.pos.forEach((P) => {
      const d = v3sub(P, X0);
      dLine = Math.max(dLine, v3len(v3sub(d, v3scale(V0, v3dot(d, V0)))));
    });
    add("A6", "helicoide: geodésica por la recta generatriz es recta", dLine, 0, dLine, 1e-6);
    // (b) Lo que muestra el panel al mover θ: K y E en el sondeo son los
    //     mismos con θ = 0° y θ = 90°, aunque el punto X se mueve.
    const a0 = analyzePoint(Hs, { c: 1, theta: 0 }, 1.1, 0.6);
    const a9 = analyzePoint(Hs, { c: 1, theta: 90 }, 1.1, 0.6);
    add("A6", "θ = 0° → 90°: K del sondeo no cambia", a9.K, a0.K, errorMetric(a9.K, a0.K), 1e-6);
    add("A6", "θ = 0° → 90°: E del sondeo no cambia", a9.E, a0.E, errorMetric(a9.E, a0.E), 1e-6);
    const moved = v3len(v3sub(a9.X, a0.X));
    add("A6", "θ = 0° → 90°: el punto X sí se mueve (> 0,5)", moved, 1, moved > 0.5 ? 0 : 1, 0);
  }

  // A5: peonza asimétrica.
  {
    const I = TOP_INERTIA;
    const tilt = (axis, eps) => {
      const v = [0, 0, 0];
      v[axis] = Math.cos(eps);
      v[(axis + 1) % 3] = Math.sin(eps);
      return v;
    };
    const run = (M0, T) => integrateRigidBody(I, M0, TOP_DT, Math.round(T / TOP_DT));
    const gen = run([0.6, 0.5, 0.62], 40);
    add("A5", "energía conservada (40 u.)", maxRelDrift(gen.energy), 0, maxRelDrift(gen.energy), 1e-6);
    add("A5", "|M|² conservado (40 u.)", maxRelDrift(gen.M2), 0, maxRelDrift(gen.M2), 1e-6);
    // Estabilidad: ángulo máximo con el eje inicial.
    const maxAngle = (tr, axis) => {
      let w = 0;
      for (const M of tr.M) w = Math.max(w, Math.acos(Math.min(1, Math.abs(M[axis]) / v3len(M))));
      return w;
    };
    const e1 = maxAngle(run(tilt(0, 0.02), 40), 0);
    add("A5", "eje 1 estable (ángulo máx. < 0,1 rad)", e1, 0, e1 < 0.1 ? 0 : e1, 0);
    const e3 = maxAngle(run(tilt(2, 0.02), 40), 2);
    add("A5", "eje 3 estable (ángulo máx. < 0,1 rad)", e3, 0, e3 < 0.1 ? 0 : e3, 0);
    const tr2 = run(tilt(1, 0.02), 40);
    let flip = false;
    for (const M of tr2.M) if (M[1] < 0) flip = true;
    add("A5", "eje 2 inestable (M2 cambia de signo)", flip ? 1 : 0, 1, flip ? 0 : 1, 0);
    // Pequeñas oscilaciones alrededor del eje 1: ω = Ω1 √((I2 − I1)(I3 − I1)/(I2 I3)).
    const trS = run(tilt(0, 1e-3), 60);
    const zeros = [];
    for (let k = 1; k < trS.M.length; k++) {
      const a0 = trS.M[k - 1][1];
      const b0 = trS.M[k][1];
      if (a0 * b0 < 0) zeros.push(trS.t[k - 1] + (TOP_DT * a0) / (a0 - b0));
    }
    const periodNum = zeros.length >= 3 ? (zeros[zeros.length - 1] - zeros[0]) / ((zeros.length - 1) / 2) : NaN;
    const omega = (1 / I[0]) * Math.sqrt(((I[1] - I[0]) * (I[2] - I[0])) / (I[1] * I[2]));
    const periodTh = (2 * Math.PI) / omega;
    add("A5", "período de pequeñas oscilaciones (eje 1)", periodNum, periodTh, Math.abs(periodNum - periodTh) / periodTh, 1e-3);

    // Familia dibujada (auditoría T2): las cuatro ramas de la separatriz
    // deben unir −e₂ con +e₂ y las demás polhodias deben estar completas.
    // Se prueba con |M| = 1 y con |M| = 0,5 (el tiempo se reescala con R).
    for (const R of [1, 0.5]) {
      const pR = { R: R };
      const aR = analyzePoint(SURFACES.sphere, pR, 1.0, 0.7);
      const fam = computePolhode("sphere", pR, aR, 1).family;
      let gap = 0; // cuánto le falta a la separatriz para llegar a ±e₂
      let minCross = Infinity; // mínimo de cruces de M2 = 0 por polhodia
      for (const f of fam) {
        let lo = Infinity;
        let hi = -Infinity;
        let crossings = 0;
        let lastSign = 0;
        for (const M of f.M) {
          lo = Math.min(lo, M[1] / R);
          hi = Math.max(hi, M[1] / R);
          const sg = Math.sign(M[1]);
          if (sg !== 0) {
            if (lastSign !== 0 && sg !== lastSign) crossings++;
            lastSign = sg;
          }
        }
        if (f.separatrix) gap = Math.max(gap, 1 - hi, 1 + lo);
        else minCross = Math.min(minCross, crossings);
      }
      add("A5", "|M| = " + R + ": separatriz une −e2 con +e2", gap, 0, gap, 1e-3);
      // Los cruces de M2 = 0 ocurren cada medio período; 3 o más cruces
      // significan que el tramo dibujado cubre al menos un período entero.
      add("A5", "|M| = " + R + ": polhodias cerradas (≥ 3 cruces)", minCross, 3, minCross >= 3 ? 0 : 1, 0);
    }
  }

  let passed = 0;
  for (const r of rows) if (r.pass) passed++;
  return { rows: rows, passed: passed, failed: rows.length - passed, allPass: passed === rows.length };
}

// ---------- Autotest ----------

function runAutotest() {
  const result = runSelfTest();
  console.log(formatSelfTest(result));
  console.log(formatConvergence(convergenceTable()));
  const scenes = runSceneChecks();
  console.log(formatSelfTest(scenes).replace("AUTOTEST DEL NÚCLEO MATEMÁTICO", "PRUEBAS DE LAS ESCENAS FÍSICAS"));
  state.lastTest = {
    passed: result.passed,
    total: result.rows.length,
    scenePassed: scenes.passed,
    sceneTotal: scenes.rows.length,
    allPass: result.allPass && scenes.allPass,
  };
  state.panelDirty = true;
  return result;
}

// ---------- Texto del panel numérico ----------

// Número con 6 cifras significativas, o "—" si no está definido.
function fmt6(x) {
  if (x === null || x === undefined || !Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const ax = Math.abs(x);
  if (ax < 1e-4 || ax >= 1e5) return x.toExponential(5);
  return x.toPrecision(6);
}

function fmtVec(P) {
  return "(" + fmt6(P[0]) + ", " + fmt6(P[1]) + ", " + fmt6(P[2]) + ")";
}

/* El panel se organiza en cuatro bloques (v0.7):
     point       escena, superficie, punto de sondeo y primera forma
     curvature   segunda forma, K, H, curvaturas principales y malla
     physics     trayectoria lanzada, Schwarzschild y avisos
     validation  contadores y resultado del autotest
   Cada bloque es una lista de líneas de texto; la sección 8 las pone en
   su tarjeta. formatPanel() las une en un solo texto (para la consola y
   las pruebas automáticas). */
function formatPanelBlocks() {
  const surf = currentSurface();
  const a = state.probeResult;
  const m = state.mesh;
  const B = { point: [], curvature: [], physics: [], validation: [] };
  let L = B.point;
  L.push("Escena      " + SCENES[state.sceneId].name);
  L.push("Superficie  " + surf.name);
  L.push("            (" + surf.normalNote + ")");
  L.push("");
  L.push("u: " + surf.uName + " = " + fmt6(a.u));
  L.push("v: " + surf.vName + " = " + fmt6(a.v));
  L.push("X = " + fmtVec(a.X));
  L.push("estado: " + (a.status === "ok" ? "regular" : a.status));
  for (const w of a.warnings) L.push("AVISO: " + w);
  L.push("|Xu| = " + fmt6(v3len(a.Xu)) + "   |Xv| = " + fmt6(v3len(a.Xv)));
  L.push("|Xu × Xv| = " + fmt6(a.areaElement));
  L.push("Primera forma");
  L.push("  E = " + fmt6(a.E) + "   F = " + fmt6(a.F) + "   G = " + fmt6(a.G));
  L.push("(el clic corta la MALLA, no la superficie exacta: precisión ≈ una celda)");

  L = B.curvature;
  L.push("Segunda forma");
  L.push("  e = " + fmt6(a.e) + "   f = " + fmt6(a.f) + "   g = " + fmt6(a.g));
  L.push("K = " + fmt6(a.K) + "   H = " + fmt6(a.H));
  L.push("k1 = " + fmt6(a.k1) + "   k2 = " + fmt6(a.k2));
  L.push("");
  L.push("Malla " + m.nu + " × " + m.nv + " (muestreo; no es la superficie)");
  L.push("  K mín = " + fmt6(m.kMin) + "   K máx = " + fmt6(m.kMax));
  L.push("  vértices singulares: " + m.singularCount);

  L = B.physics;
  const deg = (x) => fmt6((x * 180) / Math.PI) + "°";
  if (state.trajInfo) {
    const ti = state.trajInfo;
    L.push("Trayectoria: " + KIND_LABELS[ti.kind]);
    if (ti.kind === "fan") {
      L.push("  " + ti.rays + " geodésicas, separadas " + FAN_STEP_DEG + "°, desde el sondeo; central a " +
        ti.launch.angleDeg + "° de Xu; duración = " + fmt6(ti.duration));
      L.push("  K a lo largo de la central: entre " + fmt6(ti.Kmin) + " y " + fmt6(ti.Kmax));
      L.push("  Jacobi  j'' + K j = 0,  j(0) = 0,  j'(0) = δ = " + JACOBI_DELTA + " rad:");
      L.push("    separación medida / δ al final = " + fmt6(ti.sepEnd) + "   |j| / δ = " + fmt6(Math.abs(ti.jEnd)));
      L.push("    máx |separación − |j|| / máx |j| = " + fmt6(ti.jacobiErr) + "  (debe ser ≪ 1)");
      L.push("  primer punto conjugado (j = 0): " +
        (ti.conjugate === null ? "ninguno en este tramo (las geodésicas no se vuelven a juntar)"
          : "t = " + fmt6(ti.conjugate) + (state.surfaceId === "sphere" ? "   (esfera: πR = " + fmt6(Math.PI * state.params.R) + ")" : "")));
      L.push("  K > 0 enfoca y K < 0 desenfoca. Análogo, en una superficie, de la desviación " +
        "geodésica de la relatividad general (allí: fuerzas de marea en el espacio-tiempo).");
    } else if (ti.kind === "polhode") {
      const I = TOP_INERTIA;
      L.push("  I1 = " + I[0] + "   I2 = " + I[1] + "   I3 = " + I[2] + "   (ejes x, y, z = 1, 2, 3)");
      L.push("  M inicial = " + fmtVec(ti.M0) + "   |M| = " + fmt6(v3len(ti.M0)));
      L.push("  E = ½Σ Mi²/Ii = " + fmt6(ti.energy) + "   separatriz M²/(2 I2) = " + fmt6(ti.sepEnergy));
      L.push("  régimen: " + ti.regime);
      L.push("  cambios de signo de M2 en " + fmt6(ti.duration) + " u. de tiempo: " + ti.flipsM2);
      L.push("  deriva relativa de E = " + fmt6(ti.energyDrift) + "   de |M|² = " + fmt6(ti.M2Drift) + "  (deben ser ≈ 0)");
      L.push("  Polhodias en gris; separatriz en rojo. Clic sobre la esfera y Lanzar (L) = nuevo M inicial.");
    } else if (ti.kind === "transport") {
      L.push("  vector inicial a " + ti.launch.angleDeg + "° de Xu; una vuelta al paralelo (ρ = " +
        fmt6(ti.rho) + ")");
      L.push("  giro medido (transporte numérico)   Δ = " + fmt6(ti.measured) + " rad = " + deg(ti.measured));
      L.push("  esperado −∮κg ds = −2πρκg            Δ = " + fmt6(ti.expected) + " rad   (κg = " +
        fmt6(ti.kg) + ")");
      L.push("  diferencia = " + fmt6(ti.err) + " rad   deriva de |w| = " + fmt6(ti.normDrift));
      if (ti.foucault) {
        const f = ti.foucault;
        L.push("  FOUCAULT  latitud λ = " + deg(f.lat) + ":  2π(1 − sen λ) ≡ " + fmt6(f.ref) + " rad");
        // Sentido del giro respecto del suelo, visto desde arriba (desde
        // fuera de la esfera): horario en el norte, antihorario en el sur.
        const sense = f.lat > 1e-9 ? "horario (hemisferio norte)"
          : f.lat < -1e-9 ? "antihorario (hemisferio sur)" : "nulo (ecuador)";
        L.push("    El giro medido es el ángulo final, que solo se conoce módulo 360°: Δ ≡ −360°·sen λ.");
        L.push("    Respecto del suelo, el plano del péndulo gira de forma continua 360°·|sen λ| = " +
          fmt6(360 * Math.abs(Math.sin(f.lat))) + "° por día sideral, en sentido " + sense +
          ", visto desde arriba; una vuelta completa cada " + fmt6(23.934 / Math.abs(Math.sin(f.lat))) + " h.");
        L.push("    (Aproximación: el péndulo oscila muchas veces por día.)");
      }
    } else {
      L.push("  dirección " + ti.launch.angleDeg + "° desde Xu   rapidez inicial = " +
        fmt6(ti.launch.speed) + "   duración = " + fmt6(ti.duration) + "   puntos = " + ti.points);
      if (ti.kind === "geodesic") {
        L.push("  deriva relativa de la rapidez = " + fmt6(ti.speedDrift) + "  (debe ser ≈ 0)");
      } else {
        L.push("  g = " + fmt6(ti.launch.g) + "   z ∈ [" + fmt6(ti.zMin) + ", " + fmt6(ti.zMax) + "]");
        L.push("  deriva relativa de E = ½|V|² + g z  = " + fmt6(ti.energyDrift) + "  (debe ser ≈ 0)");
        L.push("  deriva relativa de Lz = x Vy − y Vx = " +
          (ti.LzDrift === null ? "— (la superficie no es de revolución)" : fmt6(ti.LzDrift) + "  (debe ser ≈ 0)"));
        L.push("  con g = 0 esta trayectoria sería una geodésica");
      }
    }
  } else {
    L.push("Trayectoria: ninguna. Pulsa «Lanzar (L)» para calcular una.");
  }
  if (state.surfaceId === "flamm" && a.status === "ok") {
    const f = flammPhysics(a, state.params);
    L.push("");
    L.push("Schwarzschild (sección t = cte, plano ecuatorial)   rₛ = " + fmt6(state.params.rs));
    L.push("  r = " + fmt6(f.r) + "   g_rr = 1/(1 − rₛ/r) = " + (Number.isFinite(f.grr) ? fmt6(f.grr) : "∞ (garganta)"));
    L.push("  K numérica = " + fmt6(f.Knum) + "   exacta −rₛ/(2r³) = " + fmt6(f.Kexact) +
      "   error rel. = " + fmt6(f.Kerr));
    L.push("  distancia propia desde la garganta s = " + fmt6(f.sSchwarzschild) +
      "   frente a Δr = r − rₛ = " + fmt6(f.deltaR));
    L.push("    (inmersión: " + fmt6(f.sEmbedding) + "; Simpson: " + fmt6(f.sSimpson) + ")");
    L.push("  Las geodésicas de esta superficie son ESPACIALES: no son órbitas ni rayos de luz.");
  }
  for (const msg of state.messages) L.push("  AVISO: " + msg);

  L = B.validation;
  L.push("Mallas construidas = " + state.counters.meshBuilds +
    "   trayectorias = " + state.counters.trajBuilds);
  L.push("  (girar la vista no aumenta «mallas construidas»)");
  if (state.lastTest) {
    const t = state.lastTest;
    L.push("Autotest: núcleo " + t.passed + " de " + t.total + ", escenas " + t.scenePassed + " de " +
      t.sceneTotal + (t.allPass ? " — TODO OK" : " — HAY FALLAS (ver consola)"));
  } else {
    L.push("Autotest: sin ejecutar. Compara el programa con resultados exactos; " +
      "el detalle de cada prueba sale en la consola.");
  }
  return B;
}

// Todo el panel como un único texto (bloques separados por una línea).
function formatPanel() {
  const B = formatPanelBlocks();
  return [B.point, B.curvature, B.physics, B.validation].map((l) => l.join("\n")).join("\n\n");
}



// ====================================================================
// 7. RENDERIZADO  (p5: solo dibuja datos ya calculados)
// ====================================================================

// Caché de colores de p5: convertir [r, g, b] en un objeto de color de
// p5 una sola vez por cada versión de los buffers (no en cada cuadro)
// hace el dibujo ~30 % más rápido en p5.js 2.x. No es cálculo
// geométrico: solo traduce colores ya calculados en la sección 6.
const colorCache = { version: -1, strips: null };

function refreshColorCache() {
  if (colorCache.version === state.buffersVersion) return;
  colorCache.strips = state.buffers.strips.map((strip) => strip.map((q) => color(q[3], q[4], q[5])));
  colorCache.version = state.buffersVersion;
}

/* NOTA SOBRE LA PROTECCIÓN DE BUCLES DEL EDITOR WEB
   El editor de p5.js detiene un bucle `for`/`while` que tarde más de
   cierto umbral y lo reporta como "Infinite loop detected", aunque el
   bucle sea finito (pasó el 2026-11-13 con un cuadro lento). Por eso los
   recorridos que se repiten en CADA cuadro usan `forEach`, que el editor
   no vigila. Todos son finitos: recorren arreglos ya calculados. */

function drawSurfaceMesh() {
  refreshColorCache();
  noStroke();
  const strips = state.buffers.strips;
  strips.forEach((strip, s) => {
    const cols = colorCache.strips[s];
    beginShape(TRIANGLE_STRIP);
    strip.forEach((q, k) => {
      fill(cols[k]);
      vertex(q[0], q[1], q[2]);
    });
    endShape();
  });
}

/* GEOMETRÍA RETENIDA (D21)
   Dibujar miles de vértices uno por uno en cada cuadro es lento en
   p5.js 2.x (15 FPS medidos por el autor). Por eso la malla, las curvas
   coordenadas y la trayectoria se "graban" UNA vez con buildGeometry
   cada vez que cambian, y en cada cuadro se pintan con model(), que
   envía todo a la tarjeta gráfica de una sola vez.
   Grabar no es cálculo geométrico: solo copia vértices y colores ya
   calculados en la sección 6. Si la versión de p5 no tiene
   buildGeometry (anterior a 1.8), se dibuja vértice a vértice. */

const geoCache = {
  supported: null, // ¿existe buildGeometry en esta versión de p5?
  meshVersion: -1,
  surface: null,
  wire: null,
  trajVersion: -1,
  traj: null,
  extra: [], // [{ geom, rgb, weight }] grupos de líneas adicionales
};

function freeIfNeeded(g) {
  if (g && typeof freeGeometry === "function") freeGeometry(g);
}

// Graba de nuevo lo que haya cambiado. Se llama al inicio de draw(),
// antes de cualquier transformación.
//
// IMPORTANTE (v0.7): el estilo de p5 persiste entre cuadros también
// DURANTE la grabación. Si el cuadro anterior terminó con noStroke()
// (las puntas cónicas de las flechas lo usan), p5 2.x graba las líneas
// SIN trazo y la geometría sale vacía (se perdían las curvas
// coordenadas al cambiar de escena). Por eso cada grabación de líneas
// fija explícitamente stroke() y strokeWeight(); el color y el grosor
// visibles se vuelven a fijar al pintar con model().
function beginLineRecording() {
  noFill();
  stroke(0);
  strokeWeight(1);
}

function refreshGeometry() {
  if (geoCache.supported === null) geoCache.supported = typeof buildGeometry === "function";
  if (!geoCache.supported) return;
  if (geoCache.meshVersion !== state.buffersVersion) {
    freeIfNeeded(geoCache.surface);
    freeIfNeeded(geoCache.wire);
    refreshColorCache(); // colores de p5 listos antes de grabar
    geoCache.surface = buildGeometry(() => drawSurfaceMesh());
    geoCache.wire = buildGeometry(() => {
      beginLineRecording();
      state.buffers.wire.forEach((poly) => drawPolyline(poly));
    });
    geoCache.meshVersion = state.buffersVersion;
  }
  if (geoCache.trajVersion !== state.trajVersion) {
    freeIfNeeded(geoCache.traj);
    geoCache.traj = null;
    if (state.trajLine && state.trajLine.length >= 2) {
      geoCache.traj = buildGeometry(() => {
        beginLineRecording();
        drawPolyline(state.trajLine);
      });
    }
    geoCache.extra.forEach((e) => freeIfNeeded(e.geom));
    geoCache.extra = [];
    if (state.extraGroups) {
      state.extraGroups.forEach((grp) => {
        const geom = buildGeometry(() => {
          beginLineRecording();
          grp.lines.forEach((poly) => drawPolyline(poly));
        });
        geoCache.extra.push({ geom: geom, rgb: grp.rgb, weight: grp.weight });
      });
    }
    geoCache.trajVersion = state.trajVersion;
  }
}

function drawPolyline(points) {
  beginShape();
  points.forEach((P) => vertex(P[0], P[1], P[2]));
  endShape();
}

function drawWire() {
  noFill();
  stroke(COLORS.wire[0], COLORS.wire[1], COLORS.wire[2]);
  strokeWeight(1);
  if (geoCache.wire) model(geoCache.wire);
  else state.buffers.wire.forEach((poly) => drawPolyline(poly));
}

function drawSurface() {
  if (geoCache.surface) {
    // fill() es obligatorio: el estilo de p5 persiste entre cuadros y, si
    // quedó noFill() del cuadro anterior, model() no pinta las caras. Los
    // colores que se ven son los de cada vértice, no este blanco.
    fill(255);
    noStroke();
    model(geoCache.surface);
  } else {
    drawSurfaceMesh();
  }
}

function drawAxes() {
  state.buffers.axes.forEach((ax) => drawArrow(ax.from, ax.to, ax.color, ax.glyph, 2));
}

// Esfera pequeña (marcador) centrada en un punto de pantalla.
function drawMarker(P, rgb, radius) {
  push();
  translate(P[0], P[1], P[2]);
  noStroke();
  fill(rgb[0], rgb[1], rgb[2]);
  sphere(radius);
  pop();
}

// Cono de la punta de una flecha: triángulos ya calculados en la sección
// 6 (arrowGlyph), con un color por vértice que incluye la sombra.
function drawGlyph(glyph, rgb) {
  noStroke();
  beginShape(TRIANGLES);
  glyph.tris.forEach((q) => {
    fill(rgb[0] * q[3], rgb[1] * q[3], rgb[2] * q[3]);
    vertex(q[0], q[1], q[2]);
  });
  endShape();
}

// Flecha: asta (segmento hasta la base del cono) y punta cónica. Si no
// hay cono (flecha de longitud ~0), solo el segmento.
function drawArrow(from, to, rgb, glyph, weight) {
  const end = glyph ? glyph.shaftEnd : to;
  stroke(rgb[0], rgb[1], rgb[2]);
  strokeWeight(weight || 3);
  line(from[0], from[1], from[2], end[0], end[1], end[2]);
  if (glyph) drawGlyph(glyph, rgb);
}

function drawProbeLayers() {
  const d = state.probeDraw;
  if (state.layers.probe) drawMarker(d.point, COLORS.probe, 6);
  if (!d.ok) return; // carta singular: no hay vectores ni plano
  if (state.layers.tangentPlane) {
    const c = COLORS.plane;
    noStroke();
    fill(c[0], c[1], c[2], 90);
    beginShape();
    d.plane.forEach((P) => vertex(P[0], P[1], P[2]));
    endShape(CLOSE);
  }
  if (state.layers.tangents) {
    drawArrow(d.point, d.Xu, COLORS.Xu, d.glyphXu);
    drawArrow(d.point, d.Xv, COLORS.Xv, d.glyphXv);
  }
  if (state.layers.normal) drawArrow(d.point, d.N, COLORS.normal, d.glyphN);
}

// Líneas adicionales: abanico de geodésicas (A4) o polhodias (A5).
function drawExtraLines() {
  if (!state.extraGroups) return;
  noFill();
  if (geoCache.extra.length) {
    geoCache.extra.forEach((e) => {
      stroke(e.rgb[0], e.rgb[1], e.rgb[2]);
      strokeWeight(e.weight);
      model(e.geom);
    });
  } else {
    state.extraGroups.forEach((grp) => {
      stroke(grp.rgb[0], grp.rgb[1], grp.rgb[2]);
      strokeWeight(grp.weight);
      grp.lines.forEach((poly) => drawPolyline(poly));
    });
  }
}

/* ESTELA QUE SE DESVANECE (v0.7)
   Detrás de la partícula se pintan sus últimos TRAIL_POINTS puntos en
   TRAIL_CHUNKS tramos: el más reciente es opaco y grueso, y cada tramo
   anterior es más transparente y fino. Solo se ELIGEN índices de un
   arreglo ya calculado (state.trajDraw); no hay cálculo geométrico.
   Se pinta por las dos caras, como el recorrido, con los puntos de
   state.trail (algo más separados de la superficie: ver trailPoints). */
const TRAIL_CHUNK_IDS = Array.from({ length: TRAIL_CHUNKS }, (_, c) => c);

function drawTrail(pts, idx, c) {
  if (!pts) return;
  const start = Math.max(0, idx - TRAIL_POINTS);
  const span = idx - start;
  if (span < 1) return;
  noFill();
  TRAIL_CHUNK_IDS.forEach((ch) => {
    const a = start + Math.floor((span * ch) / TRAIL_CHUNKS);
    const b = start + Math.floor((span * (ch + 1)) / TRAIL_CHUNKS);
    if (b <= a) return;
    const w = (ch + 1) / TRAIL_CHUNKS; // 0 → cola, 1 → cabeza
    stroke(c[0], c[1], c[2], 40 + 215 * w);
    strokeWeight(1.5 + 4 * w);
    drawPolyline(pts.slice(a, b + 1)); // +1: los tramos se tocan
  });
}

function drawTrajectory() {
  const pts = state.trajDraw;
  if (!pts || pts.length < 2) return;
  const c = COLORS.trajectory;
  const cp = COLORS.trajectoryPath;
  noFill();
  // Recorrido completo, en un tono claro y fino (geometría retenida).
  stroke(cp[0], cp[1], cp[2]);
  strokeWeight(2);
  if (geoCache.traj) model(geoCache.traj);
  else drawPolyline(state.trajLine);
  const idx = Math.min(state.trajIndex, pts.length - 1);
  if (state.trail) {
    drawTrail(state.trail.outer, idx, c);
    drawTrail(state.trail.inner, idx, c);
  }
  drawMarker(pts[idx], c, 5.5);

  // Transporte paralelo: flechas finas en 24 puntos del paralelo y la
  // flecha actual (gruesa) que se mueve con el marcador.
  const ta = state.transportArrows;
  if (ta) {
    const m = COLORS.transport;
    stroke(m[0], m[1], m[2]);
    strokeWeight(1.5);
    ta.samples.forEach((k) => {
      const A = pts[k];
      const B = ta.ends[k];
      line(A[0], A[1], A[2], B[0], B[1], B[2]);
    });
    drawArrow(pts[idx], ta.ends[idx], m, ta.glyphs[idx]);
  }
}

// Cámara fija + giro del modelo (ver "Cámara propia" en la sección 6).
// Debe coincidir exactamente con projectToPixel().
function applyCamera() {
  const eyeZ = cameraEyeZ(height);
  perspective(CAM_FOV, width / height, eyeZ / 10, eyeZ * 10);
  camera(0, 0, eyeZ, 0, 0, 0, 0, 1, 0);
}

// Giro y escala del modelo (después de pintar el fondo).
function applyModelTransform() {
  rotateX(state.cam.pitch);
  rotateY(state.cam.yaw);
  scale(viewScale()); // zoom del usuario × ampliación del lienzo
}

/* FONDO CON DEGRADADO SUAVE (v0.7)
   Un rectángulo con color por vértice (claro arriba, gris azulado
   abajo), detrás de todo: en el plano z = −4·eyeZ, antes de girar el
   modelo. Con la apertura CAM_FOV, a esa distancia (5·eyeZ de la cámara)
   la mitad visible mide 2,5·alto en vertical y 2,5·ancho en horizontal;
   ±2,6·ancho y ±2,6·alto cubren el lienzo con un margen pequeño, de
   modo que se ve casi todo el degradado. Después se borra el buffer de
   profundidad para que el fondo nunca tape nada. Queda dentro de la
   imagen que guarda "Guardar imagen". */
function drawBackdrop() {
  const z = -4 * cameraEyeZ(height);
  const W = 2.6 * width;
  const H = 2.6 * height;
  const t = COLORS.bgTop;
  const b = COLORS.bgBottom;
  push();
  noStroke();
  beginShape(TRIANGLE_STRIP);
  fill(t[0], t[1], t[2]);
  vertex(-W, -H, z);
  vertex(W, -H, z);
  fill(b[0], b[1], b[2]);
  vertex(-W, H, z);
  vertex(W, H, z);
  endShape();
  pop();
  const gl = drawingContext; // contexto WebGL (igual en p5 1.x y 2.x)
  if (gl && typeof gl.clear === "function" && gl.DEPTH_BUFFER_BIT) gl.clear(gl.DEPTH_BUFFER_BIT);
}

function renderScene() {
  applyCamera();
  drawBackdrop();
  applyModelTransform();
  if (state.layers.surface) drawSurface();
  if (state.layers.wire) drawWire();
  if (state.layers.axes) drawAxes();
  if (state.layers.trajectory) {
    drawExtraLines();
    drawTrajectory();
  }
  drawProbeLayers();
}

// ====================================================================
// 8. INTERFAZ  (p5/DOM: controles que modifican el estado)
// ====================================================================
/* Los controles son elementos HTML (no se dibuja texto en el lienzo
   WEBGL). Cada uno tiene su etiqueta <label>. Los callbacks solo leen
   el valor del control y llaman a una función de la sección 6. */

const ui = {}; // referencias a los elementos de la interfaz

/* ESTILO DE LA PÁGINA (v0.7)
   Una sola hoja de estilo, insertada desde el sketch (no hay archivos
   externos ni fuentes descargadas: solo fuentes del sistema). Paleta:
     tinta #1d2433, texto secundario #5b6578, fondo #eef1f5, tarjetas
     blancas, bordes #d8dee8, acento verde azulado #0b7a6e (el mismo
     tono que la trayectoria), encabezado azul noche #1f2d4a.
   Disposición con CSS grid según el ancho de la ventana:
     < 980 px      una columna: visor, controles, panel
     980–1499 px   visor y panel lado a lado; controles bajo el visor
     ≥ 1500 px     controles | visor | panel                         */
const UI_CSS = `
  :root { --ink:#1d2433; --muted:#5b6578; --bg:#eef1f5; --card:#ffffff; --line:#d8dee8;
          --accent:#0b7a6e; --accent-soft:#e2f1ee; --navy:#1f2d4a; }
  html, body { margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--ink);
         font-family: "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif;
         font-size: 13.5px; line-height: 1.4; }
  .dg-header { background: linear-gradient(135deg, #1f2d4a 0%, #26406a 60%, #0b7a6e 140%);
               color: #fff; padding: 16px 24px 14px; display: flex; flex-wrap: wrap;
               align-items: flex-end; justify-content: space-between; gap: 8px 24px; }
  .dg-title { margin: 0; font-size: 26px; font-weight: 650; letter-spacing: 0.2px; }
  .dg-subtitle { margin: 3px 0 0; font-size: 14px; color: #cfdbec; }
  .dg-meta { font-size: 13px; color: #e3ebf6; text-align: right; }
  .dg-meta b { color: #fff; font-weight: 600; }
  .dg-badge { display: inline-block; margin-top: 4px; padding: 1px 8px; border-radius: 10px;
              background: rgba(255,255,255,0.16); font-size: 12px; }
  .dg-content { max-width: 1760px; margin: 0 auto; padding: 14px 18px 8px; }
  .dg-h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px; color: var(--muted);
           margin: 2px 0 8px; font-weight: 650; }
  .dg-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
              margin-bottom: 14px; }
  @media (min-width: 760px) { .dg-cards { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (min-width: 1650px) { .dg-cards { grid-template-columns: repeat(9, minmax(0, 1fr)); } }
  .dg-card { text-align: left; background: var(--card); border: 1px solid var(--line);
             border-radius: 9px; padding: 8px 10px; cursor: pointer; font: inherit; color: inherit;
             display: flex; flex-direction: column; gap: 2px;
             transition: border-color .15s, box-shadow .15s, transform .15s; }
  .dg-card:hover { border-color: #9fb3cc; box-shadow: 0 2px 8px rgba(31,45,74,0.10); transform: translateY(-1px); }
  .dg-card:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .dg-card.dg-active { border-color: var(--accent); background: var(--accent-soft);
                       box-shadow: inset 3px 0 0 var(--accent); }
  .dg-card-head { display: flex; align-items: flex-start; gap: 6px; width: 100%; }
  .dg-card-head, .dg-card-title, .dg-card-blurb { text-align: left; }
  .dg-tag { flex-shrink: 0; margin-top: 2px; }
  @media (max-width: 760px) { .dg-meta { text-align: left; } .dg-title { font-size: 22px; } }
  .dg-tag { font-size: 11px; font-weight: 700; color: #fff; background: var(--navy);
            border-radius: 5px; padding: 0 6px; }
  .dg-active .dg-tag { background: var(--accent); }
  .dg-card-title { font-weight: 620; font-size: 13.5px; }
  .dg-card-blurb { font-size: 12px; color: var(--muted); }
  .dg-layout { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr);
               grid-template-areas: "stage" "controls" "panel"; align-items: start; }
  @media (min-width: 980px) {
    .dg-layout { grid-template-columns: minmax(0, 1fr) 420px;
                 grid-template-areas: "stage panel" "controls panel"; } }
  @media (min-width: 1500px) {
    .dg-layout { grid-template-columns: 300px minmax(0, 1fr) 430px;
                 grid-template-areas: "controls stage panel"; } }
  .dg-stage { grid-area: stage; min-width: 0; }
  .dg-controls { grid-area: controls; min-width: 0; display: grid; gap: 8px; align-items: start;
                 grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
  .dg-panel { grid-area: panel; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  @media (min-width: 980px) { .dg-panel { position: sticky; top: 10px; } }
  .dg-box { background: var(--card); border: 1px solid var(--line); border-radius: 10px;
            box-shadow: 0 1px 3px rgba(31,45,74,0.06); }
  .dg-canvas-holder { overflow: hidden; border-radius: 10px 10px 0 0; line-height: 0; position: relative; }
  .dg-cbar { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); z-index: 2;
             pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 3px;
             line-height: 1.2; font-size: 11.5px; color: #1d2433; background: rgba(255,255,255,0.78);
             border: 1px solid #d0d7e2; border-radius: 9px; padding: 7px 8px; }
  .dg-cbar-title { font-weight: 700; font-size: 12.5px; }
  .dg-cbar-body { position: relative; display: flex; align-items: stretch; gap: 6px; height: 190px; }
  .dg-cbar-bar { width: 16px; border-radius: 4px; border: 1px solid #8f9bb0; }
  .dg-cbar-ticks { display: flex; flex-direction: column; justify-content: space-between;
                   font-variant-numeric: tabular-nums; }
  .dg-cbar-mark { position: absolute; left: -9px; width: 0; height: 0; border-top: 5px solid transparent;
                  border-bottom: 5px solid transparent; border-left: 8px solid #1d2433; transform: translateY(-50%); }
  .dg-cbar-foot { font-size: 10.5px; color: #4a5568; text-align: center; max-width: 92px; }
  .dg-cbar.dg-off { display: none; }
  .dg-canvas-holder canvas { display: block; max-width: 100%; cursor: grab; }
  .dg-canvas-holder canvas:active { cursor: grabbing; }
  .dg-toolbar { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 10px;
                border-top: 1px solid var(--line); align-items: center; }
  .dg-btn { font: inherit; font-size: 13px; border: 1px solid #c3ccd9; background: #f7f9fc;
            color: var(--ink); border-radius: 7px; padding: 5px 11px; cursor: pointer; }
  .dg-btn:hover { background: #eaf0f7; }
  .dg-btn-primary { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }
  .dg-btn-primary:hover { background: #096a60; }
  .dg-status { margin-left: auto; font-size: 12px; color: var(--muted);
               font-variant-numeric: tabular-nums; }
  .dg-legend { display: flex; flex-wrap: wrap; gap: 8px 18px; align-items: center;
               padding: 8px 12px 10px; border-top: 1px solid var(--line); font-size: 12px; }

  .dg-chips { display: flex; flex-wrap: wrap; gap: 4px 12px; color: var(--muted); }
  .dg-chip::before { content: ""; display: inline-block; width: 10px; height: 10px; border-radius: 2px;
                     margin-right: 4px; vertical-align: -1px; background: var(--c); }
  .dg-callout { margin-top: 10px; padding: 10px 14px; border-left: 4px solid var(--accent);
                background: var(--card); border-radius: 0 10px 10px 0; border-top: 1px solid var(--line);
                border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); }
  .dg-callout-title { font-weight: 650; margin-bottom: 3px; }
  .dg-callout-body { color: #2f3848; }
  .dg-section { margin: 0; }
  .dg-section > summary { cursor: pointer; padding: 9px 12px; font-weight: 650; list-style: none;
                          display: flex; justify-content: space-between; align-items: center; }
  .dg-section > summary::-webkit-details-marker { display: none; }
  .dg-section > summary::after { content: "▸"; color: var(--muted); transition: transform .15s; }
  .dg-section[open] > summary::after { transform: rotate(90deg); }
  .dg-section[open] > summary { border-bottom: 1px solid var(--line); }
  .dg-section-body { padding: 8px 12px 10px; }
  .dg-row { display: grid; grid-template-columns: 130px minmax(0, 1fr) auto; align-items: center;
            gap: 4px 8px; margin: 5px 0; }
  .dg-row label { font-size: 12.5px; color: #39445a; }
  .dg-row select, .dg-row input[type=range] { width: 100%; box-sizing: border-box; margin: 0; }
  .dg-row select { font: inherit; padding: 2px 4px; border-radius: 6px; border: 1px solid #c3ccd9;
                   background: #fff; }
  input[type=range] { accent-color: var(--accent); }
  input[type=checkbox] { accent-color: var(--accent); }
  .dg-val { font-size: 12px; color: var(--muted); min-width: 52px; text-align: right;
            font-variant-numeric: tabular-nums; }
  .dg-layers { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 8px; font-size: 12.5px; }
  .dg-hint { font-size: 12px; color: var(--muted); margin: 6px 0 0; }
  .dg-pcard { padding: 0; overflow: hidden; }
  .dg-pcard h3 { margin: 0; padding: 7px 12px; font-size: 12.5px; text-transform: uppercase;
                 letter-spacing: 0.7px; color: var(--navy); background: #f3f6fa;
                 border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 7px; }
  .dg-pcard h3::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--dot); }
  .dg-pl { text-indent: -2ch; }
  .dg-pbody { margin: 0; padding: 8px 12px 10px; white-space: pre-wrap; font-size: 11.6px; line-height: 1.45;
              font-family: "Cascadia Mono", Consolas, "SF Mono", Menlo, ui-monospace, monospace; color: #232b3a; }
  .dg-pcard .dg-btn { margin: 0 12px 10px; }
  .dg-footer { max-width: 1760px; margin: 6px auto 18px; padding: 0 18px; font-size: 12px; color: var(--muted); }
  .dg-footer kbd { font-family: inherit; font-size: 11px; border: 1px solid #c3ccd9; border-bottom-width: 2px;
                   border-radius: 4px; padding: 0 4px; background: #fff; color: var(--ink); }
`;

let uiIdCounter = 0;

// Versión visible en la página (bajo el lienzo), para saber siempre qué
// sketch.js se está ejecutando. "0.7 (…)" → "Versión 0.7".
function versionTag() {
  return "Versión " + APP_VERSION.split(" ")[0];
}

// "rgb(r, g, b)" de CSS a partir de un color [r, g, b] de COLORS.
function cssRGB(rgb) {
  return "rgb(" + Math.round(rgb[0]) + ", " + Math.round(rgb[1]) + ", " + Math.round(rgb[2]) + ")";
}

// Crea un elemento HTML con clase y lo cuelga de `parent` (atajo).
function makeEl(tag, cls, parent, content) {
  const el = createElement(tag, content === undefined ? "" : content);
  if (cls) el.class(cls);
  if (parent) el.parent(parent);
  return el;
}

// Crea una fila "etiqueta + control" y conecta la etiqueta al control
// (atributo for = id), lo que permite usarla con lector de pantalla.
function labeledRow(parent, labelText, element) {
  const row = createDiv("");
  row.parent(parent);
  row.class("dg-row");
  const id = "dg-ctl-" + uiIdCounter++;
  element.id(id);
  const lab = createElement("label", labelText);
  lab.attribute("for", id);
  lab.parent(row);
  element.parent(row);
  return row;
}

// Añade a una fila un texto con el valor actual del control.
function addValueTag(row) {
  const tag = createSpan("");
  tag.parent(row);
  tag.class("dg-val");
  return tag;
}

// Actualiza los textos de valor de los deslizadores fijos (solo texto).
function refreshValueTags() {
  const t = ui.tags;
  t.res.html(state.res + " × " + state.res);
  t.probeU.html(state.probe.fu.toFixed(3));
  t.probeV.html(state.probe.fv.toFixed(3));
  t.angle.html(state.launch.angleDeg + "°");
  t.speed.html(String(state.launch.speed));
  t.g.html(String(state.launch.g));
  t.duration.html(String(state.launch.duration));
}

// Sección plegable (<details>) con título; devuelve el cuerpo.
function foldSection(parent, title, open) {
  const det = makeEl("details", "dg-section dg-box", parent);
  if (open) det.attribute("open", "");
  makeEl("summary", "", det, title);
  return makeEl("div", "dg-section-body", det);
}

// Tarjeta del panel numérico: título con un punto de color y cuerpo de
// texto monoespaciado. Devuelve el elemento del cuerpo.
function panelCard(parent, title, dotColor) {
  const card = makeEl("section", "dg-box dg-pcard", parent);
  card.elt.style.setProperty("--dot", dotColor);
  makeEl("h3", "", card, title);
  return { card: card, body: makeEl("div", "dg-pbody", card) };
}

// Botón con clase; `onPress` se conecta con el evento "click" del DOM
// (funciona con ratón y con teclado: Intro o espacio).
function makeButton(parent, labelText, cls, onPress) {
  const btn = createButton(labelText);
  btn.class(cls);
  btn.parent(parent);
  btn.elt.addEventListener("click", onPress);
  return btn;
}

// Orden de las tarjetas en la página: exploración libre y después A1–A5
// (en la tabla SCENES, A3 está al final).
const SCENE_ORDER = ["free", "pendulum", "funnel", "foucault", "flamm", "deviationSphere", "deviationHelicoid", "top", "soap"];

// Elegir una escena (tarjetas o pruebas automáticas).
function selectScene(sceneId) {
  applyScene(sceneId);
  syncControlsFromState();
}

function buildUI() {
  createElement("style", UI_CSS);
  document.body.classList.add("dg-body");

  // --- Encabezado: título, subtítulo, autor y versión ---
  const head = makeEl("header", "dg-header");
  const brand = makeEl("div", "", head);
  makeEl("h1", "dg-title", brand, "Geometría Diferencial para Física");
  makeEl("p", "dg-subtitle", brand,
    "Superficies, curvatura y movimiento sobre superficies: de Gauss a Foucault y Schwarzschild");
  makeEl("div", "dg-meta", head,
    "<b>Santiago Eduardo Aristizabal Montoya</b><br>" +
    "Laboratorio avanzado 3 · 2026-2 · Universidad de Antioquia<br>" +
    '<span class="dg-badge">' + versionTag() + " · p5.js</span>");

  const content = makeEl("div", "dg-content");

  // --- Escenas: una tarjeta por escena ---
  makeEl("div", "dg-h2", content, "Escenas");
  const cards = makeEl("div", "dg-cards", content);
  ui.cards = {};
  for (const id of SCENE_ORDER) {
    const sc = SCENES[id];
    const title = sc.name.replace(/^A\d · /, ""); // la etiqueta ya dice A1…A5
    const btn = makeButton(cards, "", "dg-card", () => selectScene(id));
    btn.html(
      '<span class="dg-card-head"><span class="dg-tag">' + sc.tag + "</span>" +
        '<span class="dg-card-title">' + title + "</span></span>" +
        '<span class="dg-card-blurb">' + sc.blurb + "</span>"
    );
    btn.attribute("aria-label", sc.name + ". " + sc.blurb);
    ui.cards[id] = btn;
  }

  const layout = makeEl("div", "dg-layout", content);

  // --- Visor: lienzo, barra de botones, leyenda y nota de la escena ---
  const stage = makeEl("div", "dg-stage", layout);
  const viewer = makeEl("div", "dg-box", stage);
  ui.canvasHolder = makeEl("div", "dg-canvas-holder", viewer);

  const bar = makeEl("div", "dg-toolbar", viewer);
  ui.launchBtn = makeButton(bar, "▶ Lanzar (L)", "dg-btn dg-btn-primary", () => launchTrajectory());
  ui.clearBtn = makeButton(bar, "Borrar trayectoria (B)", "dg-btn", () => clearTrajectory());
  ui.viewBtn = makeButton(bar, "Reiniciar vista (R)", "dg-btn", () => resetView());
  ui.saveBtn = makeButton(bar, "Guardar imagen (S)", "dg-btn", () => saveFigure());
  ui.fps = makeEl("span", "dg-status", bar, versionTag() + " · FPS: —");

  // Leyenda: escala de color de K (con sus valores) y colores de capas.
  const legend = makeEl("div", "dg-legend", viewer);
  ui.kNote = makeEl("span", "", legend, "");

  // Barra vertical de la escala de K, junto al borde derecho del lienzo
  // (es HTML encima del lienzo: no se dibuja texto dentro del WEBGL, D10;
  // no captura el ratón: pointer-events: none).
  ui.cbar = makeEl("div", "dg-cbar", ui.canvasHolder);
  makeEl("div", "dg-cbar-title", ui.cbar, "K");
  const cbody = makeEl("div", "dg-cbar-body", ui.cbar);
  const cbarBar = makeEl("div", "dg-cbar-bar", cbody);
  cbarBar.elt.style.background = scaleGradientCSS();
  const ticks = makeEl("div", "dg-cbar-ticks", cbody);
  ui.cbarMax = makeEl("span", "", ticks, "");
  makeEl("span", "", ticks, "0");
  ui.cbarMin = makeEl("span", "", ticks, "");
  ui.cbarMark = makeEl("div", "dg-cbar-mark", cbody);
  makeEl("div", "dg-cbar-foot", ui.cbar, "▶ = K en el sondeo");
  const chips = [
    [COLORS.Xu, "Xu"], [COLORS.Xv, "Xv"], [COLORS.normal, "N"],
    [COLORS.probe, "sondeo"], [COLORS.trajectory, "trayectoria"], [COLORS.transport, "transporte"],
    [COLORS.fan, "abanico"], [COLORS.separatrix, "separatriz"], [COLORS.singular, "carta singular"],
  ];
  makeEl("div", "dg-chips", legend,
    chips.map((c) => '<span class="dg-chip" style="--c:' + cssRGB(c[0]) + '">' + c[1] + "</span>").join("") +
      '<span class="dg-chip" style="--c:linear-gradient(90deg,' + cssRGB(COLORS.axisX) + "," +
      cssRGB(COLORS.axisY) + "," + cssRGB(COLORS.axisZ) + ')">ejes x, y, z</span>');

  const callout = makeEl("div", "dg-callout", stage);
  ui.noteTitle = makeEl("div", "dg-callout-title", callout, "");
  ui.note = makeEl("div", "dg-callout-body", callout, "");

  // --- Controles en secciones plegables ---
  const controls = makeEl("div", "dg-controls", layout);
  ui.tags = {};

  const secSurf = foldSection(controls, "Superficie y malla", true);
  ui.surface = createSelect();
  for (const id of Object.keys(SURFACES)) ui.surface.option(SURFACES[id].name, id);
  ui.surface.changed(() => {
    setSurface(ui.surface.value());
    rebuildParamControls();
  });
  labeledRow(secSurf, "Superficie", ui.surface);
  ui.paramBox = makeEl("div", "", secSurf);
  ui.res = createSlider(16, 128, 48, 8);
  ui.res.input(() => {
    setResolution(Number(ui.res.value()));
    refreshValueTags();
  });
  ui.tags.res = addValueTag(labeledRow(secSurf, "Resolución", ui.res));
  ui.color = createSelect();
  ui.color.option("Mapa de curvatura K", "K");
  ui.color.option("Color uniforme", "plain");
  ui.color.changed(() => setColorMode(ui.color.value()));
  labeledRow(secSurf, "Color", ui.color);

  const secProbe = foldSection(controls, "Punto de sondeo", true);
  ui.probeU = createSlider(0, 1000, 500, 1);
  ui.probeV = createSlider(0, 1000, 500, 1);
  const onProbe = () => {
    setProbe(Number(ui.probeU.value()) / 1000, Number(ui.probeV.value()) / 1000);
    refreshValueTags();
  };
  ui.probeU.input(onProbe);
  ui.probeV.input(onProbe);
  ui.tags.probeU = addValueTag(labeledRow(secProbe, "Parámetro u", ui.probeU));
  ui.tags.probeV = addValueTag(labeledRow(secProbe, "Parámetro v", ui.probeV));
  makeEl("p", "dg-hint", secProbe, "Fracción del dominio de la carta. También: clic sobre la superficie.");

  const secLaunch = foldSection(controls, "Lanzamiento desde el sondeo", true);
  ui.kind = createSelect();
  ui.kind.option("Geodésica (partícula libre)", "geodesic");
  ui.kind.option("Partícula con gravedad −g ẑ", "gravity");
  ui.kind.option("Transporte paralelo (holonomía)", "transport");
  ui.kind.option("Abanico de geodésicas (desviación)", "fan");
  ui.kind.option("Polhodia de la peonza (esfera de M)", "polhode");
  ui.kind.changed(() => setLaunchField("kind", ui.kind.value()));
  labeledRow(secLaunch, "Tipo", ui.kind);
  // Un deslizador por dato del lanzamiento: [clave, campo, etiqueta, mín, máx, paso].
  const launchSliders = [
    ["angle", "angleDeg", "Dirección (° desde Xu)", 0, 360, 5],
    ["speed", "speed", "Rapidez inicial", 0.1, 3, 0.05],
    ["g", "g", "Gravedad g", 0, 3, 0.05],
    ["duration", "duration", "Duración", 1, 60, 0.5],
  ];
  for (const spec of launchSliders) {
    const sl = createSlider(spec[3], spec[4], state.launch[spec[1]], spec[5]);
    sl.input(() => {
      setLaunchField(spec[1], Number(sl.value()));
      refreshValueTags();
    });
    ui[spec[0]] = sl;
    ui.tags[spec[0]] = addValueTag(labeledRow(secLaunch, spec[2], sl));
  }
  makeEl("p", "dg-hint", secLaunch, "Los cambios se aplican al pulsar «Lanzar (L)».");

  const secLayers = foldSection(controls, "Capas visibles", false);
  const layerGrid = makeEl("div", "dg-layers", secLayers);
  const layerNames = [
    ["surface", "Superficie"],
    ["wire", "Curvas coordenadas"],
    ["axes", "Ejes x, y, z"],
    ["probe", "Punto de sondeo"],
    ["tangents", "Vectores Xu, Xv"],
    ["normal", "Normal N"],
    ["tangentPlane", "Plano tangente"],
    ["trajectory", "Trayectoria"],
  ];
  ui.layers = {};
  for (const pair of layerNames) {
    const name = pair[0];
    const check = createCheckbox(" " + pair[1], false);
    check.parent(layerGrid);
    check.changed(() => setLayer(name, check.checked()));
    ui.layers[name] = check;
  }

  // --- Panel numérico por bloques ---
  ui.panel = makeEl("aside", "dg-panel", layout);
  ui.blocks = {
    point: panelCard(ui.panel, "Punto de sondeo", "#f0c800"),
    curvature: panelCard(ui.panel, "Curvaturas", "#c82828"),
    physics: panelCard(ui.panel, "Física de la escena", "#0b7a6e"),
    validation: panelCard(ui.panel, "Validación", "#26406a"),
  };
  ui.testBtn = makeButton(ui.blocks.validation.card, "Ejecutar autotest", "dg-btn", () => runAutotest());

  // --- Pie de página ---
  makeEl("footer", "dg-footer", null,
    "<b>Ratón:</b> arrastrar = girar · rueda = zoom · clic = mover el punto de sondeo. " +
      "<b>Teclas:</b> <kbd>L</kbd> lanzar · <kbd>B</kbd> borrar · <kbd>R</kbd> reiniciar vista · " +
      "<kbd>S</kbd> guardar imagen.<br>" +
      "La malla es un muestreo de la superficie. Los valores del panel son aproximaciones numéricas " +
      "en el punto indicado; comprobarlos en puntos muestreados no demuestra una propiedad en todo el " +
      "dominio. Guía de la actividad: act.pdf · fundamentos y validación: phy.pdf.");
}

// Recrea los deslizadores de parámetros de la superficie activa.
function rebuildParamControls() {
  stopThetaAnimation(); // los controles se recrean: la animación se detiene
  ui.paramBox.html("");
  ui.paramCtl = {};
  const spec = PARAM_UI[state.surfaceId];
  for (const name of Object.keys(spec)) {
    const sp = spec[name];
    const sl = createSlider(sp.min, sp.max, state.params[name], sp.step);
    const row = labeledRow(ui.paramBox, sp.label, sl);
    const valueTag = addValueTag(row);
    valueTag.html(fmt6(state.params[name]));
    sl.input(() => {
      const val = Number(sl.value());
      valueTag.html(fmt6(val));
      setParam(name, val);
    });
    ui.paramCtl[name] = { slider: sl, tag: valueTag };
  }
  if (state.surfaceId === "helicoid") {
    ui.thetaBtn = makeButton(ui.paramBox, "▶ Animar θ", "dg-btn", () => toggleThetaAnimation());
    makeEl("p", "dg-hint", ui.paramBox,
      "θ = 0° helicoide, θ = 90° catenoide: se dobla sin estirarse y K en el sondeo no cambia.");
  }
  if (Object.keys(spec).length === 0) {
    makeEl("p", "dg-hint", ui.paramBox, "Esta superficie no tiene parámetros.");
  }
}

// Copia el estado a los controles (al cambiar de escena).
function syncControlsFromState() {
  for (const id of Object.keys(ui.cards)) {
    ui.cards[id].elt.classList.toggle("dg-active", id === state.sceneId);
    ui.cards[id].attribute("aria-pressed", id === state.sceneId ? "true" : "false");
  }
  ui.surface.selected(state.surfaceId);
  ui.res.value(state.res);
  ui.color.selected(state.colorMode);
  for (const name of Object.keys(ui.layers)) ui.layers[name].checked(state.layers[name]);
  ui.probeU.value(Math.round(state.probe.fu * 1000));
  ui.probeV.value(Math.round(state.probe.fv * 1000));
  ui.kind.selected(state.launch.kind);
  ui.angle.value(state.launch.angleDeg);
  ui.speed.value(state.launch.speed);
  ui.g.value(state.launch.g);
  ui.duration.value(state.launch.duration);
  ui.noteTitle.html(SCENES[state.sceneId].name);
  ui.note.html(SCENES[state.sceneId].note);
  rebuildParamControls();
  refreshValueTags();
  state.panelDirty = true;
}

// Tras elegir el punto con el ratón, los deslizadores siguen al estado.
function syncProbeSliders() {
  ui.probeU.value(Math.round(state.probe.fu * 1000));
  ui.probeV.value(Math.round(state.probe.fv * 1000));
  refreshValueTags();
}

// Degradado CSS vertical de la escala de K (arriba +max|K|, abajo −max|K|),
// con los mismos colores de referencia que la superficie (COLORS.kStops).
function scaleGradientCSS() {
  const parts = COLORS.kStops.slice().reverse().map((st) => cssRGB(st[1]) + " " + ((1 - st[0]) * 50) + "%");
  return "linear-gradient(to bottom, " + parts.join(", ") + ")";
}

// Número corto para las marcas de la escala (3 cifras significativas).
function fmtTick(x) {
  if (!Number.isFinite(x)) return "—";
  if (x !== 0 && (Math.abs(x) < 1e-3 || Math.abs(x) >= 1e4)) return x.toExponential(1);
  return String(Number(x.toPrecision(3)));
}

// Escala de K: simétrica, ±max|K| de la malla (la misma que usa
// curvatureColor en la sección 6). La marca ▶ señala la K del sondeo.
function refreshLegend() {
  const m = state.mesh;
  const kAbs = Math.max(Math.abs(m.kMin), Math.abs(m.kMax));
  const on = state.colorMode === "K";
  ui.cbar.elt.classList.toggle("dg-off", !on);
  ui.cbarMax.html("+" + fmtTick(kAbs));
  ui.cbarMin.html("−" + fmtTick(kAbs));
  const K = state.probeResult ? state.probeResult.K : null;
  const showMark = on && K !== null && kAbs > 1e-9;
  ui.cbarMark.elt.style.display = showMark ? "block" : "none";
  if (showMark) ui.cbarMark.elt.style.top = (50 - 50 * Math.max(-1, Math.min(1, K / kAbs))) + "%";
  ui.kNote.html(on ? (kAbs > 1e-9 ? "Mapa de K: azul K < 0 · blanco K = 0 · naranja y carmesí K > 0 (barra a la derecha del lienzo)"
    : "K = 0 en toda la malla")
    : "Color uniforme (mapa de K desactivado)");
}

// Pone las líneas de un bloque en su tarjeta: una <div> por línea, con
// sangría francesa (las líneas largas continúan sangradas). Se usa
// textContent: el texto nunca se interpreta como HTML.
function fillPanelBody(bodyEl, lines) {
  bodyEl.textContent = "";
  lines.forEach((ln) => {
    const d = document.createElement("div");
    d.className = "dg-pl";
    const lead = ln.length - ln.trimStart().length; // sangría inicial del texto
    d.style.paddingLeft = 2 + lead * 0.6 + "ch";
    d.textContent = ln.trim() === "" ? "\u00a0" : ln.trim();
    bodyEl.appendChild(d);
  });
}

// Reescribe el panel y la leyenda solo si algo cambió (no en cada cuadro).
function refreshPanel() {
  if (!state.panelDirty) return;
  const B = formatPanelBlocks();
  for (const key0 of Object.keys(ui.blocks)) fillPanelBody(ui.blocks[key0].body.elt, B[key0]);
  refreshLegend();
  state.panelDirty = false;
}

/* FIGURA CON ESCALA DE COLOR (v0.8)
   "Guardar imagen" descarga el lienzo CON la barra de la escala de K a la
   derecha (si el mapa de K está activo). Se compone en un lienzo 2D del
   navegador (no es p5): imagen del lienzo WEBGL + franja con el
   degradado, las marcas ±max|K| y 0, y el título. Las figuras de los PDF
   se exportan con esta misma función (tools/export_figures.js). */
function figureCanvas() {
  const src = document.querySelector(".dg-canvas-holder canvas") || document.querySelector("canvas");
  const pd = src.width / width; // densidad de píxeles del lienzo
  const on = state.colorMode === "K";
  const extra = on ? Math.round(118 * pd) : 0;
  const out = document.createElement("canvas");
  out.width = src.width + extra;
  out.height = src.height;
  const g = out.getContext("2d");
  // Fondo con el mismo degradado del visor (también bajo la franja).
  const bg = g.createLinearGradient(0, 0, 0, out.height);
  bg.addColorStop(0, cssRGB(COLORS.bgTop));
  bg.addColorStop(1, cssRGB(COLORS.bgBottom));
  g.fillStyle = bg;
  g.fillRect(0, 0, out.width, out.height);
  g.drawImage(src, 0, 0);
  if (!on) return out;
  const m = state.mesh;
  const kAbs = Math.max(Math.abs(m.kMin), Math.abs(m.kMax));
  const x0 = src.width + 22 * pd;
  const barW = 20 * pd;
  const y0 = out.height * 0.16;
  const y1 = out.height * 0.84;
  const gr = g.createLinearGradient(0, y0, 0, y1);
  COLORS.kStops.forEach((st) => gr.addColorStop((1 - st[0]) / 2, cssRGB(st[1])));
  g.fillStyle = gr;
  g.fillRect(x0, y0, barW, y1 - y0);
  g.strokeStyle = "rgb(120, 130, 150)";
  g.lineWidth = 1 * pd;
  g.strokeRect(x0, y0, barW, y1 - y0);
  g.fillStyle = "rgb(29, 36, 51)";
  g.textBaseline = "middle";
  g.font = Math.round(13 * pd) + "px system-ui, 'Segoe UI', Arial, sans-serif";
  const ticks = [[y0, "+" + fmtTick(kAbs)], [(y0 + y1) / 2, "0"], [y1, "−" + fmtTick(kAbs)]];
  ticks.forEach((tk) => {
    g.fillRect(x0 + barW, tk[0] - 0.5 * pd, 5 * pd, 1 * pd);
    g.fillText(tk[1], x0 + barW + 8 * pd, tk[0]);
  });
  g.font = "bold " + Math.round(16 * pd) + "px system-ui, 'Segoe UI', Arial, sans-serif";
  g.textBaseline = "alphabetic";
  g.fillText("K", x0 + 3 * pd, y0 - 12 * pd);
  return out;
}

// PNG (data URL) de la figura; lo usan "Guardar imagen" y las herramientas.
function figureDataURL() {
  return figureCanvas().toDataURL("image/png");
}

// Se pide la imagen y se genera al final del siguiente cuadro, cuando el
// lienzo WEBGL acaba de dibujarse (así su contenido está completo).
function saveFigure() {
  ui.pendingSave = true;
}

function downloadFigure() {
  const a = document.createElement("a");
  a.download = "geometria_diferencial.png";
  a.href = figureDataURL();
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ANIMACIÓN DE LA DEFORMACIÓN DEL HELICOIDE (v0.8)
   El botón «Animar θ» mueve θ entre 0° y 90° (ida y vuelta). Es un
   temporizador de la INTERFAZ: cada paso llama a setParam (sección 6),
   que recalcula la malla como si se moviera el deslizador; draw() sigue
   sin hacer cálculo geométrico. */
const THETA_STEP_DEG = 2.5;
const THETA_STEP_MS = 90;
let thetaTimer = null;
let thetaDir = 1;

function stopThetaAnimation() {
  if (thetaTimer !== null) clearInterval(thetaTimer);
  thetaTimer = null;
  if (ui.thetaBtn) ui.thetaBtn.html("▶ Animar θ");
}

function toggleThetaAnimation() {
  if (thetaTimer !== null) {
    stopThetaAnimation();
    return;
  }
  ui.thetaBtn.html("■ Detener");
  thetaTimer = setInterval(() => {
    if (state.surfaceId !== "helicoid") {
      stopThetaAnimation();
      return;
    }
    let th = state.params.theta + thetaDir * THETA_STEP_DEG;
    if (th >= 90) { th = 90; thetaDir = -1; }
    if (th <= 0) { th = 0; thetaDir = 1; }
    setParam("theta", th);
    const ctl = ui.paramCtl && ui.paramCtl.theta;
    if (ctl) {
      ctl.slider.value(th);
      ctl.tag.html(fmt6(th));
    }
  }, THETA_STEP_MS);
}

// ====================================================================
// 9. CICLO DE VIDA DE P5
// ====================================================================

/* LIENZO ADAPTABLE (v0.7)
   El lienzo ocupa todo el ancho de su columna (entre CANVAS_MIN_W y
   CANVAS_MAX_W) y su alto sigue la proporción CANVAS_ASPECT, sin pasar
   del 72 % del alto de la ventana. Tras cambiar el tamaño se llama a
   setViewport (sección 6): la cámara, la proyección y el clic usan el
   mismo factor, así que siguen coincidiendo. */
function fitCanvas() {
  const avail = ui.canvasHolder.elt.clientWidth || CANVAS_W;
  const w = Math.round(Math.max(CANVAS_MIN_W, Math.min(CANVAS_MAX_W, avail)));
  const hMax = Math.max(CANVAS_MIN_H, Math.min(CANVAS_MAX_H, 0.72 * window.innerHeight));
  const h = Math.round(Math.max(CANVAS_MIN_H, Math.min(hMax, CANVAS_ASPECT * w)));
  setCanvasSize(w, h);
}

// Fija el tamaño del lienzo (también lo usan las herramientas de
// exportación de figuras, con un tamaño fijo).
function setCanvasSize(w, h) {
  if (w !== width || h !== height) resizeCanvas(w, h);
  setViewport(w, h);
}

function setup() {
  const cnv = createCanvas(CANVAS_W, CANVAS_H, WEBGL);
  buildUI();
  // El lienzo se mueve dentro de su recuadro del visor (DOM puro: igual
  // en p5 1.x y 2.x).
  const cnvEl = (cnv && (cnv.elt || cnv.canvas)) || document.querySelector("canvas");
  ui.canvasHolder.elt.appendChild(cnvEl);
  fitCanvas();
  selectScene("free"); // cálculo inicial (una sola vez)
}

function windowResized() {
  fitCanvas();
}

function draw() {
  refreshGeometry(); // graba geometría nueva solo si cambió (antes de transformar)
  background(COLORS.background[0], COLORS.background[1], COLORS.background[2]);
  renderScene();
  if (ui.pendingSave) {
    ui.pendingSave = false;
    downloadFigure(); // el lienzo acaba de dibujarse: la imagen está completa
  }
  advanceAnimation();

  // FPS medidos por p5, actualizados cada 15 cuadros.
  if (frameCount % 15 === 0) {
    state.fps = frameRate();
    ui.fps.html(versionTag() + " · FPS: " + state.fps.toFixed(0) + " · malla " + state.res + " × " + state.res +
      " · lienzo " + width + " × " + height);
  }
  refreshPanel();
}

function keyPressed() {
  if (key === "l" || key === "L") launchTrajectory();
  if (key === "b" || key === "B") clearTrajectory();
  if (key === "s" || key === "S") saveFigure();
  if (key === "r" || key === "R") resetView();
}

// ---------- Ratón: girar, acercar y elegir el punto ----------
// Solo cuentan los gestos que EMPIEZAN sobre el lienzo (así mover un
// deslizador de la página no gira la vista).

function mouseOnCanvas() {
  return mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
}

function mousePressed() {
  if (!mouseOnCanvas()) return;
  state.drag = { startX: mouseX, startY: mouseY, lastX: mouseX, lastY: mouseY, moved: 0 };
}

function mouseDragged() {
  const d = state.drag;
  if (!d) return;
  const dx = mouseX - d.lastX;
  const dy = mouseY - d.lastY;
  d.moved = Math.max(d.moved, Math.abs(mouseX - d.startX) + Math.abs(mouseY - d.startY));
  d.lastX = mouseX;
  d.lastY = mouseY;
  if (d.moved >= CLICK_TOLERANCE_PX) rotateView(dx, dy);
}

function mouseReleased() {
  const d = state.drag;
  state.drag = null;
  if (!d) return;
  if (d.moved < CLICK_TOLERANCE_PX && pickAt(mouseX, mouseY, width, height)) syncProbeSliders();
}

function mouseWheel(event) {
  if (!mouseOnCanvas()) return; // fuera del lienzo la página se desplaza normal
  zoomView(Math.exp(-event.deltaY * 0.001));
  return false; // sobre el lienzo, la rueda hace zoom y no desplaza la página
}


// ============================================================
// ADAPTACIÓN PARA LA PÁGINA
// Contenido original de index.html y style.css, que la página no
// carga como archivos separados. No cambia la física.
// ============================================================
{
  const lienzoBase = document.getElementById('canvas');
  if (lienzoBase) lienzoBase.remove();
}
