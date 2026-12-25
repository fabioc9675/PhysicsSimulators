/*************************************************************
 ******** Lentes Gravitacionales **********************
 *************************************************************
 ** Autora: Natalia Echeverri Durán   
 ** Correo: natalia.echeverrid@udea.edu.co
 ** Institución: Universidad de Antioquia                               
 ** Curso: Laboratorio avanzado 3  2026-1                            **
 *************************************************************/

// Librerías: 
// p5.js v1.11.3
// Descarga: https://p5js.org/download/
// CDN: https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.11.3/p5.min.js


// Imagenes
// La simulación NO requiere imágenes externas.
// El fondo de nebulosa se genera con
// createGraphics en la función generarNebulosa


// Constantes utilizadas 
const EPSILON2    = 600; //parámetro de softening gravitacional 
const N_ESTRELLAS = 900;
const SPEED_FOTON = 6;
const MAX_FOTONES = 40;
const MAX_TRAIL   = 150;
 
// Estado inicial o global del sistena 
let estrellas        = [];
let masas            = [];
let masaSeleccionada = null;
let masaArrastrada   = null;
let modoPixel        = false;
let fotones          = [];
let sistemaBinario   = false;
let anguloOrbita     = 0;
let centroX, centroY;
 
// Demo variables que controlan el modo automático 
let modoDemo  = true;
let timerDemo = 0;
let etapaDemo = 0;
let timerFoton = 0;
 
// variables que guardan los 4 sliders del panel de control
let sliderFuerza, sliderRadio, sliderEstrellas, sliderVelocidad;
let imgFondo;
 

function setup() {
  createCanvas(600, 680);
  colorMode(HSB, 360, 100, 100, 1.0);
  textFont('monospace');
 
  centroX = width / 2;
  centroY = 300;
 
  imgFondo = generarNebulosa();
  generarEstrellas(N_ESTRELLAS);
 
  masas.push({ x: 300, y: 300, fuerza: 9000, radio: 20,
               masa: 1.0, esHijo: false });
  masaSeleccionada = masas[0];
 
  sliderFuerza = createSlider(500, 25000, 9000, 100);
  sliderFuerza.position(130, 622);
  sliderFuerza.style('width', '120px');
 
  sliderRadio = createSlider(5, 45, 20, 1);
  sliderRadio.position(130, 638);
  sliderRadio.style('width', '120px');
 
  sliderEstrellas = createSlider(200, 1500, 900, 50);
  sliderEstrellas.position(380, 622);
  sliderEstrellas.style('width', '120px');
 
  sliderVelocidad = createSlider(1, 20, 8, 1);
  sliderVelocidad.position(380, 638);
  sliderVelocidad.style('width', '120px');
}
 
// Nebulosa
function generarNebulosa() {
  let pg = createGraphics(600, 600);
  pg.colorMode(HSB, 360, 100, 100, 1.0);
  pg.background(0, 0, 4);
 
  let colores = [
    [200, 70, 60], [280, 60, 50], [170, 80, 55],
    [30,  60, 45], [320, 50, 40],
  ];
 
  for (let i = 0; i < 100; i++) {
    let c = random(colores);
    pg.noStroke();
    pg.fill(c[0] + random(-20, 20), c[1], c[2], random(0.04, 0.18));
    pg.ellipse(randomGaussian(300, 160), randomGaussian(300, 140),
               random(60, 280), random(40, 200));
  }
 
  for (let f = 0; f < 30; f++) {
    let x1 = random(600), y1 = random(600);
    let x2 = x1 + random(-200, 200), y2 = y1 + random(-200, 200);
    pg.stroke(random(150, 300), 40, 30, 0.15);
    pg.strokeWeight(random(1, 4));
    pg.noFill();
    pg.beginShape();
    for (let t = 0; t <= 1; t += 0.05) {
      pg.curveVertex(lerp(x1, x2, t) + randomGaussian(0, 15),
                     lerp(y1, y2, t) + randomGaussian(0, 15));
    }
    pg.endShape();
  }
 
  for (let i = 0; i < 1200; i++) {
    pg.noStroke();
    pg.fill(random(180, 240), 20, random(40, 100), random(0.4, 1.0));
    pg.ellipse(random(600), random(600), random(0.6, 3), random(0.6, 3));
  }
 
  pg.loadPixels();
  return pg;
}
 
// Estrellas
function generarEstrellas(n) {
  estrellas = [];
  for (let i = 0; i < n; i++) {
    estrellas.push({
      x: random(width), y: random(600),
      r: random(0.4, 2.8),
      brillo: random(55, 100),
      tonoBase: random(170, 250),
      parpadeo: random(0.015, 0.09)
    });
  }
}
 

