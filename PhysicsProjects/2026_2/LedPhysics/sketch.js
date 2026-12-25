/*****************************************************************
 ******** FISICA DEL DIODO LED *********************
 *****************************************************************
 ** Autor: Eyderson Jaramillo Balanta                          **
 ** Correo: eyderson.jaramillo@udea.edu.co                      **
 ** Institución: Universidad de Antioquia                       **
 ** Curso: Laboratorio avanzado 3  2026-2                       **
 *****************************************************************/

/*
 * Librerías necesarias:
 *   - p5.js v1.11.3 (núcleo, incluye las funciones DOM: createSlider,
 *     createSelect, createButton, createCheckbox). Se distribuye junto
 *     al código en el archivo p5.min.js y se carga desde index.html.
 * Imágenes: la simulación no usa imágenes externas; todo se dibuja
 *   con primitivas de p5.js.
 *
 * Archivos: index.html (página), sketch.js (este archivo), p5.min.js.
 * Para ejecutar: abrir index.html en un navegador, o copiar sketch.js
 * en el editor web de p5.js (editor.p5js.org).
 *
 * Contenido físico:
 *   - Diagrama de bandas de una unión p-n abrupta y simétrica.
 *     Barrera e(Vbi - Vj) y ancho de agotamiento w ~ sqrt(Vbi - Vj).
 *   - Inyección de portadores minoritarios y recombinación radiativa:
 *     cada recombinación emite un fotón de energía ~ Eg.
 *   - Curva I-V de Shockley con factor de idealidad n y resistencia
 *     en serie Rs:  I = Is [exp(e Vj / n kB T) - 1],  V = Vj + I Rs,
 *     Is = I0 (T/300)^(3/n) exp(-Eg / n kB T).
 *   - Brecha de energía dependiente de la temperatura (Varshni):
 *     Eg(T) = Eg(0) - a T^2 / (T + b).
 *   - Espectro de emisión  S(E) ~ sqrt(E - Eg) exp(-(E - Eg)/kB T).
 */

// ------------------------------------------------------------------
// Constantes físicas y parámetros del modelo
// ------------------------------------------------------------------
const KB = 8.617333e-5;   // constante de Boltzmann [eV/K]
const HC = 1239.84;       // h*c [eV nm]
const I0 = 20e-3;         // corriente de normalización [A]: I(Vj = Eg/e, 300 K)
const RS = 8.0;           // resistencia en serie [ohm]
const I_NOMINAL = 20e-3;  // corriente nominal de un LED indicador [A]

// Materiales: Eg a 300 K [eV], parámetros de Varshni a [eV/K] y b [K],
// factor de idealidad n. Valores representativos.
const MATERIALES = [
  { nombre: 'Arseniuro de galio (GaAs) - infrarrojo',            corto: 'GaAs',         Eg300: 1.424, a: 5.405e-4, b: 204, n: 1.6 },
  { nombre: 'Fosfuro de aluminio, galio e indio (AlGaInP) - rojo', corto: 'AlGaInP',    Eg300: 1.910, a: 5.0e-4,   b: 220, n: 1.9 },
  { nombre: 'Arseniuro-fosfuro de galio (GaAsP) - ámbar',        corto: 'GaAsP',        Eg300: 2.100, a: 5.0e-4,   b: 230, n: 2.0 },
  { nombre: 'Nitruro de galio e indio (InGaN) - verde',          corto: 'InGaN verde',  Eg300: 2.360, a: 6.0e-4,   b: 600, n: 2.4 },
  { nombre: 'Nitruro de galio e indio (InGaN) - azul',           corto: 'InGaN azul',   Eg300: 2.720, a: 6.0e-4,   b: 600, n: 2.2 },
  { nombre: 'Nitruro de galio (GaN) - ultravioleta',             corto: 'GaN',          Eg300: 3.390, a: 7.7e-4,   b: 600, n: 2.0 }
];

// ------------------------------------------------------------------
// Distribución de la pantalla
// ------------------------------------------------------------------
const ANCHO = 1000, ALTO = 660;
const BX0 = 20, BX1 = 600, BY0 = 20, BY1 = 390;      // panel de bandas
const XJ = (BX0 + BX1) / 2;                          // posición de la unión
const IVP = { x: 620, y: 20, w: 365, h: 250 };       // panel I-V
const ESP = { x: 620, y: 285, w: 365, h: 185 };      // panel de espectro
const MED = { x: 620, y: 485, w: 365, h: 165 };      // panel de medidas
const LEDP = { x: 20, y: 405, w: 580, h: 245 };      // panel LED y lecturas
const W0 = 170;                                      // ancho de agotamiento en equilibrio [px]
const LN = 70;                                       // longitud de difusión visual [px]

// ------------------------------------------------------------------
// Estado
// ------------------------------------------------------------------
let selMat, slV, slT, chkLog, chkFermi;
let medidas = [];
let electrones = [], huecos = [], inyectados = [], caidas = [], fotones = [];
let escala = 60, yRef = 200;          // px/eV y referencia de energía (animadas)
let cacheIV = { clave: '', curvas: [] };
let estado = {};                       // magnitudes calculadas en cada cuadro

