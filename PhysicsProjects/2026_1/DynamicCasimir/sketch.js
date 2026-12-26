/*************************************************************
 ******** Efecto casimir dinámico ****************************
 *************************************************************
 ** Autor: Juan Jose Montoya Sanchez                        **
 **        Jose David Ortiz Campo                           **
 ** Institución: Universidad de Antioquia                   **
 ** Curso: Laboratorio avanzado 3  2025-1                   **
 *************************************************************
 ** Librerías necesarias: p5.js                             **
 ** Imágenes externas: No requiere imágenes externas        **
 *************************************************************/

let startStopButton;
let acceleratedSelect;
let speedInput;
const metricRefs = {};

const domRefs = {
  controlsParent: null,
  canvasParentId: "canvas-wrap",
};

const state = {
  baseSeparationPx: 200,
  minGapPx: 1,
  maxGapPx: 314,
  oscillationAmplitudePx: 80,
  baseFrequencyHz: 0.75,
  speedMultiplier: 1.0,
  acceleratedMode: false,
  isOscillating: true,
  elapsedS: 0,
  rightMirrorVelocityPxS: 0,
  gapPx: 320,
  brightness: 0,
  averageBrightness: 0,
  intensityIndex: 0,
  accelerationFactor: 1,
  emissionRate: 0,
};

// Índice estable de intensidad para registro en la actividad.
// La animación usa brightness instantáneo; el panel usa este índice estable.
const intensityConfig = {
  speedMin: 0.6,
  speedMax: 3.0,
  acceleratedFactor: 1.25,
};

// Escala de la simulación:
// 1 px = 2 nm
const unitScale = {
  nanometersPerPixel: 2,
};

const scene = {
  mirrorWidth: 10,
  mirrorHeight: 290,
  leftMirrorX: 210,
  centerY: 200,
  cavityHeight: 290,
};

const photonTrail = [];
const MAX_PHOTONS = 190000;

function setup() {
  ensureLayoutFallback();
  const controlsParent = domRefs.controlsParent;

  createControlRow(controlsParent, "Oscilación", (row) => {
    startStopButton = createButton("Iniciar oscilación").parent(row);
    startStopButton.mousePressed(toggleOscillation);
  });

  createControlRow(controlsParent, "Modo", (row) => {
    acceleratedSelect = createSelect().parent(row);
    acceleratedSelect.option("No acelerado", "no");
    acceleratedSelect.option("Acelerado", "yes");
    acceleratedSelect.changed(() => {
      state.acceleratedMode = acceleratedSelect.value() === "yes";
      state.elapsedS = 0;
      resetIntensityAverage();
    });
  });

  createControlRow(controlsParent, "Rapidez", (row) => {
    const speedBox = createDiv("");
    speedBox.parent(row);
    speedBox.style("display", "flex");
    speedBox.style("flex-direction", "column");
    speedBox.style("gap", "0.15rem");

    speedInput = createInput(String(state.speedMultiplier), "text");
    speedInput.parent(speedBox);
    speedInput.attribute("inputmode", "decimal");
    speedInput.attribute("placeholder", "Ej: 0.8, 1.2, 1.6, 2.0");
    speedInput.style("width", "7rem");
    speedInput.style("padding", "0.25rem 0.4rem");

    speedInput.changed(() => {
      state.elapsedS = 0;
      resetIntensityAverage();
    });

    const hint = createSpan();
    hint.parent(speedBox);
    hint.style("font-size", "0.72rem");
    hint.style("opacity", "0.75");
    hint.style("line-height", "1.1");
  });

  metricRefs.gap = document.getElementById("m-gap");
  metricRefs.freq = document.getElementById("m-freq");
  metricRefs.intensity = document.getElementById("m-intensity");

  // Si el HTML ya existía fuera del fallback, renombra el rótulo también.
  setMetricLabel("m-intensity", "Intensidad promedio");

  const canvas = createCanvas(windowWidth, windowHeight - 90);
  canvas.parent(domRefs.canvasParentId);

  textFont("Arial");
  startStopButton.html("Detener oscilación");
}

