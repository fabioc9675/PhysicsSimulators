/*************************************************************
 ******** SIMULACIÓN DE TRANSFERENCIA DE CALOR POR RADIACIÓN **********************
 *************************************************************
 ** Autores: Mateo Caballero Serna                                                                        **
 **          Juan Pablo Otalvaro                                                                            **
 **          Sebastian Gaviria Giraldo                                                                            **
 ** Institución: Universidad de Antioquia                                **
 ** Curso: Laboratorio avanzado 3  2026-1                            **
 *************************************************************/


const SIGMA = 5.67e-8;

// Colores definidos como variables simples para evitar errores con spread
const C_FONDO    = [8,   8,  15];
const C_PANEL    = [15,  15, 26];
const C_PANEL2   = [10,  10, 20];
const C_TEXTO    = [220, 220, 220];
const C_NARANJA  = [255, 107, 53];
const C_AZUL     = [74,  158, 255];
const C_AMARILLO = [255, 213, 128];
const C_GRIS     = [100, 100, 120];
const C_GRID     = [30,  30,  50];

function c(arr, a) {
  if (a !== undefined) return [arr[0], arr[1], arr[2], a];
  return arr;
}
function setFill(arr, a)   { a !== undefined ? fill(arr[0], arr[1], arr[2], a)   : fill(arr[0], arr[1], arr[2]); }
function setStroke(arr, a) { a !== undefined ? stroke(arr[0], arr[1], arr[2], a) : stroke(arr[0], arr[1], arr[2]); }

const materiales = {
  "Acero":         { eps: 0.80, c: 500  },
  "Cobre pulido":  { eps: 0.05, c: 385  },
  "Aluminio":      { eps: 0.09, c: 900  },
  "Cuerpo negro":  { eps: 1.00, c: 500  },
  "Vidrio":        { eps: 0.92, c: 800  },
  "Personalizado": { eps: 0.50, c: 500  },
};

// Estado de la simulación
let Tobj = 600;
let Tamb = 25;
let eps  = 0.80;
let area = 0.50;
let mass = 5.0;
let cEsp = 500;

let simRunning = false;
let simTime    = 0;
let history    = [];
let heatPower  = 0;
let rings      = [];
let frameRing  = 0;

let slT0, slTamb, slEps, slArea, slMass, slC;
let selMat;
let btnStart, btnReset;

// ─────────────────────────────────────────
function setup() {
  createCanvas(900, 700); // 2026: más alto para que los botones no tapen las métricas
  textFont("Courier New");

  selMat = createSelect().position(650, 95).class("mi-input");
  for (let m in materiales) selMat.option(m);
  selMat.selected("Acero");
  selMat.changed(() => {
    let m = materiales[selMat.value()];
    if (m) { slEps.value(m.eps * 100); slC.value(m.c); }
  });

  slT0   = createSlider(20,  1200, 600, 1).position(650, 155).class("mi-slider");
  slTamb = createSlider(0,   300,  25,  1).position(650, 205).class("mi-slider");
  slEps  = createSlider(1,   100,  80,  1).position(650, 255).class("mi-slider");
  slArea = createSlider(5,   200,  50,  1).position(650, 305).class("mi-slider");
  slMass = createSlider(5,   200,  50,  1).position(650, 355).class("mi-slider");
  slC    = createSlider(50, 4186, 500,  1).position(650, 405).class("mi-slider");

  btnStart = createButton("▶ INICIAR").position(650, 455).class("mi-btn btn-naranja");
  btnStart.mousePressed(() => {
    simRunning = !simRunning;
    if (simRunning) { Tobj = slT0.value(); Tamb = slTamb.value(); }
  });

  btnReset = createButton("↺ REINICIAR").position(650, 505).class("mi-btn btn-gris");
  btnReset.mousePressed(resetSim);

  estilizarDOM();
}

// ─────────────────────────────────────────
function draw() {
  background(C_FONDO[0], C_FONDO[1], C_FONDO[2]);

  eps  = slEps.value()  / 100;
  area = slArea.value() / 100;
  mass = slMass.value() / 10;
  cEsp = slC.value();

  if (!simRunning) {
    Tobj = slT0.value();
    Tamb = slTamb.value();
  }

  toggleInputState(simRunning);

  if (simRunning) calcularFisica();

  dibujarFondo();
  dibujarAnillos();
  dibujarEsfera();
  dibujarFlechasRadiacion();
  dibujarAmbiente();
  dibujarPanelControles();
  dibujarGrafica();
  dibujarEtiquetas();

  btnStart.html(simRunning ? "⏸ PAUSAR" : "▶ INICIAR");
  btnStart.style("background-color", simRunning ? "#dc2626" : "#ea580c");
}

