/* ***********************************************************
 * ******* SIMULACION LABORATORIO AVANZADO 3 *****************
 * ****** Billar de Bunimovich - Caos Determinista ************
 * ***********************************************************
 * Autor: Santiago Hernández Torres
 * Institución: Universidad de Antioquia
 * Curso: Laboratorio avanzado 3 2026-1
 * ***********************************************************/

// --- Parámetros del estadio ---
let stadiumMargin = 40;  // margen desde el borde del canvas
let r;                   // radio de los semicírculos
let cx, cy;              // centro del estadio
let halfRect;            // mitad del ancho del segmento recto central

// --- Partículas ---
let particles = [];
const COLORS = ['#FF4C6A', '#4CF0FF', '#A0FF4C', '#FFD74C',
                '#C84CFF', '#FF8C4C', '#4C8CFF', '#FF4CF0'];

// --- Estado de la simulación ---
let paused = false;
let totalBounces = 0;
let simTime = 0;
let chaosMode = false;

// --- Controles UI ---
let nSlider, vSlider, tSlider;
let btnReset, btnChaos, btnPause;
let infoText;

// Velocidad interna de simulación (pasos por frame)
const STEPS_PER_FRAME = 4;
const DT = 1 / 60 / STEPS_PER_FRAME;

// =====================================================================
// SETUP
// =====================================================================
function setup() {
  createCanvas(800, 480);

  // Calcular geometría del estadio
  recalcGeometry();

  // --- Contenedor de controles ---
  let controlDiv = createDiv('');
  controlDiv.style('display', 'flex');
  controlDiv.style('flex-wrap', 'wrap');
  controlDiv.style('gap', '16px');
  controlDiv.style('align-items', 'flex-end');
  controlDiv.style('margin-top', '8px');
  controlDiv.style('font-family', 'Arial, sans-serif');
  controlDiv.style('font-size', '13px');

  // Slider número de partículas
  let box1 = createDiv('');
  let lbl1 = createP('Partículas: ');
  lbl1.style('margin', '0 0 4px 0'); lbl1.style('font-weight', 'bold');
  nSlider = createSlider(1, 8, 3, 1);
  nSlider.style('width', '110px');
  box1.child(lbl1); box1.child(nSlider);
  controlDiv.child(box1);

  // Slider velocidad
  let box2 = createDiv('');
  let lbl2 = createP('Velocidad: ');
  lbl2.style('margin', '0 0 4px 0'); lbl2.style('font-weight', 'bold');
  vSlider = createSlider(1, 8, 3, 1);
  vSlider.style('width', '110px');
  box2.child(lbl2); box2.child(vSlider);
  controlDiv.child(box2);

  // Slider longitud del rastro
  let box3 = createDiv('');
  let lbl3 = createP('Rastro: ');
  lbl3.style('margin', '0 0 4px 0'); lbl3.style('font-weight', 'bold');
  tSlider = createSlider(50, 1200, 400, 50);
  tSlider.style('width', '110px');
  box3.child(lbl3); box3.child(tSlider);
  controlDiv.child(box3);

  // Botones
  btnReset = createButton('↺ Reiniciar');
  btnReset.style('padding', '6px 12px');
  btnReset.style('font-size', '13px');
  btnReset.style('cursor', 'pointer');
  btnReset.mousePressed(() => resetSim(false));
  controlDiv.child(btnReset);

  btnChaos = createButton('Demostrar caos');
  btnChaos.style('padding', '6px 12px');
  btnChaos.style('font-size', '13px');
  btnChaos.style('cursor', 'pointer');
  btnChaos.mousePressed(() => resetSim(true));
  controlDiv.child(btnChaos);

  btnPause = createButton('⏸ Pausar');
  btnPause.style('padding', '6px 12px');
  btnPause.style('font-size', '13px');
  btnPause.style('cursor', 'pointer');
  btnPause.mousePressed(togglePause);
  controlDiv.child(btnPause);

  // Texto informativo
  infoText = createP('Haz clic dentro del estadio para lanzar una partícula.');
  infoText.style('font-family', 'Arial, sans-serif');
  infoText.style('font-size', '12px');
  infoText.style('color', '#555');
  infoText.style('margin', '4px 0 0 0');

  // Inicializar partículas
  resetSim(false);
}

// =====================================================================
// DRAW (loop principal)
// =====================================================================
function draw() {
  background(10, 8, 25);

  if (!paused) {
    for (let s = 0; s < STEPS_PER_FRAME; s++) {
      particles.forEach(p => p.step(DT));
    }
    simTime += DT * STEPS_PER_FRAME;
  }

  drawStadium();
  particles.forEach(p => p.draw());
  drawHUD();
}

// =====================================================================
// GEOMETRÍA DEL ESTADIO
// =====================================================================
function recalcGeometry() {
  r = (height - 2 * stadiumMargin) / 2;
  cx = width / 2;
  cy = height / 2;
  halfRect = (width / 2 - 2 * stadiumMargin - r);
  // Asegura que halfRect sea positivo
  if (halfRect < 20) halfRect = 20;
}