// ------------------------------------------------------------------
// Física
// ------------------------------------------------------------------
function brecha(m, T) {
  // Ecuación de Varshni ajustada para que Eg(300 K) = Eg300
  return m.Eg300 + m.a * 300 * 300 / (300 + m.b) - m.a * T * T / (T + m.b);
}

function corrienteUnion(Vj, eg, n, T) {
  const nkT = n * KB * T;
  const Is = I0 * Math.pow(T / 300, 3 / n) * Math.exp(-eg / nkT);
  return Is * (Math.exp(Vj / nkT) - 1);
}

// Resuelve V = Vj + I(Vj) Rs por bisección (f es monótona en Vj)
function puntoOperacion(V, eg, n, T) {
  let lo = Math.min(V, 0), hi = Math.max(V, 0);
  for (let k = 0; k < 60; k++) {
    const mid = 0.5 * (lo + hi);
    const f = mid + RS * corrienteUnion(mid, eg, n, T) - V;
    if (f > 0) hi = mid; else lo = mid;
  }
  const Vj = 0.5 * (lo + hi);
  return { Vj: Vj, I: corrienteUnion(Vj, eg, n, T) };
}

function espectro(E, eg, T) {
  if (E <= eg) return 0;
  const x = E - eg;
  return Math.sqrt(x) * Math.exp(-x / (KB * T));
}

// Barrera de potencial [eV] (suavizada para que nunca sea negativa)
function barrera(Vbi, Vj) {
  const s = 0.12;
  const z = (Vbi - Vj) / s;
  return z > 30 ? Vbi - Vj : s * Math.log(1 + Math.exp(z));
}

// Desplazamiento de las bandas s(x) en eV para unión abrupta simétrica
function desplaz(x, phi, w) {
  const d = x - XJ, h = w / 2;
  if (d <= -h) return 0;
  if (d >= h) return phi;
  if (d < 0) return phi * 0.5 * Math.pow((d + h) / h, 2);
  return phi * (1 - 0.5 * Math.pow((h - d) / h, 2));
}

// ------------------------------------------------------------------
// Color de una longitud de onda (aproximación de Bruton)
// ------------------------------------------------------------------
function colorLambda(l, alfa) {
  let r = 0, g = 0, b = 0;
  if (l < 380) return color(140, 70, 210, alfa === undefined ? 255 : alfa);   // UV (representación)
  if (l > 780) return color(120, 25, 25, alfa === undefined ? 255 : alfa);    // IR (representación)
  if (l < 440) { r = -(l - 440) / 60; b = 1; }
  else if (l < 490) { g = (l - 440) / 50; b = 1; }
  else if (l < 510) { g = 1; b = -(l - 510) / 20; }
  else if (l < 580) { r = (l - 510) / 70; g = 1; }
  else if (l < 645) { r = 1; g = -(l - 645) / 65; }
  else { r = 1; }
  let f = 1;
  if (l < 420) f = 0.3 + 0.7 * (l - 380) / 40;
  else if (l > 700) f = 0.3 + 0.7 * (780 - l) / 80;
  const c = (v) => 255 * Math.pow(v * f, 0.8);
  return color(c(r), c(g), c(b), alfa === undefined ? 255 : alfa);
}

function nombreRegion(l) {
  if (l < 380) return 'ultravioleta (invisible)';
  if (l < 450) return 'visible: violeta';
  if (l < 495) return 'visible: azul';
  if (l < 570) return 'visible: verde';
  if (l < 590) return 'visible: amarillo';
  if (l < 620) return 'visible: naranja / ámbar';
  if (l <= 780) return 'visible: rojo';
  return 'infrarrojo (invisible)';
}

function formatoI(I) {
  const a = Math.abs(I);
  if (a < 1e-15) return '0 A';
  if (a >= 1e-3) return nf(I * 1e3, 1, 3) + ' mA';
  if (a >= 1e-6) return nf(I * 1e6, 1, 3) + ' µA';
  if (a >= 1e-9) return nf(I * 1e9, 1, 3) + ' nA';
  return (I * 1e12).toExponential(2) + ' pA';
}

// ------------------------------------------------------------------
// Configuración
// ------------------------------------------------------------------
function setup() {
  const lienzo = createCanvas(ANCHO, ALTO);
  lienzo.parent('lienzo');
  textFont('Helvetica');

  const ctr = select('#controles');

  const f1 = createDiv('').addClass('fila').parent(ctr);
  createSpan('Material:').parent(f1);
  selMat = createSelect().parent(f1);
  MATERIALES.forEach((m, i) => selMat.option(m.nombre, i));
  selMat.selected('1');

  const f2 = createDiv('').addClass('fila').parent(ctr);
  createSpan('Voltaje aplicado V (V):').parent(f2);
  slV = createSlider(-1, 4, 0, 0.001).parent(f2).addClass('deslizador');
  createSpan('(flechas ← → para ajuste fino de 0.01 V; con Shift, 0.001 V)').addClass('nota').parent(f2);

  const f3 = createDiv('').addClass('fila').parent(ctr);
  createSpan('Temperatura T (K):').parent(f3);
  slT = createSlider(150, 400, 300, 1).parent(f3).addClass('deslizador');

  const f4 = createDiv('').addClass('fila').parent(ctr);
  chkLog = createCheckbox(' Escala logarítmica en la curva I-V', false).parent(f4);
  chkFermi = createCheckbox(' Mostrar niveles de cuasi-Fermi', true).parent(f4);

  const f5 = createDiv('').addClass('fila').parent(ctr);
  createButton('Registrar medida').parent(f5).mousePressed(registrarMedida);
  createButton('Exportar medidas (CSV)').parent(f5).mousePressed(exportarCSV);
  createButton('Borrar medidas').parent(f5).mousePressed(() => { medidas = []; });

  for (let i = 0; i < 30; i++) electrones.push({ x: random(XJ + W0 / 2, BX1 - 8), off: 3 + pow(random(), 2) * 14, vx: random(-1, 1) });
  for (let i = 0; i < 30; i++) huecos.push({ x: random(BX0 + 8, XJ - W0 / 2), off: 3 + pow(random(), 2) * 14, vx: random(-1, 1) });
}