function ensureLayoutFallback() {
  const root = document.body;
  if (!root) return;

  let controls = document.getElementById("controls");
  let canvasWrap = document.getElementById("canvas-wrap");
  let metrics = document.getElementById("metrics");

  if (!controls || !canvasWrap || !metrics) {
    let appRoot = document.getElementById("sim-app-root");
    if (!appRoot) {
      appRoot = document.createElement("main");
      appRoot.id = "sim-app-root";
      appRoot.style.maxWidth = "980px";
      appRoot.style.margin = "0rem auto";
      appRoot.style.padding = "0rem";
      appRoot.style.fontFamily = "Arial, sans-serif";
      appRoot.style.color = "#3F51B5";
      root.appendChild(appRoot);
    }

    if (!controls) {
      controls = document.createElement("section");
      controls.id = "controls";
      controls.style.display = "flex";
      controls.style.flexWrap = "wrap";
      controls.style.gap = "0.99rem";
      controls.style.marginBottom = "0rem";
      appRoot.appendChild(controls);
    }

    if (!canvasWrap) {
      canvasWrap = document.createElement("section");
      canvasWrap.id = "canvas-wrap";
      canvasWrap.style.border = "1px solid rgb(0,0,0)";
      canvasWrap.style.borderRadius = "0rem";
      canvasWrap.style.overflow = "hidden";
      appRoot.appendChild(canvasWrap);
    }

    if (!metrics) {
      metrics = document.createElement("section");
      metrics.id = "metrics";
      metrics.style.display = "grid";
      metrics.style.gridTemplateColumns = "repeat(3, minmax(120px, 1fr))";
      metrics.style.gap = "0.5rem";
      metrics.style.marginTop = "0.75rem";

      metrics.innerHTML = `
        <div><strong>Separación</strong><div id="m-gap">—</div></div>
        <div><strong>Frecuencia</strong><div id="m-freq">—</div></div>
        <div><strong>Intensidad promedio</strong><div id="m-intensity">—</div></div>
      `;

      appRoot.appendChild(metrics);
    }
  }

  domRefs.controlsParent = select("#controls") || createDiv("");
}

function setMetricLabel(metricValueId, newLabelText) {
  const valueNode = document.getElementById(metricValueId);
  if (!valueNode || !valueNode.parentElement) return;

  const labelNode = valueNode.parentElement.querySelector("strong");
  if (!labelNode) return;

  labelNode.textContent = newLabelText;
}

function createControlRow(parent, labelText, contentBuilder) {
  const row = createDiv("");
  if (parent) row.parent(parent);
  row.class("control-row");
  createElement("label", labelText).parent(row);
  contentBuilder(row);
}

function draw() {
  const dt = deltaTime / 1000;
  state.speedMultiplier = readSpeedMultiplier();

  updateOscillation(dt);
  updateIntensityAverage(dt);
  drawBackground();
  drawCavityAndMirrors();
  drawVacuumWaves();
  updatePhotons(dt);
  drawPhotons();
  drawFocusLabels();
  updateMetricsPanel();
}

function readSpeedMultiplier() {
  if (!speedInput) {
    return state.speedMultiplier;
  }

  const rawValue = String(speedInput.value()).trim();
  const normalizedValue = rawValue.replace(",", ".");
  const parsedValue = Number(normalizedValue);

  if (rawValue !== "" && Number.isFinite(parsedValue)) {
    speedInput.style("border", "");
    speedInput.attribute("title", "Rapidez usada en la simulación");
    return parsedValue;
  }

  speedInput.style("border", "1px solid rgba(255, 120, 120, 0.95)");
  speedInput.attribute("title", "Ingrese un número decimal válido. Ejemplo: 1.2");

  return state.speedMultiplier;
}

