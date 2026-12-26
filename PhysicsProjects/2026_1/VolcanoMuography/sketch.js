/*************************************************************
 ******** Muografía de volcanes **********************
 *************************************************************
 ** Autor:Juan José Palacio Pérez
 ** Institución: Universidad de Antioquia                                **
 ** Curso: Simulaciones para la ciencia  2026-1                    **
 *************************************************************/

let muons = [];
let bins = [];
let res = 40; // Resolución del detector
let detX = 250; // Posición del detector en el eje X

// Variables de interfaz y gráficos
let sliderAncho, sliderAlto, sliderCamY, sliderEnergia;
let btnReset;
let labelGraphics; // Lienzo invisible para el texto

function setup() {
  createCanvas(1000, 600, WEBGL); 

  // Inicializar la matriz del detector
  for (let i = 0; i < res; i++) {
    bins[i] = [];
    for (let j = 0; j < res; j++) bins[i][j] = 0;
  }

  // --- Lienzo 2D para etiquetas ---
  labelGraphics = createGraphics(300, 60); 
  
  crearInterfaz();
  resetDatos();
}

// Mapa de colores Jet
function jetColorMap(v) {
  v = constrain(v, 0, 1); 
  let r, g, b;
  if (v < 0.125) { r = 0; g = 0; b = map(v, 0, 0.125, 128, 255); } 
  else if (v < 0.375) { r = 0; g = map(v, 0.125, 0.375, 0, 255); b = 255; } 
  else if (v < 0.625) { r = map(v, 0.375, 0.625, 0, 255); g = 255; b = map(v, 0.375, 0.625, 255, 0); } 
  else if (v < 0.875) { r = 255; g = map(v, 0.625, 0.875, 255, 0); b = 0; } 
  else { r = map(v, 0.875, 1, 255, 128); g = 0; b = 0; }
  return color(r, g, b, 240); 
}

function crearInterfaz() {
  let uiDiv = createDiv().position(10, 510).style('color', 'white').style('font-family', 'sans-serif').style('font-size', '14px');
  createSpan('Ancho Base (m): ').parent(uiDiv); sliderAncho = createSlider(100, 400, 300, 1).parent(uiDiv);
  createSpan(' Alto Volcán (m): ').parent(uiDiv); sliderAlto = createSlider(100, 400, 300, 1).parent(uiDiv);
  uiDiv.child(createElement('br')); uiDiv.child(createElement('br'));
  createSpan('Altitud Magma (Y): ').parent(uiDiv); sliderCamY = createSlider(-150, 50, -50, 1).parent(uiDiv);
  createSpan(' Energía (GeV): ').parent(uiDiv); sliderEnergia = createSlider(10, 150, 60, 5).parent(uiDiv);
  btnReset = createButton('Reiniciar Imagen'); btnReset.position(750, 530); btnReset.mousePressed(resetDatos);
  btnReset.style('background-color', '#ff4444').style('color', 'white').style('border', 'none').style('padding', '10px').style('cursor', 'pointer');
}
function resetDatos() { for (let i = 0; i < res; i++) { for (let j = 0; j < res; j++) bins[i][j] = 0; } }