// ------------------------------------------------------------------
// Ciclo principal
// ------------------------------------------------------------------
function draw() {
  background(246, 247, 250);
  calcularEstado();
  actualizarParticulas();
  dibujarBandas();
  dibujarLED();
  dibujarIV();
  dibujarEspectro();
  dibujarMedidas();
}

function calcularEstado() {
  const m = MATERIALES[int(selMat.value())];
  const T = slT.value();
  const V = slV.value();
  const eg = brecha(m, T);
  const op = puntoOperacion(V, eg, m.n, T);
  const Vbi = eg - 0.1;                        // niveles de Fermi a 0.05 eV de los bordes de banda
  const phi = barrera(Vbi, op.Vj);
  const w = W0 * Math.sqrt(phi / Vbi);
  const Epico = eg + 0.5 * KB * T;             // máximo de S(E)
  const lpico = HC / Epico;
  estado = { m, T, V, eg, Vj: op.Vj, I: op.I, Vbi, phi, w, Epico, lpico };

  // Escala vertical del diagrama (animada para cambios suaves)
  const yTop = BY0 + 62, yBot = BY1 - 45;
  const escObj = (yBot - yTop) / (eg + Vbi + 0.7);   // escala fija para cada material y T
  escala = lerp(escala, escObj, 0.15);
  yRef = lerp(yRef, yTop + (eg + 0.25) * escala, 0.15);
}

function yE(E) { return yRef - E * escala; }
function Ec(x) { return estado.eg - desplaz(x, estado.phi, estado.w); }
function Ev(x) { return -desplaz(x, estado.phi, estado.w); }

// ------------------------------------------------------------------
// Partículas: portadores mayoritarios, inyección, recombinación, fotones
// ------------------------------------------------------------------
function actualizarParticulas() {
  const { w, I, T } = estado;
  const fT = T / 300;
  const bordeN = XJ + w / 2 + 4, bordeP = XJ - w / 2 - 4;

  for (const e of electrones) {
    e.vx = constrain(e.vx + random(-0.3, 0.3), -1.2 * fT, 1.2 * fT);
    e.x += e.vx;
    if (e.x < bordeN) { e.x = bordeN + random(2); e.vx = abs(e.vx); }
    if (e.x > BX1 - 8) { e.x = BX1 - 8; e.vx = -abs(e.vx); }
  }
  for (const h of huecos) {
    h.vx = constrain(h.vx + random(-0.3, 0.3), -1.2 * fT, 1.2 * fT);
    h.x += h.vx;
    if (h.x > bordeP) { h.x = bordeP - random(2); h.vx = -abs(h.vx); }
    if (h.x < BX0 + 8) { h.x = BX0 + 8; h.vx = abs(h.vx); }
  }

  // Tasa de inyección (por cuadro) creciente con log(I)
  if (I > 1e-7 && inyectados.length < 70) {
    const tasa = min(0.9, 0.2 * Math.log10(1 + I * 1e4));
    let k = floor(tasa) + (random() < tasa - floor(tasa) ? 1 : 0);
    for (let i = 0; i < k; i++) {
      if (random() < 0.5) {
        // electrón inyectado hacia el lado p
        const tx = max(BX0 + 15, bordeP + 4 - LN * -Math.log(random() + 1e-6));
        inyectados.push({ tipo: 'e', x: bordeN + random(15), tx, off: 3 + random(8) });
      } else {
        // hueco inyectado hacia el lado n
        const tx = min(BX1 - 15, bordeN - 4 + LN * -Math.log(random() + 1e-6));
        inyectados.push({ tipo: 'h', x: bordeP - random(15), tx, off: 3 + random(8) });
      }
    }
  }

  for (let i = inyectados.length - 1; i >= 0; i--) {
    const p = inyectados[i];
    const v = 2.4 + random(-0.5, 0.5);
    if (p.tipo === 'e') {
      p.x -= v;
      if (p.x <= p.tx) { iniciarCaida(p.tx); reponer(huecos, p.tx, BX0 + 8); inyectados.splice(i, 1); }
    } else {
      p.x += v;
      if (p.x >= p.tx) { iniciarCaida(p.tx); reponer(electrones, p.tx, BX1 - 8); inyectados.splice(i, 1); }
    }
  }

  for (let i = caidas.length - 1; i >= 0; i--) {
    const c = caidas[i];
    c.t += 1 / 14;
    if (c.t >= 1) {
      fotones.push({ x0: c.x, y0: (yE(Ec(c.x)) + yE(Ev(c.x))) / 2, ang: random(-PI + 0.5, -0.5), d: 0, lam: estado.lpico + randomGaussian() * 6 });
      caidas.splice(i, 1);
    }
  }

  for (let i = fotones.length - 1; i >= 0; i--) {
    fotones[i].d += 4.5;
    if (fotones[i].d > 170) fotones.splice(i, 1);
  }
}

