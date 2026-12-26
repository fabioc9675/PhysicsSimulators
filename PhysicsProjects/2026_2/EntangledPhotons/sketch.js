/*************************************************************
 ******** FUENTE DE FOTONES ENTRELAZADOS *********************
 *************************************************************
 ** Autor: Jerónimo Loaiza Sarmiento                        **
 **        Miguel Ángel Giraldo                             **
 **        Felipe Quitián Gallego                           **
 ** Institución: Universidad de Antioquia                   **
 ** Curso: Laboratorio avanzado 3  2026-2                   **
 *************************************************************
 ** Librerías necesarias:                                   **
 **   - p5.js (v1.9.0 o superior; incluida por defecto en   **
 **     editor.p5js.org).                                   **
 **   - p5.dom (integrada en el núcleo de p5.js desde v1.0).**
 **   - No requiere librerías externas adicionales.         **
 *************************************************************/

// Modos de operación:
// - ideal: fuente pura ideal (|Φ⁺⟩, τ = 5 ns, 500 pares/(s·mW))
// - udea: parámetros experimentales de la tesis de maestría (|Φ⁻⟩, τ = 9 ns,
//         280 pares/(s·mW), V_HV ≈ 93.3 %, V_DA ≈ 89.9 %, S ≈ 2.58)
const MODOS = {
  ideal: {
    nombre: 'Ideal',
    estadoRef: 'Φ⁺',
    lambda: 405e-9, L: 5.5e-3, no: 1.55714, ne: 1.56670,
    R: 5.0e5, etaA: 0.10, etaB: 0.10, dark: 100, tau: 5e-9, P: 10,
    p: 1.0, gamma: 1.0, qwpDef: 0
  },
  udea: {
    nombre: 'UdeA',
    estadoRef: 'Φ⁻',
    lambda: 405e-9, L: 5.5e-3, no: 1.55714, ne: 1.56670,
    R: 2.8e5, etaA: 0.10, etaB: 0.10, dark: 100, tau: 9e-9, P: 10,
    p: 0.933, gamma: 0.9636, qwpDef: 90
  }
};

let modo = 'ideal';
let FIS = { ...MODOS[modo] };
const RAD = Math.PI / 180;

// Modelo cuántico: ρ = p · ρ_deph(a, b, φ, γ) + (1 − p) · I/4
// donde p modela mezcla isotrópica (limita V_HV) y γ modela decoherencia
// temporal/espectral entre |HH⟩ y |VV⟩ (limita V_DA).
function retardoCuarzo(thDeg) {
  const s = Math.sin(thDeg * RAD);
  return 2 * Math.PI * FIS.L / FIS.lambda *
    (Math.sqrt(FIS.ne * FIS.ne - s * s) - Math.sqrt(FIS.no * FIS.no - s * s));
}

// QWP con eje rápido a 0° (H) o 90° (V): introduce un salto relativo de π sin alterar |a|, |b|.
function faseEstado(thDeg, qwpDeg) {
  const faseQwp = qwpDeg === 90 ? Math.PI : 0;
  return retardoCuarzo(thDeg) - retardoCuarzo(0) + faseQwp;
}

function estado(hwpDeg, quartzDeg, qwpDeg) {
  const t = 2 * hwpDeg * RAD;
  return {
    a: Math.sin(t),
    b: Math.cos(t),
    phi: faseEstado(quartzDeg, qwpDeg),
    p: FIS.p,
    gamma: FIS.gamma
  };
}

function pConj(st, al, be) {
  const ca = Math.cos(al * RAD), sa = Math.sin(al * RAD);
  const cb = Math.cos(be * RAD), sb = Math.sin(be * RAD);
  const p0 = st.a * st.a * ca * ca * cb * cb +
    st.b * st.b * sa * sa * sb * sb +
    2 * st.gamma * st.a * st.b * Math.cos(st.phi) * ca * cb * sa * sb;
  return st.p * p0 + (1 - st.p) / 4;
}

function pSimple(st, al) {
  const c = Math.cos(al * RAD), s = Math.sin(al * RAD);
  return st.p * (st.a * st.a * c * c + st.b * st.b * s * s) + (1 - st.p) / 2;
}

function correlacion(st, al, be) {
  return pConj(st, al, be) + pConj(st, al + 90, be + 90) -
    pConj(st, al, be + 90) - pConj(st, al + 90, be);
}

const AJUSTES = (al, be) => [[al, be], [al, be + 45], [al + 45, be], [al + 45, be + 45]];
const NOMBRE_MENOS = ['E(a,b)', 'E(a,b′)', 'E(a′,b)', 'E(a′,b′)'];

function variante(Es) {
  const suma = Es[0] + Es[1] + Es[2] + Es[3];
  let k = 0, mejor = -1;
  for (let i = 0; i < 4; i++) {
    const s = Math.abs(suma - 2 * Es[i]);
    if (s > mejor + 1e-12) { mejor = s; k = i; }
  }
  return k;
}

function chshDetalle(st, al, be) {
  const Es = AJUSTES(al, be).map(([x, y]) => correlacion(st, x, y));
  const k = variante(Es);
  return { S: Es[0] + Es[1] + Es[2] + Es[3] - 2 * Es[k], k, Es };
}
function chsh(st, al, be) { return chshDetalle(st, al, be).S; }

// Concurrencia exacta para un estado X de dos qubits
function concurrencia(st) {
  return Math.max(0, 2 * (st.p * st.gamma * Math.abs(st.a * st.b) - (1 - st.p) / 4));
}

// Cotas de Horodecki (general y restringida a polarizadores lineales en el plano XZ)
function sMaxima(st) {
  const t2 = 2 * st.gamma * Math.abs(st.a * st.b);
  return 2 * st.p * Math.sqrt(1 + t2 * t2);
}
function sMaxLineal(st) {
  const t = 2 * st.gamma * st.a * st.b * Math.cos(st.phi);
  return 2 * st.p * Math.sqrt(1 + t * t);
}
function fidelidadBell(st, signo) {
  return (1 - st.p) / 4 + st.p * (1 + signo * 2 * st.gamma * st.a * st.b * Math.cos(st.phi)) / 2;
}

function tasas(st, al, be) {
  const sA = FIS.R * FIS.etaA * pSimple(st, al) + FIS.dark;
  const sB = FIS.R * FIS.etaB * pSimple(st, be) + FIS.dark;
  const acc = sA * sB * FIS.tau;
  const ver = FIS.R * FIS.etaA * FIS.etaB * pConj(st, al, be);
  return { sA, sB, acc, coinc: ver + acc };
}

function poisson(m, gauss) {
  if (m <= 0) return 0;
  if (m < 40) {
    const L = Math.exp(-m); let k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L);
    return k - 1;
  }
  return Math.max(0, Math.round(m + Math.sqrt(m) * gauss()));
}

function gaussBM() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function chshMedido(st, al, be, T) {
  const k = chshDetalle(st, al, be).k;
  let S = 0, var2 = 0;
  const aj = AJUSTES(al, be);
  for (let i = 0; i < 4; i++) {
    const x = aj[i][0], y = aj[i][1];
    const pares4 = [[x, y], [x + 90, y + 90], [x, y + 90], [x + 90, y]];
    const n = [];
    for (let j = 0; j < 4; j++) n.push(poisson(tasas(st, pares4[j][0], pares4[j][1]).coinc * T, gaussBM));
    const tot = n[0] + n[1] + n[2] + n[3];
    const E = tot > 0 ? (n[0] + n[1] - n[2] - n[3]) / tot : 0;
    S += (i === k ? -1 : 1) * E;
    var2 += tot > 0 ? (1 - E * E) / tot : 1;
  }
  return { S, sigma: Math.sqrt(var2), k };
}