function draw() {
  background(15, 20, 30);
  orbitControl(); 

  ambientLight(80);
  directionalLight(255, 255, 255, 0.5, 0.5, -1);
  pointLight(255, 150, 0, 0, sliderCamY.value(), 0); 

  let vAncho = sliderAncho.value(); let vAlto = sliderAlto.value();
  let cY = sliderCamY.value(); let energiaInic = sliderEnergia.value();
  let cR = 60; let coneCenterY = 100 - (vAlto / 2);
  let yTop = 100 - vAlto; let yBase = 100;

  // 1. VOLCÁN Y MAGMA
  push(); translate(0, coneCenterY, 0); stroke(80); noFill(); rotateX(PI); cone(vAncho / 2, vAlto); pop();
  push(); translate(0, cY, 0); noStroke(); fill(255, 80, 0, 220); sphere(cR); pop();

  // 2. MUONES
  for (let i = 0; i < 2; i++) {
    let startX = -400; let startY = random(yTop - 50, yBase + 50);
    let startZ = random(-vAncho/2 - 50, vAncho/2 + 50); let velocidad = random(5, 8);
    muons.push({ x: startX, y: startY, z: startZ, vx: velocidad, vy: random(-0.2, 0.2), vz: random(-0.2, 0.2), v: velocidad, energy: energiaInic, hitVolcano: false });
  }

  // 3. FÍSICA
  for (let i = muons.length - 1; i >= 0; i--) {
    let m = muons[i]; m.x += m.vx; m.y += m.vy; m.z += m.vz;
    let insideVolcano = false;
    if (m.y > yTop && m.y <= yBase) {
      let curMaxR = (vAncho / 2) * ((m.y - yTop) / vAlto);
      if (sqrt(m.x * m.x + m.z * m.z) <= curMaxR) { insideVolcano = true; m.hitVolcano = true; }
    }
    if (dist(m.x, m.y, m.z, 0, cY, 0) <= cR) m.hitVolcano = true; 
    if (insideVolcano) m.energy -= (dist(m.x, m.y, m.z, 0, cY, 0) <= cR) ? 0.02 * m.v : 0.42 * m.v;               
    if (m.energy <= 0) { muons.splice(i, 1); continue; }
    push(); stroke(100, 200, 255, map(m.energy, 0, energiaInic, 50, 255)); strokeWeight(3); point(m.x, m.y, m.z); pop();
    if (m.x >= detX) {
      let bY = floor(map(m.y, yTop, yBase, 0, res)); let bZ = floor(map(m.z, -vAncho/2, vAncho/2, 0, res));
      if (bY >= 0 && bY < res && bZ >= 0 && bZ < res && m.hitVolcano) bins[bY][bZ]++;
      muons.splice(i, 1);
    } else if (m.x > 400) muons.splice(i, 1);
  }

  let maxBin = max(1, ...bins.flat());

  // 4. DETECTOR Y COMPONENTES ADICIONALES
  push();
  translate(detX, -200, -300/2); 
  rotateY(-HALF_PI); 

  let wY = 300 / res; let wZ = 300 / res; 
  noStroke();
  
  for (let y = 0; y < res; y++) {
    for (let z = 0; z < res; z++) { fill(jetColorMap(bins[y][z] / maxBin)); rect(z * wZ, y * wY, wZ, wY); }
  }
  noFill(); stroke(255); strokeWeight(2); rect(0, 0, 300, 300);

  // 5. BARRA DE COLOR
  push();
  translate(0, 320, 0); 
  let cbWidth = 300; let cbHeight = 20; noStroke();
  for (let i = 0; i < cbWidth; i++) { fill(jetColorMap(i / cbWidth)); rect(i, 0, 1, cbHeight); }
  noFill(); stroke(255); strokeWeight(1); rect(0, 0, cbWidth, cbHeight);
  pop(); 

  // 6. ETIQUETAS
  labelGraphics.clear(); labelGraphics.background(0, 0); labelGraphics.fill(255); labelGraphics.noStroke();
  labelGraphics.textSize(20); labelGraphics.textAlign(CENTER, TOP);
  labelGraphics.text("Densidad de Partículas (Flujo)", 150, 5); 
  labelGraphics.textSize(16); 
  labelGraphics.textAlign(LEFT, TOP); labelGraphics.text("Mín", 0, 35); 
  labelGraphics.textAlign(RIGHT, TOP); labelGraphics.text("Máx", 300, 35);
  
  push();
  translate(150, 340 + 30, 0); 
  

  rotateY(PI); 
  
  noStroke();
  texture(labelGraphics); 
  plane(300, 60); 
  pop();
  
  pop(); // Cierra el push principal del panel del detector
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