function iniciarCaida(x) { caidas.push({ x, t: 0 }); }

// El portador mayoritario más cercano se recombina; el contacto óhmico
// repone uno nuevo en el extremo (corriente continua en el circuito).
function reponer(lista, x, xContacto) {
  let mejor = 0, dmin = 1e9;
  for (let i = 0; i < lista.length; i++) {
    const d = abs(lista[i].x - x);
    if (d < dmin) { dmin = d; mejor = i; }
  }
  lista[mejor].x = xContacto;
}

// ------------------------------------------------------------------
// Dibujo: paneles
// ------------------------------------------------------------------
function panel(x, y, w, h, titulo) {
  noStroke(); fill(255); rect(x, y, w, h, 8);
  stroke(210, 214, 222); noFill(); rect(x, y, w, h, 8);
  noStroke(); fill(40, 45, 60); textSize(13); textStyle(BOLD); textAlign(LEFT, TOP);
  text(titulo, x + 10, y + 8);
  textStyle(NORMAL);
}

function flecha(x1, y1, x2, y2, tam) {
  line(x1, y1, x2, y2);
  const a = atan2(y2 - y1, x2 - x1);
  push(); translate(x2, y2); rotate(a);
  line(0, 0, -tam, -tam / 2); line(0, 0, -tam, tam / 2);
  pop();
}

function etiqueta(base, sub, x, y, tam) {
  textSize(tam); text(base, x, y);
  const wb = textWidth(base);
  textSize(tam * 0.72); text(sub, x + wb, y + tam * 0.35);
}

function lineaPunteada(x1, x2, y, paso) {
  for (let x = x1; x < x2; x += paso * 2) line(x, y, min(x + paso, x2), y);
}