// Figuras de mérito: brillo, heralding, visibilidades proyectadas en cada base (HV y DA) y curvas C(β)
function figurasMerito(st, al, be, T) {
  const comb = [[al, be], [al + 90, be + 90], [al, be + 90], [al + 90, be]];
  let C = 0, acc = 0, nA = 0, nB = 0;
  for (let i = 0; i < 4; i++) {
    const r = tasas(st, comb[i][0], comb[i][1]);
    const c = poisson(r.coinc * T, gaussBM);
    const a = poisson(r.sA * T, gaussBM);
    const b = poisson(r.sB * T, gaussBM);
    C += c;
    acc += a * b * FIS.tau / T;
    if (i < 2) { nA += a; nB += b; }
  }
  const Cnet = (C - acc) / T;
  const SA = nA / T - 2 * FIS.dark, SB = nB / T - 2 * FIS.dark;
  const sC = Math.sqrt(Math.max(C, 0)) / T;
  const brillo = Cnet / FIS.P / 1000;
  const sBrillo = sC / FIS.P / 1000;
  const etaA = SB > 0 ? Cnet / SB : 0;
  const etaB = SA > 0 ? Cnet / SA : 0;
  const eta = SA > 0 && SB > 0 ? Cnet / Math.sqrt(SA * SB) : 0;
  const rC = Cnet > 0 ? sC / Cnet : 0;
  const rA = SA > 0 ? Math.sqrt(Math.max(nA, 0)) / T / SA : 0;
  const rB = SB > 0 ? Math.sqrt(Math.max(nB, 0)) / T / SB : 0;
  const sEta = eta * Math.sqrt(rC * rC + 0.25 * rA * rA + 0.25 * rB * rB);

  const NB = 12, estados = [0, 90, 45, 135];
  const Vs = [], sV = [], curvas = [];
  for (let k = 0; k < estados.length; k++) {
    let s0 = 0, sc = 0, ss = 0;
    const pts = [];
    for (let j = 0; j < NB; j++) {
      const bj = j * 180 / NB;
      const n = poisson(tasas(st, estados[k], bj).coinc * T, gaussBM);
      pts.push({ b: bj, tasa: n / T });
      s0 += n;
      sc += n * Math.cos(2 * bj * RAD);
      ss += n * Math.sin(2 * bj * RAD);
    }
    curvas.push(pts);
    if (s0 < 10) {
      Vs.push(null);
      sV.push(null);
    } else {
      const media = s0 / NB;
      const amp = 2 / NB * (k < 2 ? Math.abs(sc) : Math.abs(ss));
      const v = Math.min(1, amp / media);
      Vs.push(v);
      sV.push(Math.sqrt(Math.max(0, 2 - v * v) / (media * NB)));
    }
  }

  const prom = (i1, i2) => {
    const v1 = Vs[i1], v2 = Vs[i2], e1 = sV[i1], e2 = sV[i2];
    if (v1 !== null && v2 !== null) return [(v1 + v2) / 2, Math.hypot(e1, e2) / 2];
    if (v1 !== null) return [v1, e1];
    if (v2 !== null) return [v2, e2];
    return [null, null];
  };
  const [VHV, sVHV] = prom(0, 1);
  const [VDA, sVDA] = prom(2, 3);
  return { brillo, sBrillo, eta, sEta, etaA, etaB, Vs, sV, VHV, sVHV, VDA, sVDA, curvas };
}

// Estado de la simulación e interfaz
let pv = { hwp: 22.5, q: 0, qwp: 0, al: 0, be: 22.5 };
let vis = { hwp: 22.5, phi: 0, al: 0, be: 22.5 };
let T = 1, pausa = false, etiquetas = true;
let st, ult = null, med = null, figs = null, acumT = 0;
let registro = [];
let fotones = [], pares = [], pulsos = [], destellos = [];
let emisionAcum = 0;
let L = {}, fondo, sW = 1, oX = 0, oY = 0;
let leds = { A: 0, B: 0, AB: 0 };
let ui = {};
let reducido = false;

const FM = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const COL = {
  bg: '#f3f1ec', panel: '#fdfcfa', line: '#cfcbc1', text: '#22211f', muted: '#6e6b63',
  pump: '#6b3fa0', nir: '#b42318', accent: '#1d6a8a', pulse: '#c2610c', neg: '#9c3d6b',
  grid: '#e4e1d9', cuarzo: '#2a62a8', equipo: '#e3e0d8', equipoLinea: '#8d897f', mesa: '#f7f5f0',
  filtro: '#c47b27'
};
const COL_CURVAS = ['#1d6a8a', '#6b3fa0', '#b42318', '#c2610c'];
const NOM_CURVAS = ['H 0°', 'V 90°', 'D 45°', 'A 135°'];
const RGB_NIR = [180, 35, 24];
const RGB_PULSO = [194, 97, 12];

const MUNDO = { x0: -590, x1: 350, z0: -282, z1: 282 };
const G = {
  laser: [-208.5, -236.5, -65, -163.5], emis: [-60, -200], pbs: [-25, -200],
  m1: [300, -200], m2: [300, 0], hwp: 245.5, qwp: 205.5, cuarzo: 142.75,
  bbo: 0.5, bloque: -480, m3: [-500.3148, -26.168], m4: [-500.3148, 26.168],
  polA: [-418.3996, -83.5256], fibA: [-323.7057, -149.8312],
  polB: [-418.3996, 83.5256], fibB: [-323.7055, 149.831],
  filtA: [-366.32, -119.99], filtB: [-366.32, 119.99],
  spcmA: [-290, -246], spcmB: [-290, 246], contador: [-548, 0]
};

function linea(pts) {
  const acum = [0];
  for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, acum, total: acum[acum.length - 1] };
}
function puntoEn(cam, d) {
  d = Math.max(0, Math.min(d, cam.total));
  let i = 1;
  while (i < cam.acum.length - 1 && cam.acum[i] < d) i++;
  const f = (d - cam.acum[i - 1]) / Math.max(1e-9, cam.acum[i] - cam.acum[i - 1]);
  const p = cam.pts[i - 1], q = cam.pts[i];
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
}
function bezierPts(a, c1, c2, b, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
      u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]
    ]);
  }
  return out;
}

const camBomba = linea([G.emis, G.m1, G.m2, [G.bloque, 0]]);
const dBBO = 360 + 200 + (300 - G.bbo);
const fibraA = bezierPts(G.fibA, [-308, -160], [-292, -190], [G.spcmA[0], G.spcmA[1] + 20], 14);
const fibraB = bezierPts(G.fibB, [-308, 160], [-292, 190], [G.spcmB[0], G.spcmB[1] - 20], 14);
const camA = linea([[G.bbo, 0], G.m3, G.polA, G.fibA, ...fibraA.slice(1)]);
const camB = linea([[G.bbo, 0], G.m4, G.polB, G.fibB, ...fibraB.slice(1)]);
const dPolA = linea([[G.bbo, 0], G.m3, G.polA]).total;
const dPolB = linea([[G.bbo, 0], G.m4, G.polB]).total;
const dFibA = linea([[G.bbo, 0], G.m3, G.polA, G.fibA]).total;
const cableA = linea([[G.spcmA[0] - 35, G.spcmA[1]], [G.contador[0], G.spcmA[1]], [G.contador[0], -64]]);
const cableB = linea([[G.spcmB[0] - 35, G.spcmB[1]], [G.contador[0], G.spcmB[1]], [G.contador[0], 64]]);

function setup() {
  construirPagina();
  const cont = document.getElementById('lienzo');
  const [w, h] = dimLienzo();
  const c = createCanvas(w, h);
  c.parent(cont);
  pixelDensity(Math.min(2, displayDensity()));
  reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  construirControles();
  actualizarSupuestos();
  st = estado(pv.hwp, pv.q, pv.qwp);
  calcularLayout();
  muestreo();
}

function dimLienzo() {
  const cont = document.getElementById('lienzo');
  const w = Math.max(1120, cont.clientWidth || windowWidth - 300);
  const h = Math.max(780, cont.clientHeight || windowHeight);
  return [w, h];
}

function windowResized() {
  const [w, h] = dimLienzo();
  resizeCanvas(w, h);
  calcularLayout();
}

function calcularLayout() {
  const p = 14, rw = constrain(width * 0.29, 340, 420);
  const cw = width - rw - 3 * p;
  const hTot = height - 2 * p;

  L.mont = { x: p, y: p, w: cw, h: hTot * 0.56 };
  const by = L.mont.y + L.mont.h + p, bh = height - by - p;
  const wp = cw * 0.54 - p / 2;
  L.pol = { x: p, y: by, w: wp, h: bh };
  L.vis = { x: p + wp + p, y: by, w: cw - wp - p, h: bh };

  const rx = width - rw - p, hDer = hTot - 2 * p;
  const hb = hDer * 0.44;
  const hc = hDer * 0.25;
  const hf = hDer - hb - hc;
  L.bell = { x: rx, y: p, w: rw, h: hb };
  L.cont = { x: rx, y: p + hb + p, w: rw, h: hc };
  L.fig  = { x: rx, y: p + hb + p + hc + p, w: rw, h: hf };

  const m = L.mont, tH = 30;
  sW = Math.min((m.w - 30) / (MUNDO.x1 - MUNDO.x0), (m.h - tH - 16) / (MUNDO.z1 - MUNDO.z0));
  oX = m.x + (m.w - sW * (MUNDO.x1 - MUNDO.x0)) / 2 - MUNDO.x0 * sW;
  oY = m.y + tH + (m.h - tH - 8 - sW * (MUNDO.z1 - MUNDO.z0)) / 2 - MUNDO.z0 * sW;
  construirFondo();
}