// ─────────────────────────────────────────
function calcularFisica() {
  let Tk     = Tobj + 273.15;
  let Tk_amb = Tamb + 273.15;
  let P      = eps * SIGMA * area * (pow(Tk, 4) - pow(Tk_amb, 4));
  heatPower  = P;

  let dT_dt = -P / (mass * cEsp);
  let simDt = 0.3;
  Tobj = max(Tamb, Tobj + dT_dt * simDt);
  simTime += simDt;

  if (frameCount % 4 === 0) {
    history.push({ t: simTime, T: Tobj });
    if (history.length > 300) history.splice(0, 1);
  }

  frameRing++;
  let intervalo = max(3, round(22 - eps * 18));
  if (frameRing % intervalo === 0) emitirAnillo();
  actualizarAnillos();
}

// ─────────────────────────────────────────
function emitirAnillo() {
  rings.push({ r: 55, maxR: 175, speed: 1.2 + random(0.8) });
}

function actualizarAnillos() {
  rings = rings.filter(rg => rg.r < rg.maxR);
  for (let rg of rings) rg.r += rg.speed;
}

// ─────────────────────────────────────────
function dibujarFondo() {
  setFill(C_PANEL2); setStroke(C_GRID); strokeWeight(1);
  rect(30, 60, 580, 390, 10);
}

function dibujarAnillos() {
  let cx = 215, cy = 255;
  for (let rg of rings) {
    let prog = (rg.r - 55) / (rg.maxR - 55);
    let a = lerp(180, 0, prog);
    let col = tempToRGB(Tobj);
    noFill();
    stroke(col[0], col[1], col[2], a);
    strokeWeight(lerp(2.5, 0.5, prog));
    ellipse(cx, cy, rg.r * 2, rg.r * 2);
  }
}

function dibujarEsfera() {
  let cx = 215, cy = 255, R = 55;
  let col = tempToRGB(Tobj);

  noStroke();
  for (let i = 5; i > 0; i--) {
    let r = R + i * 12;
    let a = map(i, 5, 0, 5, 50);
    fill(col[0], col[1], col[2], a);
    ellipse(cx, cy, r * 2, r * 2);
  }

  fill(col[0], col[1], col[2]);
  stroke(min(col[0] + 40, 255), min(col[1] + 30, 255), min(col[2] + 30, 255), 150);
  strokeWeight(1.5);
  ellipse(cx, cy, R * 2, R * 2);

  noStroke();
  fill(255, 255, 255, 45);
  ellipse(cx - R * 0.3, cy - R * 0.3, R * 0.8, R * 0.8);

  noStroke();
  setFill(C_TEXTO);
  textAlign(CENTER, CENTER); textSize(14); textStyle(BOLD);
  text(Tobj.toFixed(1) + " C", cx, cy + R + 18);
  textStyle(NORMAL);
}

function dibujarFlechasRadiacion() {
  let cx = 215, cy = 255, R = 55;
  let P = abs(heatPower);
  let numFlechas = constrain(floor(P / 400) + 1, 1, 8);
  let longitud   = constrain(15 + P / 250, 20, 70);
  let col        = tempToRGB(Tobj);

  let angulos = [0, PI/4, PI/2, 3*PI/4, PI, 5*PI/4, 3*PI/2, 7*PI/4];
  for (let i = 0; i < numFlechas; i++) {
    let ang = angulos[i % 8];
    let x1  = cx + cos(ang) * (R + 8);
    let y1  = cy + sin(ang) * (R + 8);
    let x2  = cx + cos(ang) * (R + 8 + longitud);
    let y2  = cy + sin(ang) * (R + 8 + longitud);
    stroke(col[0], col[1], col[2], 210);
    strokeWeight(1.8);
    line(x1, y1, x2, y2);
    fill(col[0], col[1], col[2], 210); noStroke();
    let hL = 7, hW = 3.5;
    let dx = cos(ang), dy = sin(ang);
    let px = -dy, py = dx;
    triangle(
      x2, y2,
      x2 - dx*hL + px*hW, y2 - dy*hL + py*hW,
      x2 - dx*hL - px*hW, y2 - dy*hL - py*hW
    );
  }

  if (P > 1) {
    noStroke(); setFill(C_AMARILLO);
    textAlign(CENTER); textSize(13); textStyle(BOLD);
    text(P.toFixed(0) + " W", cx, cy - R - 25);
    setFill(C_GRIS); textSize(10); textStyle(NORMAL);
    text("Q = e*s*A*(T4 - Tamb4)", cx, cy - R - 10);
  }
}