function dibujarBandas() {
  const { eg, phi, w, Vj, T, lpico } = estado;
  panel(BX0, BY0, BX1 - BX0, BY1 - BY0, 'Diagrama de bandas de la unión p-n');

  // Zona de agotamiento
  noStroke(); fill(255, 244, 205);
  rect(XJ - w / 2, BY0 + 32, w, BY1 - BY0 - 62);
  fill(150, 120, 40); textSize(11); textAlign(CENTER, BOTTOM);
  text('zona de agotamiento', XJ, BY1 - 14);

  // Etiquetas de regiones
  fill(170, 40, 40); textAlign(LEFT, TOP); textSize(12);
  text('Región p  (huecos mayoritarios)', BX0 + 12, BY0 + 28);
  fill(30, 80, 200); textAlign(RIGHT, TOP);
  text('Región n  (electrones mayoritarios)', BX1 - 12, BY0 + 28);

  // Bandas
  strokeWeight(2.5); noFill();
  stroke(30, 80, 200);
  beginShape(); for (let x = BX0 + 5; x <= BX1 - 5; x += 3) vertex(x, yE(Ec(x))); endShape();
  stroke(170, 40, 40);
  beginShape(); for (let x = BX0 + 5; x <= BX1 - 5; x += 3) vertex(x, yE(Ev(x))); endShape();
  strokeWeight(1);

  noStroke(); fill(30, 80, 200); textAlign(LEFT, CENTER);
  etiqueta('E', 'c', BX0 + 110, yE(Ec(BX0)) - 12, 13);
  fill(170, 40, 40);
  etiqueta('E', 'v', BX1 - 70, yE(Ev(BX1)) - 12, 13);

  // Niveles de cuasi-Fermi
  if (chkFermi.checked()) {
    const EFp = 0.05, EFn = 0.05 + Vj;
    stroke(90); strokeWeight(1.2);
    lineaPunteada(BX0 + 5, XJ + w / 2, yE(EFp), 5);
    stroke(60, 140, 60);
    lineaPunteada(XJ - w / 2, BX1 - 45, yE(EFn), 5);
    noStroke(); textSize(11);
    fill(90); textAlign(LEFT, BOTTOM);
    etiqueta('E', 'Fp', BX0 + 70, yE(EFp) - 3, 11);
    fill(60, 140, 60); textAlign(LEFT, CENTER);
    etiqueta('E', 'Fn', BX1 - 42, yE(EFn), 11);
    // separación de cuasi-niveles = e Vj
    if (Vj > 0.15) {
      const xs = XJ + w / 2 + 25;
      stroke(60, 140, 60); flecha(xs, yE(EFp), xs, yE(EFn), 6); flecha(xs, yE(EFn), xs, yE(EFp), 6);
      noStroke(); fill(60, 140, 60); textAlign(LEFT, CENTER); textSize(11);
      const ym = (yE(EFp) + yE(EFn)) / 2;
      etiqueta('eV', 'j', xs + 6, ym, 11);
      textSize(11); text(' = ' + nf(Vj, 1, 3) + ' eV', xs + 6 + 20, ym);
    }
  }

  // Flecha de la brecha Eg en el lado p
  const xg = BX0 + 50;
  stroke(60); flecha(xg, yE(0), xg, yE(eg), 7); flecha(xg, yE(eg), xg, yE(0), 7);
  noStroke(); fill(40); textAlign(LEFT, CENTER);
  etiqueta('E', 'g', xg + 8, yE(eg / 2) - 2, 13);
  textSize(12); text(' = ' + nf(eg, 1, 3) + ' eV', xg + 24, yE(eg / 2) - 2);

  // Barrera e(Vbi - Vj)
  stroke(30, 80, 200, 150);
  lineaPunteada(XJ, BX1 - 50, yE(eg), 3);
  const xb = BX1 - 60;
  stroke(30, 80, 200); flecha(xb, yE(eg - phi), xb, yE(eg), 6); flecha(xb, yE(eg), xb, yE(eg - phi), 6);
  noStroke(); fill(30, 80, 200); textSize(11);
  if (phi > 0.5) { textAlign(RIGHT, CENTER); text('barrera = ' + nf(phi, 1, 2) + ' eV', xb - 6, yE(eg - phi / 2)); }
  else { textAlign(RIGHT, TOP); text('barrera = ' + nf(phi, 1, 2) + ' eV', xb + 30, yE(eg - phi) + 14); }

  // Eje de energía
  stroke(120); flecha(BX0 + 20, BY1 - 60, BX0 + 20, BY0 + 60, 6);
  push(); translate(BX0 + 13, yE(eg / 2)); rotate(-HALF_PI);
  noStroke(); fill(110); textSize(10); textAlign(CENTER, BOTTOM); text('energía del electrón', 0, 0); pop();

  // Portadores mayoritarios
  const fT = estado.T / 300;
  noStroke(); fill(30, 80, 220);
  for (const e of electrones) circle(e.x, yE(Ec(e.x)) - e.off * fT - 3, 7);
  stroke(190, 40, 40); strokeWeight(1.6); fill(255);
  for (const h of huecos) circle(h.x, yE(Ev(h.x)) + h.off * fT + 3, 7);
  strokeWeight(1);

  // Portadores inyectados (minoritarios al cruzar)
  for (const p of inyectados) {
    if (p.tipo === 'e') { noStroke(); fill(30, 80, 220); circle(p.x, yE(Ec(p.x)) - p.off - 3, 7); }
    else { stroke(190, 40, 40); strokeWeight(1.6); fill(255); circle(p.x, yE(Ev(p.x)) + p.off + 3, 7); strokeWeight(1); }
  }

  // Recombinaciones: el electrón cae de Ec a Ev
  for (const c of caidas) {
    const y1 = yE(Ec(c.x)) - 3, y2 = yE(Ev(c.x)) + 3;
    stroke(150); strokeWeight(1); line(c.x, y1, c.x, y2);
    noStroke(); fill(30, 80, 220); circle(c.x, lerp(y1, y2, c.t), 7);
    stroke(190, 40, 40); strokeWeight(1.6); noFill(); circle(c.x, y2, 7); strokeWeight(1);
  }

  // Fotones
  for (const f of fotones) dibujarFoton(f);

  // Leyenda
  noStroke(); textSize(11); textAlign(LEFT, CENTER);
  const ly = BY1 - 32;
  fill(30, 80, 220); circle(BX0 + 40, ly, 7); fill(60); text('electrón', BX0 + 48, ly);
  stroke(190, 40, 40); strokeWeight(1.6); fill(255); circle(BX0 + 120, ly, 7); strokeWeight(1);
  noStroke(); fill(60); text('hueco', BX0 + 128, ly);
  stroke(colorLambda(lpico)); strokeWeight(2); noFill();
  beginShape(); for (let k = 0; k <= 20; k++) vertex(BX0 + 180 + k, ly + 3 * sin(k * 0.9)); endShape();
  strokeWeight(1); noStroke(); fill(60); text('fotón,  hν ≈ Eg', BX0 + 206, ly);
}

function dibujarFoton(f) {
  const largo = 42, lpx = f.lam / 45, amp = 4;
  const c = colorLambda(f.lam, 255 * (1 - f.d / 170));
  const ux = cos(f.ang), uy = sin(f.ang), nx = -uy, ny = ux;
  stroke(c); strokeWeight(2); noFill();
  beginShape();
  for (let s = max(0, f.d - largo); s <= f.d; s += 1.5) {
    const tr = amp * sin(TWO_PI * s / lpx);
    const px = f.x0 + ux * s + nx * tr, py = f.y0 + uy * s + ny * tr;
    if (px < BX0 + 3 || px > BX1 - 3 || py < BY0 + 48 || py > BY1 - 45) continue;
    vertex(px, py);
  }
  endShape();
  strokeWeight(1);
}

