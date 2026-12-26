/*********************
 *** CAIDA GEODESICA EN KERR *********
 *********************
 * Autor: Tomás Uberney Gómez González
 * Institución: Universidad de Antioquia                                *
 * Curso: Laboratorio avanzado 3  2026-2                            *
 *********************/

/*
 * LIBRERIAS NECESARIAS
 *   - p5.js 1.9.4 (solo el núcleo: p5.min.js, incluye las funciones DOM
 *     createSlider, createButton, createSelect, createCheckbox).
 *     https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.4/p5.min.js
 *   - No usa p5.sound ni otras librerías.
 * IMAGENES
 *   - La simulación no carga imágenes: todo (estrellas, horizontes,
 *     ergosfera, órbitas, gráficas) se dibuja con primitivas de p5.
 *   - El icono del proyecto (icono.png, 400x400) va aparte.
 * ARCHIVOS
 *   - index.html  (carga p5 y este archivo)
 *   - style.css   (estilos de la página y de los controles)
 *   - sketch.js   (este archivo)
 *
 * FISICA (unidades geométricas G = c = M = 1)
 *   Métrica de Kerr en coordenadas de Boyer-Lindquist (t, r, θ, φ).
 *   Constantes de movimiento por unidad de masa: E (energía), L (momento
 *   angular axial) y Q (constante de Carter). Con el tiempo de Mino λ
 *   (dτ = Σ dλ) las ecuaciones se separan:
 *       (dr/dλ)²  = R(r) = P² − Δ [ r² + (L − aE)² + Q ]
 *       (du/dλ)²  = U(u) = Q(1−u²) − u² [ a²(1−E²)(1−u²) + L² ],  u = cos θ
 *       dφ/dλ     = L/sin²θ − aE + aP/Δ
 *       dt/dλ     = −a(aE sin²θ − L) + (r²+a²) P/Δ
 *   con P = E(r²+a²) − aL,  Δ = r² − 2r + a²,  Σ = r² + a² cos²θ.
 *   Se integra la forma de segundo orden d²r/dλ² = R'(r)/2 y
 *   d²u/dλ² = U'(u)/2 (sin problemas en los puntos de retorno) con RK4.
 *   Para cruzar el horizonte se usa el ángulo de Kerr entrante
 *   dφ̃ = dφ + (a/Δ) dr, que es regular en r = r+.
 */

// ====================== ESTADO GLOBAL ======================
let a = 0.9;                 // parámetro de giro a = J/M (M = 1)
let particulas = [];         // partículas lanzadas
let trazadores = [];         // marcadores del arrastre de marcos (ZAMO)
let estrellas = [];          // fondo
let geom = {};               // curvas precalculadas del espacio-tiempo
let camAz = -0.55;           // azimut de la cámara (rad)
let camEl = 0.95;            // elevación de la cámara (rad), π/2 = vista polar
let zoom = 1.0;
let pausa = false;
let modoTiempo = 'tau';      // 'tau' = tiempo propio, 't' = tiempo coordenado
let seleccion = -1;          // índice de la partícula seleccionada
let ui = {};                 // controles DOM
let lay = {};                // distribución del lienzo
let cuadro = 0;
let arrastrando = false, arrX = 0, arrY = 0, movido = 0;
let mostrar = { ergo: true, horiz: true, isco: true, arrastre: true, malla: true };
let contadorColor = 0;
let aviso = '';
let avisoTiempo = 0;

const PALETA = [
  [255, 190, 90], [110, 205, 255], [255, 120, 160], [150, 240, 160],
  [200, 160, 255], [255, 235, 130], [120, 255, 230], [255, 150, 110], [180, 200, 255]
];
const MAX_ESTELA = 2200;
const MAX_HIST = 1600;

// ====================== FISICA: ESPACIO-TIEMPO ======================
function horizonteExt(aa) { return 1 + Math.sqrt(1 - aa * aa); }
function horizonteInt(aa) { return 1 - Math.sqrt(1 - aa * aa); }
function radioErgo(aa, th) { let c = Math.cos(th); return 1 + Math.sqrt(1 - aa * aa * c * c); }

// Órbita circular ecuatorial más interna estable (Bardeen, Press y Teukolsky 1972)
// s = +1 prógrada (gira con el agujero), s = -1 retrógrada
function radioISCO(aa, s) {
  let A = Math.abs(aa);
  let z1 = 1 + Math.cbrt(1 - A * A) * (Math.cbrt(1 + A) + Math.cbrt(1 - A));
  let z2 = Math.sqrt(3 * A * A + z1 * z1);
  return 3 + z2 - s * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
}
// Órbita circular de fotones en el ecuador
function radioFoton(aa, s) { let A = Math.abs(aa); return 2 * (1 + Math.cos(2 / 3 * Math.acos(-s * A))); }
// Órbita circular marginalmente ligada (E = 1)
function radioMB(aa, s) { let A = Math.abs(aa); return 2 - s * A + 2 * Math.sqrt(1 - s * A); }

// E, L y Ω de la órbita circular ecuatorial de radio r. Devuelve null si no existe.
function orbitaCircular(aa, r, s) {
  let A = Math.abs(aa);
  let sg = (aa < 0) ? -1 : 1;
  let sr = Math.sqrt(r);
  let q = r * sr - 3 * sr + 2 * s * A;
  if (q <= 0) return null;
  let den = Math.pow(r, 0.75) * Math.sqrt(q);
  let E = (r * sr - 2 * sr + s * A) / den;
  let L = s * (r * r - 2 * s * A * sr + A * A) / den;
  let Om = s / (r * sr + s * A);
  return { E: E, L: sg * L, Om: sg * Om };
}

// Velocidad angular del observador de momento angular nulo (ZAMO), ω = −g_tφ/g_φφ
function omegaZAMO(r, th) {
  let s2 = Math.sin(th) * Math.sin(th);
  let D = r * r - 2 * r + a * a;
  let A = (r * r + a * a) * (r * r + a * a) - a * a * D * s2;
  return 2 * a * r / A;
}
// Rango de Ω = dφ/dt permitido a cualquier observador (cono de luz) en el ecuador
function rangoOmega(r) {
  let D = r * r - 2 * r + a * a;
  let A = (r * r + a * a) * (r * r + a * a) - a * a * D;
  let gtt = -(1 - 2 / r);
  let gtp = -2 * a / r;
  let gpp = A / (r * r);
  let w = -gtp / gpp;
  let disc = w * w - gtt / gpp;
  if (disc < 0) disc = 0;
  return { w: w, min: w - Math.sqrt(disc), max: w + Math.sqrt(disc) };
}

// ====================== FISICA: GEODESICAS ======================
function funcR(r, E, L, Q) {
  let P = E * (r * r + a * a) - a * L;
  let D = r * r - 2 * r + a * a;
  let K = Q + (L - a * E) * (L - a * E);
  return P * P - D * (r * r + K);
}
function funcRp(r, E, L, Q) {
  let P = E * (r * r + a * a) - a * L;
  let D = r * r - 2 * r + a * a;
  let K = Q + (L - a * E) * (L - a * E);
  return 4 * E * r * P - (2 * r - 2) * (r * r + K) - 2 * r * D;
}
function funcU(u, E, L, Q) {
  let b = a * a * (1 - E * E);
  return Q * (1 - u * u) - u * u * (b * (1 - u * u) + L * L);
}
function funcUp(u, E, L, Q) {
  let b = a * a * (1 - E * E);
  return -2 * Q * u - 2 * b * u + 4 * b * u * u * u - 2 * L * L * u;
}

// Potencial efectivo V+(r): energía mínima para estar en r (raíz mayor de R = 0)
function potencialV(r, L, Q) {
  let D = r * r - 2 * r + a * a;
  let Aq = (r * r + a * a) * (r * r + a * a) - a * a * D;
  let Bq = 2 * a * L * r;
  let Cq = a * a * L * L - D * (r * r + L * L + Q);
  let disc = Bq * Bq - Aq * Cq;
  if (disc < 0) disc = 0;
  return (Bq + Math.sqrt(disc)) / Aq;
}

// Derivadas respecto al tiempo de Mino. y = [r, dr/dλ, u, du/dλ, φ̃ (Kerr entrante), t, τ, φ (BL)]
function derivadas(y, E, L, Q) {
  let r = y[0], pr = y[1], u = y[2], pu = y[3];
  let D = r * r - 2 * r + a * a;
  let s2 = Math.max(1 - u * u, 1e-10);
  let P = E * (r * r + a * a) - a * L;
  let K = Q + (L - a * E) * (L - a * E);
  let X;
  if (pr < 0 || D < 1e-6) {
    // forma regular de (P + dr/dλ)/Δ para movimiento entrante
    let Rv = Math.max(P * P - D * (r * r + K), 0);
    X = (r * r + K) / Math.max(P + Math.sqrt(Rv), 1e-12);
  } else {
    X = (P + pr) / D;
  }
  let dphi = L / s2 - a * E + a * X;
  let dt = (D > 1e-9) ? (-a * (a * E * s2 - L) + (r * r + a * a) * P / D) : 0;
  let dphiBL = (D > 1e-9) ? (L / s2 - a * E + a * P / D) : 0;
  return [pr, 0.5 * funcRp(r, E, L, Q), pu, 0.5 * funcUp(u, E, L, Q), dphi, dt, r * r + a * a * u * u, dphiBL];
}

function pasoRK4(p, h) {
  let y = p.y, n = y.length;
  let k1 = derivadas(y, p.E, p.L, p.Q);
  let y2 = [], y3 = [], y4 = [];
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * h * k1[i];
  let k2 = derivadas(y2, p.E, p.L, p.Q);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * h * k2[i];
  let k3 = derivadas(y3, p.E, p.L, p.Q);
  for (let i = 0; i < n; i++) y4[i] = y[i] + h * k3[i];
  let k4 = derivadas(y4, p.E, p.L, p.Q);
  for (let i = 0; i < n; i++) y[i] = y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
}

