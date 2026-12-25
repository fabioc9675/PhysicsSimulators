// #####################################################
// ARCHIVO ORIGINAL: fisica.js
// #####################################################

/*************************************************************
 ******** Vida de una Estrella **********************
 *************************************************************
 ** Autor: Kevin Orlando Vargas Sotelo **
 **        Miguel Angel Pico Arenas   **
 ** Institución: Universidad de Antioquia   **
 ** Curso: Simulaciones para la ciencia  2026-1    **
 *************************************************************/

// Modelo físico simplificado del simulador
// =====================================================

// Temperatura efectiva aproximada del Sol en Kelvin.
const SOLAR_TEMPERATURE = 5772;

// METALICIDAD
// Esta representa la cantidad de elementos más pesados
// que hidrógeno y helio.
// En este simulador la usamos de forma muy simplificada.
// Solo modificamos ligeramente luminosidad y radio para mostrar
// que la composición química también influye.
// =================================================================

function getMetallicityInfo(key) {
  if (key === "low") {
    return {
      label: "baja",
      description: "Menor cantidad de elementos pesados. La estrella se representa ligeramente más caliente y luminosa.",
      luminosityFactor: 1.15,
      radiusFactor: 0.95
    };
  }

  if (key === "high") {
    return {
      label: "alta",
      description: "Mayor cantidad de elementos pesados. La estrella se representa ligeramente más fría y extendida.",
      luminosityFactor: 0.90,
      radiusFactor: 1.05
    };
  }

  return {
    label: "solar",
    description: "Composición similar a la del Sol.",
    luminosityFactor: 1.00,
    radiusFactor: 1.00
  };
}

// FUNCIÓN PRINCIPAL DE CÁLCULO
// ==============================================

function calculateStarProperties(mass, metallicityKey) {
  let metallicity = getMetallicityInfo(metallicityKey);

  let baseLuminosity = calculateLuminosity(mass);
  let baseRadius = calculateRadius(mass);

  // Aplicamos factores simples de metalicidad.
  let luminosity = baseLuminosity * metallicity.luminosityFactor;
  let radius = baseRadius * metallicity.radiusFactor;

  let temperature = calculateTemperature(luminosity, radius);
  let lifetime = calculateLifetime(mass, luminosity);
  let fate = determineFate(mass);
  let category = determineCategory(mass);

  return {
    mass,
    luminosity,
    radius,
    temperature,
    lifetime,
    fate,
    category,
    metallicity
  };
}


// LUMINOSIDAD
// Relación masa-luminosidad aproximada.
// L en luminosidades solares.
// M en masas solares.
// ================================================

function calculateLuminosity(mass) {
  if (mass < 0.43) {
    return 0.23 * pow(mass, 2.3);
  } else if (mass < 2) {
    return pow(mass, 4);
  } else if (mass < 20) {
    return 1.5 * pow(mass, 3.5);
  } else {
    return 32000 * mass;
  }
}


// RADIO
// Relación masa-radio aproximada.
// R en radios solares.
// =========================================

function calculateRadius(mass) {
  if (mass < 1) {
    return pow(mass, 0.8);
  } else if (mass < 8) {
    return pow(mass, 0.7);
  } else {
    return pow(mass, 0.6);
  }
}

// TEMPERATURA EFECTIVA
// Forma solar de Stefan-Boltzmann:
// T = Tsol * (L / R^2)^(1/4)
// =================================================

function calculateTemperature(luminosity, radius) {
  return SOLAR_TEMPERATURE * pow(luminosity / (radius * radius), 0.25);
}

// TIEMPO DE VIDA//
// Tiempo aproximado en secuencia principal
// Resultado en años
// =========================================

function calculateLifetime(mass, luminosity) {
  return 1e10 * (mass / luminosity);
}


// DESTINO FINAL
// =========================================

function determineFate(mass) {
  if (mass < 0.08) {
    return "Enana marrón";
  } else if (mass < 8) {
    return "Enana blanca";
  } else if (mass < 25) {
    return "Estrella de neutrones";
  } else {
    return "Agujero negro";
  }
}

// CATEGORÍA DIDÁCTICA
// ============================================

function determineCategory(mass) {
  if (mass < 0.5) {
    return "Estrella de baja masa";
  } else if (mass < 2) {
    return "Estrella similar al Sol";
  } else if (mass < 8) {
    return "Estrella de masa intermedia";
  } else {
    return "Estrella masiva";
  }
}

// PROPIEDADES AJUSTADAS PARA EL DIAGRAMA HR
// =========================================
//
// El modelo base calcula propiedades de secuencia principal.
// Pero durante la evolución, visualmente queremos ubicar la estrella
// en regiones diferentes del diagrama HR.
// =====================================================

function getHRDiagramProperties(star, stage, showFormation) {
  let logL = log10(star.luminosity);
  let logT = log10(star.temperature);

  if (showFormation && stage.type !== "hydrogenFusion") {
    return {
      active: false,
      message: "La estrella aún no está en secuencia principal."
    };
  }

  if (stage.type === "redGiant") {
    logL = log10(star.luminosity * 80);
    logT = log10(3800);
  }

  if (stage.type === "supergiant") {
    logL = log10(star.luminosity * 150);
    logT = log10(4200);
  }

  if (stage.type === "planetaryNebula") {
    logL = log10(50);
    logT = log10(90000);
  }

  if (stage.type === "whiteDwarf") {
    logL = log10(0.01);
    logT = log10(18000);
  }

  if (stage.type === "neutronStar") {
    logL = log10(0.001);
    logT = log10(100000);
  }

  if (stage.type === "blackHole") {
    return {
      active: false,
      message: "Un agujero negro no se ubica como estrella normal en el diagrama HR."
    };
  }

  if (stage.type === "supernova") {
    logL = log10(1000000);
    logT = log10(12000);
  }

  return {
    active: true,
    logL,
    logT
  };
}


// p5.js tiene log(), pero aquí queremos logaritmo base 10.
function log10(value) {
  return Math.log(value) / Math.log(10);
}

// FORMATO DE NÚMEROS
// ==================================

function formatNumber(value) {
  if (value >= 1000000 || value < 0.01) {
    return value.toExponential(2);
  }

  if (value >= 1000) {
    return value.toFixed(0);
  }

  if (value >= 10) {
    return value.toFixed(1);
  }

  return value.toFixed(2);
}


function formatLifetime(years) {
  if (years >= 1e9) {
    return `${(years / 1e9).toFixed(2)} mil millones de años`;
  }

  if (years >= 1e6) {
    return `${(years / 1e6).toFixed(2)} millones de años`;
  }

  if (years >= 1e3) {
    return `${(years / 1e3).toFixed(2)} mil años`;
  }

  return `${years.toFixed(0)} años`;
}

// #####################################################
// ARCHIVO ORIGINAL: etapas.js
// #####################################################

/*************************************************************
 ******** Vida de una Estrella **********************
 *************************************************************
 ** Autor: Kevin Orlando Vargas Sotelo **
 **        Miguel Angel Pico Arenas   **
 ** Institución: Universidad de Antioquia   **
 ** Curso: Simulaciones para la ciencia  2026-1    **
 *************************************************************/

// Etapas de evolución y formación estelar

// EVOLUCIÓN ESTELAR
// ====================================

function getEvolutionStage(mass, t) {
  if (mass < 8) {
    if (t < 0.72) {
      return {
        name: "Secuencia principal",
        type: "mainSequence",
        visualScale: 1.0,
        explanation: "La estrella fusiona hidrógeno en su núcleo. Esta es la etapa más larga y estable de su vida."
      };
    } else if (t < 0.88) {
      return {
        name: "Gigante roja",
        type: "redGiant",
        visualScale: map(t, 0.72, 0.88, 1.2, 2.4),
        explanation: "Al agotarse el hidrógeno central, las capas externas se expanden y la estrella se vuelve una gigante roja."
      };
    } else if (t < 0.96) {
      return {
        name: "Nebulosa planetaria",
        type: "planetaryNebula",
        visualScale: 1.4,
        explanation: "La estrella expulsa sus capas externas. El núcleo caliente queda expuesto en el centro."
      };
    } else {
      return {
        name: "Enana blanca",
        type: "whiteDwarf",
        visualScale: 0.35,
        explanation: "Queda un núcleo muy denso y caliente: una enana blanca. Ya no fusiona hidrógeno de forma estable."
      };
    }
  }

  if (mass < 25) {
    if (t < 0.68) {
      return {
        name: "Secuencia principal",
        type: "mainSequence",
        visualScale: 1.0,
        explanation: "La estrella fusiona hidrógeno rápidamente. Al ser masiva, consume su combustible mucho más deprisa."
      };
    } else if (t < 0.84) {
      return {
        name: "Supergigante",
        type: "supergiant",
        visualScale: map(t, 0.68, 0.84, 1.4, 2.8),
        explanation: "La estrella se expande hasta convertirse en una supergigante. Su núcleo evoluciona hacia elementos más pesados."
      };
    } else if (t < 0.94) {
      return {
        name: "Supernova",
        type: "supernova",
        visualScale: 3.0,
        explanation: "El núcleo colapsa y la estrella explota violentamente como supernova."
      };
    } else {
      return {
        name: "Estrella de neutrones",
        type: "neutronStar",
        visualScale: 0.22,
        explanation: "Después de la supernova queda un objeto extremadamente compacto: una estrella de neutrones."
      };
    }
  }

  if (t < 0.65) {
    return {
      name: "Secuencia principal",
      type: "mainSequence",
      visualScale: 1.0,
      explanation: "La estrella es extremadamente luminosa y caliente. Vive poco tiempo comparada con estrellas como el Sol."
    };
  } else if (t < 0.82) {
    return {
      name: "Supergigante masiva",
      type: "supergiant",
      visualScale: map(t, 0.65, 0.82, 1.5, 3.0),
      explanation: "La estrella se convierte en una supergigante masiva. Su núcleo se vuelve cada vez más extremo."
    };
  } else if (t < 0.93) {
    return {
      name: "Colapso / supernova",
      type: "supernova",
      visualScale: 3.4,
      explanation: "La estrella puede explotar o colapsar directamente, dependiendo de su masa final y pérdida de masa."
    };
  } else {
    return {
      name: "Agujero negro",
      type: "blackHole",
      visualScale: 0.7,
      explanation: "El núcleo colapsa hasta formar un agujero negro, una región donde la gravedad es tan intensa que ni la luz escapa."
    };
  }
}

// FORMACIÓN ESTELAR
// ==============================================

function getFormationStage(t) {
  if (t < 0.25) {
    return {
      name: "Nube molecular",
      type: "molecularCloud",
      visualScale: 1.0,
      explanation: "Las estrellas nacen en enormes nubes frías de gas y polvo. Allí, pequeñas regiones pueden empezar a concentrarse por acción de la gravedad."
    };
  } else if (t < 0.50) {
    return {
      name: "Colapso gravitatorio",
      type: "gravitationalCollapse",
      visualScale: 1.0,
      explanation: "La gravedad hace que parte de la nube se contraiga. El gas cae hacia el centro y la temperatura comienza a aumentar."
    };
  } else if (t < 0.75) {
    return {
      name: "Protoestrella",
      type: "protostar",
      visualScale: 1.0,
      explanation: "Se forma una protoestrella: un objeto caliente y brillante, pero que todavía no ha iniciado de forma estable la fusión de hidrógeno."
    };
  } else {
    return {
      name: "Inicio de fusión",
      type: "hydrogenFusion",
      visualScale: 1.0,
      explanation: "Cuando el núcleo alcanza temperaturas suficientemente altas, comienza la fusión de hidrógeno. Desde este momento, el objeto puede considerarse una estrella de secuencia principal."
    };
  }
}

// COLAPSO DE LA NUBE
// ==============================================

function getCollapseAmount(t) {
  if (t < 0.25) {
    return map(t, 0, 0.25, 0.0, 0.15);
  } else if (t < 0.50) {
    return map(t, 0.25, 0.50, 0.15, 0.75);
  } else if (t < 0.75) {
    return map(t, 0.50, 0.75, 0.75, 0.92);
  } else {
    return 1.0;
  }
}

// EXPLICACIÓN DETALLADA
// Esta función alimenta el botón “¿Qué está pasando?”.
// =====================================================