function deflectar(px, py) {
  let dxT = 0, dyT = 0;
  for (let m of masas) {
    let dx = m.x - px, dy = m.y - py;
    let d2 = dx*dx + dy*dy;
    let d  = sqrt(d2);
    if (d < m.radio) return null;
    let alpha = m.fuerza / (d2 + EPSILON2);
    dxT += dx * alpha;
    dyT += dy * alpha;
  }
  return { x: px - dxT, y: py - dyT };
}
 
//  Corrimiento al rojo
function corrimientoAlRojo(px, py, tonoBase) {
  let dMin = Infinity, fuerzaRef = 0;
  for (let m of masas) {
    let d = dist(px, py, m.x, m.y);
    if (d < dMin) { dMin = d; fuerzaRef = m.fuerza; }
  }
  let z = constrain(fuerzaRef / (dMin * dMin * 0.08), 0, 1);
  return {
    tono:  lerp(tonoBase, 0, z * 0.85),
    satu:  lerp(20, 80, z),
    extra: lerp(0, -20, z)
  };
}
 
//Dibujo para las estrellas
function dibujarEstrellas() {
  for (let s of estrellas) {
    let b  = s.brillo + 18 * sin(frameCount * s.parpadeo);
    let ap = deflectar(s.x, s.y);
    if (ap === null) continue;
    let rojo   = corrimientoAlRojo(ap.x, ap.y, s.tonoBase);
    let bFinal = constrain(b + rojo.extra, 10, 100);
    noStroke();
    fill(rojo.tono, rojo.satu + 15, bFinal, 0.25);
    ellipse(ap.x, ap.y, s.r * 5, s.r * 5);
    fill(rojo.tono, rojo.satu, 100, 0.95);
    ellipse(ap.x, ap.y, s.r * 2, s.r * 2);
  }
}
 
// Dibujar los pixeleds 
function dibujarPixeles() {
  loadPixels();
  let paso = 2;
  for (let px = 0; px < 600; px += paso) {
    for (let py = 0; py < 600; py += paso) {
      let ap = deflectar(px, py);
      let r = 0, g = 0, b = 0;
      if (ap !== null) {
        let sx = ((floor(ap.x) % 600) + 600) % 600;
        let sy = ((floor(ap.y) % 600) + 600) % 600;
        let is = 4 * (sy * 600 + sx);
        r = imgFondo.pixels[is];
        g = imgFondo.pixels[is + 1];
        b = imgFondo.pixels[is + 2];
        let z = 0;
        for (let m of masas) {
          let d = dist(px, py, m.x, m.y);
          z += constrain(m.fuerza / (d * d * 0.08), 0, 1);
        }
        z = constrain(z, 0, 1);
        r = constrain(r + floor(z * 80), 0, 255);
        g = constrain(g - floor(z * 40), 0, 255);
        b = constrain(b - floor(z * 60), 0, 255);
      }
      for (let j = 0; j < paso; j++) {
        for (let k = 0; k < paso; k++) {
          let idx = 4 * ((py+j) * width + (px+k));
          pixels[idx]   = r; pixels[idx+1] = g;
          pixels[idx+2] = b; pixels[idx+3] = 255;
        }
      }
    }
  }
  updatePixels();
}
 
//Funcion para el sistema binario
function activarSistemaBinario() {
  sistemaBinario = true;
  fotones = [];
  let vel = sliderVelocidad.value() * 0.001;
  masas = [
    { x: centroX-90, y: centroY, fuerza: 11000, radio: 22,
      masa: 1.2, esHijo: true, orbRad: 90, orbFase: 0 },
    { x: centroX+90, y: centroY, fuerza: 9000,  radio: 18,
      masa: 1.0, esHijo: true, orbRad: 90, orbFase: PI },
  ];
  masaSeleccionada = null;
}
 
function actualizarSistemaBinario() {
  if (!sistemaBinario) return;
  let vel = sliderVelocidad.value() * 0.0003;
  anguloOrbita += vel;
  for (let m of masas) {
    m.x = centroX + cos(anguloOrbita + m.orbFase) * m.orbRad;
    m.y = centroY + sin(anguloOrbita + m.orbFase) * m.orbRad * 0.4;
  }
}
 
// Creaccion de los fotones 
function crearFoton(ox, oy, angulo) {
  fotones.push({
    x: ox, y: oy,
    vx: cos(angulo) * SPEED_FOTON,
    vy: sin(angulo) * SPEED_FOTON,
    trail: [], vivo: true, edad: 0, redshift: 0
  });
}
 