// Velocidad angular vista desde el infinito Ω = dφ/dt (coordenadas BL, fuera del horizonte)
function omegaParticula(p) {
  let r = p.y[0], u = p.y[2];
  let D = r * r - 2 * r + a * a;
  if (D < 1e-5) return NaN;
  let s2 = Math.max(1 - u * u, 1e-10);
  let P = p.E * (r * r + a * a) - a * p.L;
  let dphi = p.L / s2 - a * p.E + a * P / D;
  let dt = -a * (a * p.E * s2 - p.L) + (r * r + a * a) * P / D;
  return dphi / dt;
}

// Coordenadas cartesianas de Kerr-Schild: x + i y = (r + i a) sinθ e^{iφ̃}, z = r cosθ
// Con el reloj t se usa el φ de Boyer-Lindquist en la misma fórmula (imagen del observador lejano)
function aCartesiano(r, u, ph) {
  let s = Math.sqrt(Math.max(1 - u * u, 0));
  return [s * (r * Math.cos(ph) - a * Math.sin(ph)), s * (r * Math.sin(ph) + a * Math.cos(ph)), r * u];
}

// ====================== PARTICULAS ======================
function crearParticula(r0, th0, E, L, Q, dir, nombre) {
  let rp = horizonteExt(a);
  if (r0 <= rp * 1.0005) return { error: 'r0 debe estar fuera del horizonte (r0 > ' + rp.toFixed(3) + ').' };
  let u0 = Math.cos(th0);
  let R0 = funcR(r0, E, L, Q);
  let escala = Math.max(1, r0 * r0 * r0 * r0);
  if (R0 < -1e-9 * escala) return { error: 'Región radial prohibida: R(r0) < 0. Suba E o active "E desde reposo".' };
  let U0 = funcU(u0, E, L, Q);
  if (U0 < -1e-9) return { error: 'Movimiento polar prohibido: Θ(θ0) < 0. Aumente Q o acerque θ0 al ecuador.' };
  let p = {
    E: E, L: L, Q: Q, nombre: nombre || '',
    y: [r0, dir * Math.sqrt(Math.max(R0, 0)), u0, (u0 > 1e-9 ? -1 : 1) * Math.sqrt(Math.max(U0, 0)), 0, 0, 0, 0],
    col: PALETA[contadorColor % PALETA.length],
    tr: [], hist: [], histOm: [], eventos: [],
    dentro: false, enErgo: false, fin: false, motivo: '', signoPr: dir, congelada: false,
    r0: r0, th0: th0, tInf: false, tHorizonte: NaN, tauHorizonte: NaN
  };
  contadorColor++;
  let d = derivadas(p.y, E, L, Q);
  if (d[5] <= 0) return { error: 'La configuración da dt/dτ ≤ 0 (trayectoria hacia el pasado). Cambie E o L.' };
  p.enErgo = r0 < radioErgo(a, th0);
  p.analisis = analizarDestino(p);
  p.tr.push([r0, u0, 0, 0, false]);
  p.hist.push([0, r0, 0]);
  registrarEvento(p, 'Lanzada en r = ' + r0.toFixed(3) + ', θ = ' + degrees(th0).toFixed(1) + '°');
  if (p.enErgo) registrarEvento(p, 'Arranca dentro de la ergosfera');
  return p;
}

// Busca los puntos de retorno radiales de R(r)
function analizarDestino(p) {
  let rp = horizonteExt(a), r0 = p.r0, E = p.E, L = p.L, Q = p.Q;
  let res = { peri: NaN, apo: NaN, captura: false, escapa: false };
  let r = r0 * (1 - 1e-6);
  let paso = Math.max(r0 * 0.0005, 0.0005);
  let encontrado = false;
  while (r > rp) {
    if (funcR(r, E, L, Q) < 0) { res.peri = r; encontrado = true; break; }
    r -= paso;
  }
  if (!encontrado) res.captura = true;
  r = r0 * (1 + 1e-6);
  encontrado = false;
  while (r < 2000) {
    if (funcR(r, E, L, Q) < 0) { res.apo = r; encontrado = true; break; }
    r += Math.max(r * 0.0005, 0.0005);
  }
  if (!encontrado) res.escapa = true;
  return res;
}

function registrarEvento(p, txt) {
  if (p.eventos.length > 80) return;
  p.eventos.push('τ = ' + p.y[6].toFixed(2) + ' · ' + txt);
}

function radioFinal() {
  let rm = horizonteInt(a);
  return Math.max(rm * 1.02 + 0.002, 0.04);
}

function avanzar(p, objetivo) {
  if (p.fin) return;
  if (modoTiempo === 't' && p.dentro) return;   // ya cruzó: no tiene imagen en t
  let rp = horizonteExt(a);
  if (modoTiempo === 't' && p.congelada) {
    // corrimiento al rojo infinito: el observador lejano la ve pegada a r+ girando con Ω_H
    p.y[5] += objetivo;
    p.y[7] += a / (2 * rp) * objetivo;
    return;
  }
  p.congelada = false;
  let acum = 0, n = 0;
  let rFin = radioFinal();
  while (acum < objetivo && n < 3000) {
    let r = p.y[0], u = p.y[2];
    let sig = r * r + a * a * u * u;
    let hTau = 0.006 * Math.pow(Math.max(r, 0.6), 1.5);
    let hl = hTau / sig;
    if (modoTiempo === 't') {
      let d = derivadas(p.y, p.E, p.L, p.Q);
      if (d[5] > 0) hl = Math.min(hl, hTau / d[5]);
    }
    let tAnt = p.y[5], tauAnt = p.y[6], prAnt = p.y[1], phAnt = p.y[7];
    pasoRK4(p, hl);
    n++;
    if (p.dentro) { p.y[5] = tAnt; p.y[7] = phAnt; }   // t y φ de BL no están definidos dentro
    acum += (modoTiempo === 't') ? (p.y[5] - tAnt) : (p.y[6] - tauAnt);
    postPaso(p, prAnt, rp, rFin);
    if (p.fin) break;
    if (modoTiempo === 't' && p.dentro) break;
    if (modoTiempo === 't' && p.y[0] - rp < 2e-6 * rp && p.y[1] < 0) {
      p.congelada = true;
      registrarEvento(p, 'Congelada en r+ para el observador lejano (corrimiento al rojo → ∞)');
      break;
    }
  }
}

function postPaso(p, prAnt, rp, rFin) {
  let y = p.y;
  if (y[2] > 1) { y[2] = 1; y[3] = -Math.abs(y[3]); }
  if (y[2] < -1) { y[2] = -1; y[3] = Math.abs(y[3]); }
  let r = y[0];
  // proyección sobre la ligadura (corrige la deriva numérica lejos de los retornos)
  let Rv = funcR(r, p.E, p.L, p.Q);
  if (p.dentro) {
    y[1] = -Math.sqrt(Math.max(Rv, 0));
  } else if (Rv > 1e-5 * Math.max(1, r * r * r * r) && Math.abs(y[1]) > 0) {
    y[1] = Math.sign(y[1]) * Math.sqrt(Rv);
  }
  let Uv = funcU(y[2], p.E, p.L, p.Q);
  if (Uv > 1e-4 && Math.abs(y[3]) > 0) y[3] = Math.sign(y[3]) * Math.sqrt(Uv);

  // eventos
  if (!p.dentro && Math.sign(y[1]) !== Math.sign(prAnt) && prAnt !== 0) {
    registrarEvento(p, (y[1] > 0 ? 'Periastro' : 'Apoastro') + ' en r = ' + r.toFixed(3) + ', φ = ' + degrees(y[7]).toFixed(1) + '°');
  }
  if (!p.dentro && p.uAnt !== undefined && p.Q > 0 && Math.sign(y[2]) !== Math.sign(p.uAnt) && p.uAnt !== 0) {
    registrarEvento(p, 'Nodo ' + (y[2] < 0 ? 'descendente' : 'ascendente') + ' en φ = ' + degrees(y[7]).toFixed(1) + '°');
  }
  p.uAnt = y[2];
  let th = Math.acos(y[2]);
  let ergo = r < radioErgo(a, th);
  if (ergo !== p.enErgo) {
    registrarEvento(p, ergo ? 'Entra en la ergosfera (r = ' + r.toFixed(3) + ')' : 'Sale de la ergosfera');
    p.enErgo = ergo;
  }
  if (!p.dentro && r < rp) {
    p.dentro = true;
    p.tauHorizonte = y[6];
    p.tHorizonte = y[5];
    registrarEvento(p, 'Cruza el horizonte de eventos r+ (t de BL → ∞)');
  }
  if (r <= rFin) {
    p.fin = true;
    p.motivo = (a === 0 || horizonteInt(a) < 0.02) ? 'Llega a r ≈ 0 (singularidad)' : 'Llega al horizonte interno r− (de Cauchy)';
    registrarEvento(p, p.motivo);
  }
  if (r > Math.max(4 * p.r0, 150)) {
    p.fin = true;
    p.motivo = 'Escapa hacia el infinito';
    registrarEvento(p, p.motivo);
  }
  // estela
  let c = aCartesiano(r, y[2], y[4]);
  let ult = p.tr[p.tr.length - 1];
  let cu = aCartesiano(ult[0], ult[1], ult[2]);
  let dx = c[0] - cu[0], dy = c[1] - cu[1], dz = c[2] - cu[2];
  let dBL = Math.abs(y[7] - ult[3]) * r;
  if (dx * dx + dy * dy + dz * dz > 0.0016 * Math.max(1, r * 0.3) || dBL > 0.05) {
    p.tr.push([r, y[2], y[4], y[7], p.dentro]);
    if (p.tr.length > MAX_ESTELA) p.tr.splice(0, Math.floor(MAX_ESTELA / 4));   // olvida el tramo más antiguo
  }
  // historia para las gráficas
  let h = p.hist[p.hist.length - 1];
  if (y[6] - h[0] > 0.05 || Math.abs(r - h[1]) > 0.02) {
    p.hist.push([y[6], r, p.dentro ? NaN : y[5]]);
    if (p.hist.length > MAX_HIST) diezmar(p.hist);
    if (!p.dentro) {
      let om = omegaParticula(p);
      if (isFinite(om)) {
        p.histOm.push([r, om]);
        if (p.histOm.length > MAX_HIST) diezmar(p.histOm);
      }
    }
  }
}