function getDetailedExplanation(star, stage, showFormation) {
  if (showFormation) {
    if (stage.type === "molecularCloud") {
      return "Una nube molecular es una región fría y densa del medio interestelar formada principalmente por hidrógeno molecular, helio y polvo. En esta simulación se representa como muchas partículas dispersas. Todavía no hay estrella: solo material que podría colapsar si una región se vuelve suficientemente densa.";
    }

    if (stage.type === "gravitationalCollapse") {
      return "Durante el colapso gravitatorio, una parte de la nube empieza a contraerse por su propia gravedad. A medida que el gas cae hacia el centro, aumenta la densidad y la temperatura. En la simulación, esto se ve como partículas moviéndose hacia la región central.";
    }

    if (stage.type === "protostar") {
      return "La protoestrella es una fase previa a la estrella propiamente dicha. Ya existe un objeto central caliente y brillante, pero todavía no se sostiene de forma estable por fusión de hidrógeno. Parte del material puede seguir cayendo desde un disco de acreción.";
    }

    return "Cuando el núcleo alcanza temperaturas de millones de Kelvin, comienza la fusión de hidrógeno en helio. La energía liberada genera presión interna suficiente para equilibrar la gravedad. Desde este momento, el objeto entra en la secuencia principal.";
  }

  if (stage.type === "mainSequence") {
    return `La estrella está en secuencia principal. En esta etapa fusiona hidrógeno en helio en su núcleo. Para una masa de ${star.mass.toFixed(2)} masas solares, el modelo estima una vida de ${formatLifetime(star.lifetime)}. Esta etapa ocupa la mayor parte de la vida de una estrella.`;
  }

  if (stage.type === "redGiant") {
    return "La estrella ha agotado gran parte del hidrógeno central. El núcleo se contrae y las capas externas se expanden. Por eso la estrella aumenta mucho de tamaño y su superficie se enfría, adquiriendo un color rojizo.";
  }

  if (stage.type === "planetaryNebula") {
    return "En estrellas de baja e intermedia masa, las capas externas pueden ser expulsadas al espacio. El núcleo caliente queda expuesto y la materia expulsada forma una nebulosa planetaria. No tiene relación directa con planetas; el nombre es histórico.";
  }

  if (stage.type === "whiteDwarf") {
    return "La enana blanca es el núcleo remanente de una estrella como el Sol. Es muy densa y caliente, pero ya no fusiona hidrógeno de forma estable. Con el tiempo se enfría lentamente.";
  }

  if (stage.type === "supergiant") {
    return "Las estrellas masivas evolucionan hacia fases de supergigante. En su interior pueden ocurrir etapas de fusión de elementos más pesados que el hidrógeno y el helio. Estas fases son mucho más cortas que la secuencia principal.";
  }

  if (stage.type === "supernova") {
    return "Una supernova es una explosión estelar extremadamente energética. En estrellas masivas, puede ocurrir cuando el núcleo ya no puede sostenerse contra la gravedad y colapsa rápidamente, expulsando las capas externas.";
  }

  if (stage.type === "neutronStar") {
    return "Una estrella de neutrones es un remanente extremadamente compacto. Su materia está comprimida a densidades enormes. Puede formarse después de una supernova de una estrella masiva.";
  }

  if (stage.type === "blackHole") {
    return "Un agujero negro se forma cuando el colapso gravitatorio produce una región tan compacta que la velocidad de escape supera la velocidad de la luz. Por eso ni siquiera la luz puede salir de su interior.";
  }

  return stage.explanation;
}

// #####################################################
// ARCHIVO ORIGINAL: visualizaciones.js
// #####################################################

/*************************************************************
 ******** Vida de una Estrella **********************
 *************************************************************
 ** Autor: Kevin Orlando Vargas Sotelo **
 **        Miguel Angel Pico Arenas   **
 ** Institución: Universidad de Antioquia   **
 ** Curso: Simulaciones para la ciencia  2026-1    **
 *************************************************************/


// =====================================================
// visuals.js
// Funciones visuales principales
// =====================================================


// =====================================================
// FONDO ESTRELLADO CON PROFUNDIDAD
// =====================================================

function drawBackgroundStars() {
  noStroke();

  for (let s of starsBackground) {
    let twinkle = sin(frameCount * 0.02 + s.phase) * 25;
    let currentBrightness = constrain(s.brightness + twinkle, 80, 255);

    fill(currentBrightness, currentBrightness, currentBrightness, s.alpha);
    circle(s.x, s.y, s.size * s.depth);
  }
}

// ESTRELLA EN EVOLUCIÓN
// ===============================================

function drawStar(star, stage, zoomValue) {
  push();

  let x = UI.scene.x + UI.scene.w / 2;
  let y = UI.scene.y + 285;

  let baseVisualRadius = map(
    log(star.radius + 1),
    log(0.1 + 1),
    log(20 + 1),
    32,
    135
  );

  baseVisualRadius = constrain(baseVisualRadius, 22, 140);

  let visualRadius = baseVisualRadius * stage.visualScale * zoomValue;
  visualRadius = constrain(visualRadius, 10, 155);

  let c = temperatureToColor(star.temperature);

  if (stage.type === "redGiant" || stage.type === "supergiant") {
    c = color(255, 90, 50);
  }

  if (stage.type === "whiteDwarf") {
    c = color(230, 240, 255);
  }

  if (stage.type === "neutronStar") {
    c = color(180, 220, 255);
  }

  if (stage.type === "supernova") {
    drawSupernova(x, y, visualRadius);
    drawFloatingLabel(x, y - visualRadius - 42, "Explosión de supernova");
    pop();
    return;
  }

  if (stage.type === "planetaryNebula") {
    drawPlanetaryNebula(x, y, visualRadius);
    drawFloatingLabel(x, y - visualRadius - 42, "Capas externas expulsadas");
    pop();
    return;
  }

  if (stage.type === "blackHole") {
    drawBlackHole(x, y, zoomValue);
    drawFloatingLabel(x, y - 95, "Agujero negro");
    pop();
    return;
  }

  let haloSize = map(
    log(star.luminosity + 1),
    log(0.001 + 1),
    log(1000000 + 1),
    75,
    240
  );

  haloSize = constrain(haloSize, 55, 260) * zoomValue;

  noStroke();

  // Halo general.
  for (let i = 5; i > 0; i--) {
    fill(red(c), green(c), blue(c), 15);
    circle(x, y, haloSize * stage.visualScale * i / 2.9);
  }

  // Actividad extra solo en secuencia principal.
  // Se dibuja una parte detrás de la estrella.
  if (stage.type === "mainSequence") {
    drawMainSequenceBackgroundActivity(x, y, visualRadius, c, star, zoomValue);
  }

  // Disco principal de la estrella.
  fill(c);
  circle(x, y, visualRadius * 2);

  // Actividad superficial e interna en secuencia principal.
  if (stage.type === "mainSequence") {
    drawMainSequenceSurfaceActivity(x, y, visualRadius, c, star, zoomValue);
  }

  // Brillo superior.
  fill(255, 220);
  circle(x - visualRadius * 0.25, y - visualRadius * 0.25, visualRadius * 0.42);

  noFill();
  stroke(red(c), green(c), blue(c), 120);
  strokeWeight(2);

  let pulse = sin(frameCount * 0.05) * 7;
  circle(x, y, visualRadius * 2 + pulse);

  drawFloatingLabel(x, y + visualRadius + 28, stage.name);

  pop();
}
// ACTIVIDAD VISUAL EN SECUENCIA PRINCIPAL
// ==========================================

function drawMainSequenceBackgroundActivity(x, y, r, c, star, zoomValue) {
  let intensity = getMainSequenceIntensity(star);
  let hover = isMouseOverStar(x, y, r);

  drawMagneticLoops(x, y, r, c, intensity, hover);
  drawEscapingPhotons(x, y, r, c, intensity, zoomValue, hover);
  drawEnergyWaves(x, y, r, c, intensity, hover);
}


function drawMainSequenceSurfaceActivity(x, y, r, c, star, zoomValue) {
  let intensity = getMainSequenceIntensity(star);
  let hover = isMouseOverStar(x, y, r);

  drawFusionCoreGlow(x, y, r, c, intensity, hover);
  drawConvectionCells(x, y, r, c, intensity);
  drawSmallSolarFlares(x, y, r, c, intensity, hover);

  if (hover) {
    drawMainSequenceHoverInfo(x, y, r, star);
  }
}


function getMainSequenceIntensity(star) {
  let intensity = map(
    log(star.mass + 1),
    log(0.08 + 1),
    log(50 + 1),
    0.55,
    1.65
  );

  return constrain(intensity, 0.55, 1.65);
}


function isMouseOverStar(x, y, r) {
  if (showAssumptions || showWhatIsHappening || show3DScene) {
    return false;
  }

  return dist(mouseX, mouseY, x, y) < r * 1.35;
}

// NÚCLEO DE FUSIÓN
// =========================

function drawFusionCoreGlow(x, y, r, c, intensity, hover) {
  let pulse = sin(frameCount * 0.08) * r * 0.05;
  let hoverBoost = hover ? 1.25 : 1.0;

  noStroke();

  fill(255, 245, 170, 95 * hoverBoost);
  circle(x, y, r * 0.55 * intensity + pulse);

  fill(255, 255, 220, 110 * hoverBoost);
  circle(x, y, r * 0.32 * intensity + pulse * 0.5);

  fill(255, 255, 255, 160 * hoverBoost);
  circle(x, y, r * 0.14 * intensity);

  // Pequeñas partículas del núcleo.
  randomSeed(500);

  for (let i = 0; i < 18; i++) {
    let angle = random(TWO_PI) + frameCount * 0.025;
    let d = random(r * 0.06, r * 0.32);

    let px = x + cos(angle) * d;
    let py = y + sin(angle) * d;

    fill(255, 245, 150, 180);
    circle(px, py, random(2, 4));
  }
}

// CELDAS DE CONVECCIÓN EN LA SUPERFICIE
// ============================================

function drawConvectionCells(x, y, r, c, intensity) {
  noStroke();

  randomSeed(240);

  let cellCount = floor(map(intensity, 0.55, 1.65, 18, 34));

  for (let i = 0; i < cellCount; i++) {
    let angle = random(TWO_PI);
    let d = random(r * 0.35, r * 0.88);

    let movement = sin(frameCount * 0.02 + i) * 0.08;
    let px = x + cos(angle + movement) * d;
    let py = y + sin(angle + movement) * d;

    let size = random(r * 0.08, r * 0.18);

    fill(
      min(red(c) + 35, 255),
      min(green(c) + 25, 255),
      min(blue(c) + 15, 255),
      35
    );

    circle(px, py, size);
  }
}

// PARTÍCULAS DE ENERGÍA
// ============================

function drawEscapingPhotons(x, y, r, c, intensity, zoomValue, hover) {
  noStroke();

  let photonCount = floor(map(intensity, 0.55, 1.65, 20, 45));
  let speed = hover ? 2.1 : 1.25;

  for (let i = 0; i < photonCount; i++) {
    let angle = i * 2.399 + frameCount * 0.006 * speed;

    let travel = (frameCount * speed + i * 19) % 105;
    let d = r * 1.1 + travel * zoomValue;

    let px = x + cos(angle) * d;
    let py = y + sin(angle) * d;

    let alpha = map(travel, 0, 105, 180, 0);

    fill(255, 245, 170, alpha);
    circle(px, py, hover ? 4 : 3);
  }
}


// ARCOS MAGNÉTICOS
// ====================

function drawMagneticLoops(x, y, r, c, intensity, hover) {
  noFill();

  let loopCount = hover ? 8 : 5;

  for (let i = 0; i < loopCount; i++) {
    let angle = TWO_PI * i / loopCount + frameCount * 0.003;
    let loopHeight = r * map(i % 3, 0, 2, 0.9, 1.35) * intensity;

    let x1 = x + cos(angle) * r * 0.7;
    let y1 = y + sin(angle) * r * 0.7;

    let x2 = x + cos(angle + 0.65) * r * 0.7;
    let y2 = y + sin(angle + 0.65) * r * 0.7;

    let cx = x + cos(angle + 0.32) * loopHeight;
    let cy = y + sin(angle + 0.32) * loopHeight;

    stroke(red(c), green(c), blue(c), hover ? 95 : 55);
    strokeWeight(hover ? 2.2 : 1.4);

    bezier(x1, y1, cx, cy, cx, cy, x2, y2);
  }

  noStroke();
}


// ONDAS DE ENERGÍA
// ========================
function drawEnergyWaves(x, y, r, c, intensity, hover) {
  noFill();

  let waveCount = hover ? 3 : 2;

  for (let i = 0; i < waveCount; i++) {
    let phase = ((frameCount + i * 45) % 140) / 140;
    let waveRadius = r * 1.15 + phase * r * 1.2 * intensity;
    let alpha = map(phase, 0, 1, hover ? 100 : 65, 0);

    stroke(red(c), green(c), blue(c), alpha);
    strokeWeight(1.5);
    circle(x, y, waveRadius * 2);
  }

  noStroke();
}

// PEQUEÑAS LLAMARADAS
// ================================

function drawSmallSolarFlares(x, y, r, c, intensity, hover) {
  let flareCount = hover ? 7 : 4;

  stroke(red(c), green(c), blue(c), hover ? 170 : 100);
  strokeWeight(2);

  for (let i = 0; i < flareCount; i++) {
    let angle = TWO_PI * i / flareCount + frameCount * 0.01;
    let flareLength = r * randomByIndex(i, 0.16, 0.35) * intensity;

    let x1 = x + cos(angle) * r * 0.92;
    let y1 = y + sin(angle) * r * 0.92;

    let x2 = x + cos(angle) * (r + flareLength);
    let y2 = y + sin(angle) * (r + flareLength);

    line(x1, y1, x2, y2);
  }

  noStroke();
}


function randomByIndex(index, minValue, maxValue) {
  let value = sin(index * 12.9898 + frameCount * 0.015) * 43758.5453;
  value = value - floor(value);

  return map(value, 0, 1, minValue, maxValue);
}

// INFORMACIÓN INTERACTIVA CON EL MOUSE
// =========================================

