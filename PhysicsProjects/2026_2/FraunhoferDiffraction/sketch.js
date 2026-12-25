/*************************************************************
 ******** DIFRACCIÓN DE PLANO LEJANO (FRAUNHOFER) 2D *********
 *************************************************************
 ** Autor: Jose Manuel Camacho Olaya                        **
 **        Juan Esteban Garces Duran                        **
 **        Sebastian Eladio Mena Torres                     **
 ** Institución: Universidad de Antioquia                   **
 ** Curso: Laboratorio avanzado 3  2026-2                   **
 *************************************************************/


//LIBRERÍAS REQUERIDAS:
//- p5.js (v1.4.0 o superior).
  //Se utiliza para el dibujo, las imágenes y los controles 
  //interactivos de la simulación. La transformada de Fourier
  //se implementa directamente en el código JavaScript.


// Resolución de la rejilla de cálculo
const N = 256;

// Buffers para la FFT 2D
let realGrid = new Float64Array(N * N);
let imagGrid = new Float64Array(N * N);

// Imágenes de p5 para renderizar ambos planos
let imgObjeto;
let imgFourier;

// Parámetros de la simulación
let formaActual = "Círculo";
let botonesFormas = [];
let sliderTamano;
let sliderLambda;
let sliderGanancia;

let necesitaRecalculo = true;
let perfilCentral = new Float64Array(N);

function setup() {
  createCanvas(1050, 640);
  pixelDensity(1);

  imgObjeto = createImage(N, N);
  imgFourier = createImage(N, N);

  // Botones para selecconar la apertura
  const formas = ["Círculo", "Cuadrado", "Rectángulo", "Hexágono", "Triángulo"];
  let startX = 30;
  let btnY = 68;
  for (let i = 0; i < formas.length; i++) {
    let nombre = formas[i];
    let btn = createButton(nombre);
    btn.position(startX + i * 96, btnY);
    btn.size(88, 28);
    btn.style("font-family", "Arial");
    btn.style("font-size", "12px");
    btn.style("font-weight", "bold");
    btn.style("cursor", "pointer");
    btn.mousePressed(() => {
      formaActual = nombre;
      actualizarEstiloBotones();
      necesitaRecalculo = true;
    });
    botonesFormas.push({ nombre, btn });
  }
  actualizarEstiloBotones();

  // Sliders
  let sliderY = 72;

  // Tamaño de apertura (micrómetros)
  sliderTamano = createSlider(10, 110, 35, 1);
  sliderTamano.position(545, sliderY);
  sliderTamano.size(135);
  sliderTamano.input(() => (necesitaRecalculo = true));

  // Longitud de onda (espectro visible)
  sliderLambda = createSlider(380, 750, 532, 1);
  sliderLambda.position(715, sliderY);
  sliderLambda.size(135);
  sliderLambda.input(() => (necesitaRecalculo = true));

  // Ganancia (exposición)
  sliderGanancia = createSlider(1, 15, 6, 0.5);
  sliderGanancia.position(885, sliderY);
  sliderGanancia.size(135);
  sliderGanancia.input(() => (necesitaRecalculo = true));
}