// quita uno de cada dos puntos antiguos para limitar la memoria
function diezmar(arr) {
  let mitad = Math.floor(arr.length / 2);
  let nuevo = [];
  for (let i = 0; i < mitad; i += 2) nuevo.push(arr[i]);
  for (let i = mitad; i < arr.length; i++) nuevo.push(arr[i]);
  arr.length = 0;
  for (let i = 0; i < nuevo.length; i++) arr.push(nuevo[i]);
}

function lanzar(r0, th0, E, L, Q, dir, nombre) {
  let p = crearParticula(r0, th0, E, L, Q, dir, nombre);
  if (p.error) { mostrarAviso(p.error); return null; }
  particulas.push(p);
  if (particulas.length > 12) particulas.shift();
  seleccion = particulas.length - 1;
  return p;
}

// ====================== GEOMETRIA PRECALCULADA ======================
function prepararGeometria() {
  geom = {};
  let rp = horizonteExt(a), rm = horizonteInt(a);
  geom.rp = rp; geom.rm = rm;
  geom.iscoP = radioISCO(a, 1); geom.iscoR = radioISCO(a, -1);
  geom.fotP = radioFoton(a, 1); geom.fotR = radioFoton(a, -1);
  geom.mbP = radioMB(a, 1); geom.mbR = radioMB(a, -1);
  // muestras de superficies para siluetas
  geom.horMuestras = []; geom.ergoMuestras = []; geom.intMuestras = [];
  for (let i = 0; i <= 24; i++) {
    let th = PI * i / 24;
    for (let j = 0; j < 24; j++) {
      let ph = TWO_PI * j / 24;
      geom.horMuestras.push(aCartesiano(rp, Math.cos(th), ph));
      geom.ergoMuestras.push(aCartesiano(radioErgo(a, th), Math.cos(th), ph));
      geom.intMuestras.push(aCartesiano(rm, Math.cos(th), ph));
    }
  }
  // meridianos y paralelos de la ergosfera
  geom.ergoLineas = [];
  for (let j = 0; j < 12; j++) {
    let ph = TWO_PI * j / 12, linea = [];
    for (let i = 0; i <= 40; i++) {
      let th = PI * i / 40;
      linea.push(aCartesiano(radioErgo(a, th), Math.cos(th), ph));
    }
    geom.ergoLineas.push(linea);
  }
  let lat = [PI / 6, PI / 3, PI / 2, 2 * PI / 3, 5 * PI / 6];
  for (let k = 0; k < lat.length; k++) {
    let linea = [];
    for (let j = 0; j <= 64; j++) linea.push(aCartesiano(radioErgo(a, lat[k]), Math.cos(lat[k]), TWO_PI * j / 64));
    geom.ergoLineas.push(linea);
  }
  geom.anillo = function (r) {
    let linea = [];
    for (let j = 0; j <= 120; j++) linea.push(aCartesiano(r, 0, TWO_PI * j / 120));
    return linea;
  };
  geom.anIscoP = geom.anillo(geom.iscoP);
  geom.anIscoR = geom.anillo(geom.iscoR);
  geom.anFotP = geom.anillo(geom.fotP);
  geom.anFotR = geom.anillo(geom.fotR);
  geom.anInt = geom.anillo(Math.max(rm, 0.01));
  geom.anHor = geom.anillo(rp);
  // malla del plano ecuatorial
  geom.malla = [];
  for (let r = 4; r <= 24; r += 4) geom.malla.push(geom.anillo(r));
  for (let j = 0; j < 12; j++) {
    let ph = TWO_PI * j / 12;
    geom.malla.push([aCartesiano(rp, 0, ph), aCartesiano(26, 0, ph)]);
  }
}

function crearTrazadores() {
  trazadores = [];
  let rp = horizonteExt(a);
  for (let i = 0; i < 320; i++) {
    let s = Math.random();
    trazadores.push({ r: rp * 1.02 + (11 - rp) * s * s, ph: Math.random() * TWO_PI });
  }
}

function moverTrazadores(dt) {
  for (let i = 0; i < trazadores.length; i++) {
    let t = trazadores[i];
    t.ph += omegaZAMO(t.r, HALF_PI) * dt;
  }
}

function crearEstrellas() {
  estrellas = [];
  for (let i = 0; i < 280; i++) {
    estrellas.push([Math.random(), Math.random(), 40 + Math.random() * 150, Math.random() < 0.08 ? 2.2 : 1.1]);
  }
}

// ====================== CAMARA Y PROYECCION ======================
function proyectar(x, y, z) {
  let ca = Math.cos(camAz), sa = Math.sin(camAz), ce = Math.cos(camEl), se = Math.sin(camEl);
  let x1 = x * ca + y * sa;
  let y1 = -x * sa + y * ca;
  let sx = x1;
  let sy = y1 * se + z * ce;
  let prof = -y1 * ce + z * se;
  return [lay.cx + sx * lay.esc, lay.cy - sy * lay.esc, prof];
}

// Envolvente convexa (cadena monótona de Andrew) para las siluetas
function envolvente(pts) {
  pts.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
  let cruz = function (o, p, q) { return (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]); };
  let inf = [], sup = [];
  for (let i = 0; i < pts.length; i++) {
    while (inf.length >= 2 && cruz(inf[inf.length - 2], inf[inf.length - 1], pts[i]) <= 0) inf.pop();
    inf.push(pts[i]);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    while (sup.length >= 2 && cruz(sup[sup.length - 2], sup[sup.length - 1], pts[i]) <= 0) sup.pop();
    sup.push(pts[i]);
  }
  inf.pop(); sup.pop();
  return inf.concat(sup);
}

function silueta(muestras) {
  let pts = [];
  for (let i = 0; i < muestras.length; i++) {
    let m = muestras[i];
    pts.push(proyectar(m[0], m[1], m[2]));
  }
  return envolvente(pts);
}

// Dibuja una curva 3D solo con los segmentos de la capa pedida
function curva3D(linea, capa) {
  let ant = proyectar(linea[0][0], linea[0][1], linea[0][2]);
  for (let i = 1; i < linea.length; i++) {
    let p = proyectar(linea[i][0], linea[i][1], linea[i][2]);
    let prof = (p[2] + ant[2]) / 2;
    if ((capa === 'atras' && prof < 0) || (capa === 'frente' && prof >= 0)) line(ant[0], ant[1], p[0], p[1]);
    ant = p;
  }
}

// ====================== DIBUJO: VISTA 3D ======================
function dibujarVista() {
  let x0 = lay.vx, y0 = lay.vy, w = lay.vw, h = lay.vh;
  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(x0, y0, w, h);
  drawingContext.clip();
  noStroke();
  fill(6, 8, 16);
  rect(x0, y0, w, h);
  for (let i = 0; i < estrellas.length; i++) {
    let s = estrellas[i];
    fill(220, 225, 255, s[2]);
    circle(x0 + s[0] * w, y0 + s[1] * h, s[3]);
  }
  lay.cx = x0 + w / 2;
  lay.cy = y0 + h / 2;
  lay.esc = Math.min(w, h) / 28 * zoom;

  dibujarCapa('atras');
  dibujarSiluetas();
  dibujarCapa('frente');
  dibujarInteriores();
  dibujarParticulas();
  dibujarEtiquetas();
  drawingContext.restore();
  dibujarHUD();
  pop();
}

function dibujarCapa(capa) {
  noFill();
  if (mostrar.malla) {
    stroke(90, 110, 160, capa === 'atras' ? 34 : 50);
    strokeWeight(1);
    for (let i = 0; i < geom.malla.length; i++) curva3D(geom.malla[i], capa);
  }
  // eje de giro
  let zEje = geom.rp + 3.2;
  stroke(200, 210, 255, 90);
  strokeWeight(1.2);
  curva3D([[0, 0, -zEje], [0, 0, zEje]], capa);
  if (Math.abs(a) > 0.001) {
    let flecha = [];
    let sg = a > 0 ? 1 : -1;
    for (let j = 0; j <= 30; j++) {
      let ang = sg * (j / 30) * 1.6 * PI;
      flecha.push([0.9 * Math.cos(ang), 0.9 * Math.sin(ang), zEje - 0.6]);
    }
    stroke(255, 200, 120, 170);
    strokeWeight(1.6);
    curva3D(flecha, capa);
  }
  if (mostrar.ergo) {
    stroke(255, 160, 70, capa === 'atras' ? 40 : 80);
    strokeWeight(1);
    for (let i = 0; i < geom.ergoLineas.length; i++) curva3D(geom.ergoLineas[i], capa);
  }
  if (mostrar.isco) {
    strokeWeight(1.4);
    stroke(110, 205, 255, 170);
    curva3D(geom.anIscoP, capa);
    stroke(255, 120, 160, 170);
    curva3D(geom.anIscoR, capa);
    drawingContext.setLineDash([4, 4]);
    stroke(110, 205, 255, 110);
    curva3D(geom.anFotP, capa);
    stroke(255, 120, 160, 110);
    curva3D(geom.anFotR, capa);
    drawingContext.setLineDash([]);
  }
  if (mostrar.arrastre) {
    strokeWeight(1.3);
    for (let i = 0; i < trazadores.length; i++) {
      let t = trazadores[i];
      let w = omegaZAMO(t.r, HALF_PI);
      let c1 = aCartesiano(t.r, 0, t.ph);
      let c0 = aCartesiano(t.r, 0, t.ph - w * 3.0);
      let p1 = proyectar(c1[0], c1[1], c1[2]);
      let p0 = proyectar(c0[0], c0[1], c0[2]);
      let prof = (p1[2] + p0[2]) / 2;
      if ((capa === 'atras' && prof < 0) || (capa === 'frente' && prof >= 0)) {
        stroke(140, 230, 255, 30 + Math.min(130, w * 600));
        line(p0[0], p0[1], p1[0], p1[1]);
      }
    }
  }
  for (let k = 0; k < particulas.length; k++) dibujarEstela(particulas[k], capa);
}