function W(p) { return [oX + p[0] * sW, oY + p[1] * sW]; }

function construirControles() {
  const box = select('#controles');

  const gm = createDiv().addClass('grupo').parent(box);
  createElement('label', 'Régimen de la fuente').parent(createDiv().addClass('cab').parent(gm));
  const fm = createDiv().addClass('fila').parent(gm);
  ui.modoBtns = {};
  for (const k of ['ideal', 'udea']) {
    const b = botonSimple(fm, MODOS[k].nombre, () => cambiarModo(k));
    if (k === modo) b.addClass('on');
    ui.modoBtns[k] = b;
  }

  ui.hwp = grupoSlider(box, 'Lámina λ/2 del bombeo (θ)', 'hwp', 0, 90, 0.1, pv.hwp, COL.pump, v => { pv.hwp = v; recalcular(); });
  const fh = createDiv().addClass('fila').parent(ui.hwp.g);
  botonSimple(fh, '22.5° (balanceado)', () => fijar('hwp', 22.5));
  botonSimple(fh, '0° (solo |VV⟩)', () => fijar('hwp', 0));
  botonSimple(fh, '45° (solo |HH⟩)', () => fijar('hwp', 45));

  const gqwp = createDiv().addClass('grupo').parent(box);
  createElement('label', 'Lámina λ/4 del bombeo (eje rápido)').parent(createDiv().addClass('cab').parent(gqwp));
  const fqwp = createDiv().addClass('fila').parent(gqwp);
  ui.qwpBtns = {};
  for (const [ang, txt] of [[0, '0° (H → Φ⁺)'], [90, '90° (V → Φ⁻)']]) {
    const b = botonSimple(fqwp, txt, () => fijarQwp(ang));
    if (ang === pv.qwp) b.addClass('on');
    ui.qwpBtns[ang] = b;
  }

  ui.q = grupoSlider(box, 'Inclinación del cuarzo (θq)', 'cuarzo', -20, 20, 0.01, pv.q, COL.cuarzo, v => { pv.q = v; recalcular(); });
  const fq = createDiv().addClass('fila').parent(ui.q.g);
  for (const d of [-0.1, -0.01, 0.01, 0.1]) {
    botonSimple(fq, (d > 0 ? '+' : '−') + Math.abs(d).toFixed(2) + '°', () => fijar('q', constrain(+(pv.q + d).toFixed(2), -20, 20)));
  }
  botonSimple(fq, '0°', () => fijar('q', 0));
  ui.qNota = createDiv('').addClass('nota').parent(ui.q.g);

  ui.al = grupoSlider(box, 'Polarizador A (α)', 'alpha', 0, 180, 0.5, pv.al, COL.nir, v => { pv.al = v; recalcular(); });
  presetsPol(ui.al.g, 'al');
  ui.be = grupoSlider(box, 'Polarizador B (β)', 'beta', 0, 180, 0.5, pv.be, COL.nir, v => { pv.be = v; recalcular(); });
  presetsPol(ui.be.g, 'be');
  const fb = createDiv().addClass('fila').parent(ui.be.g);
  botonSimple(fb, 'Ajuste CHSH: β = α + 22.5°', () => fijar('be', ((pv.al + 22.5) % 180 + 180) % 180));

  const gi = createDiv().addClass('grupo').parent(box);
  createElement('label', 'Tiempo de integración y utilidades').parent(createDiv().addClass('cab').parent(gi));
  const fi = createDiv().addClass('fila').parent(gi);
  ui.tBtns = [];
  for (const t of [0.1, 0.5, 1, 2]) {
    const b = botonSimple(fi, 'T = ' + t + ' s', () => { T = t; acumT = 0; ui.tBtns.forEach(x => x.removeClass('on')); b.addClass('on'); });
    if (t === T) b.addClass('on');
    ui.tBtns.push(b);
  }
  const fa = createDiv().addClass('fila').parent(gi);
  ui.pausa = botonSimple(fa, 'Pausar', () => { pausa = !pausa; ui.pausa.html(pausa ? 'Continuar' : 'Pausar'); ui.pausa.toggleClass('on'); });
  ui.etq = botonSimple(fa, 'Etiquetas', () => { etiquetas = !etiquetas; ui.etq.toggleClass('on'); construirFondo(); });
  ui.etq.addClass('on');
  botonSimple(fa, 'Restablecer', reiniciar);
  botonSimple(fa, 'CSV', exportarCSV);
  actualizarNotas();
}

function cambiarModo(k) {
  modo = k;
  FIS = { ...MODOS[k] };
  for (const m of Object.keys(ui.modoBtns)) {
    if (m === k) ui.modoBtns[m].addClass('on');
    else ui.modoBtns[m].removeClass('on');
  }
  pv.qwp = FIS.qwpDef;
  actualizarBtnsQwp();
  actualizarSupuestos();
  fijar('hwp', 22.5);
  fijar('q', 0);
  fijar('al', 0);
  fijar('be', 22.5);
}

function fijarQwp(ang) {
  pv.qwp = ang;
  actualizarBtnsQwp();
  recalcular();
}
function actualizarBtnsQwp() {
  for (const a of [0, 90]) {
    if (pv.qwp === a) ui.qwpBtns[a].addClass('on');
    else ui.qwpBtns[a].removeClass('on');
  }
}

function actualizarSupuestos() {
  const el = document.getElementById('supuestos');
  if (!el) return;
  const brilloNom = (FIS.R * FIS.etaA * FIS.etaB / FIS.P).toFixed(0);
  const tauNs = (FIS.tau * 1e9).toFixed(0);
  el.innerHTML =
    'Régimen <b>' + FIS.nombre + '</b>: R = ' + (FIS.R / 1e5).toFixed(1) + '×10⁵ s⁻¹ a ' + FIS.P + ' mW (' + brilloNom + ' pares/(s·mW)), ' +
    'η = ' + (FIS.etaA * 100).toFixed(0) + ' %, oscuras ' + FIS.dark + ' s⁻¹, τ = ' + tauNs + ' ns, ' +
    'p = ' + FIS.p.toFixed(3) + ', γ = ' + FIS.gamma.toFixed(3) + '.<br>' +
    'Cuarzo corte a, L = 5.5 mm, eje óptico vertical, n_o = 1.55714, n_e = 1.56670 (404.7 nm). Filtros 800 ± 20 nm.<br>' +
    'La animación de fotones es ilustrativa: reproduce la estadística cuántica conjunta, no la tasa real.';
}