function draw() {
  background("#181A20");

  // Si hay cambios se recalcula
  if (necesitaRecalculo) {
    calcularDifraccion();
    necesitaRecalculo = false;
  }

  // Encabezado y etiquetas
  fill(255);
  noStroke();
  textFont("Arial");
  textStyle(BOLD);
  textSize(18);
  textAlign(LEFT, CENTER);
  text("Difracción de Campo Lejano (Fraunhofer) - Transformada de Fourier 2D", 30, 24);

  stroke("#2C3240");
  strokeWeight(1);
  line(30, 42, width - 30, 42);

  noStroke();
  textStyle(NORMAL);
  textSize(12);
  fill("#CCCCCC");
  textAlign(CENTER, BOTTOM);

  let tam = sliderTamano.value();
  let lam = sliderLambda.value();
  let gan = sliderGanancia.value();

  text(`Apertura (a): ${tam} μm`, 545 + 67, 66);
  text(`Long. onda (λ): ${lam} nm`, 715 + 67, 66);
  text(`Exposición: ${gan.toFixed(1)}x`, 885 + 67, 66);

  // Panel izquierdo
  let objX = 80;
  let objY = 142;
  let visorSize = 310;

  dibujarMarco(objX, objY, visorSize, visorSize, "PLANO OBJETO: f(x, y)", `Apertura: ${formaActual}`);
  image(imgObjeto, objX, objY, visorSize, visorSize);

  // regla de escala
  stroke(0, 220, 255, 180);
  strokeWeight(1.5);
  let yLinea = objY + visorSize - 18;
  line(objX + 20, yLinea, objX + 90, yLinea);
  noStroke();
  fill(0, 220, 255);
  textAlign(LEFT, BOTTOM);
  textSize(11);
  text("100 μm", objX + 32, yLinea - 6);

  // Símbolo de la transformada
  stroke("#8892B0");
  strokeWeight(2);
  line(430, objY + visorSize / 2, 600, objY + visorSize / 2);
  fill("#8892B0");
  noStroke();
  triangle(605, objY + visorSize / 2, 593, objY + visorSize / 2 - 6, 593, objY + visorSize / 2 + 6);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(15);
  text("ℱ { f(x, y) }", 515, objY + visorSize / 2 - 22);
  textSize(11);
  fill("#AAAAAA");
  text("Lente convergente\n(z >> a²/λ)", 515, objY + visorSize / 2 + 24);

  // Panel derecho
  let fouX = 640;
  let fouY = 142;

  dibujarMarco(
    fouX,
    fouY,
    visorSize,
    visorSize,
    "PLANO DE FOURIER: I(kx, ky) ∝ |ℱ{f}|²",
    `Color monocromático: λ = ${lam} nm`
  );
  image(imgFourier, fouX, fouY, visorSize, visorSize);

  // Línea punteada para el corte del perfil de intensidad central
  stroke(255, 255, 255, 90);
  strokeWeight(1);
  drawingContext.setLineDash([4, 4]);
  line(fouX, fouY + visorSize / 2, fouX + visorSize, fouY + visorSize / 2);
  drawingContext.setLineDash([]);

  // Panel inferior
  dibujarPerfilIntensidad(80, 495, 870, 118, lam);
}


// Cálculo matemático

function calcularDifraccion() {
  let tam = sliderTamano.value(); // Tamaño de la apertura
  let lambda = sliderLambda.value(); // Longitud de onda
  let ganancia = sliderGanancia.value();

  // Se usa una longitud de onda de referencia para escalar la apertura
  // y observar el cambio del patrón al variar lambda.
  let lambdaRef = 532.0;
  let radioEfectivo = tam * (lambdaRef / lambda);

  // Generar la función de transmitancia de la apertura
  imgObjeto.loadPixels();
  let half = N / 2;

  for (let y = 0; y < N; y++) {
    let dy = y - half;
    for (let x = 0; x < N; x++) {
      let dx = x - half;
      let idx = y * N + x;

      let abiertoFFT = dentroDeApertura(dx, dy, radioEfectivo, formaActual);
      realGrid[idx] = abiertoFFT ? 1.0 : 0.0;
      imagGrid[idx] = 0.0;

      let abiertoVisual = dentroDeApertura(dx, dy, tam, formaActual);
      let pIdx = idx * 4;
      let val = abiertoVisual ? 255 : 15;
      imgObjeto.pixels[pIdx] = val;
      imgObjeto.pixels[pIdx + 1] = val;
      imgObjeto.pixels[pIdx + 2] = val;
      imgObjeto.pixels[pIdx + 3] = 255;
    }
  }
  imgObjeto.updatePixels();

  // Ejecutar la transformada rápida de Fourier
  fft2D(realGrid, imagGrid, N);

  // Calcular la intensidad y organizar el espectro
  let rgb = wavelengthToRGB(lambda);
  let maxIntensidad = 0;
  let intensidades = new Float64Array(N * N);

  // Paso previo para encontrar el pico central y normalizar
  for (let i = 0; i < N * N; i++) {
    let mag2 = realGrid[i] * realGrid[i] + imagGrid[i] * imagGrid[i];
    intensidades[i] = mag2;
    if (mag2 > maxIntensidad) maxIntensidad = mag2;
  }
  if (maxIntensidad === 0) maxIntensidad = 1;

  imgFourier.loadPixels();
  for (let y = 0; y < N; y++) {
    // desplazar el origen al centro
    let sy = (y + half) % N;
    for (let x = 0; x < N; x++) {
      let sx = (x + half) % N;
      let srcIdx = sy * N + sx;
      let dstIdx = y * N + x;
      let iNorm = intensidades[srcIdx] / maxIntensidad;

      // Guardar el corte horizontal central para la gráfica inferior
      if (y === half) {
        perfilCentral[x] = iNorm;
      }

      // Compresión logarítmica para hacer visibles los lóbulos secundarios
      let alpha = Math.pow(10, ganancia * 0.35);
      let brillo = Math.log(1 + alpha * iNorm) / Math.log(1 + alpha);

      let pIdx = dstIdx * 4;
      imgFourier.pixels[pIdx] = rgb[0] * brillo;
      imgFourier.pixels[pIdx + 1] = rgb[1] * brillo;
      imgFourier.pixels[pIdx + 2] = rgb[2] * brillo;
      imgFourier.pixels[pIdx + 3] = 255;
    }
  }
  imgFourier.updatePixels();
}

