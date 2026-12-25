/*************************************************************
 ******** SIMULACION DE TROMPO LAGRANGIANO *******************
 *************************************************************
 ** Autor: Hugo Fernando Bocanegra sánchez                  **
 
 ** Institución: Universidad de Antioquia                   **
 ** Curso: Laboratorio avanzado 3                           **
 *************************************************************
 ** Dependencias: Requiere la librería p5.js (p5js.org)     **
 *************************************************************/
const g = 9.8;
const mass = 0.5;

const topRadius_m = 0.07; 
const topHeight_m = 0.08; 
const r_cm = 0.03;  
const mgr = mass * g * r_cm;

const I3 = 0.3 * mass * topRadius_m * topRadius_m;                           
const I1 = 0.15 * mass * topRadius_m * topRadius_m + 0.6 * mass * topHeight_m * topHeight_m; 

// Variables de estado
let theta, dotTheta, phi, psi;
let L3, Lz;
let isTumbling = true;

// Renderizado
const METRO_A_PIXEL = 1000;
let topRadius = topRadius_m * METRO_A_PIXEL;
let topHeight = topHeight_m * METRO_A_PIXEL;
let ySuelo = 100;
let maxTheta;

let sliderTilt, sliderSpin, sliderPrecession;
let btnReset;
let hudText; 

function setup() {
  createCanvas(600, 600, WEBGL);
  maxTheta = HALF_PI - atan2(topRadius_m, topHeight_m);  
  
  createP("<b>Inclinación inicial (°):</b>").position(20, 10);
  sliderTilt = createSlider(1, floor(degrees(maxTheta)) - 1, 15, 1);
  sliderTilt.position(20, 40);
  
  createP("<b>Spin inicial (rad/s):</b>").position(20, 60);
  sliderSpin = createSlider(10, 300, 150, 1);
  sliderSpin.position(20, 90);
  
  createP("<b>Precesión inicial (rad/s):</b>").position(20, 110);
  sliderPrecession = createSlider(-20, 20, 0, 0.1);
  sliderPrecession.position(20, 140);
  
  btnReset = createButton("Reiniciar Simulación");
  btnReset.position(20, 180);
  btnReset.mousePressed(resetSimulation);
  
  hudText = createDiv();
  hudText.position(20, 220);
  hudText.style('font-family', 'sans-serif');
  hudText.style('font-size', '14px');
  hudText.style('color', '#333');
  
  resetSimulation();
}

function resetSimulation() {
  theta = radians(sliderTilt.value());
  dotTheta = 0;
  phi = 0;    
  psi = 0;    
  
  let initSpin = sliderSpin.value();       
  let initPrec = sliderPrecession.value(); 
  
  // INVARIANTES ESTRICTOS (No se alterarán por fricción)
  L3 = I3 * (initSpin + initPrec * cos(theta));
  Lz = I1 * initPrec * sin(theta) * sin(theta) + L3 * cos(theta);
  
  isTumbling = true;
}

function draw() {
  background(240);
  orbitControl();
  
  ambientLight(120);
  directionalLight(255, 255, 255, 0.5, 1, -0.5);
  
  push();
  translate(0, ySuelo, 0);
  rotateX(HALF_PI);
  fill(180, 170, 160);
  noStroke();
  plane(800, 800);
  
  stroke(160, 150, 140);
  strokeWeight(1);
  for (let i = -400; i <= 400; i += 50) {
    line(i, -400, i, 400);
    line(-400, i, 400, i);
  }
  pop();
  
  // ============ MOTOR FÍSICO PURO ============
  if (isTumbling) {
    let substeps = 100; // Aumentamos substeps para máxima estabilidad numérica
    let dt = 0.0166 / substeps; 
    
    for (let s = 0; s < substeps; s++) {
      if (theta < 0.01) theta = 0.01; 
      
      let sinT = sin(theta);
      let cosT = cos(theta);
      
      // Cinemática pura basada estrictamente en los invariantes Lz y L3
      let dotPhi = (Lz - L3 * cosT) / (I1 * sinT * sinT);
      let dotPsi = L3 / I3 - dotPhi * cosT;
      
      // Aceleración de nutación conservativa pura
      let ddotTheta = (I1 * dotPhi * dotPhi * sinT * cosT 
                       - L3 * dotPhi * sinT 
                       + mgr * sinT) / I1; 
      
      // Integración Euler Simpléctica
      dotTheta += ddotTheta * dt;
      theta += dotTheta * dt;
      phi += dotPhi * dt;
      psi += dotPsi * dt;
      
      if (theta >= maxTheta) {
        theta = maxTheta;
        isTumbling = false;
        break;
      }
    }
  }
  
  // ============ RENDERIZADO ============
  push();
  translate(0, ySuelo, 0);  
  
  rotateY(phi);      
  rotateZ(theta);    
  rotateY(psi);      
  
  drawCone(topRadius, topHeight);
  pop();
  
  let estado = isTumbling ? "" : "<br><br><b style='color:red;'>💥 TROMPO CAÍDO</b>";
  
  hudText.html(
    "<b>theta (Nutación):</b> " + nf(degrees(theta), 1, 2) + "° / Límite: " + nf(degrees(maxTheta), 1, 1) + "°<br>" +
    "<b>phi (Precesión):</b> " + nf(degrees(phi % TWO_PI), 1, 1) + "°<br>" +
    "<b>psi (Spin):</b> " + nf(degrees(psi % TWO_PI), 1, 1) + "°<br>" +
    "<b>L3 (Invariante):</b> " + nf(L3, 1, 4) + "<br>" +
    "<b>Lz (Invariante):</b> " + nf(Lz, 1, 4) +
    estado
  );
}

function drawCone(r, h) {
  noStroke();
  let segments = 24;
  
  beginShape(TRIANGLES);
  for (let i = 0; i < segments; i++) {
    let a1 = map(i, 0, segments, 0, TWO_PI);
    let a2 = map(i + 1, 0, segments, 0, TWO_PI);
    
    if (i % 2 === 0) fill(220, 60, 60);
    else fill(255, 240, 200);
    
    vertex(0, 0, 0);
    vertex(r * cos(a1), -h, r * sin(a1));
    vertex(r * cos(a2), -h, r * sin(a2));
  }
  endShape();
  
  fill(120, 80, 40);
  beginShape(TRIANGLE_FAN);
  vertex(0, -h, 0);
  for (let i = 0; i <= segments; i++) {
    let a = map(i, 0, segments, 0, TWO_PI);
    vertex(r * cos(a), -h, r * sin(a));
  }
  endShape();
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