function lanzarFotonesDesdeAfuera() {
  let lado = floor(random(4));
  let ox, oy;
  if      (lado === 0) { ox = random(width); oy = -10; }
  else if (lado === 1) { ox = width + 10;    oy = random(600); }
  else if (lado === 2) { ox = random(width); oy = 610; }
  else                 { ox = -10;           oy = random(600); }
 
  let mRef    = masas[floor(random(masas.length))];
  let angBase = atan2(mRef.y - oy, mRef.x - ox);
  for (let i = -3; i <= 3; i++) {
    crearFoton(ox, oy, angBase + i * 0.06 + random(-0.02, 0.02));
  }
}
 
function actualizarFotones() {
  for (let f of fotones) {
    if (!f.vivo) continue;
    f.trail.push({ x: f.x, y: f.y, rs: f.redshift });
    if (f.trail.length > MAX_TRAIL) f.trail.shift();
 
    let ax = 0, ay = 0, absorbido = false, rsAcum = 0;
    for (let m of masas) {
      let dx = m.x - f.x, dy = m.y - f.y;
      let d2 = dx*dx + dy*dy;
      let d  = sqrt(d2);
      if (d < m.radio) { absorbido = true; break; }
      let alpha = m.fuerza * 0.00012 / (d2 + EPSILON2);
      ax += dx * alpha;
      ay += dy * alpha;
      rsAcum += constrain(m.fuerza / (d * d * 0.1), 0, 1);
    }
 
    if (absorbido) { f.vivo = false; continue; }
 
    f.vx += ax; f.vy += ay;
    let spd = sqrt(f.vx*f.vx + f.vy*f.vy);
    f.vx = (f.vx / spd) * SPEED_FOTON;
    f.vy = (f.vy / spd) * SPEED_FOTON;
    f.x += f.vx; f.y += f.vy;
    f.redshift = constrain(rsAcum, 0, 1);
    f.edad++;
 
    if (f.x < -60 || f.x > width+60 || f.y < -60 || f.y > 660 || f.edad > 500) {
      f.vivo = false;
    }
  }
  fotones = fotones.filter(f => f.vivo).slice(-MAX_FOTONES);
}
 
function dibujarFotones() {
  for (let f of fotones) {
    if (f.trail.length < 2) continue;
    for (let i = 1; i < f.trail.length; i++) {
      let t  = i / f.trail.length;
      let p  = f.trail[i];
      strokeWeight(map(t, 0, 1, 0.4, 2.5));
      stroke(map(p.rs, 0, 1, 55, 0), map(p.rs, 0, 1, 30, 90), 100, t * 0.85);
      line(f.trail[i-1].x, f.trail[i-1].y, p.x, p.y);
    }
    noStroke();
    fill(map(f.redshift, 0, 1, 55, 0), 30, 100, 0.95);
    ellipse(f.x, f.y, 5, 5);
    fill(map(f.redshift, 0, 1, 55, 0), 60, 100, 0.3);
    ellipse(f.x, f.y, 10, 10);
  }
  noStroke();
}
 
// Actualizamso el modo demo
function actualizarDemo() {
  if (!modoDemo) return;
  timerDemo++;
  timerFoton++;
 
  // Fotones automáticos cada 40 frames
  if (timerFoton > 40) {
    timerFoton = 0;
    lanzarFotonesDesdeAfuera();
  }
 
  // Etapa 0 → 1: activar binario a los 300 frames
  if (timerDemo > 300 && etapaDemo === 0) {
    etapaDemo = 1;
    activarSistemaBinario();
  }
  // Etapa 1 → 2: modo nebulosa a los 700
  if (timerDemo > 700 && etapaDemo === 1) {
    etapaDemo = 2;
    modoPixel = true;
  }
  // Etapa 2 → 3: tres masas libres a los 1100
  if (timerDemo > 1100 && etapaDemo === 2) {
    etapaDemo = 3;
    modoPixel = false;
    sistemaBinario = false;
    masas = [
      { x: 180, y: 200, fuerza: 12000, radio: 24, masa: 1.0, esHijo: false },
      { x: 420, y: 370, fuerza: 7000,  radio: 15, masa: 0.8, esHijo: false },
      { x: 300, y: 430, fuerza: 9000,  radio: 18, masa: 1.0, esHijo: false },
    ];
    masaSeleccionada = null;
  }
  // Etapa 3 → 4: binario + nebulosa a los 1500
  if (timerDemo > 1500 && etapaDemo === 3) {
    etapaDemo = 4;
    modoPixel = true;
    activarSistemaBinario();
  }
  // Etapa 4 → reiniciar ciclo a los 1900
  if (timerDemo > 1900 && etapaDemo === 4) {
    etapaDemo = 0;
    timerDemo = 0;
    modoPixel = false;
    sistemaBinario = false;
    masas = [{ x: 300, y: 300, fuerza: 9000, radio: 20, masa: 1.0, esHijo: false }];
    masaSeleccionada = masas[0];
  }
}
 