function updateOscillation(dt) {
  if (!state.isOscillating) {
    state.accelerationFactor = 1;
    state.rightMirrorVelocityPxS = 0;
    state.brightness = 0;
    state.averageBrightness = 0;
    state.intensityIndex = 0;
    state.emissionRate = 0;
    state.gapPx = state.baseSeparationPx;
    return;
  }

  state.elapsedS += dt;
  state.accelerationFactor = state.acceleratedMode
    ? 1 + Math.min(state.elapsedS * 0.75, 2.5)
    : 1;

  const omega =
    TWO_PI * state.baseFrequencyHz * state.speedMultiplier * state.accelerationFactor;
  const phase = state.elapsedS * omega;
  const displacement = sin(phase) * state.oscillationAmplitudePx;

  state.gapPx = constrain(
    state.baseSeparationPx + displacement,
    state.minGapPx,
    state.maxGapPx
  );

  state.rightMirrorVelocityPxS = cos(phase) * state.oscillationAmplitudePx * omega;
  const speedRatio = constrain(abs(state.rightMirrorVelocityPxS) / 1200, 0, 1);
  state.brightness = speedRatio;
  state.emissionRate = speedRatio * (state.acceleratedMode ? 1.35 : 1.0);
  state.intensityIndex = computeIntensityIndex();
}

function updateIntensityAverage(dt) {
  if (!state.isOscillating) {
    resetIntensityAverage();
    state.averageBrightness = 0;
    return;
  }

  state.averageBrightness = state.intensityIndex;
}

function computeIntensityIndex() {
  if (!state.isOscillating) {
    return 0;
  }

  const normalizedSpeed = constrain(
    (state.speedMultiplier - intensityConfig.speedMin) /
      (intensityConfig.speedMax - intensityConfig.speedMin),
    0,
    1
  );

  const modeFactor = state.acceleratedMode
    ? intensityConfig.acceleratedFactor
    : 1;

  return constrain(normalizedSpeed * modeFactor, 0, 1);
}

function resetIntensityAverage() {
  state.averageBrightness = 0;
  state.intensityIndex = 0;
}

function getMirrorPositions() {
  const leftOuterX = scene.leftMirrorX;
  const leftInnerX = leftOuterX + scene.mirrorWidth;
  const rightInnerX = leftInnerX + state.gapPx;
  const rightOuterX = rightInnerX + scene.mirrorWidth;

  return {
    leftOuterX,
    leftInnerX,
    rightInnerX,
    rightOuterX,
    topY: scene.centerY - scene.mirrorHeight / 2,
    cavityTop: scene.centerY - scene.cavityHeight / 2,
    cavityBottom: scene.centerY + scene.cavityHeight / 2,
  };
}

function drawBackground() {
  const grad = drawingContext.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#13111D");
  grad.addColorStop(1, "#000000");
  drawingContext.fillStyle = grad;
  drawingContext.fillRect(0, 0, width, height);

  noStroke();
  rect(0, scene.centerY - 130, width, 260);
}

function drawCavityAndMirrors() {
  const m = getMirrorPositions();
  const glowAlpha = map(state.brightness, 0, 1, 35, 170);

  noStroke();
  fill(118, 182, 255, glowAlpha);
  rect(m.leftInnerX, m.cavityTop, state.gapPx, scene.cavityHeight, 0);

  noFill();
  stroke(152, 206, 255, 190);
  strokeWeight(2);
  rect(m.leftInnerX, m.cavityTop, state.gapPx, scene.cavityHeight, 0);

  fill(128, 158, 250);
  stroke(208, 228, 255, 220);
  strokeWeight(1.2);
  rect(m.leftOuterX, m.topY, scene.mirrorWidth, scene.mirrorHeight, 0);
  rect(m.rightInnerX, m.topY, scene.mirrorWidth, scene.mirrorHeight, 0);

  noStroke();
  fill(220, 238, 255, 200);
  textAlign(CENTER, BOTTOM);
  textSize(13);
  text("Espejo fijo", m.leftOuterX + scene.mirrorWidth / 2, m.topY - 8);
  text("Espejo oscilante", m.rightInnerX + scene.mirrorWidth / 2, m.topY - 8);
}