function dibujarEstela(p, capa) {
  let n = p.tr.length;
  if (n < 2) return;
  let c = p.col;
  strokeWeight(k_seleccion(p) ? 2.2 : 1.6);
  let enT = modoTiempo === 't';
  let ant = proyectarEstado(p.tr[0][0], p.tr[0][1], enT ? p.tr[0][3] : p.tr[0][2]);
  for (let i = 1; i < n; i++) {
    let q = p.tr[i];
    let dentro = q[4];
    if (enT && dentro) break;
    let pp = proyectarEstado(q[0], q[1], enT ? q[3] : q[2]);
    let capaSeg = dentro ? 'interior' : ((pp[2] + ant[2]) / 2 < 0 ? 'atras' : 'frente');
    if (capaSeg === capa) {
      let alfa = 50 + 205 * i / n;
      if (dentro) stroke(235, 120, 255, alfa * 0.8);
      else stroke(c[0], c[1], c[2], alfa);
      line(ant[0], ant[1], pp[0], pp[1]);
    }
    ant = pp;
  }
}

function k_seleccion(p) { return particulas[seleccion] === p; }

function proyectarEstado(r, u, ph) {
  let c = aCartesiano(r, u, ph);
  return proyectar(c[0], c[1], c[2]);
}

function dibujarSiluetas() {
  if (mostrar.ergo) {
    let s = silueta(geom.ergoMuestras);
    fill(255, 140, 40, 26);
    stroke(255, 170, 80, 110);
    strokeWeight(1.2);
    beginShape();
    for (let i = 0; i < s.length; i++) vertex(s[i][0], s[i][1]);
    endShape(CLOSE);
  }
  let s = silueta(geom.horMuestras);
  drawingContext.shadowColor = 'rgba(255,170,90,0.55)';
  drawingContext.shadowBlur = 22;
  fill(0);
  stroke(255, 215, 170, 200);
  strokeWeight(1.6);
  beginShape();
  for (let i = 0; i < s.length; i++) vertex(s[i][0], s[i][1]);
  endShape(CLOSE);
  drawingContext.shadowBlur = 0;
}

function dibujarInteriores() {
  if (mostrar.horiz && geom.rm > 0.02) {
    let s = silueta(geom.intMuestras);
    noFill();
    drawingContext.setLineDash([3, 4]);
    stroke(235, 120, 255, 120);
    strokeWeight(1);
    beginShape();
    for (let i = 0; i < s.length; i++) vertex(s[i][0], s[i][1]);
    endShape(CLOSE);
    drawingContext.setLineDash([]);
  }
  for (let k = 0; k < particulas.length; k++) dibujarEstela(particulas[k], 'interior');
}

function dibujarParticulas() {
  for (let k = 0; k < particulas.length; k++) {
    let p = particulas[k];
    if (modoTiempo === 't' && p.dentro) { p.pantalla = null; continue; }
    let q = proyectarEstado(p.y[0], p.y[2], modoTiempo === 't' ? p.y[7] : p.y[4]);
    p.pantalla = q;
    noStroke();
    if (p.fin) {
      stroke(p.col[0], p.col[1], p.col[2], 200);
      strokeWeight(1.5);
      line(q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4);
      line(q[0] - 4, q[1] + 4, q[0] + 4, q[1] - 4);
    } else {
      fill(p.col[0], p.col[1], p.col[2], 60);
      circle(q[0], q[1], 16);
      fill(p.col[0], p.col[1], p.col[2]);
      circle(q[0], q[1], 7);
      if (p.dentro) { noFill(); stroke(235, 120, 255); strokeWeight(1.4); circle(q[0], q[1], 12); }
      if (p.congelada) { noFill(); stroke(255, 120, 80, 200); strokeWeight(1.2); circle(q[0], q[1], 12); }
    }
    if (k === seleccion) {
      noFill();
      stroke(255, 255, 255, 180);
      strokeWeight(1);
      circle(q[0], q[1], 22);
    }
  }
}

function etiqueta3D(r, lado, txt, col) {
  let ang = camAz + (lado > 0 ? 0 : PI);
  let c = aCartesiano(r, 0, ang - Math.atan2(a, r));
  let q = proyectar(c[0], c[1], c[2]);
  noStroke();
  fill(col[0], col[1], col[2], 220);
  textSize(10);
  textAlign(lado > 0 ? LEFT : RIGHT, BOTTOM);
  text(txt, q[0] + (lado > 0 ? 3 : -3), q[1] - 2);
}

function dibujarEtiquetas() {
  let sp = (a >= 0) ? 1 : -1;  // lado en el que se rotula lo prógrado
  if (mostrar.isco) {
    etiqueta3D(geom.iscoP, sp, 'ISCO pro ' + geom.iscoP.toFixed(2), [110, 205, 255]);
    etiqueta3D(geom.iscoR, -sp, 'ISCO retro ' + geom.iscoR.toFixed(2), [255, 120, 160]);
  }
  if (mostrar.ergo && camEl < 1.2) {
    let z = radioErgo(a, 0);
    let q = proyectar(0, 0, z);
    noStroke(); fill(255, 170, 80, 200); textSize(10); textAlign(LEFT, BOTTOM);
    text('ergosfera', q[0] + 6, q[1] - 4);
  }
}

function dibujarHUD() {
  let x = lay.vx + 10, y = lay.vy + 16;
  noStroke();
  textSize(11);
  textAlign(LEFT, BASELINE);
  fill(230, 235, 255);
  text('a/M = ' + a.toFixed(3) + '   r+ = ' + geom.rp.toFixed(3) + '   r− = ' + geom.rm.toFixed(3), x, y);
  fill(170, 180, 210);
  text(modoTiempo === 'tau' ? 'Reloj τ propio · ángulo de Kerr entrante φ̃ (cruza r+)' : 'Reloj t lejano · ángulo φ de Boyer-Lindquist (se congela en r+)', x, y + 15);
  if (pausa) { fill(255, 200, 120); text('EN PAUSA', x, y + 30); }
  // leyenda
  let ly = lay.vy + lay.vh - 12;
  let items = [
    [[255, 170, 80], 'ergosfera'], [[255, 215, 170], 'horizonte r+'], [[235, 120, 255], 'r− / interior'],
    [[110, 205, 255], 'ISCO/fotón pro'], [[255, 120, 160], 'ISCO/fotón retro'], [[140, 230, 255], 'arrastre ZAMO']
  ];
  let lx = x;
  textSize(10);
  for (let i = 0; i < items.length; i++) {
    fill(items[i][0][0], items[i][0][1], items[i][0][2]);
    rect(lx, ly - 7, 8, 8);
    fill(190, 198, 225);
    text(items[i][1], lx + 11, ly);
    lx += textWidth(items[i][1]) + 24;
    if (lx > lay.vx + lay.vw - 90 && i < items.length - 1) { lx = x; ly -= 14; }
  }
  if (avisoTiempo > 0) {
    avisoTiempo--;
    let al = Math.min(255, avisoTiempo * 6);
    textSize(12);
    let tw = Math.min(textWidth(aviso) + 20, lay.vw - 20);
    fill(40, 16, 24, al * 0.9);
    rect(lay.vx + 10, lay.vy + 52, tw, 26, 4);
    fill(255, 190, 200, al);
    text(aviso, lay.vx + 20, lay.vy + 69);
  }
}

function mostrarAviso(t) { aviso = t; avisoTiempo = 260; }

// ====================== DIBUJO: GRAFICAS ======================
let G = {};
function pasoBonito(rango, n) {
  let crudo = rango / n;
  let potencia = Math.pow(10, Math.floor(Math.log10(crudo)));
  let f = crudo / potencia;
  let nf = f < 1.5 ? 1 : (f < 3 ? 2 : (f < 7 ? 5 : 10));
  return nf * potencia;
}
function gx(v) { return G.x + G.ml + (v - G.xmin) / (G.xmax - G.xmin) * (G.w - G.ml - G.mr); }
function gy(v) { return G.y + G.h - G.mb - (v - G.ymin) / (G.ymax - G.ymin) * (G.h - G.mt - G.mb); }