// Mapa visual
function dibujarMasa(m) {
  noStroke();
  for (let r = m.radio * 4; r > m.radio * 1.2; r -= 1.5) {
    let t = map(r, m.radio * 1.2, m.radio * 4, 0, 1);
    fill(lerp(15, 40, t), lerp(90, 50, t), lerp(95, 20, t), 0.12);
    ellipse(m.x, m.y, r * 2, r * 2);
  }
  fill(0, 0, 0, 1);
  ellipse(m.x, m.y, m.radio * 2, m.radio * 2);
 
  let rE    = sqrt(m.fuerza * 0.08);
  let pulso = 0.5 + 0.25 * sin(frameCount * 0.025);
 
  noFill();
  strokeWeight(0.8);
  stroke(200, 50, 80, pulso * 0.3);
  ellipse(m.x, m.y, rE * 2.15, rE * 2.15);
 
  strokeWeight(1.5);
  stroke(195, 70, 100, pulso * 0.7);
  ellipse(m.x, m.y, rE * 2, rE * 2);
 
  strokeWeight(2.5);
  stroke(170, 60, 100, pulso * 0.6);
  for (let i = 0; i < 4; i++) {
    let ang = i * HALF_PI + frameCount * 0.0008;
    arc(m.x, m.y, rE * 2, rE * 2, ang + 0.2, ang + HALF_PI - 0.2);
  }
  noStroke();
 
  if (m === masaSeleccionada) {
    noFill();
    strokeWeight(1.5);
    stroke(55, 100, 100, 0.9);
    ellipse(m.x, m.y, m.radio * 2 + 14, m.radio * 2 + 14);
    noStroke();
  }
}
 
// Controimos el panel de contril para la simulacion
function dibujarPanel() {
  colorMode(RGB);
  fill(10, 10, 15, 240);
  noStroke();
  rect(0, 600, width, 80);
  stroke(80, 80, 120);
  strokeWeight(0.5);
  line(0, 600, width, 600);
  noStroke();
 
  fill(160, 160, 200);
  textSize(10);
  textAlign(LEFT);
  let label = masaSeleccionada ? "masa sel." : "sin sel.";
  text("Fuerza (" + label + "): " + (masaSeleccionada ? masaSeleccionada.fuerza : "-"), 10, 616);
  text("Radio  (" + label + "): " + (masaSeleccionada ? masaSeleccionada.radio  : "-"), 10, 632);
  text("Estrellas: " + estrellas.length, 295, 616);
  text("Vel. binario: "  + sliderVelocidad.value(), 295, 632);
  text("FPS: " + floor(frameRate()), 295, 648);
 
  // Barra corrimiento al rojo
  fill(160, 160, 200);
  text("Redshift:", 10, 652);
  colorMode(HSB, 360, 100, 100, 1.0);
  for (let i = 0; i < 60; i++) {
    let t = i / 60;
    stroke(map(t, 0, 1, 200, 0), map(t, 0, 1, 20, 80), 100, 0.9);
    strokeWeight(2);
    line(85 + i*2, 647, 85 + i*2, 655);
  }
  noStroke();
 
  colorMode(RGB);
  fill(100, 100, 140);
  textSize(9);
  text("azul → rojo", 85, 664);
 
  // Indicador modo demo
  if (modoDemo) {
    fill(100, 200, 120);
    textSize(9.5);
    text("● DEMO  etapa " + (etapaDemo + 1) + "/5  |  D: salir del demo", 10, 678);
  } else {
    fill(100, 100, 140);
    textSize(9.5);
    text("Click izq: nueva masa  |  Click der: fotones  |  B: binario  |  M: nebulosa  |  R: reset  |  E: borrar  |  D: demo", 10, 678);
  }
 
  colorMode(HSB, 360, 100, 100, 1.0);
}
 