// ¿El punto (x,y) está dentro del estadio?
function insideStadium(x, y) {
  let dy = y - cy;
  if (abs(dy) > r) return false;
  // Zona recta central
  if (x >= cx - halfRect && x <= cx + halfRect) return true;
  // Semicírculo izquierdo
  if (x < cx - halfRect) {
    return dist(x, y, cx - halfRect, cy) <= r;
  }
  // Semicírculo derecho
  if (x > cx + halfRect) {
    return dist(x, y, cx + halfRect, cy) <= r;
  }
  return false;
}

// Refleja la velocidad (vx,vy) si la partícula en (px,py) toca la pared.
// Devuelve el nuevo {vx, vy} o null si no hay colisión.
function reflectOffWall(px, py, vx, vy) {
  const eps = 2.5;
  let dy = py - cy;

  // --- Semicírculo izquierdo ---
  if (px <= cx - halfRect) {
    let lcx = cx - halfRect;
    let d = dist(px, py, lcx, cy);
    if (d >= r - eps) {
      let nx = (px - lcx) / d;
      let ny = (py - cy) / d;
      let dot = vx * nx + vy * ny;
      return { vx: vx - 2 * dot * nx, vy: vy - 2 * dot * ny };
    }
  }

  // --- Semicírculo derecho ---
  if (px >= cx + halfRect) {
    let rcx = cx + halfRect;
    let d = dist(px, py, rcx, cy);
    if (d >= r - eps) {
      let nx = (px - rcx) / d;
      let ny = (py - cy) / d;
      let dot = vx * nx + vy * ny;
      return { vx: vx - 2 * dot * nx, vy: vy - 2 * dot * ny };
    }
  }

  // --- Pared superior (zona recta) ---
  if (py <= cy - r + eps) {
    return { vx: vx, vy: abs(vy) };
  }

  // --- Pared inferior (zona recta) ---
  if (py >= cy + r - eps) {
    return { vx: vx, vy: -abs(vy) };
  }

  return null; // sin colisión
}

// Empuja la partícula hacia dentro si quedó fuera por error numérico
function clampInside(px, py) {
  let margin2 = 2;
  if (px < cx - halfRect) {
    let lcx = cx - halfRect;
    let d = dist(px, py, lcx, cy);
    if (d > r - margin2) {
      let ang = atan2(py - cy, px - lcx);
      return { x: lcx + (r - margin2) * cos(ang),
               y: cy  + (r - margin2) * sin(ang) };
    }
  } else if (px > cx + halfRect) {
    let rcx = cx + halfRect;
    let d = dist(px, py, rcx, cy);
    if (d > r - margin2) {
      let ang = atan2(py - cy, px - rcx);
      return { x: rcx + (r - margin2) * cos(ang),
               y: cy  + (r - margin2) * sin(ang) };
    }
  }
  return { x: px, y: py };
}

// =====================================================================
// DIBUJO DEL ESTADIO
// =====================================================================
function drawStadium() {
  // Relleno oscuro
  fill(18, 15, 45);
  stroke(60, 70, 120);
  strokeWeight(2);

  beginShape();
  // Borde superior recto
  vertex(cx - halfRect, cy - r);
  vertex(cx + halfRect, cy - r);
  // Semicírculo derecho
  for (let a = -HALF_PI; a <= HALF_PI; a += 0.05) {
    vertex(cx + halfRect + r * cos(a), cy + r * sin(a));
  }
  // Borde inferior recto
  vertex(cx + halfRect, cy + r);
  vertex(cx - halfRect, cy + r);
  // Semicírculo izquierdo
  for (let a = HALF_PI; a <= TWO_PI - HALF_PI; a += 0.05) {
    vertex(cx - halfRect + r * cos(a), cy + r * sin(a));
  }
  endShape(CLOSE);

  // Ejes de referencia (punteados, muy tenues)
  stroke(255, 255, 255, 18);
  strokeWeight(1);
  drawingContext.setLineDash([4, 8]);
  line(cx - halfRect - r, cy, cx + halfRect + r, cy);
  line(cx, cy - r, cx, cy + r);
  drawingContext.setLineDash([]);
}

// =====================================================================
// HUD (información en pantalla)
// =====================================================================
function drawHUD() {
  noStroke();
  textFont('Arial');
  textSize(12);
  textAlign(LEFT);

  fill(255, 255, 255, 160);
  text('Rebotes: ' + totalBounces, 14, 20);
  text('Tiempo:  ' + nf(simTime, 1, 1) + ' s', 14, 36);
  text('Partículas: ' + particles.length, 14, 52);

  if (paused) {
    fill(255, 220, 80, 200);
    textSize(14);
    textAlign(CENTER);
    text('— PAUSADO —', cx, 18);
  }

  if (chaosMode) {
    fill(200, 120, 255, 180);
    textSize(11);
    textAlign(CENTER);
    text('Modo caos: ángulos casi idénticos → divergencia exponencial', cx, height - 10);
  }

  textAlign(LEFT);

  // Leyenda de colores de partículas
  for (let i = 0; i < particles.length; i++) {
    fill(particles[i].col);
    ellipse(width - 90, 16 + i * 16, 8, 8);
    fill(255, 255, 255, 180);
    textSize(11);
    text('P' + (i+1) + '  ' + particles[i].bounces + ' rebotes',
         width - 82, 20 + i * 16);
  }
}