function drawMainSequenceHoverInfo(x, y, r, star) {
  let boxW = 250;
  let boxH = 82;

  let boxX = constrain(mouseX + 18, UI.scene.x + 18, UI.scene.x + UI.scene.w - boxW - 18);
  let boxY = constrain(mouseY - 20, UI.scene.y + 65, UI.scene.y + UI.scene.h - boxH - 170);

  noStroke();
  fill(15, 20, 40, 235);
  rect(boxX, boxY, boxW, boxH, 16);

  fill(255);
  textSize(14);
  textStyle(BOLD);
  text("Secuencia principal", boxX + 14, boxY + 24);

  textStyle(NORMAL);
  textSize(12);
  fill(225);
  text("Fusión nuclear estable:", boxX + 14, boxY + 45);

  fill(255, 235, 120);
  text("Hidrógeno  →  Helio  +  energía", boxX + 14, boxY + 64);

  // Línea desde el cuadro hacia el núcleo.
  stroke(255, 235, 120, 120);
  strokeWeight(1.5);
  line(boxX + 18, boxY + boxH, x, y);

  noStroke();
  textStyle(NORMAL);
}

// FORMACIÓN ESTELAR
// =============================

function drawFormationScene(star, stage, zoomValue) {
  push();

  let x = UI.scene.x + UI.scene.w / 2;
  let y = UI.scene.y + 285;

  let massFactor = map(
    log(star.mass + 1),
    log(0.08 + 1),
    log(50 + 1),
    0.72,
    1.35
  ) * zoomValue;

  let collapseAmount = getCollapseAmount(formationTime);

  randomSeed(20);
  noStroke();

  for (let i = 0; i < 260; i++) {
    let angle = random(TWO_PI);
    let initialDistance = random(70, 235) * massFactor;
    let finalDistance = random(12, 65) * massFactor;

    let distance = lerp(initialDistance, finalDistance, collapseAmount);
    let movement = sin(frameCount * 0.015 + i) * 3.5;

    let px = x + cos(angle) * (distance + movement);
    let py = y + sin(angle) * (distance + movement);

    let alpha = map(collapseAmount, 0, 1, 50, 155);

    fill(170, 190, 255, alpha);
    circle(px, py, random(1.1, 3));
  }

  if (stage.type === "molecularCloud") {
    drawFloatingLabel(x, y + 190, "Gas y polvo interestelar");
  }

  if (stage.type === "gravitationalCollapse") {
    drawCollapseArrows(x, y, massFactor);
  }

  if (stage.type === "protostar") {
    drawProtostar(x, y, star, massFactor);
  }

  if (stage.type === "hydrogenFusion") {
    drawHydrogenFusionStart(x, y, star, massFactor);
  }

  drawFloatingLabel(x, y - 205 * zoomValue, stage.name);

  pop();
}



// ELEMENTOS DE FORMACIÓN
// ================================================

function drawCollapseArrows(x, y, massFactor) {
  stroke(180, 220, 255, 150);
  strokeWeight(2);

  for (let i = 0; i < 8; i++) {
    let angle = TWO_PI * i / 8;

    let x1 = x + cos(angle) * 190 * massFactor;
    let y1 = y + sin(angle) * 190 * massFactor;

    let x2 = x + cos(angle) * 95 * massFactor;
    let y2 = y + sin(angle) * 95 * massFactor;

    line(x1, y1, x2, y2);

    noStroke();
    fill(180, 220, 255, 150);
    circle(x2, y2, 6);

    stroke(180, 220, 255, 150);
  }

  noStroke();
}


function drawProtostar(x, y, star, massFactor) {
  let glow = sin(frameCount * 0.05) * 7;

  noStroke();

  fill(255, 120, 50, 45);
  circle(x, y, 145 * massFactor + glow);

  fill(255, 180, 80, 80);
  circle(x, y, 95 * massFactor + glow);

  fill(255, 210, 120);
  circle(x, y, 50 * massFactor);

  fill(255, 245, 200);
  circle(x - 9 * massFactor, y - 9 * massFactor, 16 * massFactor);

  fill(255, 160, 80, 75);
  ellipse(x, y + 8, 180 * massFactor, 36 * massFactor);

  drawFloatingLabel(x, y + 92 * massFactor, "Protoestrella + disco de acreción");
}


function drawHydrogenFusionStart(x, y, star, massFactor) {
  let c = temperatureToColor(star.temperature);

  noStroke();

  for (let i = 5; i > 0; i--) {
    fill(red(c), green(c), blue(c), 17);
    circle(x, y, 68 * massFactor * i);
  }

  fill(c);
  circle(x, y, 82 * massFactor);

  fill(255, 240);
  circle(x - 12 * massFactor, y - 12 * massFactor, 24 * massFactor);

  noFill();
  stroke(255, 240, 160, 180);
  strokeWeight(3);

  let pulse = sin(frameCount * 0.06) * 9;
  circle(x, y, 104 * massFactor + pulse);

  noStroke();

  drawFloatingLabel(x, y + 108 * massFactor, "Comienza la fusión de hidrógeno");
}
// EFECTOS 
// ===================================

function drawSupernova(x, y, r) {
  noStroke();

  fill(255, 245, 200);
  circle(x, y, r * 0.85);

  fill(255, 120, 50, 175);
  circle(x, y, r * 1.35);

  fill(255, 220, 120, 75);
  circle(x, y, r * 2.05);

  randomSeed(90);

  for (let i = 0; i < 75; i++) {
    let a = random(TWO_PI);
    let d = random(r * 0.8, r * 2.3) + (frameCount % 90) * 0.55;
    let px = x + cos(a) * d;
    let py = y + sin(a) * d;

    fill(255, random(120, 230), random(60, 140), 155);
    circle(px, py, random(2, 4.5));
  }

  noFill();
  strokeWeight(3);

  let wave = (frameCount % 120) / 120;

  stroke(255, 200, 120, 170 * (1 - wave));
  circle(x, y, r * 2.0 + wave * 150);

  stroke(120, 170, 255, 110 * (1 - wave));
  circle(x, y, r * 2.5 + wave * 200);
}


function drawPlanetaryNebula(x, y, r) {
  noStroke();

  fill(80, 200, 180, 42);
  ellipse(x, y, r * 2.75, r * 2.1);

  fill(120, 170, 255, 32);
  ellipse(x, y, r * 3.45, r * 2.7);

  randomSeed(35);

  for (let i = 0; i < 100; i++) {
    let a = random(TWO_PI);
    let d = random(r * 0.9, r * 1.9);
    let px = x + cos(a) * d;
    let py = y + sin(a) * d * 0.75;

    fill(120, 220, 220, random(65, 145));
    circle(px, py, random(1.4, 3.5));
  }

  fill(240, 250, 255);
  circle(x, y, r * 0.42);

  fill(255);
  circle(x - r * 0.08, y - r * 0.08, r * 0.16);
}


function drawBlackHole(x, y, zoomValue) {
  noStroke();

  let diskTilt = sin(frameCount * 0.01) * 6;

  fill(255, 120, 40, 90);
  ellipse(x, y + diskTilt, 230 * zoomValue, 48 * zoomValue);

  fill(255, 220, 120, 155);
  ellipse(x, y + diskTilt, 165 * zoomValue, 30 * zoomValue);

  fill(0);
  circle(x, y, 90 * zoomValue);

  noFill();
  stroke(180, 220, 255, 170);
  strokeWeight(3);
  circle(x, y, 102 * zoomValue);
}

// ETIQUETAS FLOTANTES
// =================================

function drawFloatingLabel(x, y, label) {
  textAlign(CENTER, CENTER);
  textSize(14);
  textStyle(BOLD);

  let paddingX = 12;
  let boxW = textWidth(label) + paddingX * 2;
  let boxH = 28;

  noStroke();
  fill(15, 20, 40, 215);
  rect(x - boxW / 2, y - boxH / 2, boxW, boxH, 12);

  fill(255);
  text(label, x, y);

  textAlign(LEFT, BASELINE);
  textStyle(NORMAL);
}

// COLOR SEGÚN TEMPERATURA
// ===================================

function temperatureToColor(temp) {
  if (temp < 3500) {
    return color(255, 90, 60);
  } else if (temp < 5000) {
    return color(255, 150, 70);
  } else if (temp < 7500) {
    return color(255, 230, 120);
  } else if (temp < 12000) {
    return color(230, 240, 255);
  } else {
    return color(120, 170, 255);
  }
}


function getColorName(temp) {
  if (temp < 3500) return "roja";
  if (temp < 5000) return "naranja";
  if (temp < 7500) return "amarilla";
  if (temp < 12000) return "blanca";
  return "azul";
}

// #####################################################
// ARCHIVO ORIGINAL: interfaces.js
// #####################################################

/*************************************************************
 ******** Vida de una Estrella **********************
 *************************************************************
 ** Autor: Kevin Orlando Vargas Sotelo **
 **        Miguel Angel Pico Arenas   **
 ** Institución: Universidad de Antioquia   **
 ** Curso: Simulaciones para la ciencia  2026-1    **
 *************************************************************/

// Interfaz, paneles y elementos didácticos
// ===================================================

// ESTRUCTURA VISUAL GENERAL
// ===========================================

function drawLayoutPanels() {
  noStroke();

  // Encabezado.
  fill(10, 15, 32, 210);
  rect(UI.header.x, UI.header.y, UI.header.w, UI.header.h, 22);

  // Panel de controles.
  fill(12, 18, 38, 235);
  rect(UI.left.x, UI.left.y, UI.left.w, UI.left.h, 24);

  // Panel de escena.
  fill(7, 11, 27, 225);
  rect(UI.scene.x, UI.scene.y, UI.scene.w, UI.scene.h, 24);

  // Panel de resultados.
  fill(12, 18, 38, 235);
  rect(UI.right.x, UI.right.y, UI.right.w, UI.right.h, 24);

  // Panel inferior.
  fill(12, 18, 38, 235);
  rect(UI.bottom.x, UI.bottom.y, UI.bottom.w, UI.bottom.h, 24);

  // Bordes suaves.
  noFill();
  stroke(120, 170, 255, 45);
  strokeWeight(1);

  rect(UI.header.x, UI.header.y, UI.header.w, UI.header.h, 22);
  rect(UI.left.x, UI.left.y, UI.left.w, UI.left.h, 24);
  rect(UI.scene.x, UI.scene.y, UI.scene.w, UI.scene.h, 24);
  rect(UI.right.x, UI.right.y, UI.right.w, UI.right.h, 24);
  rect(UI.bottom.x, UI.bottom.y, UI.bottom.w, UI.bottom.h, 24);

  // Separadores internos.
  stroke(120, 170, 255, 30);
  line(UI.left.x + 22, UI.left.y + 50, UI.left.x + UI.left.w - 22, UI.left.y + 50);
  line(UI.scene.x + 22, UI.scene.y + 50, UI.scene.x + UI.scene.w - 22, UI.scene.y + 50);
  line(UI.right.x + 22, UI.right.y + 50, UI.right.x + UI.right.w - 22, UI.right.y + 50);

  noStroke();
}
// TÍTULO
function drawTitle() {
  fill(255);
  textSize(27);
  textStyle(BOLD);
  text("Vida de una estrella", UI.header.x + 24, UI.header.y + 38);

  textStyle(NORMAL);
  textSize(14);
  fill(205);
  text(
    "Simulador didáctico de formación y evolución estelar basado en masa, metalicidad y etapa evolutiva.",
    UI.header.x + 330,
    UI.header.y + 38
  );

  textStyle(BOLD);
  textSize(19);
  fill(255);
  text("Controles", UI.left.x + 24, UI.left.y + 33);
  text("Escena principal", UI.scene.x + 24, UI.scene.y + 33);
  text("Resultados", UI.right.x + 24, UI.right.y + 33);

  textStyle(NORMAL);
}
// CONTROLES

function drawMassControl(mass) {
  let x = UI.left.x + 24;
  let y = UI.left.y + 75;

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Masa inicial", x, y);

  fill(120, 170, 255);
  textStyle(NORMAL);
  text(`${mass.toFixed(2)} M☉`, x + 185, y);

  fill(180);
  textSize(13);
  text(
    "Define el tipo de estrella: baja masa, solar, intermedia o masiva.",
    x,
    y + 47,
    UI.left.w - 48,
    42
  );
}


function drawEvolutionControls() {
  let x = UI.left.x + 24;

  fill(255);
  textSize(16);
  textStyle(BOLD);

  if (showFormation) {
    text("Velocidad de formación", x, UI.left.y + 190);
  } else {
    text("Velocidad de evolución", x, UI.left.y + 190);
  }

  fill(120, 170, 255);
  textStyle(NORMAL);
  text(`${speedSlider.value().toFixed(2)}x`, x + 205, UI.left.y + 190);

  let duration = getCurrentAnimationDurationSeconds();
  let progress = showFormation ? formationTime : evolutionTime;

  fill(180);
  textSize(13);
  text(`Duración aprox.: ${duration.toFixed(1)} s`, x, UI.left.y + 238);
  text(`Progreso: ${(progress * 100).toFixed(0)} %`, x + 155, UI.left.y + 238);

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Zoom visual", x, UI.left.y + 305);

  fill(120, 170, 255);
  textStyle(NORMAL);
  text(`${zoomSlider.value().toFixed(1)}x`, x + 205, UI.left.y + 305);

  fill(180);
  textSize(13);
  text(
    "El zoom solo cambia la representación visual, no los cálculos físicos.",
    x,
    UI.left.y + 352,
    UI.left.w - 48,
    42
  );
}