function marco(x, y, w, h, xmin, xmax, ymin, ymax, titulo, ex, ey) {
  G = { x: x, y: y, w: w, h: h, xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax, ml: 46, mr: 10, mt: 22, mb: 28 };
  noStroke();
  fill(11, 14, 25);
  rect(x, y, w, h, 4);
  stroke(60, 72, 110);
  strokeWeight(1);
  noFill();
  rect(x + G.ml, y + G.mt, w - G.ml - G.mr, h - G.mt - G.mb);
  textSize(9);
  let px = pasoBonito(xmax - xmin, 5);
  for (let v = Math.ceil(xmin / px) * px; v <= xmax + 1e-9; v += px) {
    stroke(40, 50, 80); line(gx(v), y + G.mt, gx(v), y + h - G.mb);
    noStroke(); fill(140, 150, 185); textAlign(CENTER, TOP);
    text(etqNum(v, px), gx(v), y + h - G.mb + 3);
  }
  let py = pasoBonito(ymax - ymin, 4);
  for (let v = Math.ceil(ymin / py) * py; v <= ymax + 1e-9; v += py) {
    stroke(40, 50, 80); line(x + G.ml, gy(v), x + w - G.mr, gy(v));
    noStroke(); fill(140, 150, 185); textAlign(RIGHT, CENTER);
    text(etqNum(v, py), x + G.ml - 4, gy(v));
  }
  noStroke();
  fill(225, 230, 250);
  textSize(11);
  textAlign(LEFT, TOP);
  text(titulo, x + 8, y + 5);
  fill(150, 160, 195);
  textSize(9);
  textAlign(RIGHT, BOTTOM);
  text(ex, x + w - G.mr, y + h - 2);
  textAlign(LEFT, TOP);
  text(ey, x + G.ml + 4, y + G.mt + 3);
}
function etqNum(v, paso) {
  if (Math.abs(v) < paso * 1e-6) return '0';
  let d = paso >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(paso)));
  return v.toFixed(d);
}
function lineaV(v, col, dash, txt) {
  if (v < G.xmin || v > G.xmax) return;
  stroke(col[0], col[1], col[2], 170);
  strokeWeight(1);
  if (dash) drawingContext.setLineDash([3, 3]);
  line(gx(v), G.y + G.mt, gx(v), G.y + G.h - G.mb);
  drawingContext.setLineDash([]);
  if (txt) {
    noStroke(); fill(col[0], col[1], col[2], 220); textSize(9); textAlign(LEFT, BOTTOM);
    text(txt, gx(v) + 2, G.y + G.h - G.mb - 2);
  }
}
function lineaH(v, col, dash) {
  if (v < G.ymin || v > G.ymax) return;
  stroke(col[0], col[1], col[2], 170);
  strokeWeight(1);
  if (dash) drawingContext.setLineDash([3, 3]);
  line(G.x + G.ml, gy(v), G.x + G.w - G.mr, gy(v));
  drawingContext.setLineDash([]);
}
function bandaErgo() {
  let x1 = gx(Math.max(G.xmin, geom.rp)), x2 = gx(Math.min(2, G.xmax));
  noStroke(); fill(255, 140, 40, 22);
  rect(x1, G.y + G.mt, x2 - x1, G.h - G.mt - G.mb);
}

function rMaximoGrafica() {
  let m = 12;
  for (let i = 0; i < particulas.length; i++) m = Math.max(m, particulas[i].r0 * 1.15);
  m = Math.max(m, ui.r0 ? ui.r0.value() * 1.15 : 12);
  return Math.min(m, 60);
}

function dibujarGraficas() {
  let rmax = rMaximoGrafica();
  dibujarPotencial(lay.g1, rmax);
  dibujarRTiempo(lay.g2);
  dibujarOmega(lay.g3, Math.min(rmax, 20));
}

function curvaPotencial(L, Q, rmin, rmax, N) {
  let pts = [];
  for (let i = 0; i <= N; i++) {
    let r = rmin + (rmax - rmin) * i / N;
    pts.push([r, potencialV(r, L, Q)]);
  }
  return pts;
}

function dibujarPotencial(R, rmax) {
  let rp = geom.rp;
  let sel = particulas[seleccion];
  let lan = valoresLanzamiento();
  let cSel = sel ? curvaPotencial(sel.L, sel.Q, rp, rmax, 300) : null;
  let cLan = curvaPotencial(lan.L, lan.Q, rp, rmax, 300);
  let ymin = 1e9, ymax = -1e9;
  let todas = cSel ? cSel.concat(cLan) : cLan;
  for (let i = 0; i < todas.length; i++) { ymin = Math.min(ymin, todas[i][1]); ymax = Math.max(ymax, todas[i][1]); }
  if (sel) { ymin = Math.min(ymin, sel.E); ymax = Math.max(ymax, sel.E); }
  if (isFinite(lan.E)) { ymin = Math.min(ymin, lan.E); ymax = Math.max(ymax, lan.E); }
  ymin = Math.max(ymin - 0.05, -1.5);
  ymax = Math.min(Math.max(ymax + 0.05, 1.05), Math.max(1.6, (sel ? sel.E : 0) + 0.15));
  marco(R.x, R.y, R.w, R.h, 0, rmax, ymin, ymax, 'Potencial efectivo V(r)  ·  E ≥ V permitido', 'r / M', 'E');
  bandaErgo();
  lineaH(1, [120, 130, 170], true);
  lineaV(rp, [255, 215, 170], false, 'r+');
  lineaV(geom.iscoP, [110, 205, 255], true, 'ISCO');
  lineaV(geom.iscoR, [255, 120, 160], true, 'ISCO');
  // configuración de lanzamiento (línea discontinua)
  noFill();
  stroke(230, 235, 255, 120);
  strokeWeight(1);
  drawingContext.setLineDash([4, 3]);
  trazar(cLan);
  drawingContext.setLineDash([]);
  if (sel) {
    // región permitida
    for (let i = 0; i < cSel.length; i += 2) {
      if (sel.E >= cSel[i][1]) {
        stroke(sel.col[0], sel.col[1], sel.col[2], 26);
        line(gx(cSel[i][0]), gy(Math.max(cSel[i][1], ymin)), gx(cSel[i][0]), gy(Math.min(sel.E, ymax)));
      }
    }
    noFill();
    stroke(sel.col[0], sel.col[1], sel.col[2]);
    strokeWeight(1.8);
    trazar(cSel);
    stroke(sel.col[0], sel.col[1], sel.col[2], 200);
    strokeWeight(1);
    lineaHcolor(sel.E, sel.col);
    if (!sel.dentro) {
      noStroke(); fill(255);
      circle(gx(sel.y[0]), gy(constrain(sel.E, ymin, ymax)), 7);
    }
  }
  noStroke(); fill(150, 160, 195); textSize(9); textAlign(RIGHT, TOP);
  text('línea discontinua: parámetros de lanzamiento', R.x + R.w - G.mr - 4, R.y + G.mt + 3);
}
function lineaHcolor(v, c) {
  if (v < G.ymin || v > G.ymax) return;
  stroke(c[0], c[1], c[2], 200);
  line(G.x + G.ml, gy(v), G.x + G.w - G.mr, gy(v));
}
function trazar(pts) {
  beginShape();
  for (let i = 0; i < pts.length; i++) {
    let v = pts[i][1];
    if (v < G.ymin || v > G.ymax || !isFinite(v)) { endShape(); beginShape(); continue; }
    vertex(gx(pts[i][0]), gy(v));
  }
  endShape();
}

function dibujarRTiempo(R) {
  let tmax = 10, rmx = 6;
  for (let k = 0; k < particulas.length; k++) {
    let p = particulas[k];
    for (let i = 0; i < p.hist.length; i++) {
      let h = p.hist[i];
      tmax = Math.max(tmax, h[0]);
      if (isFinite(h[2])) tmax = Math.max(tmax, h[2]);
      rmx = Math.max(rmx, h[1]);
    }
  }
  rmx = Math.min(rmx * 1.08, 80);
  marco(R.x, R.y, R.w, R.h, 0, tmax * 1.03, 0, rmx, 'Radio vs tiempo  ·  — r(τ) propio   ··· r(t) coordenado', 'tiempo / M', 'r');
  bandaErgoH();
  lineaH(geom.rp, [255, 215, 170], false);
  lineaH(geom.rm, [235, 120, 255], true);
  noFill();
  for (let k = 0; k < particulas.length; k++) {
    let p = particulas[k];
    stroke(p.col[0], p.col[1], p.col[2]);
    strokeWeight(k === seleccion ? 1.8 : 1.2);
    beginShape();
    for (let i = 0; i < p.hist.length; i++) vertex(gx(p.hist[i][0]), gy(Math.min(p.hist[i][1], rmx)));
    endShape();
    drawingContext.setLineDash([2, 3]);
    stroke(p.col[0], p.col[1], p.col[2], 170);
    beginShape();
    for (let i = 0; i < p.hist.length; i++) {
      if (!isFinite(p.hist[i][2])) break;
      vertex(gx(p.hist[i][2]), gy(Math.min(p.hist[i][1], rmx)));
    }
    endShape();
    drawingContext.setLineDash([]);
  }
  noStroke(); fill(255, 215, 170, 220); textSize(9); textAlign(RIGHT, BOTTOM);
  text('r+', G.x + G.w - G.mr - 3, gy(geom.rp) - 1);
}
function bandaErgoH() {
  let y1 = gy(Math.min(2, G.ymax)), y2 = gy(Math.max(geom.rp, G.ymin));
  noStroke(); fill(255, 140, 40, 22);
  rect(G.x + G.ml, y1, G.w - G.ml - G.mr, y2 - y1);
}