function drawVacuumWaves() {
  if (!state.isOscillating) return;

  const m = getMirrorPositions();
  const layers = 5;

  for (let i = 0; i < layers; i += 1) {
    const yBase = map(i, 0, layers - 1, m.cavityTop + 22, m.cavityBottom - 22);
    const amp = 5 + state.brightness * 15 + i * 1.4;

    noFill();
    stroke(146, 206, 255, 95 + state.brightness * 120 - i * 10);
    strokeWeight(1.6);
    beginShape();
    for (let x = m.leftInnerX; x <= m.rightInnerX; x += 7) {
      const t = map(x, m.leftInnerX, m.rightInnerX, 0, TWO_PI * 2.2);
      const phase = frameCount * 0.075 + i * 0.7;
      vertex(x, yBase + sin(t + phase) * amp);
    }
    endShape();
  }
}

function updatePhotons(dt) {
  const m = getMirrorPositions();
  const spawnRate = map(state.emissionRate, 0, 1.35, 8, 95);
  const toSpawn = state.isOscillating ? floor(spawnRate * dt * 10) : 0;

  for (let i = 0; i < toSpawn; i += 1) {
    if (photonTrail.length >= MAX_PHOTONS) photonTrail.shift();
    photonTrail.push({
      x: random(m.leftInnerX + 8, m.rightInnerX - 8),
      y: random(m.cavityTop + 10, m.cavityBottom - 10),
      vx: random(-22, 22),
      vy: random(-18, 18),
      life: random(0.5, 1.2),
      ttl: random(0.5, 1.2),
      r: random(1.7, 3.8),
    });
  }

  for (let i = photonTrail.length - 1; i >= 0; i -= 1) {
    const p = photonTrail[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const insideX = p.x > m.leftInnerX + 2 && p.x < m.rightInnerX - 2;
    const insideY = p.y > m.cavityTop + 2 && p.y < m.cavityBottom - 2;
    if (!insideX || !insideY || p.life <= 0) {
      photonTrail.splice(i, 1);
    }
  }
}

function drawPhotons() {
  noStroke();

  for (let i = 0; i < photonTrail.length; i += 1) {
    const p = photonTrail[i];
    const alpha = map(p.life / p.ttl, 0, 1, 0, 220);
    fill(255, 245, 190, alpha);
    ellipse(p.x, p.y, p.r * 2);
  }
}

function drawFocusLabels() {
  const m = getMirrorPositions();
  const gapNm = pixelsToNanometers(state.gapPx);
  const modeText = state.acceleratedMode ? "Modo acelerado" : "Modo no acelerado";
  const modeColor = state.acceleratedMode ? [255, 226, 146] : [178, 211, 255];

  stroke(235, 242, 255, 210);
  strokeWeight(1.3);
  const lineY = m.cavityBottom + 28;
  line(m.leftInnerX, lineY, m.rightInnerX, lineY);
  line(m.leftInnerX, lineY - 7, m.leftInnerX, lineY + 7);
  line(m.rightInnerX, lineY - 7, m.rightInnerX, lineY + 7);

  noStroke();
  fill(240, 247, 255, 230);
  textAlign(CENTER, BOTTOM);
  textSize(12);

  fill(modeColor[0], modeColor[1], modeColor[2], 230);
  textSize(14);
  text("Vacío dinámico → luz emergente", width / 2, height - 18);
  textSize(12);
  text(modeText, width / 2, height - 2);
}

function updateMetricsPanel() {
  if (!metricRefs.gap || !metricRefs.freq || !metricRefs.intensity) {
    return;
  }

  const gapNm = pixelsToNanometers(state.gapPx);
  const effectiveFrequency =
    state.baseFrequencyHz * state.speedMultiplier * state.accelerationFactor;

  metricRefs.gap.textContent = `${gapNm.toFixed(1)} nm`;
  metricRefs.freq.textContent = `${effectiveFrequency.toFixed(2)} Hz`;
  metricRefs.intensity.textContent = `${state.averageBrightness.toFixed(3)}`;
}

function pixelsToNanometers(px) {
  return px * unitScale.nanometersPerPixel;
}

function toggleOscillation() {
  state.isOscillating = !state.isOscillating;
  state.elapsedS = 0;
  resetIntensityAverage();

  if (!state.isOscillating) {
    photonTrail.length = 0;
  }

  startStopButton.html(
    state.isOscillating ? "Detener oscilación" : "Iniciar oscilación"
  );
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