// ------------------------------------------------------------------
// LED y lecturas numéricas
// ------------------------------------------------------------------
function dibujarLED() {
  const { m, eg, V, Vj, I, T, lpico, Epico, phi } = estado;
  panel(LEDP.x, LEDP.y, LEDP.w, LEDP.h, 'El LED y sus magnitudes');

  const cx = LEDP.x + 95, cy = LEDP.y + 115;
  const visible = lpico >= 380 && lpico <= 780;
  const brillo = I > 0 ? constrain(Math.log10(1 + I / 2e-5) / Math.log10(1 + I_NOMINAL / 2e-5), 0, 1.3) : 0;

  // Resplandor
  if (visible && brillo > 0.02) {
    noStroke();
    const c = colorLambda(lpico);
    for (let r = 150; r > 40; r -= 8) {
      fill(red(c), green(c), blue(c), 14 * brillo);
      circle(cx, cy - 10, r * (0.6 + 0.4 * brillo));
    }
  }
  // Patas
  stroke(150); strokeWeight(3);
  line(cx - 12, cy + 40, cx - 12, cy + 105);
  line(cx + 12, cy + 40, cx + 12, cy + 90);
  strokeWeight(1);
  // Cuerpo (domo de epoxi)
  const cb = colorLambda(visible ? lpico : 600);
  const base = visible ? color(red(cb), green(cb), blue(cb), 70 + 170 * min(brillo, 1)) : color(200, 200, 205, 120);
  fill(base); stroke(120);
  beginShape();
  vertex(cx - 28, cy + 40); vertex(cx - 28, cy - 15);
  bezierVertex(cx - 28, cy - 55, cx + 28, cy - 55, cx + 28, cy - 15);
  vertex(cx + 28, cy + 40); endShape(CLOSE);
  rect(cx - 33, cy + 32, 66, 9, 2);
  // Chip
  noStroke(); fill(60); rect(cx - 6, cy + 5, 12, 8);
  if (visible && brillo > 0.02) { fill(255, 255, 255, 200 * min(brillo, 1)); circle(cx, cy + 4, 10); }

  noStroke(); fill(80); textSize(10); textAlign(CENTER, TOP);
  text('ánodo (p)  cátodo (n)', cx, cy + 108);
  if (!visible && I > 1e-4) {
    fill(140, 40, 40); textSize(11);
    text(lpico > 780 ? 'emite en infrarrojo:\ninvisible al ojo' : 'emite en ultravioleta:\ninvisible al ojo', cx, LEDP.y + 30);
  }

  // Lecturas
  const x0 = LEDP.x + 205;
  let y = LEDP.y + 34;
  const fila = (a, b) => { fill(90); textAlign(LEFT, TOP); textSize(12); text(a, x0, y); fill(20); text(b, x0 + 170, y); y += 19; };
  fila('Material', m.corto + '  (n = ' + nf(m.n, 1, 1) + ')');
  fila('Temperatura T', nf(T, 1, 0) + ' K');
  fila('Brecha Eg(T)', nf(eg, 1, 4) + ' eV');
  fila('Voltaje aplicado V', nf(V, 1, 3) + ' V');
  fila('Voltaje en la unión Vj', nf(Vj, 1, 3) + ' V');
  fila('Corriente I', formatoI(I));
  fila('Barrera e(Vbi − Vj)', nf(phi, 1, 3) + ' eV');
  fila('Energía del fotón (pico)', nf(Epico, 1, 3) + ' eV');
  fila('Longitud de onda (pico)', nf(lpico, 1, 1) + ' nm');
  fila('Región', nombreRegion(lpico));

  if (I > 1.5 * I_NOMINAL) {
    fill(190, 40, 40); textSize(11); textAlign(LEFT, TOP);
    text('Corriente muy superior a la nominal (~20 mA): en un LED real\nse requiere una resistencia limitadora.', x0, y + 4);
  }
}

// ------------------------------------------------------------------
// Curva I-V
// ------------------------------------------------------------------
function curvasIV(T) {
  const clave = T.toFixed(0);
  if (cacheIV.clave === clave) return cacheIV.curvas;
  const curvas = MATERIALES.map((m) => {
    const eg = brecha(m, T), pts = [];
    for (let k = 0; k <= 400; k++) {
      const V = -1 + 5 * k / 400;
      pts.push({ V, I: puntoOperacion(V, eg, m.n, T).I });
    }
    return pts;
  });
  cacheIV = { clave, curvas };
  return curvas;
}