function drawMetallicityText(star) {
  let x = UI.left.x + 24;
  let y = UI.left.y + 420;

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Metalicidad", x, y);

  fill(180);
  textSize(13);
  textStyle(NORMAL);
  text(
    star.metallicity.description,
    x,
    y + 62,
    UI.left.w - 48,
    46
  );

  fill(180);
  textSize(12);
  text("Acciones", x, UI.left.y + 515);
}

// LINEA TEMPORAL

function drawTimeline(t, stage, titleText) {
  let x = UI.scene.x + 40;
  let y = UI.scene.y + UI.scene.h - 72;
  let w = UI.scene.w - 80;
  let h = 16;

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text(titleText, x, y - 22);

  noStroke();
  fill(50, 60, 90);
  rect(x, y, w, h, 8);

  fill(120, 170, 255);
  rect(x, y, w * t, h, 8);

  fill(255);
  circle(x + w * t, y + h / 2, 20);

  fill(200);
  textSize(12);
  textStyle(NORMAL);

  if (showFormation) {
    text("nube", x, y + 34);
    text("estrella", x + w - 50, y + 34);
  } else {
    text("inicio", x, y + 34);
    text("final", x + w - 30, y + 34);
  }

  fill(255);
  textSize(14);
  text(`Etapa actual: ${stage.name}`, x, y + 56);
}

// PANEL DE INFORMACIÓN

function drawInfoPanel(star, stage) {
  let x = UI.right.x + 18;
  let y = UI.right.y + 64;
  let w = UI.right.w - 36;
  let h = 285;

  noStroke();
  fill(15, 20, 40, 235);
  rect(x, y, w, h, 18);

  fill(255);
  textSize(19);
  textStyle(BOLD);
  text("Datos de la estrella", x + 18, y + 32);

  textStyle(NORMAL);
  textSize(14);

  let lineY = y + 66;
  let gap = 24;

  drawDataLine("Etapa:", stage.name, x + 18, lineY);
  drawDataLine("Tipo:", star.category, x + 18, lineY + gap);
  drawDataLine("Masa:", `${star.mass.toFixed(2)} M☉`, x + 18, lineY + gap * 2);
  drawDataLine("Metalicidad:", star.metallicity.label, x + 18, lineY + gap * 3);

  if (showFormation) {
    drawDataLine("Proceso:", "nacimiento estelar", x + 18, lineY + gap * 4);
    drawDataLine("Progreso:", `${(formationTime * 100).toFixed(0)} %`, x + 18, lineY + gap * 5);
  } else {
    drawDataLine("Color:", getColorName(star.temperature), x + 18, lineY + gap * 4);
    drawDataLine("Destino:", star.fate, x + 18, lineY + gap * 5);
  }

  if (scientificMode) {
    drawDataLine("Temperatura:", `${formatNumber(star.temperature)} K`, x + 18, lineY + gap * 6);
    drawDataLine("Luminosidad:", `${formatNumber(star.luminosity)} L☉`, x + 18, lineY + gap * 7);
    drawDataLine("Radio:", `${formatNumber(star.radius)} R☉`, x + 18, lineY + gap * 8);
  } else {
    fill(210);
    textSize(13);
    text(
      "Activa el modo científico para ver temperatura, luminosidad y radio estimados.",
      x + 18,
      lineY + gap * 7,
      w - 36,
      42
    );
  }
}


function drawDataLine(label, value, x, y) {
  fill(180);
  textStyle(BOLD);
  text(label, x, y);

  fill(255);
  textStyle(NORMAL);
  text(value, x + 125, y);
}

// COMPARACIÓN CON EL SOL

function drawSunComparison(star) {
  let x = UI.right.x + 18;
  let y = UI.right.y + 365;
  let w = UI.right.w - 36;
  let h = 82;

  noStroke();
  fill(15, 20, 40, 235);
  rect(x, y, w, h, 18);

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Comparación con el Sol", x + 18, y + 27);

  textStyle(NORMAL);
  textSize(13);
  fill(220);

  text(`Masa: ${star.mass.toFixed(2)} veces la masa solar`, x + 18, y + 50);
  text(`Brillo: ${formatNumber(star.luminosity)} veces la luminosidad solar`, x + 18, y + 68);
}


// DIAGRAMA HERTZSPRUNG-RUSSELL


function drawHRDiagram(star, stage) {
  let x = UI.right.x + 18;
  let y = UI.right.y + 462;
  let w = UI.right.w - 36;
  let h = 278;

  noStroke();
  fill(15, 20, 40, 235);
  rect(x, y, w, h, 18);

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Diagrama H-R simplificado", x + 18, y + 28);

  let plotX = x + 52;
  let plotY = y + 52;
  let plotW = w - 82;
  let plotH = h - 95;

  noStroke();
  fill(8, 12, 28);
  rect(plotX, plotY, plotW, plotH, 8);

  stroke(160);
  strokeWeight(1);
  line(plotX, plotY + plotH, plotX + plotW, plotY + plotH);
  line(plotX, plotY, plotX, plotY + plotH);

  noStroke();
  fill(180);
  textSize(10);
  textStyle(NORMAL);
  text("caliente", plotX, plotY + plotH + 17);
  text("fría", plotX + plotW - 24, plotY + plotH + 17);
  text("alta L", plotX - 39, plotY + 10);
  text("baja L", plotX - 42, plotY + plotH);

  // Secuencia principal.
  stroke(120, 170, 255, 160);
  strokeWeight(3);
  line(plotX + 35, plotY + 22, plotX + plotW - 30, plotY + plotH - 25);

  noStroke();
  fill(120, 170, 255);
  textSize(10);
  text("Secuencia principal", plotX + 95, plotY + 90);

  // Gigantes rojas.
  fill(255, 100, 70, 60);
  ellipse(plotX + plotW - 60, plotY + 45, 95, 55);

  fill(255, 150, 120);
  text("Gigantes", plotX + plotW - 95, plotY + 30);

  // Enanas blancas.
  fill(220, 240, 255, 65);
  ellipse(plotX + 75, plotY + plotH - 35, 95, 45);

  fill(220, 240, 255);
  text("Enanas blancas", plotX + 35, plotY + plotH - 15);

  let hr = getHRDiagramProperties(star, stage, showFormation);

  if (hr.active) {
    let px = map(hr.logT, 4.5, 3.45, plotX, plotX + plotW);
    let py = map(hr.logL, -4, 6, plotY + plotH, plotY);

    px = constrain(px, plotX, plotX + plotW);
    py = constrain(py, plotY, plotY + plotH);

    fill(255, 245, 120);
    stroke(255);
    strokeWeight(1.5);
    circle(px, py, 12);

    noStroke();
    fill(255);
    textSize(10);
    text("estrella", px + 10, py - 8);
  } else {
    fill(210);
    textSize(12);
    text(hr.message, plotX + 20, plotY + plotH / 2, plotW - 40, 50);
  }
}

// ESCALA DE COLOR-TEMPERATURA
function drawTemperatureScale() {
  let x = UI.scene.x + 40;
  let y = UI.scene.y + UI.scene.h - 158;
  let w = UI.scene.w - 80;
  let h = 16;

  fill(255);
  textSize(15);
  textStyle(BOLD);
  text("Color y temperatura", x, y - 12);

  noStroke();

  for (let i = 0; i < w; i++) {
    let temp = map(i, 0, w, 3000, 30000);
    let c = temperatureToColor(temp);
    fill(c);
    rect(x + i, y, 1, h);
  }

  fill(200);
  textSize(12);
  textStyle(NORMAL);
  text("fría", x, y + 35);
  text("caliente", x + w - 50, y + 35);
}

// PANEL DE EXPLICACIÓN 

function drawEducationalExplanation(star, stage) {
  let x = UI.bottom.x;
  let y = UI.bottom.y;
  let w = UI.bottom.w;
  let h = UI.bottom.h;

  fill(255);
  textSize(15);
  textStyle(BOLD);
  text("Explicación:", x + 24, y + 31);

  textStyle(NORMAL);
  fill(230);
  textSize(14);
  text(stage.explanation, x + 125, y + 19, w - 150, h - 26);
}


// QUÉ ESTÁ PASANDO PANEL
// ================================================

function drawWhatIsHappeningOverlay(star, stage) {
  if (!showWhatIsHappening) return;

  let x = 230;
  let y = 155;
  let w = 900;
  let h = 335;

  noStroke();
  fill(0, 0, 0, 170);
  rect(0, 0, width, height);

  fill(18, 24, 45, 248);
  rect(x, y, w, h, 22);

  fill(255);
  textSize(24);
  textStyle(BOLD);
  text("¿Qué está pasando?", x + 30, y + 45);

  fill(180);
  textSize(15);
  textStyle(NORMAL);
  text(`Etapa: ${stage.name}`, x + 30, y + 75);

  fill(235);
  textSize(17);
  let detailedText = getDetailedExplanation(star, stage, showFormation);
  text(detailedText, x + 30, y + 115, w - 60, h - 145);

  fill(180);
  textSize(13);
  text("Presiona de nuevo el botón “¿Qué pasa?” o Escape para cerrar este panel.", x + 30, y + h - 25);
}

// SUPUESTOS DEL MODELO
function drawAssumptionsOverlay() {
  if (!showAssumptions) return;

  let x = 230;
  let y = 120;
  let w = 900;
  let h = 455;

  noStroke();
  fill(0, 0, 0, 170);
  rect(0, 0, width, height);

  fill(18, 24, 45, 248);
  rect(x, y, w, h, 22);

  fill(255);
  textSize(24);
  textStyle(BOLD);
  text("Supuestos y límites del modelo", x + 30, y + 45);

  fill(235);
  textSize(16);
  textStyle(NORMAL);

  let content =
    "Este simulador usa relaciones aproximadas para mostrar tendencias generales de la evolución estelar.\n\n" +
    "Supuestos principales:\n" +
    "• La estrella se trata como aislada.\n" +
    "• No se modelan sistemas binarios.\n" +
    "• La metalicidad se usa de forma simplificada.\n" +
    "• No se incluye rotación ni campos magnéticos.\n" +
    "• No se resuelven ecuaciones internas de estructura estelar.\n" +
    "• Luminosidad, radio y tiempo de vida son aproximaciones de secuencia principal.\n" +
    "• Los destinos finales se clasifican con límites de masa pedagógicos.\n\n" +
    "Por eso, la simulación no reemplaza modelos profesionales de evolución estelar, sino que traduce sus ideas principales a una experiencia visual y educativa.";

  text(content, x + 30, y + 85, w - 60, h - 120);

  fill(180);
  textSize(13);
  text("Presiona de nuevo el botón “Supuestos” o Escape para cerrar este panel.", x + 30, y + h - 25);
}

// INTERFAZ DEL TALLER

function drawWorkshopOverlay(star, stage) {
  if (!workshopMode) return;

  if (show3DScene) return;

  if (workshopPhase === 0) {
    drawWorkshopHypothesisPanel(star);
  }

  if (workshopPhase === 1) {
    drawWorkshopSimulationBadge(star, stage);
  }

  if (workshopPhase === 2) {
    drawWorkshopReportPanel();
  }
}


function drawWorkshopSimulationControls(star, stage) {
  let x = UI.left.x + 24;

  fill(255);
  textSize(18);
  textStyle(BOLD);
  text("Taller activo", x, UI.left.y + 78);

  textStyle(NORMAL);
  textSize(13);
  fill(210);
  text(
    "La estrella de la misión está bloqueada. Tu tarea es observar la formación, evolución y etapa final.",
    x,
    UI.left.y + 102,
    UI.left.w - 48,
    60
  );

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Velocidad", x, UI.left.y + 190);

  fill(120, 170, 255);
  textStyle(NORMAL);
  text(`${speedSlider.value().toFixed(2)}x`, x + 205, UI.left.y + 190);

  let duration = getCurrentAnimationDurationSeconds();

  fill(180);
  textSize(13);
  text(`Duración aprox.: ${duration.toFixed(1)} s`, x, UI.left.y + 238);

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Zoom visual", x, UI.left.y + 305);

  fill(120, 170, 255);
  textStyle(NORMAL);
  text(`${zoomSlider.value().toFixed(1)}x`, x + 205, UI.left.y + 305);

  fill(180);
  textSize(13);
  text(
    "Usa el zoom para observar mejor la estrella y sus cambios visuales.",
    x,
    UI.left.y + 352,
    UI.left.w - 48,
    42
  );

  fill(255);
  textSize(16);
  textStyle(BOLD);
  text("Objetivo", x, UI.left.y + 430);

  fill(210);
  textStyle(NORMAL);
  textSize(13);
  text(
    "Compara tus hipótesis con lo que ocurre en la simulación. Al final recibirás un informe del observatorio.",
    x,
    UI.left.y + 455,
    UI.left.w - 48,
    70
  );

  fill(180);
  textSize(12);
  text("Controles de simulación", x, UI.left.y + 515);
}