function dibujarAmbiente() {
  let ax = 460, ay = 255;
  fill(20, 30, 55); stroke(40, 80, 140); strokeWeight(1);
  drawingContext.setLineDash([4, 4]);
  ellipse(ax, ay, 55, 55);
  drawingContext.setLineDash([]);

  noStroke(); setFill(C_AZUL);
  textAlign(CENTER, CENTER); textSize(12); textStyle(BOLD);
  text(Tamb + "C", ax, ay - 4);
  setFill(C_GRIS); textSize(9); textStyle(NORMAL);
  text("ambiente", ax, ay + 9);
}

// ─────────────────────────────────────────
function dibujarPanelControles() {
  setFill(C_PANEL); noStroke();
  rect(630, 60, 250, 620, 10);

  setFill(C_NARANJA); textAlign(LEFT); textSize(13); textStyle(BOLD);
  text("PANEL DE CONTROL", 650, 85);

  let labels = [
    ["Material",                  "",                          95 ],
    ["T objeto (C)",              slT0.value() + " C",        145],
    ["T ambiente (C)",            slTamb.value() + " C",      195],
    ["Emisividad (e)",            eps.toFixed(2),              245],
    ["Area (m2)",                 area.toFixed(2) + " m2",    295],
    ["Masa (kg)",                 mass.toFixed(1) + " kg",    345],
    ["Calor especifico (J/kg·K)", cEsp + " J/kg·K",          395],
  ];

  for (let [lbl, val, y] of labels) {
    setFill(C_GRIS); textSize(10); textStyle(NORMAL);
    text(lbl, 650, y);
    setFill(C_AMARILLO); textAlign(RIGHT);
    text(val, 870, y);
    textAlign(LEFT);
  }

  let Tk     = Tobj + 273.15;
  let Tk_amb = Tamb + 273.15;
  let P      = eps * SIGMA * area * (pow(Tk, 4) - pow(Tk_amb, 4));
  let dT_dt  = -P / (mass * cEsp);

  setFill(C_NARANJA); textSize(12); textStyle(BOLD);
  text("METRICAS", 650, 565);
  textStyle(NORMAL); textSize(11);

  setFill(C_TEXTO);    text("Tiempo:",   650, 585);
  setFill(C_AMARILLO); textAlign(RIGHT); text(simTime.toFixed(1) + " s",      870, 585); textAlign(LEFT);
  setFill(C_TEXTO);    text("Potencia:", 650, 602);
  setFill(C_NARANJA);  textAlign(RIGHT); text(abs(P).toFixed(1) + " W",       870, 602); textAlign(LEFT);
  setFill(C_TEXTO);    text("dT/dt:",    650, 619);
  setFill(C_AZUL);     textAlign(RIGHT); text(dT_dt.toFixed(3) + " C/s",      870, 619); textAlign(LEFT);

  noStroke();
  setFill(C_NARANJA); rect(650, 635, 10, 10);
  setFill(C_TEXTO);   textSize(10); textAlign(LEFT); text("T objeto",    665, 644);
  setFill(C_AZUL);    rect(650, 652, 10, 10);
  setFill(C_TEXTO);   text("T ambiente", 665, 661);
}

// ─────────────────────────────────────────
function dibujarGrafica() {
  let gx = 30, gy = 470, gw = 580, gh = 130;

  setFill(C_PANEL2); setStroke(C_GRID); strokeWeight(1);
  rect(gx, gy, gw, gh, 6);

  let maxT = max(Tamb + 5, history.length > 0 ? max(history.map(d => d.T)) : Tobj);
  let minT = min(Tamb,     history.length > 0 ? min(history.map(d => d.T)) : Tamb);

  setStroke(C_GRID); strokeWeight(0.5);
  for (let i = 0; i <= 4; i++) {
    let yy  = map(i, 0, 4, gy + gh - 5, gy + 5);
    line(gx + 5, yy, gx + gw - 5, yy);
    setFill(C_GRIS); noStroke(); textSize(9); textAlign(RIGHT);
    let val = map(i, 0, 4, minT, maxT);
    text(val.toFixed(0) + "C", gx + 38, yy + 4);
  }

  // Línea T ambiente (punteada azul)
  stroke(C_AZUL[0], C_AZUL[1], C_AZUL[2], 120);
  strokeWeight(1);
  drawingContext.setLineDash([5, 5]);
  let yAmb = map(Tamb, minT, maxT, gy + gh - 5, gy + 5);
  line(gx + 40, yAmb, gx + gw - 5, yAmb);
  drawingContext.setLineDash([]);

  // Curva T objeto
  if (history.length >= 2) {
    let maxTime = history[history.length - 1].t;
    stroke(C_NARANJA[0], C_NARANJA[1], C_NARANJA[2]); strokeWeight(2); noFill();
    beginShape();
    for (let d of history) {
      let x = map(d.t, 0, max(maxTime, 1), gx + 40, gx + gw - 5);
      let y = map(d.T, minT, maxT, gy + gh - 5, gy + 5);
      vertex(x, y);
    }
    endShape();

    noStroke(); setFill(C_GRIS); textSize(9); textAlign(LEFT);
    text("0s", gx + 40, gy + gh - 2);
    textAlign(RIGHT);
    text(maxTime.toFixed(0) + "s", gx + gw - 5, gy + gh - 2);
  }

  push();
  translate(gx + 12, gy + gh / 2);
  rotate(-HALF_PI);
  setFill(C_GRIS); textSize(9); textAlign(CENTER); noStroke();
  text("Temperatura (C)", 0, 0);
  pop();
}