function grupoSlider(parent, titulo, simbolo, mn, mx, paso, v0, color, cb) {
  const g = createDiv().addClass('grupo').parent(parent);
  const cab = createDiv().addClass('cab').parent(g);
  const id = 'r_' + simbolo.replace(/[^a-zA-Z]/g, '') + Math.floor(Math.random() * 1e6);
  createElement('label', titulo).attribute('for', id).parent(cab);
  const val = createSpan('').addClass('valor').parent(cab);
  const s = createSlider(mn, mx, v0, paso).id(id).parent(g);
  s.elt.style.color = color;
  s.input(() => { cb(+s.value()); val.html((+s.value()).toFixed(paso < 0.1 ? 2 : 1) + '°'); });
  val.html((+v0).toFixed(paso < 0.1 ? 2 : 1) + '°');
  return { g, s, val, simbolo, paso };
}
function botonSimple(parent, txt, fn) { const b = createButton(txt).parent(parent); b.mousePressed(fn); return b; }
function presetsPol(g, k) {
  const f = createDiv().addClass('fila').parent(g);
  for (const [n, a] of [['H 0°', 0], ['D 45°', 45], ['V 90°', 90], ['A 135°', 135]]) botonSimple(f, n, () => fijar(k, a));
}
function fijar(k, v) {
  pv[k] = v;
  const u = ui[k];
  u.s.value(v);
  u.val.html((+v).toFixed(u.paso < 0.1 ? 2 : 1) + '°');
  recalcular();
}
function reiniciar() {
  pv.qwp = FIS.qwpDef;
  actualizarBtnsQwp();
  fijar('hwp', 22.5); fijar('q', 0); fijar('al', 0); fijar('be', 22.5);
  registro = []; acumT = 0;
}
function recalcular() {
  st = estado(pv.hwp, pv.q, pv.qwp);
  actualizarNotas();
  acumT = 0;
  muestreo();
}
function actualizarNotas() {
  const g = retardoCuarzo(pv.q), f = faseEstado(pv.q, pv.qwp);
  const fm = ((f % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  ui.qNota.html('Retardo Γ = ' + g.toFixed(2) + ' rad<br>Fase del estado φ = ' + (fm / RAD).toFixed(1) + '° (' + (f / (2 * Math.PI)).toFixed(2) + ' vueltas)');
}

function exportarCSV() {
  if (registro.length === 0) return;
  const cab = 't_s,modo,T_s,hwp_deg,qwp_deg,cuarzo_deg,phi_deg,alpha_deg,beta_deg,singles_A,singles_B,coinc_AB,acc_est,S_med,sigma_S,S_teo';
  const contenido = cab + '\n' + registro.map(r => r.join(',')).join('\n');
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'fuente_fotones_entrelazados_' + modo + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function muestreo() {
  const r = tasas(st, pv.al, pv.be);
  ult = {
    A: poisson(r.sA * T, gaussBM), B: poisson(r.sB * T, gaussBM),
    AB: poisson(r.coinc * T, gaussBM), acc: r.acc * T, T
  };
  med = chshMedido(st, pv.al, pv.be, T);
  figs = figurasMerito(st, pv.al, pv.be, T);
  const sT = chsh(st, pv.al, pv.be);
  const phiMod = (((st.phi / RAD) % 360) + 360) % 360;
  registro.push([
    (millis() / 1000).toFixed(2), modo, T, pv.hwp, pv.qwp, pv.q, phiMod.toFixed(2),
    pv.al, pv.be, ult.A, ult.B, ult.AB, ult.acc.toFixed(2),
    med.S.toFixed(4), med.sigma.toFixed(4), sT.toFixed(4)
  ]);
  if (registro.length > 5000) registro.shift();
}

function draw() {
  const dt = Math.min(0.05, deltaTime / 1000);
  if (!pausa) {
    acumT += dt;
    if (acumT >= T) { acumT = 0; muestreo(); }
    animar(dt);
  }
  const k = 1 - Math.pow(0.0005, dt);
  vis.hwp += (pv.hwp - vis.hwp) * k;
  vis.al += (pv.al - vis.al) * k;
  vis.be += (pv.be - vis.be) * k;
  let dp = st.phi - vis.phi;
  dp = Math.atan2(Math.sin(dp), Math.cos(dp));
  vis.phi += dp * k;
  for (const c of ['A', 'B', 'AB']) leds[c] = Math.max(0, leds[c] - dt * 2.5);

  background(COL.bg);
  if (fondo) image(fondo, 0, 0, width, height);
  dinamicoMontaje();
  dibujarFotones();
  panelPolarizacion();
  panelVisibilidad();
  panelBell();
  panelContador();
  panelFiguras();
}

function panelBase(r, titulo, extra) {
  noStroke(); fill(COL.panel); stroke(COL.line); strokeWeight(1);
  rect(r.x, r.y, r.w, r.h, 3);
  noStroke(); fill(COL.text); textFont(FM); textSize(12); textStyle(BOLD); textAlign(LEFT, TOP);
  text(titulo, r.x + 14, r.y + 11);
  textStyle(NORMAL);
  if (extra) { fill(COL.muted); textSize(10.5); textAlign(RIGHT, TOP); text(extra, r.x + r.w - 14, r.y + 12); }
}

function etiqueta(g, p, t, al, dy) {
  const q = W(p);
  g.textAlign(al || CENTER, CENTER);
  g.text(t, q[0], q[1] + (dy || 0));
}

function construirFondo() {
  if (!L.mont) return;
  if (fondo) fondo.remove();
  fondo = createGraphics(width, height);
  fondo.pixelDensity(Math.min(2, displayDensity()));
  const g = fondo, m = L.mont;
  g.clear();
  g.noStroke(); g.fill(COL.panel); g.stroke(COL.line);
  g.strokeWeight(1); g.rect(m.x, m.y, m.w, m.h, 3);

  g.noStroke(); g.fill(COL.text); g.textFont(FM); g.textSize(12); g.textStyle(BOLD); g.textAlign(LEFT, TOP);
  g.text('a   Montaje óptico (BBO tipo I cruzado)', m.x + 14, m.y + 11);
  g.textStyle(NORMAL);

  const t0 = W([-575, -270]), t1 = W([340, 270]);
  g.noStroke(); g.fill(COL.mesa); g.rect(t0[0], t0[1], t1[0] - t0[0], t1[1] - t0[1], 2);
  g.fill('#d9d6cd');
  for (let x = -575; x <= 340; x += 25) {
    for (let z = -270; z <= 270; z += 25) {
      const p = W([x, z]);
      g.circle(p[0], p[1], Math.max(1.2, 1.6 * sW));
    }
  }

  haz(g, [G.emis, G.m1, G.m2, [0, 0]], COL.pump, 2.2, 255, false);
  haz(g, [[0, 0], [G.bloque, 0]], COL.pump, 1.6, 110, false);
  haz(g, [[G.bbo, 0], G.m3, G.polA, G.fibA], COL.nir, 1.8, 230, true);
  haz(g, [[G.bbo, 0], G.m4, G.polB, G.fibB], COL.nir, 1.8, 230, true);
  const cA = W([G.bbo, 0]), cB = W(G.m3), cC = W(G.m4);
  g.noStroke(); g.fill(RGB_NIR[0], RGB_NIR[1], RGB_NIR[2], 16); g.triangle(cA[0], cA[1], cB[0], cB[1], cC[0], cC[1]);
  g.drawingContext.setLineDash([4, 5]); g.stroke(RGB_NIR[0], RGB_NIR[1], RGB_NIR[2], 90); g.strokeWeight(1);
  const ax = W([-520, 0]); g.line(cA[0], cA[1], ax[0], ax[1]);
  g.drawingContext.setLineDash([]);

  g.noFill(); g.stroke('#9a7b2e'); g.strokeWeight(2.2);
  for (const f of [fibraA, fibraB]) { g.beginShape(); for (const p of f) { const q = W(p); g.vertex(q[0], q[1]); } g.endShape(); }
  g.stroke(COL.equipoLinea); g.strokeWeight(1.4);
  for (const c of [cableA, cableB]) { g.beginShape(); for (const p of c.pts) { const q = W(p); g.vertex(q[0], q[1]); } g.endShape(); }

  caja(g, G.laser, '#d8d5cc', COL.equipoLinea);
  rotRect(g, G.emis[0] + 0.5, -200, 4, 9, 0, '#b9b5aa', COL.muted);
  dibujarPBS(g, G.pbs, 16);

  espejo(g, G.m1, [-1, 1]); espejo(g, G.m2, [-1, -1]);
  espejo(g, G.m3, [0.96126, -0.27564]); espejo(g, G.m4, [0.96126, 0.27564]);
  lamina(g, G.hwp, COL.pump); lamina(g, G.qwp, '#3f5fb0');

  rotRect(g, 3.2, 0, 5.2, 22, 0, '#7fc4d8', COL.accent, 1.1);
  rotRect(g, -2.6, 0, 5.2, 22, 0, '#bce0eb', COL.accent, 1.1);

  rotRect(g, G.filtA[0], G.filtA[1], 3.2, 22, -(125 - 90), '#f5dec2', COL.filtro, 1.1);
  rotRect(g, G.filtB[0], G.filtB[1], 3.2, 22, -(55 - 90), '#f5dec2', COL.filtro, 1.1);

  rotRect(g, G.bloque, 0, 3, 14, 0, '#4a4944', COL.text);
  for (const p of [G.fibA, G.fibB]) { const q = W(p); g.noStroke(); g.fill(COL.pulse); g.circle(q[0], q[1], 4.2 * Math.max(0.9, sW)); }
  modulo(g, G.spcmA, 'Detector A'); modulo(g, G.spcmB, 'Detector B');
  const c0 = W([G.contador[0] - 16, -64]), c1 = W([G.contador[0] + 16, 64]);
  g.fill(COL.equipo); g.stroke(COL.equipoLinea); g.strokeWeight(1); g.rect(c0[0], c0[1], c1[0] - c0[0], c1[1] - c0[1], 2);

  if (etiquetas) {
    g.noStroke(); g.fill(COL.muted); g.textFont(FM); g.textSize(10);
    const et = (p, t, al, dy) => etiqueta(g, p, t, al, dy);
    et([-136, -200], 'Láser 405 nm', CENTER, 0);
    et(G.pbs, 'PBS', CENTER, 18);
    et([G.hwp, 0], 'Lámina λ/2', CENTER, -24);
    et([G.qwp, 0], 'Lámina λ/4', CENTER, 25);
    et([G.cuarzo, 0], 'Cuarzo', CENTER, -24);
    et([0, 0], 'Cristales BBO', CENTER, 22);
    et([-472, 0], 'Bloqueo', LEFT, -10);
    et([G.contador[0], -64], 'Contador', CENTER, -10);
    et([-275, 0], '±3°', CENTER, 0);
    et(G.filtA, 'Filtro 800 nm', LEFT, -16);
    et(G.filtB, 'Filtro 800 nm', LEFT, 16);
    const pa = W(G.polA), pb = W(G.polB);
    g.textAlign(CENTER, CENTER);
    g.text('Polarizador A', pa[0] - 22, pa[1] - 43);
    g.text('Polarizador B', pb[0] - 22, pb[1] + 43);
  }
}

function dibujarPBS(g, p, sz) {
  const q = W(p), s = Math.max(9, sz * sW);
  g.push(); g.translate(q[0], q[1]);
  g.rectMode(CENTER); g.fill('#e8eef5'); g.stroke(COL.cuarzo); g.strokeWeight(1);
  g.rect(0, 0, s, s, 1);
  g.line(-s / 2, -s / 2, s / 2, s / 2);
  g.pop();
}

function haz(g, pts, col, w, alf, punteado) {
  const c = color(col);
  c.setAlpha(alf);
  g.stroke(c); g.strokeWeight(w * Math.max(0.6, sW)); g.noFill();
  if (punteado) g.drawingContext.setLineDash([5, 4]);
  g.beginShape();
  for (const p of pts) { const q = W(p); g.vertex(q[0], q[1]); }
  g.endShape();
  g.drawingContext.setLineDash([]);
}
function caja(g, r, f, s) {
  const a = W([r[0], r[1]]), b = W([r[2], r[3]]);
  g.fill(f); g.stroke(s); g.strokeWeight(1); g.rect(a[0], a[1], b[0] - a[0], b[1] - a[1], 2);
}
function rotRect(g, x, z, w, h, ang, f, s, sw) {
  const p = W([x, z]);
  g.push(); g.translate(p[0], p[1]); g.rotate(ang * RAD);
  g.fill(f); g.stroke(s); g.strokeWeight(sw || 1); g.rectMode(CENTER);
  g.rect(0, 0, Math.max(1.8, w * sW), Math.max(1.8, h * sW), 1);
  g.pop();
}
function espejo(g, p, n) {
  const ang = Math.atan2(n[1], n[0]) / RAD;
  const q = W(p);
  g.push(); g.translate(q[0], q[1]); g.rotate(ang * RAD);
  g.rectMode(CORNER); g.noStroke(); g.fill('#b9b5aa');
  g.rect(-6 * sW, -12.7 * sW, 6 * sW, 25.4 * sW, 1);
  g.fill('#5e6a7a'); g.rect(-1.2 * Math.max(1, sW), -12.7 * sW, 1.2 * Math.max(1, sW), 25.4 * sW);
  g.pop();
}
function lamina(g, x, col) {
  rotRect(g, x, 0, 1.4, 15, 0, col, col);
  const a = W([x - 4, -19]), b = W([x + 4, 19]);
  g.noFill(); g.stroke(COL.equipoLinea); g.rect(a[0], a[1], b[0] - a[0], b[1] - a[1], 2);
}
function modulo(g, c, txt) {
  const a = W([c[0] - 35, c[1] - 20]), b = W([c[0] + 70, c[1] + 20]);
  g.fill(COL.equipo); g.stroke(COL.equipoLinea); g.strokeWeight(1); g.rect(a[0], a[1], b[0] - a[0], b[1] - a[1], 2);
  g.noStroke(); g.fill(COL.text); g.textFont(FM); g.textSize(10.5); g.textAlign(CENTER, CENTER);
  const q = W([c[0] + 24, c[1]]); g.text(txt, q[0], q[1]);
}

function dinamicoMontaje() {
  const m = L.mont;
  noStroke(); fill(COL.muted); textFont(FM); textSize(10.5); textAlign(RIGHT, TOP);
  text('Régimen: ' + FIS.nombre + ' · λ/4 = ' + pv.qwp + '°', m.x + m.w - 14, m.y + 12);

  const q = W([G.cuarzo, 0]);
  push(); translate(q[0], q[1]); rotate(-pv.q * RAD);
  rectMode(CENTER); fill(42, 98, 168, 60); stroke(COL.cuarzo); strokeWeight(1);
  rect(0, 0, 5.5 * sW + 1, 25.4 * sW, 1);
  pop();
  if (Math.abs(pv.q) > 0.005) {
    const a0 = -HALF_PI, a1 = -HALF_PI - pv.q * RAD;
    noFill(); stroke(COL.cuarzo); strokeWeight(1);
    arc(q[0], q[1], 40, 40, Math.min(a0, a1), Math.max(a0, a1));
    noStroke(); fill(COL.cuarzo); textFont(FM); textSize(10); textAlign(CENTER, TOP);
    text(pv.q.toFixed(2) + '°', q[0], q[1] + 13.5 * sW);
  }

  for (const [p, a, d, side] of [[G.polA, vis.al, 125, -1], [G.polB, vis.be, 55, 1]]) {
    const c = W(p);
    push(); translate(c[0], c[1]); rotate(-(d - 90) * RAD);
    rectMode(CENTER); fill('#f0dcd9'); stroke(COL.nir); strokeWeight(1); rect(0, 0, 2.5 * sW + 2, 25 * sW, 1);
    pop();
    const gx = c[0] - 22, gy = c[1] + side * 24, r = 10.5;
    noFill(); stroke(COL.equipoLinea); strokeWeight(1); circle(gx, gy, 2 * r);
    stroke(COL.nir); strokeWeight(2);
    const dx = Math.cos(a * RAD) * r, dy = -Math.sin(a * RAD) * r;
    line(gx - dx, gy - dy, gx + dx, gy + dy);
  }

  const ip = W(G.contador);
  for (const [k, dy] of [['A', -36], ['AB', 0], ['B', 36]]) {
    const v = leds[k];
    const rgb = k === 'AB' ? RGB_PULSO : RGB_NIR;
    noStroke(); fill(rgb[0], rgb[1], rgb[2], 50 + 205 * v);
    circle(ip[0], ip[1] + dy * sW * 0.9, 7 + 5 * v);
  }
  for (const [c, k] of [[G.spcmA, 'A'], [G.spcmB, 'B']]) {
    const p = W([c[0] - 27, c[1]]);
    noStroke(); fill(RGB_NIR[0], RGB_NIR[1], RGB_NIR[2], 50 + 205 * leds[k]); circle(p[0], p[1], 6 + 4 * leds[k]);
  }
}

function animar(dt) {
  const v = reducido ? 260 : 520;
  emisionAcum += dt * (reducido ? 1.5 : 3.2);
  while (emisionAcum >= 1) { emisionAcum -= 1; fotones.push({ d: 0, conv: random() < 0.62 }); }
  for (const f of fotones) {
    const prev = f.d; f.d += v * dt;
    if (f.conv && prev < dBBO && f.d >= dBBO) { f.muerto = true; crearPar(); destellos.push({ p: [G.bbo, 0], t: 0, c: COL.accent }); }
    if (f.d >= camBomba.total) { f.muerto = true; destellos.push({ p: [G.bloque, 0], t: 0, c: COL.pump }); }
  }
  fotones = fotones.filter(f => !f.muerto);
  for (const p of pares) {
    p.d += v * dt;
    for (const s of ['A', 'B']) {
      const o = p[s], dp = s === 'A' ? dPolA : dPolB, cam = s === 'A' ? camA : camB;
      if (!o.fin && !o.pasa && p.d >= dp) { o.fin = true; destellos.push({ p: puntoEn(cam, dp), t: 0, c: COL.equipoLinea }); }
      if (!o.fin && p.d >= cam.total) { o.fin = true; clic(s, p); }
    }
    if (p.A.fin && p.B.fin) p.muerto = true;
  }
  pares = pares.filter(p => !p.muerto);
  for (const u of pulsos) {
    u.d += 900 * dt;
    if (u.d >= u.cam.total) {
      u.muerto = true; leds[u.s] = 1;
      if (u.par.A.llego && u.par.B.llego && !u.par.coinc) { u.par.coinc = true; leds.AB = 1; }
    }
  }
  pulsos = pulsos.filter(u => !u.muerto);
  for (const d of destellos) d.t += dt;
  destellos = destellos.filter(d => d.t < 0.6);
}

function crearPar() {
  const p11 = pConj(st, pv.al, pv.be), p10 = pConj(st, pv.al, pv.be + 90), p01 = pConj(st, pv.al + 90, pv.be);
  const r = random();
  const pA = r < p11 + p10, pB = r < p11 || (r >= p11 + p10 && r < p11 + p10 + p01);
  pares.push({ d: 0, A: { pasa: pA }, B: { pasa: pB } });
}
function clic(s, par) {
  par[s].llego = true;
  pulsos.push({ d: 0, cam: s === 'A' ? cableA : cableB, s, par });
  leds[s] = Math.max(leds[s], 0.6);
}

function dibujarFotones() {
  noStroke();
  for (const f of fotones) { const q = W(puntoEn(camBomba, f.d)); punto(q, COL.pump, 1); }
  for (const p of pares) {
    for (const s of ['A', 'B']) {
      const o = p[s]; if (o.fin) continue;
      const cam = s === 'A' ? camA : camB, dp = s === 'A' ? dPolA : dPolB;
      const q = W(puntoEn(cam, p.d));
      const enFibra = p.d > dFibA;
      punto(q, COL.nir, enFibra ? 0.55 : 1);
      if (p.d > dp && o.pasa && !enFibra) {
        const a = (s === 'A' ? vis.al : vis.be) * RAD;
        stroke(COL.nir); strokeWeight(1.2);
        line(q[0] - 6 * Math.cos(a), q[1] + 6 * Math.sin(a), q[0] + 6 * Math.cos(a), q[1] - 6 * Math.sin(a));
        noStroke();
      }
    }
  }
  for (const u of pulsos) { const q = W(puntoEn(u.cam, u.d)); punto(q, COL.pulse, 0.9); }
  for (const d of destellos) {
    const q = W(d.p), k = 1 - d.t / 0.6, c = color(d.c);
    c.setAlpha(200 * k); noFill(); stroke(c); strokeWeight(1.2);
    circle(q[0], q[1], 6 + 24 * (1 - k));
    noStroke();
  }
}
function punto(q, col, s) {
  const c = color(col);
  c.setAlpha(255 * s); fill(c); circle(q[0], q[1], 5);
}

function panelPolarizacion() {
  const r = L.pol;
  panelBase(r, 'b   Estado de polarización', '|ψ⟩ = a|HH⟩ + b·e^(iφ)|VV⟩');
  const top = r.y + 34, cw = r.w / 3;
  const R = Math.max(26, Math.min(cw * 0.33, (r.h - 34 - 28 - 72) / 2));
  const sobra = Math.max(0, (r.h - 34 - 28) - (2 * R + 72));
  const t = millis() / 1000 * (reducido ? 0.6 : 2.2);
  const pH = Math.cos(2 * vis.hwp * RAD), pV = Math.sin(2 * vis.hwp * RAD);

  let cx = r.x + cw * 0.5, cy = top + R + 16 + sobra / 2;
  ejes(cx, cy, R);
  stroke(COL.pump); strokeWeight(2.2);
  line(cx - pH * R, cy + pV * R, cx + pH * R, cy - pV * R);
  const e1 = Math.cos(t);
  noStroke(); fill(COL.pump); circle(cx + pH * R * e1, cy - pV * R * e1, 6.5);
  rotulo(cx, cy + R + 14, '1 · Tras la λ/2', 'lineal a 2θ = ' + (2 * vis.hwp).toFixed(1) + '°', 'H: ' + pH.toFixed(2) + '   V: ' + pV.toFixed(2));

  cx = r.x + cw * 1.5;
  ejes(cx, cy, R);
  const cq = color(COL.cuarzo); cq.setAlpha(170);
  noFill(); stroke(cq); strokeWeight(1.6);
  beginShape();
  for (let i = 0; i <= 90; i++) {
    const w = i / 90 * TWO_PI;
    vertex(cx + pH * R * Math.cos(w + vis.phi), cy - pV * R * Math.cos(w));
  }
  endShape();
  const ex = pH * Math.cos(t + vis.phi), ey = pV * Math.cos(t);
  stroke(COL.cuarzo); strokeWeight(1.5); line(cx, cy, cx + ex * R, cy - ey * R);
  noStroke(); fill(COL.cuarzo); circle(cx + ex * R, cy - ey * R, 6.5);
  const fm = ((vis.phi % TWO_PI) + TWO_PI) % TWO_PI;
  const esLin = Math.abs(Math.sin(vis.phi)) < 0.02 || Math.abs(pH) < 0.02 || Math.abs(pV) < 0.02;
  const esCirc = !esLin && Math.abs(Math.abs(Math.sin(vis.phi)) - 1) < 0.02 && Math.abs(Math.abs(pH) - Math.abs(pV)) < 0.02;
  rotulo(cx, cy + R + 14, '2 · Tras λ/4 y cuarzo', 'φ = ' + (fm / RAD).toFixed(1) + '°', esLin ? 'lineal' : (esCirc ? 'circular' : 'elíptica'));

  cx = r.x + cw * 2.5;
  const R2 = R * 0.56;
  dial(cx - R2 * 1.18, cy, R2, vis.al, 'A');
  dial(cx + R2 * 1.18, cy, R2, vis.be, 'B');
  const PA = pSimple(st, pv.al), PAB = pConj(st, pv.al, pv.be);
  const cond = PA > 1e-9 ? PAB / PA : 0;
  rotulo(cx, cy + R + 14, '3 · Medición A y B', 'P(A) = ' + PA.toFixed(2), 'P(B | A) = ' + cond.toFixed(2));

  const est = 'a = ' + st.a.toFixed(3) + '     b = ' + st.b.toFixed(3) + '     φ = ' + (((st.phi % TWO_PI) + TWO_PI) % TWO_PI / RAD).toFixed(1) + '°';
  noStroke(); fill(COL.text); textFont(FM); textSize(11); textAlign(CENTER, BOTTOM);
  text(est, r.x + r.w / 2, r.y + r.h - 9);
}

function ejes(cx, cy, R) {
  noFill(); stroke('#c4c1b8'); strokeWeight(1); circle(cx, cy, 2 * R);
  stroke('#d6d3ca'); line(cx - R - 5, cy, cx + R + 5, cy); line(cx, cy - R - 5, cx, cy + R + 5);
  noStroke(); fill(COL.muted); textFont(FM); textSize(9.5); textAlign(LEFT, CENTER);
  text('H', cx + R + 7, cy); textAlign(CENTER, BOTTOM); text('V', cx, cy - R - 7);
}
function dial(cx, cy, R, a, nom) {
  noFill(); stroke('#c4c1b8'); strokeWeight(1); circle(cx, cy, 2 * R);
  stroke('#d6d3ca'); line(cx - R, cy, cx + R, cy); line(cx, cy - R, cx, cy + R);
  stroke(COL.nir); strokeWeight(2.6);
  const dx = Math.cos(a * RAD) * R, dy = Math.sin(a * RAD) * R;
  line(cx - dx, cy + dy, cx + dx, cy - dy);
  noStroke(); fill(COL.text); textFont(FM); textSize(10); textAlign(CENTER, BOTTOM);
  text(nom + ' ' + a.toFixed(0) + '°', cx, cy - R - 4);
}
function rotulo(x, y, t1, t2, t3) {
  noStroke(); textFont(FM); textAlign(CENTER, TOP);
  fill(COL.text); textSize(10.5); text(t1, x, y);
  fill(COL.muted); textSize(10); text(t2, x, y + 14);
  if (t3) text(t3, x, y + 27);
}

function panelVisibilidad() {
  const r = L.vis;
  panelBase(r, 'c   Curvas de visibilidad C(β)', 'coincidencias (s⁻¹)');
  if (!figs) return;

  const ml = 42, mr = 14, mt = 48, mb = 28;
  const x0 = r.x + ml, y0 = r.y + mt, pw = r.w - ml - mr, ph = r.h - mt - mb;

  textFont(FM); textSize(9.5); textAlign(LEFT, CENTER);
  const stepL = pw / 4;
  for (let k = 0; k < 4; k++) {
    const lx = x0 + k * stepL;
    noStroke(); fill(COL_CURVAS[k]); circle(lx + 4, r.y + 34, 6);
    fill(COL.muted); text(NOM_CURVAS[k], lx + 11, r.y + 34);
  }

  const estados = [0, 90, 45, 135];
  let maxTasa = 10;
  for (let k = 0; k < 4; k++) {
    for (let b = 0; b <= 180; b += 15) maxTasa = Math.max(maxTasa, tasas(st, estados[k], b).coinc);
    for (const pt of figs.curvas[k]) maxTasa = Math.max(maxTasa, pt.tasa);
  }
  const yMax = Math.ceil(maxTasa / 250) * 250 || 250;

  stroke(COL.grid); strokeWeight(1);
  for (let i = 0; i <= 4; i++) {
    const xx = x0 + (i / 4) * pw;
    line(xx, y0, xx, y0 + ph);
    noStroke(); fill(COL.muted); textSize(9.5); textAlign(CENTER, TOP);
    text((i * 45) + '°', xx, y0 + ph + 5);
    stroke(COL.grid);
  }
  for (let i = 0; i <= 2; i++) {
    const yy = y0 + ph - (i / 2) * ph;
    line(x0, yy, x0 + pw, yy);
    noStroke(); fill(COL.muted); textSize(9.5); textAlign(RIGHT, CENTER);
    text(formato(yMax * i / 2), x0 - 6, yy);
    stroke(COL.grid);
  }
  noFill(); stroke(COL.equipoLinea); strokeWeight(1);
  rect(x0, y0, pw, ph);

  const xBe = x0 + (pv.be / 180) * pw;
  drawingContext.setLineDash([3, 3]);
  stroke(COL.muted); strokeWeight(1);
  line(xBe, y0, xBe, y0 + ph);
  drawingContext.setLineDash([]);

  for (let k = 0; k < 4; k++) {
    const col = color(COL_CURVAS[k]);
    noFill(); stroke(col); strokeWeight(1.6);
    beginShape();
    for (let b = 0; b <= 180; b += 3) {
      const yv = tasas(st, estados[k], b).coinc;
      vertex(x0 + (b / 180) * pw, y0 + ph - constrain(yv / yMax, 0, 1) * ph);
    }
    endShape();

    noStroke(); fill(col);
    for (const pt of figs.curvas[k]) {
      const px = x0 + (pt.b / 180) * pw;
      const py = y0 + ph - constrain(pt.tasa / yMax, 0, 1) * ph;
      circle(px, py, 4.2);
    }
  }

  noStroke(); fill(COL.muted); textSize(9.5); textAlign(CENTER, BOTTOM);
  text('Ángulo del polarizador B (β)', x0 + pw / 2, r.y + r.h - 4);
}

function panelBell() {
  const r = L.bell;
  const sT = chsh(st, pv.al, pv.be);
  panelBase(r, 'd   Desigualdad de Bell (CHSH)', 'T = ' + T + ' s');
  if (!med) return;

  const R = Math.min(r.w * 0.22, r.h * 0.23);
  const cx = r.x + r.w / 2, cy = r.y + R + 44;
  const ang = s => PI + (constrain(s, -3, 3) + 3) / 6 * PI;

  noFill(); strokeCap(SQUARE);
  strokeWeight(9); stroke(COL.grid); arc(cx, cy, 2 * R, 2 * R, PI, TWO_PI);
  stroke(29, 106, 138, 170);
  arc(cx, cy, 2 * R, 2 * R, ang(2), ang(2 * Math.SQRT2));
  arc(cx, cy, 2 * R, 2 * R, ang(-2 * Math.SQRT2), ang(-2));
  stroke('#bdb9ae'); arc(cx, cy, 2 * R, 2 * R, ang(-2), ang(2));
  strokeCap(ROUND);

  textFont(FM); textSize(9.5);
  for (const v of [-2 * Math.SQRT2, -2, 0, 2, 2 * Math.SQRT2]) {
    const a = ang(v);
    stroke(COL.equipoLinea); strokeWeight(1);
    line(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8), cx + Math.cos(a) * (R + 8), cy + Math.sin(a) * (R + 8));
    noStroke(); fill(COL.muted); textAlign(CENTER, CENTER);
    text(Math.abs(v) > 2.5 ? (v > 0 ? '2√2' : '−2√2') : (v < 0 ? '−' : '') + Math.abs(v).toFixed(0),
      cx + Math.cos(a) * (R + 17), cy + Math.sin(a) * (R + 17) + (Math.abs(v) > 2.5 ? 6 : 0));
  }
  const at = ang(sT);
  stroke(0, 0, 0, 120); strokeWeight(2);
  line(cx + Math.cos(at) * (R - 12), cy + Math.sin(at) * (R - 12), cx + Math.cos(at) * (R + 5), cy + Math.sin(at) * (R + 5));
  const am = ang(med.S);
  stroke(COL.pulse); strokeWeight(2.8);
  line(cx, cy, cx + Math.cos(am) * (R - 14), cy + Math.sin(am) * (R - 14));
  noStroke(); fill(COL.pulse); circle(cx, cy, 7);

  const viola = Math.abs(med.S) - 3 * med.sigma > 2;
  const posible = Math.abs(med.S) > 2;
  const ty = cy + 16;
  noStroke(); fill(COL.text); textFont(FM); textAlign(CENTER, TOP); textSize(24);
  text('S = ' + med.S.toFixed(3), cx, ty);
  fill(COL.muted); textSize(10);
  text('± ' + med.sigma.toFixed(3) + ' (1σ)   ·   teórico: ' + sT.toFixed(3), cx, ty + 30);

  const pill = viola ? ['Viola CHSH (> 3σ)', COL.accent] : posible ? ['|S| > 2, sin 3σ', COL.pulse] : ['No viola la desigualdad', COL.muted];
  const pw = textWidth(pill[0]) + 16;
  const pc = color(pill[1]); pc.setAlpha(30); fill(pc); stroke(pill[1]); strokeWeight(1);
  rect(cx - pw / 2, ty + 46, pw, 18, 3);
  noStroke(); fill(pill[1]); textAlign(CENTER, CENTER); text(pill[0], cx, ty + 55);

  const signoRef = pv.qwp === 90 ? -1 : 1;
  const nomRef = signoRef > 0 ? 'Φ⁺' : 'Φ⁻';
  fill(COL.muted); textAlign(LEFT, TOP); textSize(10);
  const lh = 14, x0 = r.x + 18, y0 = ty + 72;
  text('Signo − en ' + NOMBRE_MENOS[med.k] + '   ·   C = ' + concurrencia(st).toFixed(3), x0, y0);
  text('S máx. (lineal):  ' + sMaxLineal(st).toFixed(3) + '   ·   F(' + nomRef + ') = ' + fidelidadBell(st, signoRef).toFixed(3), x0, y0 + lh);
  text('S máx. (general): ' + sMaxima(st).toFixed(3), x0, y0 + 2 * lh);
  fill(COL.muted); textAlign(LEFT, BOTTOM); textSize(9.5);
  text('a = α,  a′ = α + 45°,  b = β,  b′ = β + 45°', r.x + 14, r.y + r.h - 7);
}

function panelContador() {
  const r = L.cont;
  const tauNs = (FIS.tau * 1e9).toFixed(0);
  panelBase(r, 'e   Contador de coincidencias', pausa ? 'EN PAUSA' : 'T = ' + T + ' s · τ = ' + tauNs + ' ns');
  if (!ult) return;
  const filas = [
    ['A', 'Singles A', ult.A, COL.nir, leds.A],
    ['B', 'Singles B', ult.B, COL.nir, leds.B],
    ['AB', 'Coincidencias A–B', ult.AB, COL.pulse, leds.AB],
    ['acc', 'Accidentales (est.)', ult.acc, COL.muted, 0]
  ];
  const y0 = r.y + 32, hh = (r.h - 32 - 8) / 4;
  for (let i = 0; i < filas.length; i++) {
    const [k, nom, n, col, led] = filas[i], y = y0 + i * hh;
    if (i < 3) { stroke(COL.grid); strokeWeight(1); line(r.x + 14, y + hh, r.x + r.w - 14, y + hh); }
    noStroke(); fill(k === 'acc' ? color('#bdb9ae') : lerpColor(color(COL.equipo), color(col), 0.25 + 0.75 * led));
    circle(r.x + 22, y + hh / 2, 8);
    fill(COL.text); textFont(FM); textSize(10.5); textAlign(LEFT, CENTER);
    text(nom, r.x + 33, y + hh / 2 - 6.5);
    fill(COL.muted); textSize(9.5);
    text(k === 'acc' ? 'S_A·S_B·τ·T' : formato(n / ult.T) + ' s⁻¹', r.x + 33, y + hh / 2 + 6.5);
    fill(k === 'acc' ? COL.muted : COL.text); textSize(Math.min(20, hh * 0.52)); textAlign(RIGHT, CENTER);
    text(k === 'acc' ? n.toFixed(1) : miles(Math.round(n)), r.x + r.w - 14, y + hh / 2);
  }
}

function panelFiguras() {
  const r = L.fig;
  panelBase(r, 'f   Figuras de mérito de la fuente', 'T = ' + T + ' s');
  if (!figs || !med) return;
  const f = figs;
  const pct = v => v === null ? '—' : (100 * v).toFixed(1) + ' %';
  const pctNum = v => v === null ? '—' : (100 * v).toFixed(1);
  const filas = [
    ['Brillo (Kcps/mW)', 'netas / P = ' + FIS.P + ' mW', f.brillo.toFixed(3), '± ' + f.sBrillo.toFixed(3)],
    ['Heralding (Klyshko)', 'A: ' + pctNum(f.etaA) + ' % · B: ' + pctNum(f.etaB) + ' %', pct(f.eta), '± ' + pctNum(f.sEta) + ' %'],
    ['Visibilidad (HV)', 'H ' + pctNum(f.Vs[0]) + ' · V ' + pctNum(f.Vs[1]), pct(f.VHV), f.sVHV === null ? '' : '± ' + pctNum(f.sVHV) + ' %'],
    ['Visibilidad (DA)', 'D ' + pctNum(f.Vs[2]) + ' · A ' + pctNum(f.Vs[3]), pct(f.VDA), f.sVDA === null ? '' : '± ' + pctNum(f.sVDA) + ' %']
  ];
  const y0 = r.y + 32, rh = (r.h - 32 - 8) / 4;
  for (let i = 0; i < filas.length; i++) {
    const y = y0 + i * rh;
    if (i < 3) { stroke(COL.grid); strokeWeight(1); line(r.x + 14, y + rh, r.x + r.w - 14, y + rh); }
    noStroke(); fill(COL.text); textFont(FM); textStyle(BOLD); textSize(10.5); textAlign(LEFT, CENTER);
    text(filas[i][0], r.x + 14, y + rh / 2 - 7);
    textStyle(NORMAL); fill(COL.muted); textSize(9.5);
    text(filas[i][1], r.x + 14, y + rh / 2 + 7);
    fill(COL.text); textSize(Math.min(18, rh * 0.44)); textAlign(RIGHT, CENTER);
    text(filas[i][2], r.x + r.w - 14, y + rh / 2 - 6);
    fill(COL.muted); textSize(9.5);
    text(filas[i][3], r.x + r.w - 14, y + rh / 2 + 8);
  }
}

function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
function formato(v) { return v >= 1e4 ? (v / 1e3).toFixed(0) + 'k' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : v.toFixed(0); }

function construirPagina() {
  const panel = createElement('aside').id('panel');
  const enc = createDiv().parent(panel);
  createElement('h1', 'Fuente de fotones entrelazados').parent(enc);
  createP('Conversión paramétrica espontánea 405 nm → 810 nm + 810 nm en cristales BBO tipo I cruzados. Ajusta la lámina λ/2, la λ/4, la inclinación del cuarzo y los polarizadores para comparar el régimen ideal con el montaje experimental de la UdeA.').addClass('sub').parent(enc);
  createDiv().id('controles').parent(panel);
  createDiv().addClass('supuestos').id('supuestos').parent(panel);
  createElement('main').id('lienzo');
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
/* Estilo sobrio tipo figura científica: fondo claro, una sola familia tipográfica del sistema.
   Paleta: papel #f3f1ec | panel #fdfcfa | línea #cfcbc1 | texto #22211f | tenue #6e6b63
   Layout: panel de control a la izquierda y lienzo p5 a la derecha. */

*{box-sizing:border-box}
html,body{height:100%;margin:0;background:#f3f1ec;color:#22211f;font-family:"Helvetica Neue", Helvetica, Arial, sans-serif}
body{display:flex;overflow:hidden}
#panel{width:300px;flex:0 0 300px;height:100%;overflow-y:auto;padding:18px 16px 24px;border-right:1px solid #cfcbc1;background:#fdfcfa;display:flex;flex-direction:column;gap:14px}
#lienzo{flex:1;min-width:0;height:100%;overflow:auto}
h1{font:600 18px/1.25 "Helvetica Neue", Helvetica, Arial, sans-serif;margin:0 0 4px}
.sub{font-size:12.5px;color:#6e6b63;line-height:1.5;margin:0}
.grupo{border:1px solid #cfcbc1;border-radius:3px;padding:10px 12px;background:#fdfcfa;display:flex;flex-direction:column;gap:8px}
.cab{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.cab label{font:600 12.5px/1.2 "Helvetica Neue", Helvetica, Arial, sans-serif}
.valor{font:600 13px/1 "Helvetica Neue", Helvetica, Arial, sans-serif;color:#22211f;font-variant-numeric:tabular-nums}
.nota{font:400 11.5px/1.4 "Helvetica Neue", Helvetica, Arial, sans-serif;color:#6e6b63;font-variant-numeric:tabular-nums}
.fila{display:flex;flex-wrap:wrap;gap:6px}

/* Sliders: el color de la perilla es el color del input (lo fija sketch.js) */
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:22px;background:transparent;margin:0;color:#22211f}
input[type=range]::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:#cfcbc1}
input[type=range]::-moz-range-track{height:3px;border-radius:2px;background:#cfcbc1}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;margin-top:-5.5px;background:#fdfcfa;border:2px solid currentColor}
input[type=range]::-moz-range-thumb{width:11px;height:11px;border-radius:50%;background:#fdfcfa;border:2px solid currentColor}
input[type=range]:focus-visible{outline:2px solid #1d6a8a;outline-offset:3px;border-radius:4px}

button{font:400 12px/1 "Helvetica Neue", Helvetica, Arial, sans-serif;color:#22211f;background:#fdfcfa;border:1px solid #bdb9ae;border-radius:3px;padding:6px 8px;cursor:pointer}
button:hover{background:#ece9e1}
button:focus-visible{outline:2px solid #1d6a8a;outline-offset:2px}
button.on{border-color:#1d6a8a;color:#1d6a8a;background:#e6f0f4}
button.prim{border-color:#22211f;color:#fdfcfa;background:#22211f}
button.prim:hover{background:#3a3935}
.chk{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#6e6b63}
#aviso{font:400 11.5px/1.3 "Helvetica Neue", Helvetica, Arial, sans-serif;color:#1d6a8a;min-height:15px}
.supuestos{font:400 11px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif;color:#6e6b63;border-top:1px solid #cfcbc1;padding-top:10px}
/* Con la vista previa angosta (por ejemplo, al agrandar el editor de código) el panel de controles
   se queda a la izquierda, más estrecho, y el lienzo se desplaza dentro de su propia área.
   Antes, bajo 820 px, el panel pasaba a ocupar todo el ancho y toda la altura. */
@media (max-width:640px){
  #panel{width:240px;flex:0 0 240px;padding:14px 12px 20px}
}
#controles{display:flex;flex-direction:column;gap:12px}
main:empty{display:none}
`;
  document.head.appendChild(estilo);
}

// ============================================================
// AJUSTE AL ANCHO DE LA PÁGINA (2026)
// Reduce la vista cuando el panel es más angosto que la simulación
// y corrige la posición del ratón. No cambia la física.
// ============================================================
{
  const ANCHO = 1420; // ancho original en píxeles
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
    cuerpo.style.height = document.documentElement.clientHeight / escala + "px";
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