function drawWorkshopHypothesisPanel(star) {
  let x = 170;
  let y = 95;
  let w = 1060;
  let h = 625;

  noStroke();
  fill(0, 0, 0, 185);
  rect(0, 0, width, height);

  fill(18, 24, 45, 252);
  rect(x, y, w, h, 24);

  // Título general.
  fill(255);
  textSize(26);
  textStyle(BOLD);
  text("Actividad: Conviértete en un astrofísico", x + 30, y + 45);

  fill(205);
  textSize(14);
  textStyle(NORMAL);
  text(
    "Misión del observatorio: se ha descubierto una nueva estrella. Analiza las evidencias y predice cómo evolucionará.",
    x + 30,
    y + 72,
    w - 60,
    40
  );

  // ESTRELLA DESCONOCIDA
  // ============================================

  let cardX = x + 30;
  let cardY = y + 125;
  let cardW = 405;
  let cardH = 245;

  fill(10, 15, 32, 245);
  rect(cardX, cardY, cardW, cardH, 18);

  fill(255);
  textSize(20);
  textStyle(BOLD);
  text("Estrella desconocida", cardX + 25, cardY + 38);

  textStyle(NORMAL);
  textSize(14);

  let colorName = getColorName(star.temperature);

  drawWorkshopDataPill("Masa:", "oculta", cardX + 25, cardY + 78);
  drawWorkshopDataPill("Color observado:", colorName, cardX + 25, cardY + 113);
  drawWorkshopDataPill("Temperatura:", `${formatNumber(star.temperature)} K`, cardX + 25, cardY + 148);
  drawWorkshopDataPill("Luminosidad:", `${formatNumber(star.luminosity)} L☉`, cardX + 25, cardY + 183);

  fill(180);
  textSize(13);
  text(
    "Usa estas pistas como si fueran datos obtenidos por un telescopio.",
    cardX + 25,
    cardY + 212,
    cardW - 50,
    35
  );

  // Consejo.
  fill(15, 30, 58, 230);
  rect(cardX, y + 395, cardW, 145, 18);

  fill(120, 170, 255);
  textSize(15);
  textStyle(BOLD);
  text("Consejo del observatorio", cardX + 25, y + 425);

  fill(225);
  textSize(13);
  textStyle(NORMAL);
  text(
    "Las estrellas más masivas suelen ser más calientes, más luminosas y viven menos tiempo. Observa el color, la temperatura y la luminosidad antes de responder.",
    cardX + 25,
    y + 450,
    cardW - 50,
    80
  );

  // COLUMNA DERECHA: HIPÓTESIS

  let hypX = x + 490;
  let hypY = y + 125;
  let hypW = 540;
  let hypH = 420;

  fill(10, 15, 32, 245);
  rect(hypX, hypY, hypW, hypH, 18);

  fill(255);
  textSize(20);
  textStyle(BOLD);
  text("Formula tus hipótesis", hypX + 25, hypY + 38);

  fill(190);
  textSize(13);
  textStyle(NORMAL);
  text(
    "Antes de ejecutar la simulación, responde con base en las evidencias observadas.",
    hypX + 25,
    hypY + 62,
    hypW - 50,
    35
  );

  drawHypothesisQuestion(
    "1",
    "¿Será una estrella fría o caliente?",
    hypX + 25,
    hypY + 110////////////////////////////////////7
  );

  drawHypothesisQuestion(
    "2",
    "¿Vivirá mucho o poco tiempo?",
    hypX + 25,
    hypY + 195
  );

  drawHypothesisQuestion(
    "3",
    "¿Será más grande que el Sol?",
    hypX + 25,
    hypY + 285
  );

  drawHypothesisQuestion(
    "4",
    "¿Cómo terminará su vida?",
    hypX + 25,
    hypY + 375
  );

  fill(205);
  textSize(13);
  textStyle(NORMAL);
  text(
    "Cuando termines tus hipótesis, ejecuta la simulación. Primero observarás la formación de la estrella y después su evolución completa.",
    x + 30,
    y + 570,
    650,
    40
  );
}

function drawHypothesisQuestion(number, question, x, y) {
  fill(120, 170, 255);
  textSize(16);
  textStyle(BOLD);
  text(number + ".", x, y);

  fill(255);
  textSize(14);
  textStyle(BOLD);
  text(question, x + 28, y);

  fill(170);
  textSize(12);
  textStyle(NORMAL);
  text("Selecciona tu respuesta.", x + 28, y + 22);
}


function drawWorkshopSimulationBadge(star, stage) {
  let x = UI.scene.x + 25;
  let y = UI.scene.y + 62;
  let w = UI.scene.w - 50;
  let h = 82;

  noStroke();
  fill(15, 20, 40, 225);
  rect(x, y, w, h, 16);

  fill(255);
  textSize(15);
  textStyle(BOLD);
  text("Misión del observatorio en curso", x + 16, y + 25);

  textStyle(NORMAL);
  textSize(12);
  fill(220);

  let ageText;

  if (showFormation) {
    ageText = "Nacimiento estelar";
  } else {
    ageText = formatLifetime(star.lifetime * evolutionTime);
  }

  let hydrogenPercent;

  if (showFormation) {
    hydrogenPercent = 100;
  } else {
    hydrogenPercent = constrain((1 - evolutionTime) * 100, 0, 100);
  }

  text(`Edad simulada: ${ageText}`, x + 16, y + 47);
  text(`Hidrógeno aproximado restante: ${hydrogenPercent.toFixed(0)} %`, x + 16, y + 66);

  fill(120, 170, 255);
  text(`Etapa: ${stage.name}`, x + 250, y + 47);
  text(`Masa: ${star.mass.toFixed(2)} M☉`, x + 250, y + 66);
}


function drawWorkshopReportPanel() {
  if (!workshopReport) return;

  let x = 220;
  let y = 115;
  let w = 960;
  let h = 590;

  noStroke();
  fill(0, 0, 0, 175);
  rect(0, 0, width, height);

  fill(18, 24, 45, 250);
  rect(x, y, w, h, 24);

  fill(255);
  textSize(26);
  textStyle(BOLD);
  text("Informe del Observatorio", x + 30, y + 45);

  fill(190);
  textSize(14);
  textStyle(NORMAL);
  text(
    "Resultados finales de la misión astrofísica.",
    x + 30,
    y + 72
  );

  let star = workshopReport.star;

  fill(10, 15, 32, 240);
  rect(x + 30, y + 105, 410, 285, 18);

  fill(255);
  textSize(19);
  textStyle(BOLD);
  text("Datos de la estrella", x + 55, y + 140);

  textStyle(NORMAL);
  textSize(14);

  drawWorkshopDataPill("Masa inicial:", `${star.mass.toFixed(2)} M☉`, x + 55, y + 180);
  drawWorkshopDataPill("Temperatura máxima:", `${formatNumber(workshopReport.maxTemperature)} K`, x + 55, y + 215);
  drawWorkshopDataPill("Tiempo de vida:", formatLifetime(star.lifetime), x + 55, y + 250);
  drawWorkshopDataPill("Etapa final:", star.fate, x + 55, y + 285);
  drawWorkshopDataPill("Luminosidad máxima:", `${formatNumber(workshopReport.maxLuminosity)} L☉`, x + 55, y + 320);

  fill(180);
  textSize(12);
  text(
    "Nota: estos valores son aproximaciones didácticas del modelo simplificado.",
    x + 55,
    y + 355,
    330,
    35
  );

  // Comparación de hipótesis.
  fill(10, 15, 32, 240);
  rect(x + 470, y + 105, 460, 285, 18);

  fill(255);
  textSize(19);
  textStyle(BOLD);
  text("Tus predicciones", x + 495, y + 140);

  let startY = y + 180;

  for (let i = 0; i < workshopReport.results.length; i++) {
    drawWorkshopResultLine(
      workshopReport.results[i],
      x + 495,
      startY + i * 47
    );
  }

  // Calificación.
  fill(15, 30, 58, 245);
  rect(x + 30, y + 420, 900, 70, 18);

  fill(255);
  textSize(20);
  textStyle(BOLD);
  text(`Puntaje: ${workshopReport.score} / 4`, x + 55, y + 455);

  fill(120, 255, 170);
  textSize(20);
  text(workshopReport.level, x + 220, y + 455);

  fill(210);
  textStyle(NORMAL);
  textSize(13);
  text(
    "La calificación depende de cuántas hipótesis coincidieron con el resultado de la simulación.",
    x + 55,
    y + 475
  );
}


function drawWorkshopDataPill(label, value, x, y) {
  fill(180);
  textStyle(BOLD);
  text(label, x, y);

  fill(255);
  textStyle(NORMAL);
  text(value, x + 150, y);
}


function drawWorkshopResultLine(result, x, y) {
  let icon = result.correct ? "✓" : "✕";
  let iconColor = result.correct ? color(120, 255, 170) : color(255, 110, 110);

  fill(iconColor);
  textSize(17);
  textStyle(BOLD);
  text(icon, x, y);

  fill(255);
  textSize(14);
  text(result.label, x + 28, y);

  fill(190);
  textSize(12);
  textStyle(NORMAL);

  let answerText = getWorkshopChoiceLabel(result.answer);
  let expectedText = getWorkshopChoiceLabel(result.expected);

  text(`Tu respuesta: ${answerText}`, x + 28, y + 18);
  text(`Resultado: ${expectedText}`, x + 28, y + 34);
}

// #####################################################
// ARCHIVO ORIGINAL: 3dscenes.js
// #####################################################

/*************************************************************
 ******** Vida de una Estrella **********************
 *************************************************************
 ** Autor: Kevin Orlando Vargas Sotelo **
 **        Miguel Angel Pico Arenas   **
 ** Institución: Universidad de Antioquia   **
 ** Curso: Simulaciones para la ciencia  2026-1    **
 *************************************************************/



// =====================================================
// 3dscenes.js
// Escenas 3D especiales para el simulador 2D
//
// Este archivo no reemplaza el simulador principal.
// Solo se dibujan escenas 3D dentro de una ventana aparte:
//
// - formación estelar
// - supernova
// - nebulosa planetaria
// - agujero negro
// =====================================================


// 3d
// =====================================================

function setup3DScenes() {
  // Creamos un lienzo interno WEBGL.
  // No se muestra directamente; luego lo dibujamos como imagen
  // dentro del canvas 2D principal.
  scene3D = createGraphics(860, 520, WEBGL);

  // Creamos estrellas de fondo para la escena 3D.
  stars3D = [];

  for (let i = 0; i < 360; i++) {
    stars3D.push({
      x: random(-900, 900),
      y: random(-520, 520),
      z: random(-1100, -250),
      size: random(1, 3.5),
      brightness: random(120, 255)
    });
  }
}


// tipos de escena 3d disponible
// =====================================================

function getAvailable3DSceneType(stage) {
  if (showFormation) {
    return "formation";
  }

  if (stage.type === "supernova") {
    return "supernova";
  }

  if (stage.type === "planetaryNebula") {
    return "planetaryNebula";
  }

  if (stage.type === "blackHole") {
    return "blackHole";
  }

  return null;
}


function update3DButtonVisibility(stage) {
  let sceneType = getAvailable3DSceneType(stage);

  if (!view3DButton) return;

  if (sceneType === null || showAssumptions || showWhatIsHappening || show3DScene) {
    view3DButton.hide();
    return;
  }

  view3DButton.show();

  if (sceneType === "formation") {
    view3DButton.html("Ver formación en 3D");
  } else if (sceneType === "supernova") {
    view3DButton.html("Ver supernova en 3D");
  } else if (sceneType === "planetaryNebula") {
    view3DButton.html("Ver nebulosa en 3D");
  } else if (sceneType === "blackHole") {
    view3DButton.html("Ver agujero negro en 3D");
  }
}


// ABRIR / CERRAR
// =====================================================

function toggle3DScene() {
  if (!currentStage) return;

  let sceneType = getAvailable3DSceneType(currentStage);

  if (sceneType === null) return;

  show3DScene = !show3DScene;

  if (show3DScene) {
    scene3DType = sceneType;

    // Pausamos la animación principal para que el usuario explore
    // la escena 3D sin que la etapa cambie por detrás.
    isEvolving = false;

    if (showFormation) {
      evolutionButton.html("Iniciar formación");
    } else {
      evolutionButton.html("Iniciar evolución");
    }

    showAssumptions = false;
    showWhatIsHappening = false;
    overlayCloseCooldown = 8;
  }
}


function close3DScene() {
  show3DScene = false;
}


// DIBUJAR VENTANA 3D
// =====================================================

function draw3DSceneOverlay(star, stage) {
  if (!show3DScene) return;

  render3DScene(star, stage);

  let panelX = 250;
  let panelY = 85;
  let panelW = 900;
  let panelH = 670;

  let sceneX = panelX + 20;
  let sceneY = panelY + 72;
  let sceneW = 860;
  let sceneH = 520;

  // Oscurecemos el fondo.
  noStroke();
  fill(0, 0, 0, 185);
  rect(0, 0, width, height);

  // Panel principal.
  fill(18, 24, 45, 250);
  rect(panelX, panelY, panelW, panelH, 24);

  // Título.
  fill(255);
  textSize(25);
  textStyle(BOLD);
  text(get3DSceneTitle(), panelX + 28, panelY + 42);

  textSize(14);
  textStyle(NORMAL);
  fill(190);
  text("Arrastra el mouse sobre la escena para rotarla. Presiona Escape o haz clic fuera del panel para cerrar.", panelX + 28, panelY + 62);

  // Marco de la escena.
  fill(5, 8, 20);
  rect(sceneX - 4, sceneY - 4, sceneW + 8, sceneH + 8, 16);

  // Dibujamos el lienzo WEBGL interno como imagen dentro del canvas 2D.
  image(scene3D, sceneX, sceneY, sceneW, sceneH);

  // Texto inferior.
  fill(220);
  textSize(14);
  textStyle(NORMAL);
  text(get3DSceneCaption(star, stage), panelX + 28, panelY + panelH - 38, panelW - 56, 30);

  // Botón visual de cerrar.
  fill(255, 90, 90);
  circle(panelX + panelW - 34, panelY + 34, 28);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(16);
  textStyle(BOLD);
  text("×", panelX + panelW - 34, panelY + 32);

  textAlign(LEFT, BASELINE);
  textStyle(NORMAL);
}