// ─────────────────────────────────────────
function dibujarEtiquetas() {
  setFill(C_NARANJA); noStroke();
  textAlign(CENTER); textSize(15); textStyle(BOLD);
  text("SIMULACION DE TRANSFERENCIA DE CALOR - RADIACION TERMICA", width / 2, 40);
  textStyle(NORMAL);

  setFill(C_GRIS); textSize(9); textAlign(LEFT);
  text("e = " + eps.toFixed(2),        50, 100);
  text("A = " + area.toFixed(2) + " m2", 50, 113);
  text("m = " + mass.toFixed(1) + " kg", 50, 126);
  text("s = 5.67e-8",                  50, 139);

  setFill(C_NARANJA); textSize(11); textAlign(RIGHT);
  text("Q = e * s * A * (T^4 - Tamb^4)", 600, 100);
}

// ─────────────────────────────────────────
function resetSim() {
  simRunning = false;
  simTime    = 0;
  history    = [];
  rings      = [];
  frameRing  = 0;
  heatPower  = 0;
  Tobj = slT0.value();
  Tamb = slTamb.value();
}

// Temperatura → color RGB
function tempToRGB(T) {
  let t = constrain(map(T, 20, 1200, 0, 1), 0, 1);
  let r, g, b;
  if (t < 0.25) {
    let f = t / 0.25;
    r = lerp(10,  110, f); g = lerp(10, 15, f); b = lerp(30, 50, f);
  } else if (t < 0.5) {
    let f = (t - 0.25) / 0.25;
    r = lerp(110, 255, f); g = lerp(15, 45, f); b = lerp(50, 10, f);
  } else if (t < 0.75) {
    let f = (t - 0.5) / 0.25;
    r = 255; g = lerp(45, 205, f); b = lerp(10, 20, f);
  } else {
    let f = (t - 0.75) / 0.25;
    r = 255; g = lerp(205, 255, f); b = lerp(20, 255, f);
  }
  return [r, g, b];
}

function toggleInputState(isSimulating) {
  if (isSimulating) {
    slT0.attribute('disabled', '');
    slTamb.attribute('disabled', '');
    selMat.attribute('disabled', '');
  } else {
    slT0.removeAttribute('disabled');
    slTamb.removeAttribute('disabled');
    selMat.removeAttribute('disabled');
  }
}

function estilizarDOM() {
  let css = `
    .mi-input {
      background: #1a1a2e; color: #e0e0e0;
      border: 1px solid #2a2a3a; padding: 5px;
      width: 220px; border-radius: 5px; outline: none;
      font-family: 'Courier New', monospace; font-size: 11px;
    }
    .mi-slider { width: 220px; accent-color: #ff6b35; cursor: pointer; }
    .mi-btn {
      color: white; border: none; padding: 10px 0;
      border-radius: 7px; font-family: 'Courier New', monospace;
      font-weight: bold; cursor: pointer; width: 220px;
      font-size: 12px; letter-spacing: 1px;
      transition: transform 0.1s;
      display: inline-flex; justify-content: center; align-items: center;
    }
    .mi-btn:hover  { transform: translateY(-2px); }
    .mi-btn:active { transform: translateY(0); }
    .btn-naranja       { background-color: #ea580c; }
    .btn-naranja:hover { background-color: #c2410c; }
    .btn-gris          { background-color: #374151; }
    .btn-gris:hover    { background-color: #1f2937; }
    .mi-slider[disabled], .mi-input[disabled] { opacity: 0.4; cursor: not-allowed; }
  `;
  createElement('style', css);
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