// =====================================================================
// CLASE PARTÍCULA
// =====================================================================
class Particle {
  constructor(x, y, vx, vy, col) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.col = col;
    this.trail = [];   // historial de posiciones
    this.bounces = 0;
  }

  step(dt) {
    let maxTrail = tSlider.value();

    // Mover
    let nx = this.x + this.vx * dt;
    let ny = this.y + this.vy * dt;

    // Revisar colisión
    let ref = reflectOffWall(nx, ny, this.vx, this.vy);
    if (ref) {
      this.vx = ref.vx;
      this.vy = ref.vy;
      nx = this.x + this.vx * dt;
      ny = this.y + this.vy * dt;
      this.bounces++;
      totalBounces++;
    }

    // Asegurar que quede dentro
    let clamped = clampInside(nx, ny);
    this.x = clamped.x;
    this.y = clamped.y;

    // Guardar en rastro
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > maxTrail) this.trail.shift();
  }

  draw() {
    if (this.trail.length < 2) return;

    // Dibujar rastro con degradado de opacidad
    let r_ = unhex(this.col.slice(1, 3));
    let g_ = unhex(this.col.slice(3, 5));
    let b_ = unhex(this.col.slice(5, 7));

    strokeWeight(1.4);
    noFill();
    for (let i = 1; i < this.trail.length; i++) {
      let alpha = map(i, 0, this.trail.length, 0, 220);
      stroke(r_, g_, b_, alpha);
      line(this.trail[i-1].x, this.trail[i-1].y,
           this.trail[i].x,   this.trail[i].y);
    }

    // Dibujar la partícula (círculo brillante)
    noStroke();
    fill(r_, g_, b_, 60);
    ellipse(this.x, this.y, 14, 14);
    fill(r_, g_, b_, 255);
    ellipse(this.x, this.y, 6, 6);
    fill(255, 255, 255, 200);
    ellipse(this.x, this.y, 2, 2);
  }
}

// =====================================================================
// FUNCIONES DE CONTROL
// =====================================================================

// Reinicia la simulación
function resetSim(chaos) {
  chaosMode = chaos;
  particles = [];
  totalBounces = 0;
  simTime = 0;

  let n = int(nSlider.value());
  let speed = float(vSlider.value()) * 60;

  if (chaos) {
    // MODO CAOS: misma posición, ángulos casi idénticos (Δθ = 0.0008 rad)
    let baseAngle = PI * 0.31;
    let px = cx - halfRect * 0.3;
    let py = cy - r * 0.25;
    for (let i = 0; i < n; i++) {
      let angle = baseAngle + i * 0.0008;
      particles.push(
        new Particle(px, py,
                     cos(angle) * speed,
                     sin(angle) * speed,
                     COLORS[i % COLORS.length])
      );
    }
    infoText.html(
      'Caos: ' + n + ' partículas con ángulos casi idénticos (Δθ = 0.0008 rad). ' +
      'Observa cómo divergen.'
    );
  } else {
    // MODO LIBRE: posiciones y ángulos distribuidos uniformemente
    for (let i = 0; i < n; i++) {
      let angle = (TWO_PI / n) * i + 0.3;
      let px = cx + (random(-0.5, 0.5)) * halfRect * 1.2;
      let py = cy + (random(-0.5, 0.5)) * r * 0.7;
      particles.push(
        new Particle(px, py,
                     cos(angle) * speed,
                     sin(angle) * speed,
                     COLORS[i % COLORS.length])
      );
    }
    infoText.html('Haz clic dentro del estadio para lanzar una partícula adicional.');
  }

  paused = false;
  btnPause.html('⏸ Pausar');
}

// Pausa / reanuda
function togglePause() {
  paused = !paused;
  btnPause.html(paused ? '▶ Reanudar' : '⏸ Pausar');
}

// =====================================================================
// INTERACCIÓN: clic en el canvas
// =====================================================================
function mousePressed() {
  // Solo si el clic fue dentro del canvas
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;

  if (insideStadium(mouseX, mouseY)) {
    let angle = atan2(cy - mouseY, cx - mouseX) + random(-0.5, 0.5);
    let speed = float(vSlider.value()) * 60;
    let col = COLORS[particles.length % COLORS.length];
    particles.push(
      new Particle(mouseX, mouseY,
                   cos(angle) * speed,
                   sin(angle) * speed,
                   col)
    );
    infoText.html(
      'Partícula lanzada desde (' + nf(mouseX,1,0) + ', ' + nf(mouseY,1,0) + ')'
    );
  } else {
    infoText.html('Clic fuera del estadio — intenta dentro del área.');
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