function dibujarOmega(R, rmax) {
  let rp = geom.rp;
  let N = 240, cmin = [], cmax = [], cw = [];
  let ymin = 1e9, ymax = -1e9;
  for (let i = 0; i <= N; i++) {
    let r = rp + 1e-3 + (rmax - rp) * Math.pow(i / N, 1.3);
    let o = rangoOmega(r);
    cmin.push([r, o.min]); cmax.push([r, o.max]); cw.push([r, o.w]);
    ymin = Math.min(ymin, o.min); ymax = Math.max(ymax, o.max);
  }
  ymin = Math.max(ymin - 0.03, -0.7);
  ymax = Math.min(ymax + 0.03, 0.9);
  marco(R.x, R.y, R.w, R.h, 0, rmax, ymin, ymax, 'Ω = dφ/dt  ·  cono permitido y arrastre ZAMO (ecuador)', 'r / M', 'Ω');
  bandaErgo();
  // cono permitido
  for (let i = 0; i < cmin.length; i++) {
    stroke(140, 230, 255, 18);
    line(gx(cmin[i][0]), gy(Math.max(cmin[i][1], ymin)), gx(cmax[i][0]), gy(Math.min(cmax[i][1], ymax)));
  }
  lineaH(0, [120, 130, 170], true);
  noFill();
  strokeWeight(1.2);
  stroke(140, 230, 255, 160); trazar(cmin); trazar(cmax);
  stroke(140, 230, 255); strokeWeight(1.6); trazar(cw);
  lineaV(rp, [255, 215, 170], false, 'r+');
  noFill();
  for (let k = 0; k < particulas.length; k++) {
    let p = particulas[k];
    stroke(p.col[0], p.col[1], p.col[2]);
    strokeWeight(k === seleccion ? 2 : 1.3);
    trazar(p.histOm);
  }
  noStroke(); fill(170, 180, 210); textSize(9); textAlign(RIGHT, TOP);
  text('ω ZAMO (gruesa) · Ω+ y Ω− (bordes)', G.x + G.w - G.mr - 4, G.y + G.mt + 3);
}

// ====================== CONTROLES ======================
function grupo(titulo) {
  let g = createDiv('').parent('controles').addClass('grupo');
  createDiv(titulo).parent(g).addClass('grupo-titulo');
  return g;
}
function deslizador(g, id, etiqueta, min, max, val, paso, dec, alCambiar) {
  let fila = createDiv('').parent(g).addClass('fila');
  let cab = createDiv('').parent(fila).addClass('fila-cab');
  createSpan(etiqueta).parent(cab).addClass('etq');
  let valor = createSpan('').parent(cab).addClass('valor');
  let s = createSlider(min, max, val, paso).parent(fila);
  s.id(id);
  s.elt.setAttribute('aria-label', etiqueta);
  let refrescar = function () { valor.html(Number(s.value()).toFixed(dec)); };
  s.input(function () { refrescar(); if (alCambiar) alCambiar(); });
  refrescar();
  s.refrescar = refrescar;
  s.etiquetaValor = valor;
  return s;
}
function poner(s, v) { s.value(v); s.refrescar(); }

function construirControles() {
  let g0 = grupo('Escenario');
  ui.escenario = createSelect().parent(g0).addClass('selector');
  ui.escenario.id('escenario');
  let esc = [
    ['comparar', 'Prógrada vs retrógrada (mismo |L|)'],
    ['radial', 'Caída con L = 0: arrastre de marcos'],
    ['iscoPro', 'Inmersión desde la ISCO prógrada'],
    ['iscoRetro', 'Inmersión desde la ISCO retrógrada'],
    ['zoom', 'Órbita zoom-whirl'],
    ['abanico', 'Abanico de L con E = 1: captura'],
    ['penrose', 'Energía negativa en la ergosfera'],
    ['inclinada', 'Órbita inclinada: Lense–Thirring'],
    ['schw', 'Schwarzschild (a = 0): precesión'],
    ['libre', 'Libre (solo mis parámetros)']
  ];
  for (let i = 0; i < esc.length; i++) ui.escenario.option(esc[i][1], esc[i][0]);
  ui.escenario.changed(function () { aplicarEscenario(ui.escenario.value()); });

  let g1 = grupo('Agujero negro');
  ui.a = deslizador(g1, 'giro', 'Giro a/M (signo = sentido)', -0.999, 0.999, a, 0.001, 3, function () { cambiarGiro(ui.a.value()); });

  let g2 = grupo('Partícula (por unidad de masa)');
  ui.r0 = deslizador(g2, 'r0', 'Radio inicial r0 / M', 1.2, 40, 14, 0.01, 2, refrescarE);
  ui.th = deslizador(g2, 'theta0', 'Ángulo polar θ0 (°)', 5, 175, 90, 0.5, 1, refrescarE);
  ui.L = deslizador(g2, 'L', 'Momento angular L / M', -10, 10, 3, 0.01, 2, refrescarE);
  ui.Q = deslizador(g2, 'Q', 'Constante de Carter Q / M²', 0, 40, 0, 0.05, 2, refrescarE);
  ui.E = deslizador(g2, 'E', 'Energía E', -1, 2, 0.97, 0.0005, 4, null);
  let filaR = createDiv('').parent(g2).addClass('fila-check');
  ui.reposo = createCheckbox(' E desde reposo en r0 (dr/dτ = 0)', true).parent(filaR);
  ui.reposo.id('reposo');
  ui.reposo.changed(refrescarE);
  ui.dir = createSelect().parent(g2).addClass('selector');
  ui.dir.id('direccion');
  ui.dir.option('Velocidad radial inicial hacia adentro', '-1');
  ui.dir.option('Velocidad radial inicial hacia afuera', '1');

  let g3 = grupo('Acciones');
  let bot = createDiv('').parent(g3).addClass('botones');
  createButton('Lanzar partícula').parent(bot).addClass('primario').mousePressed(lanzarDesdeControles);
  createButton('Comparar +L y −L').parent(bot).mousePressed(compararDesdeControles);
  createButton('Órbita circular en r0').parent(bot).mousePressed(circularDesdeControles);
  ui.bPausa = createButton('Pausa').parent(bot).mousePressed(function () { pausa = !pausa; ui.bPausa.html(pausa ? 'Continuar' : 'Pausa'); });
  createButton('Borrar todo').parent(bot).mousePressed(function () { particulas = []; seleccion = -1; contadorColor = 0; });

  let g4 = grupo('Reloj y vista');
  ui.reloj = createSelect().parent(g4).addClass('selector');
  ui.reloj.id('reloj');
  ui.reloj.option('Avanzar en tiempo propio τ (la partícula)', 'tau');
  ui.reloj.option('Avanzar en tiempo t (observador lejano)', 't');
  ui.reloj.changed(function () { modoTiempo = ui.reloj.value(); });
  ui.vel = deslizador(g4, 'velocidad', 'Rapidez (M por cuadro)', 0.05, 4, 0.6, 0.05, 2, null);
  let bv = createDiv('').parent(g4).addClass('botones');
  createButton('Vista polar').parent(bv).mousePressed(function () { camEl = HALF_PI - 0.001; });
  createButton('Oblicua').parent(bv).mousePressed(function () { camEl = 0.95; camAz = -0.55; });
  createButton('Ecuatorial').parent(bv).mousePressed(function () { camEl = 0.06; });
  let checks = [['ergo', 'Ergosfera'], ['horiz', 'Horizonte interno r−'], ['isco', 'ISCO y órbitas de fotones'], ['arrastre', 'Arrastre de marcos'], ['malla', 'Malla ecuatorial']];
  let gc = createDiv('').parent(g4).addClass('checks');
  for (let i = 0; i < checks.length; i++) {
    let k = checks[i][0];
    let c = createCheckbox(' ' + checks[i][1], true).parent(gc);
    c.id('ver-' + k);
    c.changed(function () { mostrar[k] = c.checked(); });
  }
  refrescarE();
}

function valoresLanzamiento() {
  let r0 = ui.r0.value(), th = radians(ui.th.value()), L = ui.L.value(), Q = ui.Q.value();
  let E = ui.reposo.checked() ? potencialV(r0, L, Q) : ui.E.value();
  return { r0: r0, th: th, L: L, Q: Q, E: E, dir: Number(ui.dir.value()) };
}

function refrescarE() {
  if (!ui.reposo) return;
  if (ui.reposo.checked()) {
    let v = valoresLanzamiento();
    ui.E.value(v.E);
    ui.E.etiquetaValor.html(isFinite(v.E) ? v.E.toFixed(4) : '—');
    ui.E.elt.disabled = true;
  } else {
    ui.E.elt.disabled = false;
    ui.E.refrescar();
  }
}

function lanzarDesdeControles() {
  let v = valoresLanzamiento();
  lanzar(v.r0, v.th, v.E, v.L, v.Q, ui.reposo.checked() ? -1 : v.dir, 'manual');
}
function compararDesdeControles() {
  let v = valoresLanzamiento();
  let E1 = v.E, E2 = v.E;
  if (ui.reposo.checked()) { E1 = potencialV(v.r0, v.L, v.Q); E2 = potencialV(v.r0, -v.L, v.Q); }
  lanzar(v.r0, v.th, E1, v.L, v.Q, ui.reposo.checked() ? -1 : v.dir, 'L = ' + v.L.toFixed(2));
  lanzar(v.r0, v.th, E2, -v.L, v.Q, ui.reposo.checked() ? -1 : v.dir, 'L = ' + (-v.L).toFixed(2));
}
function circularDesdeControles() {
  let r0 = ui.r0.value();
  let sL = ui.L.value() >= 0 ? 1 : -1;
  let sa = a >= 0 ? 1 : -1;
  let s = (Math.abs(a) < 1e-6) ? 1 : sL * sa;
  let c = orbitaCircular(a, r0, s);
  if (!c) { mostrarAviso('No hay órbita circular en r0 = ' + r0.toFixed(2) + ' (está dentro de la órbita de fotones).'); return; }
  let L = (Math.abs(a) < 1e-6) ? sL * Math.abs(c.L) : c.L;
  poner(ui.L, L); poner(ui.Q, 0); poner(ui.th, 90);
  ui.reposo.checked(false);
  poner(ui.E, c.E);
  refrescarE();
  let p = lanzar(r0, HALF_PI, c.E, L, 0, -1, 'circular');
  if (p && r0 < (s > 0 ? geom.iscoP : geom.iscoR)) mostrarAviso('r0 está por debajo de la ISCO: la órbita circular es inestable.');
}

function cambiarGiro(v) {
  a = Math.abs(v) < 1e-4 ? 0 : v;
  particulas = [];
  seleccion = -1;
  contadorColor = 0;
  prepararGeometria();
  crearTrazadores();
  refrescarE();
}