// Geometría de las aperturas

function dentroDeApertura(dx, dy, r, forma) {
  switch (forma) {
    case "Círculo":
      return dx * dx + dy * dy <= r * r;

    case "Cuadrado":
      return Math.abs(dx) <= r * 0.85 && Math.abs(dy) <= r * 0.85;

    case "Rectángulo":
      return Math.abs(dx) <= r * 0.45 && Math.abs(dy) <= r * 1.15;

    case "Hexágono": {
      let px = Math.abs(dx);
      let py = Math.abs(dy);
      if (py > r * 0.866025) return false;
      return px + py * 0.57735 <= r;
    }

    case "Triángulo": {
      let h = r * 1.5;
      let yDesp = dy + h * 0.25;
      if (yDesp < -h * 0.5 || yDesp > h * 0.5) return false;
      let anchoEnY = ((yDesp + h * 0.5) / h) * (r * 1.732);
      return Math.abs(dx) <= anchoEnY * 0.5;
    }

    default:
      return false;
  }
}


// Transformada rápida de Fourier 2D

function fft2D(re, im, size) {
  let rowRe = new Float64Array(size);
  let rowIm = new Float64Array(size);

  // FFT 1D por fila y por columna
  for (let y = 0; y < size; y++) {
    let offset = y * size;
    for (let x = 0; x < size; x++) {
      rowRe[x] = re[offset + x];
      rowIm[x] = im[offset + x];
    }
    fft1D(rowRe, rowIm);
    for (let x = 0; x < size; x++) {
      re[offset + x] = rowRe[x];
      im[offset + x] = rowIm[x];
    }
  }

  let colRe = new Float64Array(size);
  let colIm = new Float64Array(size);
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      colRe[y] = re[y * size + x];
      colIm[y] = im[y * size + x];
    }
    fft1D(colRe, colIm);
    for (let y = 0; y < size; y++) {
      re[y * size + x] = colRe[y];
      im[y * size + x] = colIm[y];
    }
  }
}

function fft1D(re, im) {
  let n = re.length;
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (i < j) {
      let tempRe = re[i];
      let tempIm = im[i];
      re[i] = re[j];
      im[i] = im[j];
      re[j] = tempRe;
      im[j] = tempIm;
    }
    let m = n >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  // Mariposas de Cooley-Tukey
  for (let len = 2; len <= n; len <<= 1) {
    let halfLen = len >> 1;
    let angle = (-2 * Math.PI) / len;
    let wStepRe = Math.cos(angle);
    let wStepIm = Math.sin(angle);

    for (let i = 0; i < n; i += len) {
      let wRe = 1.0;
      let wIm = 0.0;
      for (let k = 0; k < halfLen; k++) {
        let evenIdx = i + k;
        let oddIdx = evenIdx + halfLen;

        let tRe = wRe * re[oddIdx] - wIm * im[oddIdx];
        let tIm = wRe * im[oddIdx] + wIm * re[oddIdx];

        re[oddIdx] = re[evenIdx] - tRe;
        im[oddIdx] = im[evenIdx] - tIm;
        re[evenIdx] += tRe;
        im[evenIdx] += tIm;

        let nextWRe = wRe * wStepRe - wIm * wStepIm;
        wIm = wRe * wStepIm + wIm * wStepRe;
        wRe = nextWRe;
      }
    }
  }
}


// Convertir longitud de onda a color RGB