function dibujarInfo() {
  colorMode(RGB);
  fill(180, 180, 220, 180);
  textSize(10);
  textAlign(RIGHT);
  text("masas: " + masas.length, width - 10, 18);
  text(sistemaBinario ? "binario" : "libre", width - 10, 32);
  text(modoPixel ? "nebulosa" : "estrellas", width - 10, 46);
  text(modoDemo ? "demo ON" : "demo OFF", width - 10, 60);
  colorMode(HSB, 360, 100, 100, 1.0);
}
 
// Dibujo
function draw() {
  actualizarDemo();
 
  if (masaSeleccionada && !masaSeleccionada.esHijo) {
    masaSeleccionada.fuerza = sliderFuerza.value();
    masaSeleccionada.radio  = sliderRadio.value();
  }
 
  if (abs(estrellas.length - sliderEstrellas.value()) > 10) {
    generarEstrellas(sliderEstrellas.value());
  }
 
  actualizarSistemaBinario();
 
  if (modoPixel) {
    dibujarPixeles();
  } else {
    colorMode(RGB);
    background(4, 4, 10);
    colorMode(HSB, 360, 100, 100, 1.0);
    dibujarEstrellas();
  }
 
  actualizarFotones();
  dibujarFotones();
 
  for (let m of masas) dibujarMasa(m);
  dibujarInfo();
  dibujarPanel();
}
 
// Interacciones
function mousePressed() {
  if (mouseY > 600) return;
 
  // Click derecho → fotones
  if (mouseButton === RIGHT) {
    let mCercana = masas[0];
    let dMin = dist(mouseX, mouseY, masas[0].x, masas[0].y);
    for (let m of masas) {
      let d = dist(mouseX, mouseY, m.x, m.y);
      if (d < dMin) { dMin = d; mCercana = m; }
    }
    let angBase = atan2(mCercana.y - mouseY, mCercana.x - mouseX);
    for (let i = -4; i <= 4; i++) {
      crearFoton(mouseX, mouseY, angBase + i * 0.07);
    }
    return;
  }
 
  // Click izquierdo para seleccionar o crear (solo fuera del demo)
  if (!sistemaBinario && !modoDemo) {
    for (let m of masas) {
      if (dist(mouseX, mouseY, m.x, m.y) < m.radio * 3.5) {
        masaSeleccionada = m;
        masaArrastrada   = m;
        sliderFuerza.value(m.fuerza);
        sliderRadio.value(m.radio);
        return;
      }
    }
    let nueva = {
      x: mouseX, y: mouseY,
      fuerza: sliderFuerza.value(),
      radio:  sliderRadio.value(),
      masa: 1.0, esHijo: false
    };
    masas.push(nueva);
    masaSeleccionada = nueva;
  }
}
 
function mouseDragged() {
  if (masaArrastrada && !sistemaBinario && !modoDemo && mouseY < 600) {
    masaArrastrada.x = mouseX;
    masaArrastrada.y = mouseY;
  }
}
 
function mouseReleased() {
  masaArrastrada = null;
}
 
function keyPressed() {
  // D → demo on/off
  if (key === 'd' || key === 'D') {
    modoDemo = !modoDemo;
    if (!modoDemo) {
      sistemaBinario = false;
      modoPixel = false;
      fotones = [];
      timerDemo = 0;
      etapaDemo = 0;
      masas = [{ x: 300, y: 300, fuerza: 9000, radio: 20, masa: 1.0, esHijo: false }];
      masaSeleccionada = masas[0];
    }
  }
  // R → reiniciar
  if (key === 'r' || key === 'R') {
    modoDemo = false;
    sistemaBinario = false;
    modoPixel = false;
    fotones = [];
    timerDemo = 0; etapaDemo = 0;
    masas = [{ x: 300, y: 300, fuerza: sliderFuerza.value(),
               radio: sliderRadio.value(), masa: 1.0, esHijo: false }];
    masaSeleccionada = masas[0];
  }
  // E → borrar última
  if ((key === 'e' || key === 'E') && masas.length > 1 && !sistemaBinario && !modoDemo) {
    if (masaSeleccionada === masas[masas.length - 1]) masaSeleccionada = masas[0];
    masas.pop();
  }
  // M → nebulosa/estrellas
  if (key === 'm' || key === 'M') {
    modoPixel = !modoPixel;
  }
  // B → binario on/off
  if (key === 'b' || key === 'B') {
    if (sistemaBinario) {
      sistemaBinario = false;
      masas = [{ x: 300, y: 300, fuerza: 9000, radio: 20, masa: 1.0, esHijo: false }];
      masaSeleccionada = masas[0];
    } else {
      activarSistemaBinario();
    }
  }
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