function fijarGiro(v) { poner(ui.a, v); cambiarGiro(v); }

// ====================== ESCENARIOS ======================
function aplicarEscenario(nom) {
  if (nom === 'libre') { particulas = []; seleccion = -1; contadorColor = 0; return; }
  if (nom === 'comparar') {
    fijarGiro(0.9);
    ajustar(14, 90, 3, 0, true);
    lanzar(14, HALF_PI, potencialV(14, 3, 0), 3, 0, -1, 'prógrada L = +3');
    lanzar(14, HALF_PI, potencialV(14, -3, 0), -3, 0, -1, 'retrógrada L = −3');
  } else if (nom === 'radial') {
    fijarGiro(0.99);
    ajustar(14, 90, 0, 0, true);
    lanzar(14, HALF_PI, potencialV(14, 0, 0), 0, 0, -1, 'L = 0');
    camEl = HALF_PI - 0.001;
    modoTiempo = 't';
    ui.reloj.selected('t');
    mostrarAviso('Reloj t: la partícula queda girando con Ω_H. Cambie a τ para verla cruzar r+.');
  } else if (nom === 'iscoPro' || nom === 'iscoRetro') {
    fijarGiro(0.9);
    let s = nom === 'iscoPro' ? 1 : -1;
    let ri = radioISCO(a, s);
    let c = orbitaCircular(a, ri, s);
    ajustar(ri, 90, c.L, 0, false);
    poner(ui.E, c.E);
    lanzar(ri * (s > 0 ? 0.995 : 0.985), HALF_PI, c.E, c.L, 0, -1, s > 0 ? 'ISCO prógrada' : 'ISCO retrógrada');
    camEl = HALF_PI - 0.001;
  } else if (nom === 'zoom') {
    fijarGiro(0.9);
    let ri = radioISCO(a, 1), rmb = radioMB(a, 1);
    let Li = orbitaCircular(a, ri, 1).L, Lm = orbitaCircular(a, rmb, 1).L;
    let L = Li + 0.8 * (Lm - Li);
    let pico = maximoPotencial(L, 0, radioFoton(a, 1) * 1.001, ri);
    let E = pico.V * (1 - 2e-7);
    let rapo = pico.r + 0.01;
    while (funcR(rapo, E, L, 0) >= 0 && rapo < 500) rapo += 0.002 * rapo;
    rapo -= 0.002 * rapo;
    ajustar(rapo, 90, L, 0, false);
    poner(ui.E, E);
    lanzar(rapo, HALF_PI, E, L, 0, -1, 'zoom-whirl');
    camEl = HALF_PI - 0.001;
  } else if (nom === 'abanico') {
    fijarGiro(0.9);
    let Ls = [-5.5, -4.9, -4.6, -3, 0, 2.2, 2.6, 2.7, 3.5];
    ajustar(30, 90, 3, 0, false);
    poner(ui.E, 1);
    for (let i = 0; i < Ls.length; i++) lanzar(30, HALF_PI, 1, Ls[i], 0, -1, 'L = ' + Ls[i]);
    camEl = HALF_PI - 0.001;
  } else if (nom === 'penrose') {
    fijarGiro(0.99);
    let r0 = 1.35, L = -2.5;
    ajustar(r0, 90, L, 0, true);
    lanzar(r0, HALF_PI, potencialV(r0, L, 0), L, 0, -1, 'E < 0');
    lanzar(6, HALF_PI, potencialV(6, 2, 0), 2, 0, -1, 'referencia E > 0');
    camEl = HALF_PI - 0.001;
    zoom = 1.6;
  } else if (nom === 'inclinada') {
    fijarGiro(0.9);
    ajustar(8, 90, 2, 10, true);
    lanzar(8, HALF_PI, potencialV(8, 2, 10), 2, 10, -1, 'inclinada');
    camEl = 0.5;
  } else if (nom === 'schw') {
    fijarGiro(0);
    ajustar(20, 90, 4.3, 0, true);
    lanzar(20, HALF_PI, potencialV(20, 4.3, 0), 4.3, 0, -1, 'Schwarzschild');
    camEl = HALF_PI - 0.001;
  }
  if (nom !== 'penrose') zoom = 1;
  if (nom !== 'radial') { modoTiempo = 'tau'; ui.reloj.selected('tau'); }
}

function ajustar(r0, thGrados, L, Q, reposo) {
  poner(ui.r0, r0); poner(ui.th, thGrados); poner(ui.L, L); poner(ui.Q, Q);
  ui.reposo.checked(reposo);
  refrescarE();
}

function maximoPotencial(L, Q, r1, r2) {
  let mejor = { r: r1, V: -1e9 };
  for (let i = 0; i <= 4000; i++) {
    let r = r1 + (r2 - r1) * i / 4000;
    let V = potencialV(r, L, Q);
    if (V > mejor.V) mejor = { r: r, V: V };
  }
  return mejor;
}

// ====================== LECTURAS ======================
function fmt(x, d) {
  if (x === undefined || x === null || !isFinite(x)) return '∞';
  return x.toFixed(d);
}
function fila(et, val, clase) { return '<div class="dato' + (clase ? ' ' + clase : '') + '"><span>' + et + '</span><b>' + val + '</b></div>'; }

function actualizarLecturas() {
  let rp = geom.rp, rm = geom.rm;
  let OmH = a / (2 * rp);
  let kappa = (rp - rm) / (2 * (rp * rp + a * a));
  let area = 4 * PI * (rp * rp + a * a);
  let mirr = Math.sqrt(area / (16 * PI));
  let cP = orbitaCircular(a, geom.iscoP, 1), cR = orbitaCircular(a, geom.iscoR, -1);
  let lmbP = orbitaCircular(a, geom.mbP, 1), lmbR = orbitaCircular(a, geom.mbR, -1);
  let h = '<div class="bloque"><h3>Espacio-tiempo (a/M = ' + a.toFixed(3) + ')</h3>';
  h += fila('Horizonte de eventos r+', fmt(rp, 4));
  h += fila('Horizonte interno r−', fmt(rm, 4));
  h += fila('Ergosfera en el ecuador / polo', '2.0000 / ' + fmt(radioErgo(a, 0), 4));
  h += fila('ISCO prógrada · retrógrada', fmt(geom.iscoP, 3) + ' · ' + fmt(geom.iscoR, 3));
  h += fila('E en ISCO pro · retro', fmt(cP.E, 4) + ' · ' + fmt(cR.E, 4));
  h += fila('Eficiencia 1 − E_ISCO pro · retro', fmt(100 * (1 - cP.E), 2) + ' % · ' + fmt(100 * (1 - cR.E), 2) + ' %');
  h += fila('Órbita de fotones pro · retro', fmt(geom.fotP, 3) + ' · ' + fmt(geom.fotR, 3));
  h += fila('Marginalmente ligada pro · retro', fmt(geom.mbP, 3) + ' · ' + fmt(geom.mbR, 3));
  h += fila('L crítico de captura (E = 1)', fmt(lmbP.L, 3) + ' · ' + fmt(lmbR.L, 3));
  h += fila('Ω_H = a/(2M r+)', fmt(OmH, 4));
  h += fila('Gravedad superficial κ', fmt(kappa, 4));
  h += fila('Temperatura de Hawking κ/2π', fmt(kappa / TWO_PI, 5));
  h += fila('Área A = 4π(r+² + a²)', fmt(area, 3));
  h += fila('Masa irreducible · E rotacional', fmt(mirr, 4) + ' · ' + fmt(100 * (1 - mirr), 2) + ' %');
  h += '</div>';

  let p = particulas[seleccion];
  h += '<div class="bloque"><h3>Partícula seleccionada</h3>';
  if (!p) {
    h += '<p class="vacio">Lance una partícula o elija un escenario. Haga clic sobre una partícula en la vista para seleccionarla.</p>';
  } else {
    let r = p.y[0], th = Math.acos(p.y[2]);
    let sig = r * r + a * a * p.y[2] * p.y[2];
    let tipo = Math.abs(p.L) < 1e-6 ? 'L = 0 (sin momento angular)' : ((p.L * a > 0) ? 'Prógrada (L·a > 0)' : (Math.abs(a) < 1e-6 ? 'a = 0: no hay sentido preferido' : 'Retrógrada (L·a < 0)'));
    let destino = p.analisis.captura ? 'Captura: R(r) > 0 hasta r+' : 'Periastro en r = ' + fmt(p.analisis.peri, 3);
    let lejos = p.analisis.escapa ? 'No ligada (E ≥ 1 o sin apoastro)' : 'Apoastro en r = ' + fmt(p.analisis.apo, 3);
    let om = omegaParticula(p);
    let wz = omegaZAMO(r, th);
    let inc = degrees(Math.acos(p.L / Math.sqrt(p.L * p.L + p.Q + 1e-12)));
    h += '<div class="color-p" style="--c: rgb(' + p.col.join(',') + ')">' + (p.nombre || 'partícula') + '</div>';
    h += fila('E · L · Q', fmt(p.E, 5) + ' · ' + fmt(p.L, 3) + ' · ' + fmt(p.Q, 2));
    h += fila('Tipo de órbita', tipo);
    h += fila('Inclinación cos⁻¹(L/√(L²+Q))', fmt(inc, 1) + '°');
    h += fila('Destino hacia adentro', destino, p.analisis.captura ? 'alerta' : '');
    h += fila('Destino hacia afuera', lejos);
    h += fila('r / M · θ', fmt(r, 4) + ' · ' + fmt(degrees(th), 1) + '°');
    h += fila('Tiempo propio τ', fmt(p.y[6], 2));
    h += fila('Tiempo coordenado t (BL)', p.dentro ? '∞ (cruzó en τ = ' + fmt(p.tauHorizonte, 2) + ')' : fmt(p.y[5], 2));
    h += fila('dr/dτ', fmt(p.y[1] / sig, 4));
    h += fila('Ω = dφ/dt · ω ZAMO', p.dentro ? '— · —' : fmt(om, 4) + ' · ' + fmt(wz, 4));
    h += fila('Dentro de la ergosfera', p.enErgo ? 'Sí: no puede estar en reposo' : 'No', p.enErgo ? 'aviso' : '');
    h += fila('Energía de Killing E < 0', p.E < 0 ? 'Sí: extrae energía (Penrose)' : 'No', p.E < 0 ? 'alerta' : '');
    h += fila('Cambio del agujero si cae: δM, δJ', fmt(p.E, 4) + ', ' + fmt(p.L, 3));
    h += fila('E − Ω_H L ≥ 0 (área no decrece)', fmt(p.E - OmH * p.L, 4));
    h += fila('Estado', p.fin ? p.motivo : (p.dentro ? 'Entre r− y r+ (no observable)' : (p.congelada ? 'Congelada en r+ (vista lejana)' : 'En vuelo')));
    h += fila('φ de BL acumulado', p.dentro ? '∞' : fmt(p.y[7], 2) + ' rad');
  }
  h += '</div>';
  select('#lecturas').html(h);

  let ev = '<h3>Bitácora de eventos</h3>';
  if (p) {
    ev += '<ol>';
    for (let i = p.eventos.length - 1; i >= 0; i--) ev += '<li>' + p.eventos[i] + '</li>';
    ev += '</ol>';
  } else ev += '<p class="vacio">Sin eventos.</p>';
  select('#eventos').html(ev);
}