function get3DSceneTitle() {
  if (scene3DType === "formation") return "Formación estelar en 3D";
  if (scene3DType === "supernova") return "Supernova en 3D";
  if (scene3DType === "planetaryNebula") return "Nebulosa planetaria en 3D";
  if (scene3DType === "blackHole") return "Agujero negro en 3D";
  return "Escena 3D";
}


function get3DSceneCaption(star, stage) {
  if (scene3DType === "formation") {
    return "La nube molecular se contrae hacia el centro por gravedad. En 3D se aprecia mejor que el material cae desde muchas direcciones.";
  }

  if (scene3DType === "supernova") {
    return "La explosión se representa como una expansión esférica de capas de gas y energía.";
  }

  if (scene3DType === "planetaryNebula") {
    return "Las capas externas expulsadas rodean al núcleo caliente remanente.";
  }

  if (scene3DType === "blackHole") {
    return "El disco de acreción rodea una región central oscura que representa el agujero negro.";
  }

  return stage.explanation;
}

// RENDERIZAR ESCENA 3D
// =====================================================

function render3DScene(star, stage) {
  let g = scene3D;

  g.background(5, 8, 20);

  g.ambientLight(70);
  g.pointLight(255, 255, 255, 0, 0, 350);
  g.directionalLight(180, 200, 255, -0.5, -0.5, -1);

  draw3DStarfield(g);

  g.push();

  // Rotación controlada por el usuario + rotación automática muy suave.
  g.rotateX(scene3DRotationX);
  g.rotateY(scene3DRotationY + frameCount * 0.002);

  if (scene3DType === "formation") {
    drawFormationSpecial3D(g, star);
  }

  if (scene3DType === "supernova") {
    drawSupernovaSpecial3D(g);
  }

  if (scene3DType === "planetaryNebula") {
    drawPlanetaryNebulaSpecial3D(g);
  }

  if (scene3DType === "blackHole") {
    drawBlackHoleSpecial3D(g);
  }

  g.pop();
}


// FONDO 
// =====================================================

function draw3DStarfield(g) {
  g.push();
  g.noStroke();

  for (let s of stars3D) {
    g.push();
    g.translate(s.x, s.y, s.z);
    g.emissiveMaterial(s.brightness, s.brightness, s.brightness);
    g.sphere(s.size, 6, 4);
    g.pop();
  }

  g.pop();
}


// FORMACIÓN ESTELAR 3D
// =====================================================

function drawFormationSpecial3D(g, star) {
  let massFactor = map(
    log(star.mass + 1),
    log(0.08 + 1),
    log(50 + 1),
    0.8,
    1.5
  );

  let collapse = getCollapseAmount(formationTime);

  drawMolecularCloudSpecial3D(g, massFactor, collapse);

  if (formationTime >= 0.25 && formationTime < 0.50) {
    drawCollapseGuidesSpecial3D(g, massFactor);
  }

  if (formationTime >= 0.50 && formationTime < 0.75) {
    drawProtostarSpecial3D(g, massFactor);
  }

  if (formationTime >= 0.75) {
    let c = temperatureToRGB3D(star.temperature);
    drawNewbornStarSpecial3D(g, massFactor, c);
  }
}


function drawMolecularCloudSpecial3D(g, massFactor, collapse) {
  randomSeed(40);

  g.noStroke();

  for (let i = 0; i < 430; i++) {
    let theta = random(TWO_PI);
    let phi = random(0, PI);

    let initialDistance = random(120, 380) * massFactor;
    let finalDistance = random(20, 90) * massFactor;

    let d = lerp(initialDistance, finalDistance, collapse);

    let x = d * sin(phi) * cos(theta);
    let y = d * cos(phi);
    let z = d * sin(phi) * sin(theta);

    g.push();
    g.translate(x, y, z);
    g.fill(160, 185, 255, 130);
    g.sphere(random(1.5, 4.5), 8, 6);
    g.pop();
  }
}


function drawCollapseGuidesSpecial3D(g, massFactor) {
  g.stroke(180, 220, 255, 130);
  g.strokeWeight(2);

  for (let i = 0; i < 12; i++) {
    let theta = TWO_PI * i / 12;

    let x1 = cos(theta) * 320 * massFactor;
    let z1 = sin(theta) * 320 * massFactor;

    g.line(x1, 0, z1, x1 * 0.32, 0, z1 * 0.32);
  }

  g.noStroke();
}


function drawProtostarSpecial3D(g, massFactor) {
  g.push();

  let pulse = sin(frameCount * 0.06) * 5;

  g.noStroke();

  g.fill(255, 120, 50, 35);
  g.sphere(130 * massFactor + pulse, 48, 32);

  g.emissiveMaterial(255, 180, 80);
  g.sphere(55 * massFactor + pulse, 48, 32);

  // Disco de acreción.
  // Usamos noStroke y pocos detalles para evitar errores WEBGL.
  g.rotateX(HALF_PI);
  g.noStroke();
  g.emissiveMaterial(255, 140, 50);
  g.torus(105 * massFactor, 8 * massFactor, 24, 8);

  g.pop();
}


function drawNewbornStarSpecial3D(g, massFactor, c) {
  let radius = 80 * massFactor;

  g.push();

  g.rotateY(frameCount * 0.01);

  g.noStroke();

  g.fill(c.r, c.g, c.b, 25);
  g.sphere(radius * 1.6, 48, 32);

  g.emissiveMaterial(c.r, c.g, c.b);
  g.sphere(radius, 64, 48);

  drawFusionParticlesSpecial3D(g, radius);
  drawEnergyRingsSpecial3D(g, radius, c);

  g.pop();
}


// SUPERNOVA 3D
// =====================================================

function drawSupernovaSpecial3D(g) {
  let r = 210;

  g.push();

  g.noStroke();

  g.fill(255, 245, 200, 230);
  g.sphere(r * 0.35, 48, 32);

  g.fill(255, 130, 50, 105);
  g.sphere(r * 0.62, 48, 32);

  g.fill(255, 220, 120, 60);
  g.sphere(r * 1.0, 48, 32);

  let wave = (frameCount % 140) / 140;

  g.fill(255, 210, 120, 70 * (1 - wave));
  g.sphere(r * 0.95 + wave * 230, 48, 24);

  // Fragmentos expulsados.
  randomSeed(80);

  for (let i = 0; i < 130; i++) {
    let theta = random(TWO_PI);
    let phi = random(0, PI);

    let d = random(90, 260) + wave * 90;

    let x = d * sin(phi) * cos(theta);
    let y = d * cos(phi);
    let z = d * sin(phi) * sin(theta);

    g.push();
    g.translate(x, y, z);
    g.emissiveMaterial(255, random(120, 230), random(60, 130));
    g.sphere(random(2, 5), 8, 6);
    g.pop();
  }

  g.pop();
}


// NEBULOSA PLANETARIA 3D
// =====================================================

function drawPlanetaryNebulaSpecial3D(g) {
  g.push();

  g.noStroke();

  // Capas gaseosas externas.
  g.fill(80, 220, 190, 55);
  g.sphere(210, 48, 32);

  g.fill(120, 170, 255, 35);
  g.sphere(290, 48, 32);

  // Partículas de gas.
  randomSeed(120);

  for (let i = 0; i < 220; i++) {
    let theta = random(TWO_PI);
    let phi = random(0, PI);

    let d = random(100, 290);

    let x = d * sin(phi) * cos(theta);
    let y = d * cos(phi) * 0.75;
    let z = d * sin(phi) * sin(theta);

    g.push();
    g.translate(x, y, z);
    g.emissiveMaterial(120, 230, 220);
    g.sphere(random(1.5, 4), 8, 6);
    g.pop();
  }

  // Núcleo central.
  g.emissiveMaterial(240, 250, 255);
  g.sphere(28, 32, 24);

  g.pop();
}


// AGUJERO NEGRO 3D
// =====================================================

function drawBlackHoleSpecial3D(g) {
  g.push();

  g.noStroke();

  // Disco de acreción inclinado.
  g.rotateX(HALF_PI * 0.85);

  g.emissiveMaterial(255, 130, 50);
  g.torus(160, 12, 24, 8);

  g.emissiveMaterial(255, 230, 130);
  g.torus(110, 8, 24, 8);

  // Volvemos para dibujar el centro oscuro.
  g.rotateX(-HALF_PI * 0.85);

  g.fill(0);
  g.sphere(58, 48, 32);

  // Borde tenue.
  g.fill(180, 220, 255, 70);
  g.sphere(70, 32, 16);

  g.pop();
}


// PARTÍCULAS Y ANILLOS DE FUSIÓN 3D
// =====================================================

function drawFusionParticlesSpecial3D(g, radius) {
  randomSeed(300);

  g.noStroke();

  for (let i = 0; i < 28; i++) {
    let theta = random(TWO_PI) + frameCount * 0.015;
    let phi = random(0.2, PI - 0.2);
    let d = random(radius * 0.2, radius * 0.75);

    let x = d * sin(phi) * cos(theta);
    let y = d * cos(phi);
    let z = d * sin(phi) * sin(theta);

    g.push();
    g.translate(x, y, z);
    g.emissiveMaterial(255, 240, 140);
    g.sphere(random(2, 4), 8, 6);
    g.pop();
  }
}


function drawEnergyRingsSpecial3D(g, radius, c) {
  g.push();

  g.noStroke();
  g.emissiveMaterial(c.r, c.g, c.b);

  g.rotateX(HALF_PI);
  g.torus(radius * 1.15, 1.5, 24, 8);

  g.rotateY(frameCount * 0.01);
  g.torus(radius * 1.35, 1.2, 24, 8);

  g.pop();
}


// COLORES
// =====================================================

function temperatureToRGB3D(temp) {
  if (temp < 3500) {
    return { r: 255, g: 90, b: 60 };
  } else if (temp < 5000) {
    return { r: 255, g: 150, b: 70 };
  } else if (temp < 7500) {
    return { r: 255, g: 230, b: 120 };
  } else if (temp < 12000) {
    return { r: 230, g: 240, b: 255 };
  } else {
    return { r: 120, g: 170, b: 255 };
  }
}


// CONTROL DE MOUSE PARA ROTAR LA ESCENA 3D
// =====================================================

function isMouseInside3DPanel() {
  let panelX = 250;
  let panelY = 85;
  let panelW = 900;
  let panelH = 670;

  return (
    mouseX >= panelX &&
    mouseX <= panelX + panelW &&
    mouseY >= panelY &&
    mouseY <= panelY + panelH
  );
}


function isMouseOn3DCloseButton() {
  let closeX = 250 + 900 - 34;
  let closeY = 85 + 34;

  return dist(mouseX, mouseY, closeX, closeY) < 20;
}


function drag3DScene() {
  if (!show3DScene) return false;

  if (isMouseInside3DPanel()) {
    scene3DRotationY += movedX * 0.01;
    scene3DRotationX += movedY * 0.01;

    scene3DRotationX = constrain(scene3DRotationX, -PI / 2, PI / 2);

    return true;
  }

  return false;
}

// #####################################################
// ARCHIVO ORIGINAL: sketch.js
// #####################################################

/*************************************************************
 ******** Vida de una Estrella **********************
 *************************************************************
 ** Autor: Kevin Orlando Vargas Sotelo **
 **        Miguel Angel Pico Arenas   **
 ** Institución: Universidad de Antioquia   **
 ** Curso: Simulaciones para la ciencia  2026-1    **
 *************************************************************/


// Archivo principal del simulador
// =====================================================

// VARIABLES GLOBALES DE INTERFAZ
// =====================================================

let view3DButton;

let scene3D;
let stars3D = [];

let show3DScene = false;
let scene3DType = null;

let scene3DRotationX = 0.25;
let scene3DRotationY = 0.0;

let currentStar = null;
let currentStage = null;

// VARIABLES DEL MODO TALLER
// =====================================================

let workshopButton;

let workshopMode = false;
let workshopPhase = 0;
// 0 = hipótesis
// 1 = simulación
// 2 = informe final

let workshopStar = null;
let workshopAnswers = null;
let workshopReport = null;

let workshopTempSelect;
let workshopLifetimeSelect;
let workshopSizeSelect;
let workshopFateSelect;

let workshopRunButton;
let workshopNewMissionButton;
let workshopCloseButton;

let massSlider;
let speedSlider;
let zoomSlider;
let metallicitySelect;

let modeButton;
let evolutionButton;
let resetButton;
let formationButton;
let assumptionsButton;
let whatHappeningButton;

let scientificMode = false;
let isEvolving = false;
let showFormation = false;
let showAssumptions = false;
let showWhatIsHappening = false;

let overlayCloseCooldown = 0;

let evolutionTime = 0;
let formationTime = 0;

let starsBackground = [];

// DISTRIBUCIÓN GENERAL DE LA PANTALLA
// ================================================