function wavelengthToRGB(wavelength) {
  let r = 0, g = 0, b = 0;

  if (wavelength >= 380 && wavelength < 440) {
    r = -(wavelength - 440) / (440 - 380);
    g = 0.0;
    b = 1.0;
  } else if (wavelength >= 440 && wavelength < 490) {
    r = 0.0;
    g = (wavelength - 440) / (490 - 440);
    b = 1.0;
  } else if (wavelength >= 490 && wavelength < 510) {
    r = 0.0;
    g = 1.0;
    b = -(wavelength - 510) / (510 - 490);
  } else if (wavelength >= 510 && wavelength < 580) {
    r = (wavelength - 510) / (580 - 510);
    g = 1.0;
    b = 0.0;
  } else if (wavelength >= 580 && wavelength < 645) {
    r = 1.0;
    g = -(wavelength - 645) / (645 - 580);
    b = 0.0;
  } else if (wavelength >= 645 && wavelength <= 750) {
    r = 1.0;
    g = 0.0;
    b = 0.0;
  }

  // Atenuación perceptual en los extremos del espectro visible
  let factor = 1.0;
  if (wavelength >= 380 && wavelength < 420) {
    factor = 0.3 + (0.7 * (wavelength - 380)) / (420 - 380);
  } else if (wavelength > 700 && wavelength <= 750) {
    factor = 0.3 + (0.7 * (750 - wavelength)) / (750 - 700);
  }

  let gamma = 0.8;
  return [
    Math.round(255 * Math.pow(r * factor, gamma)),
    Math.round(255 * Math.pow(g * factor, gamma)),
    Math.round(255 * Math.pow(b * factor, gamma)),
  ];
}


// Elementos visuales de la interfaz

function dibujarMarco(x, y, w, h, titulo, subtitulo) {
  noFill();
  stroke("#444C5E");
  strokeWeight(2);
  rect(x - 1, y - 1, w + 2, h + 2);

  noStroke();
  fill(255);
  textAlign(LEFT, BOTTOM);
  textStyle(BOLD);
  textSize(13);
  text(titulo, x, y - 6);

  fill("#9BA3B4");
  textAlign(LEFT, TOP);
  textStyle(NORMAL);
  textSize(12);
  text(subtitulo, x, y + h + 6);
}

function dibujarPerfilIntensidad(x, y, w, h, lambda) {
  fill("#111318");
  stroke("#444C5E");
  strokeWeight(1.5);
  rect(x, y, w, h, 4);

  // Etiquetas
  noStroke();
  fill(255);
  textAlign(LEFT, BOTTOM);
  textStyle(BOLD);
  textSize(13);
  text("PERFIL DE INTENSIDAD CENTRAL (Corte horizontal y = 0):  I(kx) / I₀", x, y - 6);

  // Eje central
  stroke(255, 255, 255, 40);
  strokeWeight(1);
  line(x + w / 2, y, x + w / 2, y + h);

  // Curva de intensidad lineal
  let rgb = wavelengthToRGB(lambda);
  stroke(rgb[0], rgb[1], rgb[2]);
  strokeWeight(2.2);
  fill(rgb[0], rgb[1], rgb[2], 55);

  beginShape();
  vertex(x, y + h);
  for (let i = 0; i < N; i++) {
    let px = map(i, 0, N - 1, x, x + w);
    let py = map(perfilCentral[i], 0, 1, y + h - 4, y + 8);
    vertex(px, py);
  }
  vertex(x + w, y + h);
  endShape(CLOSE);

  // Etiquetas de ejes
  noStroke();
  fill("#9BA3B4");
  textSize(11);
  textAlign(CENTER, TOP);
  text("kx = 0 (Orden 0)", x + w / 2, y + h + 4);
  textAlign(LEFT, TOP);
  text("I = 1.0", x + 8, y + 6);
}

function actualizarEstiloBotones() {
  for (let item of botonesFormas) {
    if (item.nombre === formaActual) {
      item.btn.style("background-color", "#00B4D8");
      item.btn.style("color", "#000000");
      item.btn.style("border", "2px solid #FFFFFF");
    } else {
      item.btn.style("background-color", "#2B303A");
      item.btn.style("color", "#FFFFFF");
      item.btn.style("border", "1px solid #555");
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

// ============================================================
// AJUSTE AL ANCHO DE LA PÁGINA (2026)
// Reduce la vista cuando el panel es más angosto que la simulación
// y corrige la posición del ratón. No cambia la física.
// ============================================================
{
  const ANCHO = 1050; // ancho original en píxeles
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