function dibujarIV() {
  const { T, V, I, lpico } = estado;
  const im = int(selMat.value());
  panel(IVP.x, IVP.y, IVP.w, IVP.h, 'Curva corriente-voltaje');
  const L = IVP.x + 55, R = IVP.x + IVP.w - 12, Tp = IVP.y + 32, B = IVP.y + IVP.h - 32;
  const log = chkLog.checked();
  const xV = (v) => map(v, -1, 4, L, R);
  const yI = log
    ? (i) => map(Math.log10(max(i, 1e-12)), -9, -1, B, Tp)
    : (i) => map(i, 0, 40e-3, B, Tp);

  // Rejilla y ejes
  stroke(235); textSize(10);
  for (let v = -1; v <= 4; v++) line(xV(v), Tp, xV(v), B);
  if (log) { for (let e = -9; e <= -1; e++) line(L, yI(Math.pow(10, e)), R, yI(Math.pow(10, e))); }
  else { for (let i = 0; i <= 40; i += 10) line(L, yI(i * 1e-3), R, yI(i * 1e-3)); }
  stroke(120); line(L, B, R, B); line(L, Tp, L, B);
  if (!log) line(xV(0), Tp, xV(0), B);
  noStroke(); fill(80); textAlign(CENTER, TOP);
  for (let v = -1; v <= 4; v++) text(v, xV(v), B + 3);
  text('V (V)', (L + R) / 2, B + 15);
  textAlign(RIGHT, CENTER);
  if (log) { for (let e = -9; e <= -1; e += 2) text('1e' + (e + 3), L - 4, yI(Math.pow(10, e))); }
  else { for (let i = 0; i <= 40; i += 10) text(i, L - 4, yI(i * 1e-3)); }
  push(); translate(IVP.x + 14, (Tp + B) / 2); rotate(-HALF_PI); textAlign(CENTER, CENTER);
  text('I (mA)', 0, 0); pop();

  // Curvas
  const curvas = curvasIV(T);
  curvas.forEach((pts, k) => {
    if (k === im) return;
    stroke(205); strokeWeight(1); noFill(); dibujarCurva(pts, xV, yI, log, Tp, B);
  });
  const cl = lpico >= 380 && lpico <= 780 ? colorLambda(lpico) : color(110, 40, 140);
  stroke(red(cl) * 0.8, green(cl) * 0.8, blue(cl) * 0.8); strokeWeight(2.5); noFill();
  dibujarCurva(curvas[im], xV, yI, log, Tp, B);
  strokeWeight(1);

  // Punto de operación
  const yo = log ? yI(abs(I)) : yI(I);
  if ((log && I > 1e-12) || (!log && I <= 40e-3)) {
    stroke(0); fill(255, 210, 0); circle(xV(V), constrain(yo, Tp, B), 10);
  } else if (!log) {
    noStroke(); fill(190, 40, 40); textAlign(RIGHT, TOP); textSize(10); text('punto fuera de escala ↑', R, Tp + 2);
  }
  noStroke(); fill(130); textSize(10); textAlign(LEFT, TOP);
  text('gris: otros materiales a la misma T', L + 5, Tp + 2);
}

function dibujarCurva(pts, xV, yI, log, Tp, B) {
  beginShape();
  for (const p of pts) {
    if (log && p.I <= 1e-12) { endShape(); beginShape(); continue; }
    const y = yI(p.I);
    if (y > B) { endShape(); beginShape(); continue; }
    if (y < Tp) { vertex(xV(p.V), Tp); break; }
    vertex(xV(p.V), y);
  }
  endShape();
}

// ------------------------------------------------------------------
// Espectro de emisión
// ------------------------------------------------------------------
function dibujarEspectro() {
  const { eg, T, I, lpico } = estado;
  panel(ESP.x, ESP.y, ESP.w, ESP.h, 'Espectro de emisión (forma normalizada)');
  const L = ESP.x + 20, R = ESP.x + ESP.w - 12, Tp = ESP.y + 35, B = ESP.y + ESP.h - 42;
  const xl = (l) => map(l, 300, 1000, L, R);

  // Máximo para normalizar
  let smax = 0;
  for (let l = 300; l <= 1000; l += 0.5) {
    const E = HC / l; const s = espectro(E, eg, T) * HC / (l * l);
    if (s > smax) smax = s;
  }
  const emite = I > 1e-6;
  for (let px = L; px <= R; px++) {
    const l = map(px, L, R, 300, 1000);
    const E = HC / l;
    const s = smax > 0 ? espectro(E, eg, T) * HC / (l * l) / smax : 0;
    if (s > 0.002) {
      stroke(colorLambda(l, emite ? 230 : 60));
      line(px, B, px, B - s * (B - Tp));
    }
  }
  stroke(120); line(L, B, R, B);
  // Barra de espectro visible
  noStroke();
  for (let px = L; px <= R; px++) {
    const l = map(px, L, R, 300, 1000);
    if (l >= 380 && l <= 780) { fill(colorLambda(l)); rect(px, B + 3, 1.2, 7); }
  }
  fill(110); textSize(9); textAlign(CENTER, TOP);
  text('UV', xl(340), B + 3); text('IR', xl(880), B + 3);
  fill(80); textSize(10);
  for (let l = 300; l <= 1000; l += 100) text(l, xl(l), B + 12);
  text('λ (nm)', (L + R) / 2, B + 25);

  // Pico
  stroke(60);
  for (let y = Tp - 4; y < B; y += 6) line(xl(lpico), y, xl(lpico), y + 3);
  noStroke(); fill(30); textSize(11);
  textAlign(lpico > 800 ? RIGHT : LEFT, TOP);
  text('λ pico = ' + nf(lpico, 1, 1) + ' nm', xl(lpico) + (lpico > 800 ? -5 : 5), Tp - 6);
  if (!emite) { fill(150, 40, 40); textAlign(CENTER, CENTER); text('sin emisión apreciable (I < 1 µA)', (L + R) / 2, (Tp + B) / 2); }
}

// ------------------------------------------------------------------
// Registro de medidas
// ------------------------------------------------------------------
function registrarMedida() {
  const { m, T, V, I, lpico } = estado;
  medidas.push({ mat: m.corto, T, V, I, l: lpico });
}