const UI = {
  canvasW: 1400,
  canvasH: 900,

  header: {
    x: 30,
    y: 20,
    w: 1340,
    h: 60
  },

  left: {
    x: 30,
    y: 100,
    w: 330,
    h: 660
  },

  scene: {
    x: 385,
    y: 100,
    w: 530,
    h: 660
  },

  right: {
    x: 940,
    y: 100,
    w: 430,
    h: 660
  },

  bottom: {
    x: 30,
    y: 780,
    w: 1340,
    h: 90
  }
};


// Duración base de las animaciones.
// El slider de velocidad divide estos tiempos.
const EVOLUTION_DURATION_SECONDS = 24;
const FORMATION_DURATION_SECONDS = 16;


// SETUP
// ===========================================

function setup() {
  montarEstilos(); // inserta el CSS definido al final del archivo
  createCanvas(UI.canvasW, UI.canvasH);

  // Slider de masa.
  massSlider = createSlider(0.08, 50, 1, 0.01);
  massSlider.position(UI.left.x + 24, UI.left.y + 92);
  massSlider.size(UI.left.w - 48);
  massSlider.input(resetSimulationByMassChange);

  // Slider de velocidad.
  speedSlider = createSlider(0.25, 8, 1, 0.25);
  speedSlider.position(UI.left.x + 24, UI.left.y + 210);
  speedSlider.size(UI.left.w - 48);

  // Slider de zoom visual.
  zoomSlider = createSlider(0.7, 1.5, 1, 0.1);
  zoomSlider.position(UI.left.x + 24, UI.left.y + 325);
  zoomSlider.size(UI.left.w - 48);

  // Selector de metalicidad.
  metallicitySelect = createSelect();
  metallicitySelect.position(UI.left.x + 24, UI.left.y + 440);
  metallicitySelect.size(UI.left.w - 48, 34);
  metallicitySelect.option("solar");
  metallicitySelect.option("baja", "low");
  metallicitySelect.option("alta", "high");
  metallicitySelect.selected("solar");
  metallicitySelect.changed(resetSimulationByMassChange);

  // Botones.
  modeButton = createButton("Modo: básico");
  modeButton.position(UI.left.x + 24, UI.left.y + 535);
  modeButton.size(132, 34);
  modeButton.mousePressed(toggleMode);

  evolutionButton = createButton("Iniciar evolución");
  evolutionButton.position(UI.left.x + 174, UI.left.y + 535);
  evolutionButton.size(132, 34);
  evolutionButton.mousePressed(toggleEvolution);

  resetButton = createButton("Reiniciar");
  resetButton.position(UI.left.x + 24, UI.left.y + 577);
  resetButton.size(132, 34);
  resetButton.mousePressed(resetCurrentSimulation);

  formationButton = createButton("Formación");
  formationButton.position(UI.left.x + 174, UI.left.y + 577);
  formationButton.size(132, 34);
  formationButton.mousePressed(toggleFormationMode);

  whatHappeningButton = createButton("¿Qué pasa?");
  whatHappeningButton.position(UI.left.x + 24, UI.left.y + 619);
  whatHappeningButton.size(132, 34);
  whatHappeningButton.mousePressed(toggleWhatIsHappening);

  assumptionsButton = createButton("Supuestos");
  assumptionsButton.position(UI.left.x + 174, UI.left.y + 619);
  assumptionsButton.size(132, 34);
  assumptionsButton.mousePressed(toggleAssumptions);

  view3DButton = createButton("Ver etapa en 3D");
  view3DButton.position(UI.left.x + 24, UI.left.y + 661);
  view3DButton.size(UI.left.w - 48, 34);
  view3DButton.mousePressed(toggle3DScene);
  view3DButton.hide();

  // Botón principal del taller.
  workshopButton = createButton("Taller astrofísico");
  workshopButton.position(UI.header.x + UI.header.w - 190, UI.header.y + 13);
  workshopButton.size(166, 34);
  workshopButton.mousePressed(toggleWorkshopMode);

  setupWorkshopDOMControls();
  
  styleDOMControls();

  // Fondo estrellado.
  for (let i = 0; i < 260; i++) {
    starsBackground.push({
      x: random(width),
      y: random(height),
      size: random(1, 3),
      brightness: random(120, 255),
      phase: random(TWO_PI),
      depth: random(0.6, 1.4),
      alpha: random(120, 255)
    });
  }

  setup3DScenes();
  textFont("Arial");
}


function styleDOMControls() {
  let controls = [
    massSlider,
    speedSlider,
    zoomSlider,
    metallicitySelect,
    modeButton,
    evolutionButton,
    resetButton,
    formationButton,
    whatHappeningButton,
    assumptionsButton,
    view3DButton,
    workshopButton,
    workshopTempSelect,
    workshopLifetimeSelect,
    workshopSizeSelect,
    workshopFateSelect,
    workshopRunButton,
    workshopNewMissionButton,
    workshopCloseButton ////////////////////////////////////////////////////////
  ];

  for (let control of controls) {
    control.addClass("sim-control");
  }

  let buttons = [
    modeButton,
    evolutionButton,
    resetButton,
    formationButton,
    whatHappeningButton,
    assumptionsButton,
    view3DButton,
    workshopButton,
    workshopRunButton,
    workshopNewMissionButton,
    workshopCloseButton
  ];

  for (let button of buttons) {
    button.addClass("sim-button");
  }

  metallicitySelect.addClass("sim-select");
}


// DRAW
// ============================

function draw() {
  background(5, 8, 20);

  drawBackgroundStars();
  drawLayoutPanels();

  let mass = getActiveMassForSimulation();
  let metallicityKey = getActiveMetallicityForSimulation();

  let star = calculateStarProperties(mass, metallicityKey);

  updateSimulationTime();
  updateWorkshopSimulationFlow();

  let stage;

  if (showFormation) {
    stage = getFormationStage(formationTime);
  } else {
    stage = getEvolutionStage(star.mass, evolutionTime);
  } ///////////////////////////////////////////////////////////////

  currentStar = star;
  currentStage = stage;

  // Interfaz.
  drawTitle();

  if (workshopMode && workshopPhase === 1) {
    drawWorkshopSimulationControls(star, stage);
  } else {
    drawMassControl(mass);
    drawEvolutionControls();
    drawMetallicityText(star);
  }

  // Escena principal.
  let zoomValue = zoomSlider.value();

  drawSceneClipped(function () {
    if (showFormation) {
      drawFormationScene(star, stage, zoomValue);
    } else {
      drawStar(star, stage, zoomValue);
    }
  });

  drawTemperatureScale();

  if (showFormation) {
    drawTimeline(formationTime, stage, "Formación estelar");
  } else {
    drawTimeline(evolutionTime, stage, "Evolución temporal");
  }

  // Paneles.
  drawInfoPanel(star, stage);
  drawSunComparison(star);
  drawHRDiagram(star, stage);
  drawEducationalExplanation(star, stage);

  // Visibilidad de controles HTML.
  updateDOMControlsVisibility();

  // Overlays.
  drawWhatIsHappeningOverlay(star, stage);
  drawAssumptionsOverlay();
  drawWorkshopOverlay(star, stage);
  draw3DSceneOverlay(star, stage);

  if (overlayCloseCooldown > 0) {
    overlayCloseCooldown--;
  }
}


// Evita que la estrella, supernova o nebulosa se salgan visualmente
// hacia los paneles de texto o controles.
function drawSceneClipped(drawFunction) {
  push();

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(
    UI.scene.x + 2,
    UI.scene.y + 2,
    UI.scene.w - 4,
    UI.scene.h - 4
  );
  drawingContext.clip();

  drawFunction();

  drawingContext.restore();

  pop();
}

// TIEMPO DE SIMULACIÓN
// ===========================================

function updateSimulationTime() {
  if (!isEvolving) return;

  let speed = speedSlider.value();
  let safeDeltaSeconds = constrain(deltaTime / 1000, 0, 0.08);

  if (showFormation) {
    formationTime += (safeDeltaSeconds / FORMATION_DURATION_SECONDS) * speed;

    if (formationTime >= 1) {
      formationTime = 1;
      isEvolving = false;
      evolutionButton.html("Iniciar formación");
    }
  } else {
    evolutionTime += (safeDeltaSeconds / EVOLUTION_DURATION_SECONDS) * speed;

    if (evolutionTime >= 1) {
      evolutionTime = 1;
      isEvolving = false;
      evolutionButton.html("Iniciar evolución");
    }
  }
}


function getCurrentAnimationDurationSeconds() {
  let speed = speedSlider.value();
  let baseDuration = showFormation ? FORMATION_DURATION_SECONDS : EVOLUTION_DURATION_SECONDS;

  return baseDuration / speed;
}

// BOTONES
// ===========================================

function toggleMode() {
  scientificMode = !scientificMode;

  if (scientificMode) {
    modeButton.html("Modo: científico");
  } else {
    modeButton.html("Modo: básico");
  }
}


function toggleEvolution() {
  if (showFormation) {
    if (formationTime >= 1) {
      formationTime = 0;
    }
  } else {
    if (evolutionTime >= 1) {
      evolutionTime = 0;
    }
  }

  isEvolving = !isEvolving;

  if (isEvolving) {
    if (showFormation) {
      evolutionButton.html("Pausar formación");
    } else {
      evolutionButton.html("Pausar evolución");
    }
  } else {
    if (showFormation) {
      evolutionButton.html("Iniciar formación");
    } else {
      evolutionButton.html("Iniciar evolución");
    }
  }
}


function resetCurrentSimulation() {
  if (showFormation) {
    formationTime = 0;
  } else {
    evolutionTime = 0;
  }

  isEvolving = false;

  if (showFormation) {
    evolutionButton.html("Iniciar formación");
  } else {
    evolutionButton.html("Iniciar evolución");
  }
}


function resetSimulationByMassChange() {
  evolutionTime = 0;
  formationTime = 0;
  isEvolving = false;

  if (showFormation) {
    evolutionButton.html("Iniciar formación");
  } else {
    evolutionButton.html("Iniciar evolución");
  }
}


function toggleFormationMode() {
  showFormation = !showFormation;
  isEvolving = false;
  showWhatIsHappening = false;
  showAssumptions = false;
  show3DScene = false;

  if (showFormation) {
    formationTime = 0;
    formationButton.html("Evolución");
    evolutionButton.html("Iniciar formación");
  } else {
    evolutionTime = 0;
    formationButton.html("Formación");
    evolutionButton.html("Iniciar evolución");
  }
}


function toggleAssumptions() {
  showAssumptions = !showAssumptions;

  if (showAssumptions) {
    showWhatIsHappening = false;
    show3DScene = false;
    overlayCloseCooldown = 8;
  }
}


function toggleWhatIsHappening() {
  showWhatIsHappening = !showWhatIsHappening;

  if (showWhatIsHappening) {
    showAssumptions = false;
    show3DScene = false;
    overlayCloseCooldown = 8;
  }
}


function updateDOMControlsVisibility() {
  let overlayIsOpen = showAssumptions || showWhatIsHappening || show3DScene;
  if (workshopMode && workshopPhase !== 1) {
    let controlsToHide = [
      massSlider,
      speedSlider,
      zoomSlider,
      metallicitySelect,
      modeButton,
      evolutionButton,
      resetButton,
      formationButton,
      whatHappeningButton,
      assumptionsButton,
      view3DButton
    ];/////////////////////////////////////////////////////// 

    for (let control of controlsToHide) {
      if (control) control.hide();
    }

    if (workshopButton) workshopButton.show();

    updateWorkshopDOMVisibility();
    return;
  }

  if (workshopMode && workshopPhase === 1 && !overlayIsOpen) {
    if (massSlider) massSlider.hide();
    if (metallicitySelect) metallicitySelect.hide();
    if (modeButton) modeButton.hide();
    if (formationButton) formationButton.hide();
    if (whatHappeningButton) whatHappeningButton.hide();
    if (assumptionsButton) assumptionsButton.hide();

    if (speedSlider) speedSlider.show();
    if (zoomSlider) zoomSlider.show();
    if (evolutionButton) evolutionButton.show();
    if (resetButton) resetButton.show();
    if (workshopButton) workshopButton.show();

    if (view3DButton) {
      update3DButtonVisibility(currentStage);
    }

    updateWorkshopDOMVisibility();
    return;
  }

  // Comportamiento normal fuera del taller.
  let controls = [
    massSlider,
    speedSlider,
    zoomSlider,
    metallicitySelect,
    modeButton,
    evolutionButton,
    resetButton,
    formationButton,
    whatHappeningButton,
    assumptionsButton
  ];

  for (let control of controls) {
    if (!control) continue;

    if (overlayIsOpen) {
      control.hide();
    } else {
      control.show();
    }
  }

  if (workshopButton) {
    workshopButton.show();
  }

  if (view3DButton) {
    if (overlayIsOpen) {
      view3DButton.hide();
    } else {
      update3DButtonVisibility(currentStage);
    }
  }

  updateWorkshopDOMVisibility();
}


function mousePressed() {
  if (show3DScene) {
    if (overlayCloseCooldown > 0) return;

    if (isMouseOn3DCloseButton() || !isMouseInside3DPanel()) {
      close3DScene();
    }

    return;
  }

  if (showAssumptions || showWhatIsHappening) {
    if (overlayCloseCooldown > 0) return;

    showAssumptions = false;
    showWhatIsHappening = false;
  }
}


function mouseDragged() {
  if (drag3DScene()) {
    return false;
  }
}


function keyPressed() {
  if (keyCode === ESCAPE) {
    showAssumptions = false;
    showWhatIsHappening = false;
    show3DScene = false;
  }
}