// ====================== DISTRIBUCION E INTERACCION ======================
// Crea los contenedores de la página si el index.html no los trae
// (por ejemplo, el index.html por defecto del editor web de p5.js):
// lienzo y botonera lado a lado, y debajo los paneles de datos.
function asegurarContenedores() {
  if (!document.getElementById('lienzo')) {
    let banco = createElement('main').addClass('banco');
    let vista = createDiv('').addClass('vista').parent(banco);
    createDiv('').id('lienzo').parent(vista);
    createElement('aside').id('controles').parent(banco);
    let datos = createElement('section').addClass('datos');
    createDiv('').id('lecturas').parent(datos);
    createDiv('').id('eventos').parent(datos);
  }
  let ids = ['controles', 'lecturas', 'eventos'];
  for (let i = 0; i < ids.length; i++) {
    if (!document.getElementById(ids[i])) createDiv('').id(ids[i]);
  }
  // si la página no carga style.css, se usan los estilos incluidos aquí
  if (!document.querySelector('link[href*="style.css"]')) inyectarEstilos();
}

// Estilos mínimos incluidos en el propio sketch (equivalen a style.css,
// sin la cabecera ni la sección de ecuaciones de la página completa)
function inyectarEstilos() {
  let css = `
:root { --bg: #0a0d17; --panel: #121729; --fg: #e5e8f4; --muted: #96a0be; --line: #262d47;
  --accent: #f0a43a; --accent-2: #6cc8ff; --alerta: #ff7b9a; --espacio: #06080f;
  --f-texto: "Segoe UI", system-ui, sans-serif; --f-datos: "Consolas", ui-monospace, monospace; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; padding: 12px; background: var(--bg); color: var(--fg); font: 14px/1.5 var(--f-texto); }
.banco { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 12px; align-items: start; }
.vista { min-width: 0; }
#lienzo { width: 100%; border-radius: 6px; overflow: hidden; background: var(--espacio); line-height: 0; }
#lienzo canvas { display: block; touch-action: none; }
#controles { display: grid; gap: 10px; background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 12px; min-width: 0; }
.grupo { display: grid; gap: 6px; }
.grupo + .grupo { border-top: 1px solid var(--line); padding-top: 10px; }
.grupo-titulo { font: 600 11px/1.3 var(--f-datos); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.fila { display: grid; gap: 2px; }
.fila-cab { display: flex; justify-content: space-between; gap: 8px; font-size: 12.5px; }
.valor { font-family: var(--f-datos); color: var(--accent); }
input[type="range"] { width: 100%; accent-color: var(--accent); margin: 2px 0; }
input[type="range"]:disabled { opacity: 0.45; }
input[type="checkbox"] { accent-color: var(--accent-2); }
.selector { width: 100%; font: 13px var(--f-texto); padding: 5px 8px; border-radius: 4px; border: 1px solid var(--line); background: var(--bg); color: var(--fg); }
.fila-check, .checks { font-size: 12.5px; display: grid; gap: 4px; }
.checks { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 8px; }
.botones { display: flex; flex-wrap: wrap; gap: 6px; }
button { font: 500 12.5px var(--f-texto); padding: 5px 10px; border-radius: 4px; border: 1px solid var(--line); background: var(--bg); color: var(--fg); cursor: pointer; }
button:hover { border-color: var(--accent); }
button.primario { background: var(--accent); border-color: var(--accent); color: var(--espacio); }
.datos { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 12px; margin-top: 12px; align-items: start; }
#lecturas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.bloque, #eventos { background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 10px 12px; min-width: 0; }
.bloque h3, #eventos h3 { margin: 0 0 6px; font: 600 14px/1.3 var(--f-texto); }
.dato { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; border-bottom: 1px solid var(--line); font-size: 12px; }
.dato:last-child { border-bottom: 0; }
.dato span { color: var(--muted); }
.dato b { font: 500 12px var(--f-datos); text-align: right; }
.dato.alerta b { color: var(--alerta); }
.dato.aviso b { color: var(--accent); }
.color-p { display: flex; align-items: center; gap: 8px; font: 600 12px var(--f-datos); margin-bottom: 4px; }
.color-p::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
.vacio { color: var(--muted); font-size: 13px; margin: 4px 0; }
#eventos ol { margin: 0; padding-left: 18px; font: 12px/1.6 var(--f-datos); max-height: 380px; overflow-y: auto; }
@media (max-width: 560px) { .banco, .datos, #lecturas { grid-template-columns: minmax(0, 1fr); } }
`;
  let estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.appendChild(estilo);
}

function calcularLayout() {
  let cont = document.getElementById('lienzo');
  let ancho = (cont && cont.clientWidth > 0) ? cont.clientWidth : windowWidth - 20;
  let W = Math.max(300, Math.floor(ancho));
  lay.W = W;
  if (W >= 820) {
    let vw = Math.floor(W * 0.6);
    let H = Math.max(640, Math.min(Math.floor(vw * 1.2), 800));
    lay.H = H;
    lay.vx = 0; lay.vy = 0; lay.vw = vw; lay.vh = H;
    let gxp = vw + 10, gw = W - vw - 10, gh = Math.floor((H - 20) / 3);
    lay.g1 = { x: gxp, y: 0, w: gw, h: gh };
    lay.g2 = { x: gxp, y: gh + 10, w: gw, h: gh };
    lay.g3 = { x: gxp, y: 2 * gh + 20, w: gw, h: gh };
  } else {
    let vh = Math.min(W, 560);
    let gh = 200;
    lay.H = vh + 3 * (gh + 10);
    lay.vx = 0; lay.vy = 0; lay.vw = W; lay.vh = vh;
    lay.g1 = { x: 0, y: vh + 10, w: W, h: gh };
    lay.g2 = { x: 0, y: vh + gh + 20, w: W, h: gh };
    lay.g3 = { x: 0, y: vh + 2 * gh + 30, w: W, h: gh };
  }
}

function windowResized() {
  calcularLayout();
  resizeCanvas(lay.W, lay.H);
}

function dentroVista(x, y) { return x >= lay.vx && x <= lay.vx + lay.vw && y >= lay.vy && y <= lay.vy + lay.vh; }

function mousePressed() {
  if (dentroVista(mouseX, mouseY)) { arrastrando = true; arrX = mouseX; arrY = mouseY; movido = 0; }
}
function mouseDragged() {
  if (!arrastrando) return;
  let dx = mouseX - arrX, dy = mouseY - arrY;
  movido += Math.abs(dx) + Math.abs(dy);
  camAz -= dx * 0.008;
  camEl = constrain(camEl + dy * 0.008, -HALF_PI + 0.001, HALF_PI - 0.001);
  arrX = mouseX; arrY = mouseY;
  return false;
}
function mouseReleased() {
  if (arrastrando && movido < 4) {
    let mejor = -1, dmin = 18;
    for (let k = 0; k < particulas.length; k++) {
      let q = particulas[k].pantalla;
      if (!q) continue;
      let d = Math.hypot(q[0] - mouseX, q[1] - mouseY);
      if (d < dmin) { dmin = d; mejor = k; }
    }
    if (mejor >= 0) seleccion = mejor;
  }
  arrastrando = false;
}
function mouseWheel(ev) {
  if (!dentroVista(mouseX, mouseY)) return true;
  zoom = constrain(zoom * Math.exp(-ev.delta * 0.0012), 0.2, 14);
  return false;
}

// ====================== CICLO PRINCIPAL ======================
function setup() {
  asegurarContenedores();
  calcularLayout();
  let c = createCanvas(lay.W, lay.H);
  c.parent('lienzo');
  textFont('monospace');
  prepararGeometria();
  construirControles();
  crearTrazadores();
  crearEstrellas();
  aplicarEscenario('comparar');
  actualizarLecturas();
}

function draw() {
  cuadro++;
  if (!pausa) {
    let v = ui.vel.value();
    for (let k = 0; k < particulas.length; k++) avanzar(particulas[k], v);
    moverTrazadores(v * 0.6);
  }
  background(8, 10, 18);
  dibujarVista();
  dibujarGraficas();
  if (cuadro % 8 === 0) actualizarLecturas();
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