function exportarCSV() {
  const lineas = ['material,T_K,V_V,I_mA,lambda_pico_nm'];
  for (const d of medidas) lineas.push([d.mat, d.T, d.V.toFixed(3), (d.I * 1e3).toExponential(4), d.l.toFixed(1)].join(','));
  saveStrings(lineas, 'medidas_LED', 'csv');
}

function dibujarMedidas() {
  panel(MED.x, MED.y, MED.w, MED.h, 'Medidas registradas (' + medidas.length + ')');
  const cols = [MED.x + 12, MED.x + 40, MED.x + 128, MED.x + 175, MED.x + 225, MED.x + 300];
  textSize(11); textAlign(LEFT, TOP); fill(90);
  const enc = ['#', 'material', 'T (K)', 'V (V)', 'I (mA)', 'λ (nm)'];
  enc.forEach((t, k) => text(t, cols[k], MED.y + 30));
  stroke(220); line(MED.x + 10, MED.y + 45, MED.x + MED.w - 10, MED.y + 45); noStroke();
  fill(25);
  const ini = max(0, medidas.length - 7);
  for (let i = ini; i < medidas.length; i++) {
    const d = medidas[i], y = MED.y + 50 + (i - ini) * 15;
    const Ima = d.I * 1e3;
    const fila = [i + 1, d.mat, d.T, nf(d.V, 1, 3), abs(Ima) >= 0.01 ? nf(Ima, 1, 3) : Ima.toExponential(2), nf(d.l, 1, 1)];
    fila.forEach((t, k) => text(t, cols[k], y));
  }
  if (medidas.length === 0) {
    fill(140); textAlign(CENTER, CENTER);
    text('Use «Registrar medida» para guardar (V, I, λ)', MED.x + MED.w / 2, MED.y + 100);
  }
}

// ------------------------------------------------------------------
// Teclado: ajuste fino del voltaje
// ------------------------------------------------------------------
function keyPressed() {
  const paso = keyIsDown(SHIFT) ? 0.001 : 0.01;
  if (keyCode === RIGHT_ARROW) { slV.value(min(4, slV.value() + paso)); return false; }
  if (keyCode === LEFT_ARROW) { slV.value(max(-1, slV.value() - paso)); return false; }
}


// ============================================================
// ADAPTACIÓN PARA LA PÁGINA
// Contenido original de index.html y style.css, que la página no
// carga como archivos separados. No cambia la física.
// ============================================================
{
  const lienzoBase = document.getElementById('canvas');
  if (lienzoBase) lienzoBase.remove();
  const estilo = document.createElement('style');
  estilo.textContent = `
body { margin: 0; padding: 16px; background: #eceef3; font-family: Helvetica, Arial, sans-serif; color: #283040; }
    h1 { font-size: 20px; margin: 0 0 10px 0; }
    #contenedor { width: 1000px; margin: 0 auto; }
    #lienzo canvas { display: block; border-radius: 8px; }
    #controles { margin-top: 10px; background: #fff; border: 1px solid #d2d6de; border-radius: 8px; padding: 10px 14px; }
    .fila { display: flex; align-items: center; gap: 10px; margin: 6px 0; font-size: 14px; flex-wrap: wrap; }
    .deslizador { width: 420px; }
    .nota { font-size: 12px; color: #777; }
    button { font-size: 13px; padding: 5px 10px; border-radius: 6px; border: 1px solid #aab; background: #f6f7fa; cursor: pointer; }
    button:hover { background: #e6e9f2; }
    select { font-size: 13px; padding: 3px; }
`;
  document.head.appendChild(estilo);
  document.body.insertAdjacentHTML('beforeend', `
<div id="contenedor">
    <h1>Física del diodo LED: unión p-n, recombinación radiativa y emisión de luz</h1>
    <div id="lienzo"></div>
    <div id="controles"></div>
  </div>
`);
}

// ============================================================
// AJUSTE AL ANCHO DE LA PÁGINA (2026)
// Reduce la vista cuando el panel es más angosto que la simulación
// y corrige la posición del ratón. No cambia la física.
// ============================================================
{
  const ANCHO = 1000; // ancho original en píxeles
  let escala = 1;
  const ajustar = () => {
    const cuerpo = document.body;
    const disponible = document.documentElement.clientWidth;
    escala = Math.max(0.5, Math.min(1, disponible / ANCHO));
    const m = getComputedStyle(cuerpo);
    const margen = parseFloat(m.marginLeft) + parseFloat(m.marginRight);
    document.documentElement.style.overflow = "auto";
    cuerpo.style.overflow = "visible";
    cuerpo.style.position = "absolute";
    cuerpo.style.top = "0";
    cuerpo.style.left = "0";
    cuerpo.style.width = disponible / escala - margen + "px";
    cuerpo.style.transformOrigin = "0 0";
    cuerpo.style.transform = "scale(" + escala + ")";
  };
  ajustar();
  window.addEventListener("load", ajustar);
  window.addEventListener("resize", ajustar);
  const original = p5.prototype._updateNextMouseCoords;
  p5.prototype._updateNextMouseCoords = function (e) {
    original.call(this, e);
    if (escala !== 1) {
      this._setProperty("mouseX", this.mouseX / escala);
      this._setProperty("mouseY", this.mouseY / escala);
    }
  };
}