// PARTE TALLER: CONVIÉRTETE EN UN ASTROFÍSICO
// =====================================================

function setupWorkshopDOMControls() {
  workshopTempSelect = createSelect();
  workshopTempSelect.option("Selecciona una opción", "");
  workshopTempSelect.option("Fría / rojiza", "cold");
  workshopTempSelect.option("Caliente / blanca o azul", "hot");
  workshopTempSelect.hide();

  workshopLifetimeSelect = createSelect();
  workshopLifetimeSelect.option("Selecciona una opción", "");
  workshopLifetimeSelect.option("Vivirá mucho tiempo", "long");
  workshopLifetimeSelect.option("Vivirá poco tiempo", "short");
  workshopLifetimeSelect.hide();

  workshopSizeSelect = createSelect();
  workshopSizeSelect.option("Selecciona una opción", "");
  workshopSizeSelect.option("Será más grande que el Sol", "larger");
  workshopSizeSelect.option("Será igual o más pequeña que el Sol", "notLarger");
  workshopSizeSelect.hide();

  workshopFateSelect = createSelect();
  workshopFateSelect.option("Selecciona una opción", "");
  workshopFateSelect.option("Enana blanca", "whiteDwarf");
  workshopFateSelect.option("Estrella de neutrones", "neutronStar");
  workshopFateSelect.option("Agujero negro", "blackHole");
  workshopFateSelect.hide();

  workshopRunButton = createButton("Ejecutar simulación");
  workshopRunButton.mousePressed(startWorkshopSimulation);
  workshopRunButton.hide();

  workshopNewMissionButton = createButton("Nueva misión");
  workshopNewMissionButton.mousePressed(startNewWorkshopMission);
  workshopNewMissionButton.hide();

  workshopCloseButton = createButton("Cerrar taller");
  workshopCloseButton.mousePressed(closeWorkshopMode);
  workshopCloseButton.hide();
}


function toggleWorkshopMode() {
  if (workshopMode) {
    closeWorkshopMode();
    return;
  }

  workshopMode = true;
  workshopButton.html("Salir del taller");

  startNewWorkshopMission();
}


function closeWorkshopMode() {
  workshopMode = false;
  workshopPhase = 0;
  workshopStar = null;
  workshopAnswers = null;
  workshopReport = null;

  showFormation = false;
  showAssumptions = false;
  showWhatIsHappening = false;
  show3DScene = false;

  evolutionTime = 0;
  formationTime = 0;
  isEvolving = false;

  if (workshopButton) {
    workshopButton.html("Taller astrofísico");
  }

  if (formationButton) {
    formationButton.html("Formación");
  }

  if (evolutionButton) {
    evolutionButton.html("Iniciar evolución");
  }

  hideWorkshopDOMControls();
}


function startNewWorkshopMission() {
  workshopMode = true;
  workshopPhase = 0;
  workshopAnswers = null;
  workshopReport = null;

  showFormation = false;
  showAssumptions = false;
  showWhatIsHappening = false;
  show3DScene = false;

  evolutionTime = 0;
  formationTime = 0;
  isEvolving = false;

  workshopStar = generateWorkshopStar();

  resetWorkshopSelects();
}


function generateWorkshopStar() {
  // Lista didáctica de posibles masas.
  // Se usa una lista en vez de un random totalmente continuo
  // para asegurar casos variados dentro del taller
  let possibleMasses = [
    0.35,
    0.70,
    1.00,
    1.60,
    3.70,
    6.50,
    10.00,
    18.00,
    32.00
  ];

  let possibleMetallicities = ["solar", "low", "high"];

  let selectedMass = random(possibleMasses) * random(0.92, 1.08);
  let selectedMetallicity = random(possibleMetallicities);

  selectedMass = constrain(selectedMass, 0.08, 50);

  return {
    mass: selectedMass,
    metallicityKey: selectedMetallicity
  };
}


function resetWorkshopSelects() {
  if (workshopTempSelect) workshopTempSelect.selected("");
  if (workshopLifetimeSelect) workshopLifetimeSelect.selected("");
  if (workshopSizeSelect) workshopSizeSelect.selected("");
  if (workshopFateSelect) workshopFateSelect.selected("");
}


function startWorkshopSimulation() {
  if (!workshopMode || !workshopStar) return;

  workshopAnswers = {
    temperature: workshopTempSelect.value(),
    lifetime: workshopLifetimeSelect.value(),
    size: workshopSizeSelect.value(),
    fate: workshopFateSelect.value()
  };

  workshopPhase = 1;

  // Bloqueamos la estrella de la misión en la simulación.
  massSlider.value(workshopStar.mass);
  metallicitySelect.selected(workshopStar.metallicityKey);

  showFormation = true;
  formationTime = 0;
  evolutionTime = 0;
  isEvolving = true;

  showAssumptions = false;
  showWhatIsHappening = false;
  show3DScene = false;

  formationButton.html("Evolución");
  evolutionButton.html("Pausar formación");

  hideWorkshopDOMControls();
}


function updateWorkshopSimulationFlow() {
  if (!workshopMode || workshopPhase !== 1) return;

  // Primero se muestra la formación. Cuando termina se pasa automáticamente a evolución estelar.
  if (showFormation && formationTime >= 1) {
    showFormation = false;
    evolutionTime = 0;
    isEvolving = true;
    evolutionButton.html("Pausar evolución");
  }

  // Cuando termina la evolución, aparece el informe.
  if (!showFormation && evolutionTime >= 1) {
    evolutionTime = 1;
    isEvolving = false;

    evaluateWorkshopMission();

    workshopPhase = 2;
    evolutionButton.html("Iniciar evolución");
  }
}


function getActiveMassForSimulation() {
  if (workshopMode && workshopStar) {
    return workshopStar.mass;
  }

  return massSlider.value();
}


function getActiveMetallicityForSimulation() {
  if (workshopMode && workshopStar) {
    return workshopStar.metallicityKey;
  }

  return metallicitySelect.value();
}


function evaluateWorkshopMission() {
  if (!workshopStar || !workshopAnswers) return;

  let star = calculateStarProperties(
    workshopStar.mass,
    workshopStar.metallicityKey
  );

  let expected = getWorkshopExpectedAnswers(star);

  let results = [
    {
      label: "Temperatura",
      answer: workshopAnswers.temperature,
      expected: expected.temperature,
      correct: workshopAnswers.temperature === expected.temperature
    },
    {
      label: "Tiempo de vida",
      answer: workshopAnswers.lifetime,
      expected: expected.lifetime,
      correct: workshopAnswers.lifetime === expected.lifetime
    },
    {
      label: "Tamaño frente al Sol",
      answer: workshopAnswers.size,
      expected: expected.size,
      correct: workshopAnswers.size === expected.size
    },
    {
      label: "Destino final",
      answer: workshopAnswers.fate,
      expected: expected.fate,
      correct: workshopAnswers.fate === expected.fate
    }
  ];

  let score = 0;

  for (let result of results) {
    if (result.correct) {
      score++;
    }
  }

  workshopReport = {
    star,
    expected,
    results,
    score,
    level: getWorkshopLevel(score),
    maxTemperature: getWorkshopMaxTemperature(star),
    maxLuminosity: getWorkshopMaxLuminosity(star)
  };
}


function getWorkshopExpectedAnswers(star) {
  let temperatureAnswer;

  if (star.temperature >= 7500) {
    temperatureAnswer = "hot";
  } else {
    temperatureAnswer = "cold";
  }

  let lifetimeAnswer;

  if (star.lifetime >= 1e9) {
    lifetimeAnswer = "long";
  } else {
    lifetimeAnswer = "short";
  }

  let sizeAnswer;

  if (star.radius > 1) {
    sizeAnswer = "larger";
  } else {
    sizeAnswer = "notLarger";
  }

  let fateAnswer;

  if (star.fate === "Enana blanca") {
    fateAnswer = "whiteDwarf";
  } else if (star.fate === "Estrella de neutrones") {
    fateAnswer = "neutronStar";
  } else {
    fateAnswer = "blackHole";
  }

  return {
    temperature: temperatureAnswer,
    lifetime: lifetimeAnswer,
    size: sizeAnswer,
    fate: fateAnswer
  };
}


function getWorkshopLevel(score) {
  if (score <= 1) {
    return "Astrofísico principiante";
  }

  if (score === 2) {
    return "Investigador";
  }

  if (score === 3) {
    return "Especialista";
  }

  return "Experto en evolución estelar";
}


function getWorkshopMaxTemperature(star) {
  if (star.mass < 8) {
    return max(star.temperature, 90000);
  }

  if (star.mass < 25) {
    return max(star.temperature, 100000);
  }

  return max(star.temperature, 12000);
}


function getWorkshopMaxLuminosity(star) {
  if (star.mass < 8) {
    return star.luminosity * 80;
  }

  return 1000000;
}


function getWorkshopChoiceLabel(value) {
  if (value === "cold") return "Fría / rojiza";
  if (value === "hot") return "Caliente / blanca o azul";

  if (value === "long") return "Vivirá mucho tiempo";
  if (value === "short") return "Vivirá poco tiempo";

  if (value === "larger") return "Más grande que el Sol";
  if (value === "notLarger") return "Igual o más pequeña que el Sol";

  if (value === "whiteDwarf") return "Enana blanca";
  if (value === "neutronStar") return "Estrella de neutrones";
  if (value === "blackHole") return "Agujero negro";

  return "Sin responder";
}


function positionWorkshopDOMControls() {
  let panelX = 170;
  let panelY = 95;

  if (workshopPhase === 0) {
    let selectX = panelX + 555;
    let selectW = 330;
    let selectH = 34;

    workshopTempSelect.position(selectX, panelY + 260);
    workshopTempSelect.size(selectW, selectH);

    workshopLifetimeSelect.position(selectX, panelY + 350);
    workshopLifetimeSelect.size(selectW, selectH);

    workshopSizeSelect.position(selectX, panelY + 440);
    workshopSizeSelect.size(selectW, selectH);

    workshopFateSelect.position(selectX, panelY + 530);
    workshopFateSelect.size(selectW, selectH);

    workshopRunButton.position(panelX + 720, panelY + 570);
    workshopRunButton.size(165, 36);
  }

  if (workshopPhase === 2) {
    workshopNewMissionButton.position(panelX + 700, panelY + 555);
    workshopNewMissionButton.size(150, 36);

    workshopCloseButton.position(panelX + 865, panelY + 555);
    workshopCloseButton.size(130, 36);
  }
}


function updateWorkshopDOMVisibility() {
  hideWorkshopDOMControls();

  if (!workshopMode) return;

  positionWorkshopDOMControls();

  if (workshopPhase === 0) {
    workshopTempSelect.show();
    workshopLifetimeSelect.show();
    workshopSizeSelect.show();
    workshopFateSelect.show();
    workshopRunButton.show();
  }

  if (workshopPhase === 2) {
    workshopNewMissionButton.show();
    workshopCloseButton.show();
  }
}


function hideWorkshopDOMControls() {
  let controls = [
    workshopTempSelect,
    workshopLifetimeSelect,
    workshopSizeSelect,
    workshopFateSelect,
    workshopRunButton,
    workshopNewMissionButton,
    workshopCloseButton
  ];

  for (let control of controls) {
    if (control) {
      control.hide();
    }
  }
}

// ESTILOS
// Adaptación para la página: contenido original de style.css.
// =====================================================

function montarEstilos() {
  const lienzoBase = document.getElementById("canvas");
  if (lienzoBase) lienzoBase.remove();
  const estilo = document.createElement("style");
  estilo.textContent = CSS_SIMULADOR;
  document.head.appendChild(estilo);
}

const CSS_SIMULADOR = `
/*************************************************************
 ******** Vida de una Estrella **********************
 *************************************************************
 ** Autor: Kevin Orlando Vargas Sotelo **
 **        Miguel Angel Pico Arenas   **
 ** Institución: Universidad de Antioquia   **
 ** Curso: Simulaciones para la ciencia  2026-1    **
 *************************************************************



html, body {
  margin: 0;
  padding: 0;
  background: #050814;
  font-family: Arial, Helvetica, sans-serif;
  color: white;
  overflow: auto;
}

canvas {
  display: block;
}

.sim-control {
  box-sizing: border-box;
  z-index: 10;
}

.sim-button {
  border: 1px solid rgba(120, 170, 255, 0.45);
  border-radius: 12px;
  background: rgba(22, 32, 64, 0.95);
  color: white;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.15s ease, border-color 0.15s ease;
}

.sim-button:hover {
  background: rgba(40, 62, 116, 0.98);
  border-color: rgba(170, 210, 255, 0.85);
  transform: translateY(-1px);
}

.sim-button:active {
  transform: translateY(0);
}

.sim-select {
  border: 1px solid rgba(120, 170, 255, 0.45);
  border-radius: 10px;
  background: rgba(22, 32, 64, 0.95);
  color: white;
  padding: 0 10px;
  font-size: 13px;
  outline: none;
}

input[type="range"].sim-control {
  accent-color: #78aaff;
  cursor: pointer;
}
`;

// ============================================================
// AJUSTE AL ANCHO DE LA PÁGINA (2026)
// Reduce la vista cuando el panel es más angosto que la simulación
// y corrige la posición del ratón. No cambia la física.
// ============================================================
{
  const ANCHO = 1400; // ancho original en píxeles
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
