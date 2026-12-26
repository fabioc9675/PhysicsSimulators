// ARCHIVO ORIGINAL: sketch.js
let screen = "menu";// Variable que guarda en qué pantalla estamos.
let menu, modulo1, modulo2, modulo3,modulo4, modulo5; // Variables donde guardaremos los objetos de cada pantalla.

function setup() {
  createCanvas(1300, 1100);// Crea el área de dibujo
  textFont("Arial");// Define la fuente del texto.

  // Instanciar las pantallas
  menu = new Menu();
  modulo1 = new Modulo1();
  modulo2 = new Modulo2();
  modulo3 = new Modulo3();


  // Iniciar en el menú
  menu.enter();// Ejecuta el código inicial del menú (mostrar botones).
}

//"Si la pantalla actual es X, dibuja el contenido de X".
function draw() {
  if (screen === "menu") menu.draw();
  if (screen === "modulo1") modulo1.draw();
  if (screen === "modulo2") modulo2.draw();
  if (screen === "modulo3") modulo3.draw();

}

// FUNCIÓN DE CAMBIO DE PANTALLA

function changeScreen(next) {
  if (screen === "menu") menu.exit();
  if (screen === "modulo1") modulo1.exit();
  if (screen === "modulo2") modulo2.exit();
  if (screen === "modulo3") modulo3.exit();



  screen = next; // cambio de pantalla
// Al llegar a la nueva, mostramos sus botones.
  if (screen === "menu") menu.enter();
  if (screen === "modulo1") modulo1.enter();
  if (screen === "modulo2") modulo2.enter();
  if (screen === "modulo3") modulo3.enter();

}

// CLASE MENÚ 
// Crea botones HTML reales.
class Menu {
  constructor() {
    this.btn1 = createButton("Ir al Módulo 1");
    this.btn2 = createButton("Ir al Módulo 2");
    this.btn3 = createButton("Ir al Módulo 3");

  // Llama a una función propia para darles color y forma
    this.applyStyle(this.btn1, "#77DD77", "119, 221, 119");
    this.applyStyle(this.btn2, "#77DD77", "119, 221, 119");
    this.applyStyle(this.btn3, "#77DD77", "119, 221, 119");



    this.btn1.position(780, 300); // Ajustado para quedar dentro de la tarjeta 1
    this.btn2.position(780, 540); // Ajustado para quedar dentro de la tarjeta 2
    this.btn3.position(780, 810); // Ajustado para quedar dentro de la tarjeta 3


    this.btn1.mousePressed(() => changeScreen("modulo1"));
    this.btn2.mousePressed(() => changeScreen("modulo2"));
    this.btn3.mousePressed(() => changeScreen("modulo3"));

    
    this.exit(); // Ocultar por defecto
  }

  applyStyle(btn, color1, color2) {
    btn.style("background", color1);// Color de fondo.
    btn.style("color", "white");// Color de letra.
    btn.style("border", "none");// Tamaño interno.
    btn.style("padding", "14px 28px");
    btn.style("font-size", "18px");
    btn.style("font-weight", "bold");
    btn.style("border-radius", "12px");// Bordes redondeados.
    btn.style("cursor", "pointer");// Cambia la flecha por una mano al pasar.
    btn.style("transition", "0.3s");
    btn.mouseOver(() => btn.style("background", color2));
    btn.mouseOut(() => btn.style("background", color1));
  }

  enter() {
    this.btn1.show();
    this.btn2.show();
    this.btn3.show();

  }

  exit() {
    this.btn1.hide();
    this.btn2.hide();
    this.btn3.hide();

  }

  draw() {
    background(240, 255, 240);
    fill(20);
    textAlign(CENTER);
    textSize(40);
    text("MÁQUINA DE GALTON", width / 2, 70);
    
    textSize(18);
    fill(90);
    text("Explora de forma visual e interactiva cómo funciona", width / 2, 110);
    text("Autores: Lizeth D.Jaramillo G & Karen M. Serna B ", width / 2, 130);
    text("Institución: Universidad de Antioquia", width / 2, 150);
    text("Curso: Simulaciones para la ciencia  2026-1", width / 2, 170);

    //  Tarjeta Módulo 1 
    this.drawCard(70, 200, 960, 250);// drawCard(x, y, w, h) recibe: x = posición horizontal (izquierda ↔ derecha), y = posición vertical (arriba ↔ abajo), w = ancho, h = alto
    this.drawCardText("Módulo 1 —  Distribución Normal", 
                      "OBJETIVO: Comprender los principios esenciales de la distribución normal.\n\n" +
                      "• Se requiere revisión previa del módulo de fundamentos teóricos \n" +
                      "Se busca explicar:\n"+
                      "• Concepto de distribución normal\n" +
                      "• Media, mediana y moda y desviación estándar \n" +
                      "• Simetría y sesgo", 100, 250);

    // Tarjeta Módulo 2 
    this.drawCard(70, 460, 960, 250); // Ajusté un poco la posición Y
    this.drawCardText("Módulo 2 — Distribución Uniforme",
                      "OBJETIVO: Comprender los principios esenciales de la distribución uniforme.\n\n" +
"• Se requiere revisión previa del módulo de fundamentos teóricos \n" +
"Se busca explicar:\n"+
"• Equiprobabilidad de los resultados\n" +
"• Frecuencia relativa y Ley de los Grandes Números\n" +
"• Ausencia de concentración de datos (histograma uniforme)", 100, 510);

    // Tarjeta Módulo 3 
    this.drawCard(70, 730, 960, 250); // Ajusté un poco la posición Y
    this.drawCardText("Módulo 3 — Laboratorio de Simulación", 
                      "Experimenta modificando parámetros en tiempo real.\n\n" +
                      "• Ajuste del número de muestras\n" +
                      "• Control del sesgo de datos\n" +
                      "• Visualización dinámica\n" +
                      "• Análisis estadístico", 100, 780);
  }

  drawCard(x, y, w, h) {
    noStroke();
    fill(0, 0, 0, 20); // Sombra
    rect(x + 6, y + 6, w, h, 20);
    fill(255); // Fondo tarjeta
    stroke(220);
    strokeWeight(2);
    rect(x, y, w, h, 20);
  }

  drawCardText(title, desc, x, y) {
    textAlign(LEFT);
    fill(30);
    textSize(28);
    text(title, x, y);
    textSize(17);
    fill(70);
    noStroke();
    text(desc, x, y + 45);
  }
}

function mousePressed() {
    if (modulo3) {
        modulo3.mousePressed();
    }
}


// CLASE BASE PARA MÓDULOS 

class ModuloBase {
  constructor() {
    this.backBtn = createButton("⬅ Volver al menú");
    this.backBtn.position(30, 25);
    this.backBtn.style("background", "#444");
    this.backBtn.style("color", "white");
    this.backBtn.style("padding", "10px 20px");
    this.backBtn.style("border-radius", "8px");
    this.backBtn.style("cursor", "pointer");
    this.backBtn.mousePressed(() => changeScreen("menu"));
    this.backBtn.hide();
  }

  enter() { this.backBtn.show(); }
  exit() { this.backBtn.hide(); }
}

// ARCHIVO ORIGINAL: modulo1.js
class Modulo1 extends ModuloBase {

  constructor() {
    super();

    // Configuración para construir las clavijas
    this.rows = 10; // <-- CAMBIA AQUÍ, ejemplo 10, 20, 50, 100, etc.
    this.pegs = []; // distribución en forma de triángulos.
    this.spacingX = 60; // Distancia entre cada clavija de forma horizontal
    this.spacingY = 60;// Distancia entre cada clavija de forma vértical
    
    // Variables de control de las pelotas
    this.balls = []; // arreglo donde se guardan todas las pelotas activas
    this.totalBalls = 1000; 
    this.generatedBalls = 0;

    this.gravityBase = 0.4; // fuerza de la acelaración inicial (que tan pesadas son)
    this.ballRadius = 6; // tamaño de cada pelota
    this.spawnRate = 5; // cada cuántos frames nace una pelota
    this.frameCountLocal = 0; // contador interno de frames
    
    // Variables del Histograma y Estadística
    this.cols = this.rows ; // tamaño de las barras del histograma
    this.bias = 0;
    this.histogramBins = Array(this.cols).fill(0);
    
    this.biasSlider = createSlider(-1, 1, 0, 0.01).position(260, 45);
    this.biasSlider.hide();
    
    // Control de parada
    this.simulationState = "STOPPED"; // posibles: "STOPPED", "RUNNING", "PAUSED", "FINISHED"
 
    // Botón principal
    this.mainButton = createButton("Iniciar").position(260, 70);
    this.mainButton.mousePressed(() => this.handleMainButton());

    // Botón de reinicio (empieza oculto)
    this.resetButton = createButton("Reiniciar Datos").position(340, 70);
    this.resetButton.mousePressed(() => this.resetSimulation());
    this.mainButton.hide();
    this.resetButton.hide();
    
    this.totalGraficadas = 0; // contar bolitas graficadas

    this.exit();
  }
  
  // inicializamos la máquina
  enter() {
    super.enter();
    this.cols = this.rows+1 ; // ajustar las columnas según las filas, es para el histograma
    this.calcularClavijas(); // construye la estructura de clavijas en forma triangular
    this.biasSlider.show();
    this.histogramBins = Array(this.cols).fill(0);
    if (this.biasSlider) this.biasSlider.show();
    if (this.mainButton) this.mainButton.show();
    this.resetSimulation();
  }

  exit() {
    super.exit();
    if (this.biasSlider) this.biasSlider.hide();
    if (this.mainButton) this.mainButton.hide();
    if (this.resetButton) this.resetButton.hide();
  }

  calcularClavijas() {
    this.pegs = []; 
    for (let r = 0; r < this.rows; r++) { 
      this.pegs[r] = []; 
      for (let c = 0; c <= r; c++) { 
        this.pegs[r].push( 
          createVector(
            width / 2 - (r * this.spacingX) / 2 + c * this.spacingX,
          100 + r * this.spacingY
          )
        );
      }
    }
  }

  spawnBall() {
    this.balls.push({
      x: width / 2, // la pelota siempre aparece centrada arriba
      y: 50, // punto inicial de caída
      vx: 0, // velocidad horizontal inicial
      vy: 0, // velocidad vertical inicial
      settled: false, // indica si la pelota ya se quedó en un contenedor
      slot: 0 
    });
  }

  handleMainButton() {
    if (this.simulationState === "STOPPED" || this.simulationState === "PAUSED") {
      this.simulationState = "RUNNING";
      this.mainButton.html("Pausar");
      this.resetButton.hide();
    } 
    else if (this.simulationState === "RUNNING") {
      this.simulationState = "PAUSED";
      this.mainButton.html("Reanudar");
      this.resetButton.show();
    }
    else if (this.simulationState === "FINISHED") {
      this.resetSimulation();
      this.simulationState = "RUNNING";
      this.mainButton.html("Pausar");
    }
  }

  resetSimulation() {
    this.balls = [];
    this.generatedBalls = 0;
    this.totalGraficadas = 0;
    this.frameCountLocal = 0;
    this.histogramBins = Array(this.cols).fill(0);
    this.simulationState = "STOPPED";
    this.mainButton.html("Iniciar");
    this.resetButton.hide();
  }

  draw() {
    let gravityMultiplier = 1;
    if (this.generatedBalls > this.totalBalls) {
      gravityMultiplier = 1;
    }
    let gravityActual = this.gravityBase * gravityMultiplier;
    
    background(240, 255, 240);
    this.bias = this.biasSlider.value();
    let baseY = height - 100; // Línea de suelo del histograma

    // DIBUJAR LAS CLAVIJAS
    fill(0);
    noStroke();
    for (let fila of this.pegs) {
      for (let peg of fila) {
        circle(peg.x, peg.y, 6); 
      }
    }
    
    // GENERACIÓN DE PELOTAS
    if (this.simulationState === "RUNNING" && this.generatedBalls < this.totalBalls) {
      this.frameCountLocal++;
      if (this.frameCountLocal % this.spawnRate === 0) {
        this.spawnBall();
        this.generatedBalls++;
      }
    }

    // DETECTAR FINAL DE SIMULACIÓN
    if (
      this.simulationState === "RUNNING" &&
      this.generatedBalls >= this.totalBalls &&
      this.balls.length === 0
    ) {
      this.simulationState = "FINISHED";
      this.mainButton.html("Nueva simulación"); 
      this.resetButton.hide(); 
    }

    // RECORRIDO, COLISIONES Y DIBUJO DE PELOTAS
    if (this.simulationState !== "FINISHED") {
      for (let i = this.balls.length - 1; i >= 0; i--) {
        let ball = this.balls[i];

        if (this.simulationState === "RUNNING") {
          ball.vy += gravityActual;
          ball.x += ball.vx; 
          ball.y += ball.vy; 
          
          // Colisiones con clavijas
          for (let fila of this.pegs) {
            for (let peg of fila) {
              let d = dist(ball.x, ball.y, peg.x, peg.y);
              if (d < this.ballRadius + 3) {
                let probabilidadDerecha = 0.5 + (this.bias * 0.5); 
                let direccion = random(1) < probabilidadDerecha ? 1 : -1;
                
                // Corrección: Forzar el desvío físico inmediato para evitar loops de colisión estancados
                ball.vx = direccion * (this.spacingX / this.spacingY) * 2.2; 
                ball.vy = 1; 
                // Posicionar ligeramente hacia el lado elegido para romper la simetría forzada
                ball.x = peg.x + (direccion * 2); 
                ball.y = peg.y + this.ballRadius + 2; 
              }
            }
          }
          
          // CONTROL DE LLEGADA AL SUELO
          if (ball.y >= baseY) {
            let primera = this.pegs[this.rows - 1][0].x;
            let inicio = primera - this.spacingX / 2;
            let index = constrain(floor((ball.x - inicio) / this.spacingX), 0, this.cols - 1);
            
            this.totalGraficadas++;
            this.histogramBins[index]++; 
            this.balls.splice(i, 1);     
            continue;                    
          }
        }
              
        fill(0);
        noStroke();
        circle(ball.x, ball.y, this.ballRadius * 2);
      }
    }

    // HISTOGRAMA Y CÁLCULOS ESTADÍSTICOS
    let mean = this.getMean(this.histogramBins);
    let median = this.getMedian(this.histogramBins);
    let mode = this.getMode(this.histogramBins);
    let std = this.getStd(this.histogramBins, mean);
    let skew =
      mean - median > 0.3 ? "positivo" :
      mean - median < -0.3 ? "negativo" :
      "simétrico";
  
    this.drawHistogram(this.histogramBins);
    this.drawCurve(this.histogramBins);

    // Dibujar líneas de referencia estéticas adaptadas
    this.drawReferenceLines(mean, median, mode);
    this.drawStats(mean, std, mode, median, skew);

    // INFORMACIÓN EN PANTALLA
    fill(0);
    noStroke();
    textSize(18);
    textAlign(LEFT);

    text("Filas: " + this.rows, 130, 140);
    text("Clavijas: " + this.contarClavijas(), 130, 170);
    text("Pelotas en caída: " + this.balls.length, 130, 200);
    text("Total bolitas graficadas: " + this.totalGraficadas, 130, 230); 
    text("Sesgo Slider (Bias): " + this.bias, 260, 30);
  }
            
  contarClavijas() {
    let total = 0; 
    for (let fila of this.pegs) {
      total += fila.length; 
    }
    return total; 
  }

  // ESTADÍSTICAS 
  getMean(bins) {
    let sum = 0, total = 0;
    for (let i = 0; i < bins.length; i++) {
      sum += i * bins[i];
      total += bins[i];
    }
    return total === 0 ? 0 : sum / total;
  }

  getMedian(bins) {
    let total = bins.reduce((a, b) => a + b, 0);
    if (total === 0) return 0;

    let pos1 = Math.floor((total + 1) / 2);
    let pos2 = Math.floor((total + 2) / 2);

    let acum = 0;
    let m1 = null, m2 = null;

    for (let i = 0; i < bins.length; i++) {
      acum += bins[i];

      if (m1 === null && acum >= pos1) m1 = i;
      if (m2 === null && acum >= pos2) {
        m2 = i;
        break;
    }
  }

  return (m1 + m2) / 2;
  }

  getMode(bins) {
    let maxV = -1, idx = 0;
    for (let i = 0; i < bins.length; i++) {
      if (bins[i] > maxV) {
        maxV = bins[i];
        idx = i;
      }
    }
    return idx;
  }

  getStd(bins, mean) {
    let sum = 0, total = 0;
    for (let i = 0; i < bins.length; i++) {
      sum += bins[i] * pow(i - mean, 2);
      total += bins[i];
    }
    return total === 0 ? 0 : sqrt(sum / total);
  }

  // HISTOGRAMA NO NORMALIZADO (POR CANTIDAD ABSOLUTA)
  drawHistogram(bins) {
    let maxCount = 0;
    for (let i = 0; i < bins.length; i++) {
      if (bins[i] > maxCount) {
        maxCount = bins[i];
      }
    }  
    if (maxCount === 0) maxCount = 1;

    let scaleY = 150 / maxCount; 
    let baseY = height - 100;
    
    let colWidth = this.spacingX;
    let totalWidth = this.cols * colWidth;
    let inicioX = width / 2 - totalWidth / 2; 
    
    stroke(0);
    strokeWeight(1);
    line(inicioX, baseY, inicioX + totalWidth, baseY);
    
    let step = 1;

    for (let i = 0; i < bins.length; i++) {
      let h = bins[i] * scaleY;
      let x = inicioX + i * colWidth;

      fill(0, 200, 255, 120);
      noStroke();
      rect(x, baseY - h, colWidth - 2, h);

      if (bins[i] > 0 && this.cols <= 20) {
        fill(0);
        noStroke();
        textSize(18);
        textAlign(CENTER);
        let tx = x + colWidth / 2; 
        let ty = h < 15 ? baseY - h - 5 : baseY - h / 2 + 4;
        text(bins[i], tx, ty); 
      }
      
      if (i % step === 0 || i === bins.length - 1) {
        fill(50); 
        noStroke();
        textSize(18);
        textAlign(CENTER);
        
        let labelX = x + colWidth / 2; 
        let labelY = baseY + 18;       

        text(i, labelX, labelY);
        stroke(150);
        line(labelX, baseY, labelX, baseY + 4);
      }
    }
    
    stroke(0);
    line(0, baseY, width, baseY);
  }
 
  // Curva normal corregida matemáticamente y alineada al histograma NO NORMALIZADO
  drawCurve(bins) {
    let total = bins.reduce((a, b) => a + b, 0);
    if (total === 0) return;

    let mean = this.getMean(bins);
    let std = this.getStd(bins, mean);
    if (std === 0) std = 0.5; 

    let maxCount = 0;
    for (let i = 0; i < bins.length; i++) {
        if (bins[i] > maxCount) maxCount = bins[i];
    }
    if (maxCount === 0) maxCount = 1;

    let scaleY = 150 / maxCount; 
    let baseY = height - 100;

    let colWidth = this.spacingX;
    let totalWidth = this.cols * colWidth;
    let inicioX = width / 2 - totalWidth / 2; 

    noFill();
    stroke(0, 128, 96); // Verde esmeralda
    strokeWeight(3);

    beginShape();

    let getGaussianY = (iFloat) => {
        let exponente = -pow(iFloat - mean, 2) / (2 * pow(std, 2));
        let yNormal = (1 / (std * sqrt(TWO_PI))) * exp(exponente);
        let maxTheoreticalY = 1 / (std * sqrt(TWO_PI));
        let ratio = yNormal / maxTheoreticalY;
        let h = ratio * (maxCount * scaleY); 
        return baseY - h;
    };

    let xInicio = inicioX + colWidth / 2;
    curveVertex(xInicio, baseY); 
    curveVertex(xInicio, baseY); 

    let paso = 0.05; 
    for (let i = 0; i <= this.cols - 1; i += paso) {
        let x = inicioX + i * colWidth + colWidth / 2;
        let y = getGaussianY(i); 
        curveVertex(x, y);
    }

    let xFinal = inicioX + (this.cols - 1) * colWidth + colWidth / 2;
    let yFinal = getGaussianY(this.cols - 1);
    curveVertex(xFinal, yFinal);
    curveVertex(xFinal, baseY); 
    curveVertex(xFinal, baseY); 

    endShape();
  }

  // LÍNEAS DE REFERENCIA 
  drawReferenceLines(mean, median, mode) {
    let maxCount = 0;
    for (let i = 0; i < this.histogramBins.length; i++) {
      if (this.histogramBins[i] > maxCount) maxCount = this.histogramBins[i];
    }
    if (maxCount === 0) maxCount = 1;
    
    let scaleY = 150 / maxCount; 
    let baseY = height - 100;

    let primera = this.pegs[this.rows - 1][0].x;
    let inicioX = primera - this.spacingX / 2;
    let colWidth = this.spacingX;

    // Posiciones X reales calculadas sobre el lienzo
    let xMean = inicioX + mean * colWidth + colWidth / 2;
    let xMedian = inicioX + median * colWidth + colWidth / 2;
    let xMode = inicioX + mode * colWidth + colWidth / 2;

    // Función interna getHeight adaptada al arreglo dinámico
    let getHeight = (value) => {
      let i = floor(value);
      i = constrain(i, 0, this.histogramBins.length - 1);
      return baseY - this.histogramBins[i] * scaleY;
    }

    // Posiciones Y exactas según la altura del Bin
    let yMean = getHeight(mean);
    let yMedian = getHeight(median);
    let yMode = getHeight(mode);

    // Dibujar las líneas con la nueva estética y colores estilizados
    this.drawStatLine(xMean, baseY, yMean, "Media", [152, 193, 39], -35);
    this.drawStatLine(xMedian, baseY, yMedian, "Mediana", [255, 178, 85], 0);
    this.drawStatLine(xMode, baseY, yMode, "Moda", [0, 176, 190], 35);
  }
  
  // FUNCIÓN AUXILIAR REUTILIZABLE PARA EL RENDERIZADO ESTILIZADO
  drawStatLine(x, baseY, targetY, label, colorRGB, offsetLabelX) {
    // Si la barra es muy baja, le damos un mínimo visual a la línea para que la etiqueta no quede en el suelo
    let finalY = min(targetY, baseY - 20); 

    stroke(colorRGB[0], colorRGB[1], colorRGB[2]);
    strokeWeight(2);
    line(x, baseY, x, finalY);

    // Círculo decorativo en la punta de la línea
    fill(colorRGB[0], colorRGB[1], colorRGB[2]);
    noStroke();
    circle(x, finalY, 6);

    // Texto descriptivo con pequeños offsets para evitar colisiones visuales
    textSize(14);
    textAlign(CENTER);
    text(label, x + offsetLabelX, finalY - 8);
  }
  
  drawStats(m, s, mo, me, sk) {
    fill(0);
    noStroke();
    textAlign(LEFT);
    textSize(14);

    let x = width - 220;   

    textAlign(CENTER);
    text("MÓDULO 1", width / 2, 30);
    text("Media: " + nf(m, 1, 2), x, 40); 
    text("Desv. estándar: " + nf(s, 1, 2), x, 60);
    text("Moda: " + mo, x, 80); 
    text("Mediana: " + me, x, 100);
  }
}

// ARCHIVO ORIGINAL: modulo2.js
class Modulo2 extends ModuloBase {
  constructor() {
    super();
    
    // Variables de Estado Inicializadas en el Constructor 
    this.balls = []; // Bolitas en caída
    this.inputBalls = null; // Guardará el elemento del DOM input
    this.applyBallsBtn = null; // Botón para aplicar el cambio del input
    this.totalBalls = 700; // valor por defecto
    this.generatedBalls = 0; // contador de cuántas ya salieron
    this.cols = 12;       // número de contenedores
    this.rows = 5;        // número de filas de clavijas
    this.spacingX = width / this.cols;
    this.spacingY = 30;
    this.pegs = [];
    this.pausePoint = null;  

    this.running = false; // Bloqueado por defecto
    this.btn = null; 
    this.biasSlider = null; 

    // Color base ajustado a Verde Menta Pastel por si las bolitas lo usan
    this.r = 194; 
    this.g = 24; 
    this.b = 91; 

    // Reloj local estricto
    this.frameCountLocal = 0; 

    // Control de parada estricto al nacer el objeto
    this.simulationState = "STOPPED"; 
 
    // Creación de Elementos de la Interfaz (DOM)
    this.biasSlider = createSlider(-1, 1, 0, 0.01);
    this.mainButton = createButton("Iniciar");
    this.resetButton = createButton("Reiniciar Datos");

    // Input para cantidad de pelotas y su botón de aplicar
    this.inputBalls = createInput(this.totalBalls.toString(), "number");
    this.inputBalls.size(60);
    this.applyBallsBtn = createButton("Aplicar");
    this.applyBallsBtn.mousePressed(() => this.updateTotalBalls());

    // Asignación de funciones a los botones
    this.mainButton.mousePressed(() => this.handleMainButton());
    this.resetButton.mousePressed(() => this.resetSimulation());
    
    this.totalGraficadas = 0; 

    // Crear las posiciones de las clavijas
    for (let r = 0; r < this.rows; r++) {
      this.pegs[r] = [];
      for (let c = 0; c <= this.cols; c++) { 
        let x = width/2 - (this.cols-1)*this.spacingX/2 + c*this.spacingX; 
        let y = 150 + r*this.spacingY; 
        this.pegs[r].push(createVector(x, y));
      }
    }
    
    this.exit();
  }

  updateTotalBalls() {
    let value = parseInt(this.inputBalls.value());
    if (!isNaN(value) && value > 0) {
      this.totalBalls = value;
      if (this.simulationState === "FINISHED" && this.generatedBalls < this.totalBalls) {
        this.simulationState = "PAUSED";
        this.mainButton.html("Reanudar");
      }
    }
  }

  enter() {
    super.enter();
    this.simulationState = "STOPPED";
    this.running = false;
    this.balls = [];
    this.generatedBalls = 0;
    this.totalGraficadas = 0;
    this.frameCountLocal = 0;

    this.mainButton.html("Iniciar"); 
    this.mainButton.position(290, 40).show();
    this.resetButton.position(290, 70).hide(); 

    this.inputBalls.position(290, 100).show();
    this.inputBalls.value(this.totalBalls.toString()); 
    this.applyBallsBtn.position(360, 100).show();
  }

  exit() {
    super.exit();
    if (this.biasSlider) this.biasSlider.hide();
    if (this.mainButton) this.mainButton.hide();
    if (this.resetButton) this.resetButton.hide();
    if (this.inputBalls) this.inputBalls.hide();
    if (this.applyBallsBtn) this.applyBallsBtn.hide();
  }

  draw() {
    background(240, 255, 240); 

    // Dibujar clavijas
    noStroke();
    fill(0); 
    for (let r = 0; r < this.pegs.length; r++) {
      for (let p of this.pegs[r]) {
        ellipse(p.x, p.y, 5, 5); 
      }
    }

    let bias = this.biasSlider.value();
    let spacing = width / (this.cols + 1);

    // GENERAR NUEVAS BOLAS
    if (this.simulationState === "RUNNING" && this.generatedBalls < this.totalBalls) {
      this.frameCountLocal++; 
      
      if (this.frameCountLocal % 5 === 0) {
        let col = floor(random(this.cols));
        let xPos = spacing * (col + 1);

        this.balls.push({
          x: xPos,
          y: 0,
          row: 0 
        });

        this.generatedBalls++;
      }
    }
    
    // DETECTAR FINAL DE SIMULACIÓN
    if (
      this.simulationState === "RUNNING" &&
      this.generatedBalls >= this.totalBalls &&
      this.balls.length === 0
    ) {
      this.simulationState = "FINISHED";
      this.running = false;
      this.mainButton.html("Nueva simulación");
      this.resetButton.hide();
    }
    
    // Actualizar y dibujar bolas en tiempo real
    fill(this.r, this.g, this.b);
    for (let i = this.balls.length - 1; i >= 0; i--) {
      let b = this.balls[i];
      if (this.simulationState === "RUNNING") {
        if (b.row < this.rows) {
          let pegY = this.pegs[b.row][0].y;

          if (b.y >= pegY) {
            let direction = random() < map(bias, -1, 1, 0, 1) ? -1 : 1;
            b.x += direction * this.spacingX / 2;
            b.row++;
          }
        }
        b.y += 5;
      }
      ellipse(b.x, b.y, 8, 8);

      // Si la pelota ya llegó al suelo, la removemos del arreglo activo
      // pero incrementamos un contador global para que el histograma la guarde permanentemente.
      if (b.row >= this.rows && b.y >= height - 50) {
        if (!this.binsPersistentes) {
          this.binsPersistentes = Array(this.cols).fill(0);
        }
        let index = floor(b.x / this.spacingX);
        index = constrain(index, 0, this.cols - 1);
        this.binsPersistentes[index]++;
        this.totalGraficadas++;
        this.balls.splice(i, 1); // Se elimina de la animación, ya "cayó" al contenedor
      }
    }

    // Inicializar bins persistentes si no existen
    if (!this.binsPersistentes) {
      this.binsPersistentes = Array(this.cols).fill(0);
    }

    // El histograma 
    let maxVal = max(this.binsPersistentes) || 1; 
    let scaleY = 200 / maxVal;
    let baseY = height - 50;
    
    for (let i = 0; i < this.cols; i++) {
      let x = i * this.spacingX;
      let h = this.binsPersistentes[i] * scaleY;

      fill(255, 197, 211);         // Relleno ROSA PASTEL
      stroke(255, 181, 192);       // Borde ROSA BEBÉ
      strokeWeight(1);
      rect(x, baseY - h, this.spacingX - 2, h);
    }

    // Numeración del eje x
    stroke(0);
    strokeWeight(1);
    line(0, baseY, width, baseY);

    fill(0);
    noStroke();
    textAlign(CENTER);
    for (let i = 0; i < this.cols; i++) {
      let x = i * this.spacingX + this.spacingX / 2;
      text(i, x, baseY + 20);
    }

    // Dibujar valores arriba/dentro de cada barra basada únicamente en las caídas
    for (let i = 0; i < this.binsPersistentes.length; i++) {
      let h = this.binsPersistentes[i] * scaleY; 
      let x = i * this.spacingX + this.spacingX / 2;
      let y = baseY - h / 2; 

      if (h < 15) {
        y = baseY - h - 10;
      }
      text(this.binsPersistentes[i], x, y);
    }
    
    // Cálculos estadísticos matemáticos basados exclusivamente en datos reales guardados
    let mean = this.getMean(this.binsPersistentes);
    let mode = this.getMode(this.binsPersistentes);
    let median = this.getMedian(this.binsPersistentes);
    let std = this.getStd(this.binsPersistentes, mean);

    // Dibujar curva gaussiana
    noFill();
    stroke(0); 
    strokeWeight(2);

    beginShape();
    for (let px = 0; px < width; px += 2) {
      let x = px / this.spacingX;
      let y = this.gaussian(x, mean, std);
      let normalizedY = y / (this.gaussian(mean, mean, std) || 1);
      let scaledY = normalizedY * maxVal * scaleY; 
      let py = baseY - scaledY;
      vertex(px, py);
    }
    endShape();

    // Posiciones X de las líneas estadísticas
    let xMean = mean * this.spacingX;
    let xMedian = median * this.spacingX;
    let xMode = mode * this.spacingX;

    let getHeight = (value) => {
      let i = floor(value);
      i = constrain(i, 0, this.binsPersistentes.length - 1);
      return baseY - this.binsPersistentes[i] * scaleY;
    }

    let yMean = getHeight(mean);
    let yMedian = getHeight(median);
    let yMode = getHeight(mode);

    // Dibujar líneas estadísticas
    this.drawStatLine(xMean, baseY, yMean, "Media",  [152, 193, 39], -30);
    this.drawStatLine(xMedian, baseY, yMedian, "Mediana", [255, 178, 85], 0);
    this.drawStatLine(xMode, baseY, yMode, "Moda", [0, 176, 190], 30);
    

    // Renderizado de Textos Informativos en Pantalla
    fill(0);
    noStroke();
    textAlign(CENTER);
    textSize(14);
    text("Total bolas: " + this.totalBalls, width / 2, 40); 
    text("En caída activa: " + this.balls.length, width / 2, 60); 
    text("Graficadas : " + this.totalGraficadas, width / 2, 80);
    text("MÓDULO 2 ", width / 2, 20);
    
    textAlign(LEFT);
    text("Nº Bolas:", 225, 100);
    
    text("Media: " + nf(mean, 1, 2), 950, 10);
    text("Desv. estándar: " + nf(std, 1, 2), 950, 30);
    text("Moda: " + nf(mode,1,2), 950, 50);
    text("Mediana: " + nf(median,1,2), 950, 70);
  }

  // MÉTODOS CONTROLADORES DE EVENTOS
  handleMainButton() {
    if (this.simulationState === "STOPPED" || this.simulationState === "PAUSED") {
      this.simulationState = "RUNNING";
      this.running = true;
      this.mainButton.html("Pausar");
      this.resetButton.hide();
    } 
    else if (this.simulationState === "RUNNING") {
      this.simulationState = "PAUSED";
      this.running = false;
      this.mainButton.html("Reanudar");
      this.resetButton.show();
    }
    else if (this.simulationState === "FINISHED") {
      this.resetSimulation();
      this.simulationState = "RUNNING";
      this.running = true;
      this.mainButton.html("Pausar");
    }
  }

  resetSimulation() {
    this.balls = [];
    this.binsPersistentes = Array(this.cols).fill(0); // Limpiar gráfica al reiniciar
    this.generatedBalls = 0;
    this.totalGraficadas = 0;
    this.frameCountLocal = 0;
    this.running = false;
    this.simulationState = "STOPPED";
    this.mainButton.html("Iniciar");
    this.resetButton.hide();
  }

  // MÉTODOS MATEMÁTICOS
  gaussian(x, mean, std) {
    if (std === 0) return 0;
    return (1 / (std * sqrt(TWO_PI))) * exp(-0.5 * pow((x - mean) / std, 2));
  }
    
  drawStatLine(x, yStart, yEnd, label, col, offsetY = 0) { 
    push();
    stroke(col[0], col[1], col[2]);
    strokeWeight(2);
    line(x, yStart, x, yEnd);

    fill(col[0], col[1], col[2]);
    noStroke();
    ellipse(x, yStart, 8, 8);

    let textY = yEnd - 15 + offsetY; 
    let w = textWidth(label) + 12;
    let h = 22;

    fill(255);
    stroke(col[0], col[1], col[2]);
    rectMode(CENTER);
    rect(x, textY, w, h, 5);

    noStroke();
    fill(0);
    textAlign(CENTER);
    textSize(13);
    text(label, x, textY + 5);
    pop();
  }

  getBarTop(index, bins, scaleY, baseY) {
    let h = bins[index] * scaleY;
    return baseY - h;
  }
    
  getMean(bins) {
    let sum = 0; let total = 0; 
    for (let i = 0; i < bins.length; i++) {
      sum += i * bins[i]; total += bins[i]; 
    }
    return total === 0 ? 0 : sum / total; 
  }
    
  getMode(bins) {
    let maxVal = -1; let index = 0; 
    for (let i = 0; i < bins.length; i++) {
      if (bins[i] > maxVal) { maxVal = bins[i]; index = i; }
    }
    return index;
  }
    
  getMedian(bins) {
    let total = bins.reduce((a, b) => a + b, 0);
    let acc = 0;
    for (let i = 0; i < bins.length; i++) {
      acc += bins[i];
      if (acc >= total / 2) return i;
    }
    return 0;
  }
    
  getStd(bins, mean) {
    let sum = 0; let total = 0;
    for (let i = 0; i < bins.length; i++) {
      sum += bins[i] * pow(i - mean, 2); total += bins[i];
    }
    return total === 0 ? 0 : sqrt(sum / total);
  }
}

// ARCHIVO ORIGINAL: modulo3.js
class Modulo3 extends ModuloBase {

  constructor() {
    super();

    // Configuración para construir las clavijas
    this.rows = 15; // Valor por defecto
    this.pegs = []; // Guardará la distribución seleccionada (Triangular, Rectangular o Circular) con su estado activo/inactivo
    this.spacingX = 24; // Distancia horizontal estándar para el histograma
    this.spacingY = 20;
    
    // Variables de control de las pelotas
    this.balls = []; 
    this.totalBalls = 30; // Valor por defecto, cambiará con el input
    this.generatedBalls = 0;

    this.gravityBase = 0.4; 
    this.ballRadius = 6; 
    this.spawnRate = 5; 
    this.frameCountLocal = 0; 
    
    // Variables del Histograma y Estadística
    this.cols = this.rows + 1; 
    this.bias = 0;
    this.histogramBins = Array(this.cols).fill(0);
    
    // Controles de Interfaz (UI)
    this.biasSlider = createSlider(-1, 1, 0, 0.01).position(260, 50);
    this.biasSlider.hide();

    // Selector para el tipo de forma de las clavijas
    this.shapeSelect = createSelect().position(430, 35);
    this.shapeSelect.option("Triangular");
    this.shapeSelect.option("Rectangular");
    this.shapeSelect.option("Circular");
    this.shapeSelect.changed(() => {
      this.actualizarEstructura();
    });
    this.shapeSelect.hide();

    // Input para que el usuario elija la cantidad de pelotas
    this.ballInput = createInput('30', 'number').position(130, 90);
    this.ballInput.size(60);
    this.ballInput.hide();

    // Input para que el usuario elija la cantidad de filas (capas)
    this.rowsInput = createInput('15', 'number').position(130, 120);
    this.rowsInput.size(60);
    // Escucha cambios inmediatos para actualizar la estructura visual de fondo
    this.rowsInput.input(() => this.actualizarEstructuraDesdeUI()); 
    this.rowsInput.hide();
    
    // Control de parada
    this.simulationState = "STOPPED"; 
 
    // Botones
    this.mainButton = createButton("Iniciar").position(260, 80);
    this.mainButton.mousePressed(() => this.handleMainButton());

    this.resetButton = createButton("Reiniciar Datos").position(340, 80);
    this.resetButton.mousePressed(() => this.resetSimulation());
    
    this.mainButton.hide();
    this.resetButton.hide();
    
    this.totalGraficadas = 0; 

    this.exit();
  }
  
  enter() {
    super.enter();
    if (this.biasSlider) this.biasSlider.show();
    if (this.shapeSelect) this.shapeSelect.show();
    if (this.mainButton) this.mainButton.show();
    if (this.ballInput) this.ballInput.show();
    if (this.rowsInput) this.rowsInput.show(); 
    this.actualizarEstructura();
  }

  exit() {
    super.exit();
    if (this.biasSlider) this.biasSlider.hide();
    if (this.shapeSelect) this.shapeSelect.hide();
    if (this.mainButton) this.mainButton.hide();
    if (this.resetButton) this.resetButton.hide();
    if (this.ballInput) this.ballInput.hide();
    if (this.rowsInput) this.rowsInput.hide(); 
  }

  //  Lee el input de filas, valida el dato y actualiza la estructura
  actualizarEstructuraDesdeUI() {
    let userRows = parseInt(this.rowsInput.value());
    if (!isNaN(userRows) && userRows > 0) {
      this.rows = userRows;
      this.actualizarEstructura();
    }
  }

  // Método intermedio para recalcular columnas y limpiar simulación al cambiar de forma o filas
  actualizarEstructura() {
    let forma = this.shapeSelect.value();
    if (forma === "Triangular") {
      this.cols = this.rows + 1;
    } else if (forma === "Rectangular") {
      this.cols = this.rows; 
    } else if (forma === "Circular") {
      this.cols = 13; 
    }
    
    this.calcularClavijas();
    this.resetSimulation();
  }

  calcularClavijas() {
    this.pegs = []; 
    let forma = this.shapeSelect.value();

    if (forma === "Triangular") {
      for (let r = 0; r < this.rows; r++) { 
        this.pegs[r] = []; 
        for (let c = 0; c <= r; c++) { 
          this.pegs[r].push({
            pos: createVector(width / 2 - (r * this.spacingX) / 2 + c * this.spacingX,
          100 + r * this.spacingY),
            active: true
          });
        }
      }
    } 
    else if (forma === "Rectangular") {
      let anchoTotal = (this.rows - 1) * this.spacingX;
      for (let r = 0; r < this.rows; r++) {
        this.pegs[r] = [];
        for (let c = 0; c < this.rows; c++) {
          this.pegs[r].push({
            pos: createVector((width / 2 - anchoTotal / 2) + c * this.spacingX, 100 + r * this.spacingY),
            active: true
          });
        }
      }
    } 
    else if (forma === "Circular") {
      let centroX = width / 2;
      let centroY = 240; 
      let maxRadio = 130;
      let pasosRadio = this.rows; 

      for (let r = 0; r < pasosRadio; r++) {
        this.pegs[r] = [];
        let radioActual = map(r, 0, pasosRadio - 1, 15, maxRadio);
        let numClavijasAnillo = floor(map(radioActual, 15, maxRadio, 4, 28)); 

        for (let c = 0; c < numClavijasAnillo; c++) {
          let angulo = map(c, 0, numClavijasAnillo, 0, TWO_PI);
          let px = centroX + cos(angulo) * radioActual;
          let py = centroY + sin(angulo) * radioActual;
          this.pegs[r].push({
            pos: createVector(px, py),
            active: true
          });
        }
      }
    }
  }

  mousePressed() {
    let clickRadius = 12; 
    for (let fila of this.pegs) {
      for (let peg of fila) {
        let d = dist(mouseX, mouseY, peg.pos.x, peg.pos.y);
        if (d < clickRadius) {
          peg.active = !peg.active; 
          return; 
        }
      }
    }
  }

  spawnBall() {
    this.balls.push({
      x: width / 2, 
      y: 50, 
      vx: 0, 
      vy: 0, 
      settled: false, 
      slot: 0 
    });
  }

  handleMainButton() {
    if (this.simulationState === "STOPPED" || this.simulationState === "PAUSED") {
      
      // Validar input de pelotas
      let userBalls = parseInt(this.ballInput.value());
      this.totalBalls = (!isNaN(userBalls) && userBalls > 0) ? userBalls : 30;

      // Asegurar que las filas estén bien procesadas al iniciar
      this.actualizarEstructuraDesdeUI();

      this.simulationState = "RUNNING";
      this.mainButton.html("Pausar");
      this.resetButton.hide();
    } 
    else if (this.simulationState === "RUNNING") {
      this.simulationState = "PAUSED";
      this.mainButton.html("Reanudar");
      this.resetButton.show();
    }
    else if (this.simulationState === "FINISHED") {
      this.resetSimulation();
      
      let userBalls = parseInt(this.ballInput.value());
      this.totalBalls = (!isNaN(userBalls) && userBalls > 0) ? userBalls : 30;
      
      this.actualizarEstructuraDesdeUI();

      this.simulationState = "RUNNING";
      this.mainButton.html("Pausar");
    }
  }

  resetSimulation() {
    this.balls = [];
    this.generatedBalls = 0;
    this.totalGraficadas = 0;
    this.frameCountLocal = 0;
    this.histogramBins = Array(this.cols).fill(0);
    this.simulationState = "STOPPED";
    this.mainButton.html("Iniciar");
    this.resetButton.hide();
  }

  getInicioHistogramaX() {
    let forma = this.shapeSelect.value();
    if (forma === "Triangular") {
      return this.pegs[this.rows - 1][0].pos.x - this.spacingX / 2;
    } else if (forma === "Rectangular") {
      return this.pegs[0][0].pos.x - this.spacingX / 2;
    } else {
      return this.pegs[this.rows - 1][0].pos.x - this.spacingX;
    }
  }

  draw() {
    strokeWeight(1);

    let gravityMultiplier = 1;
    if (this.generatedBalls > this.totalBalls) gravityMultiplier = 1;

    
    let gravityActual = this.gravityBase * gravityMultiplier;
    
    background(240, 255, 240);
    this.bias = this.biasSlider.value();
    let baseY = height - 100; 

    // DIBUJAR LAS CLAVIJAS
    noStroke();
    for (let fila of this.pegs) {
      for (let peg of fila) {
        if (peg.active) {
          fill(0); 
          fill(220, 50, 50, 120);
          circle(peg.pos.x, peg.pos.y, 8);; 
        } else {
          fill(230, 80, 80, 70); 
          circle(peg.pos.x, peg.pos.y, 4); 
        }
      }
    }
    
    // GENERACIÓN DE PELOTAS
    if (this.simulationState === "RUNNING" && this.generatedBalls < this.totalBalls) {
      this.frameCountLocal++;
      if (this.frameCountLocal % this.spawnRate === 0) {
        this.spawnBall();
        this.generatedBalls++;
      }
    }

    // DETECTAR FINAL DE SIMULACIÓN
    if (
      this.simulationState === "RUNNING" &&
      this.generatedBalls >= this.totalBalls &&
      this.balls.length === 0
    ) {
      this.simulationState = "FINISHED";
      this.mainButton.html("Nueva simulación"); 
      this.resetButton.hide(); 
    }

    // RECORRIDO, COLISIONES Y DIBUJO DE PELOTAS
    if (this.simulationState !== "FINISHED") {
      for (let i = this.balls.length - 1; i >= 0; i--) {
        let ball = this.balls[i];

        if (this.simulationState === "RUNNING") {
          ball.vy += gravityActual;
          ball.x += ball.vx; 
          ball.y += ball.vy; 
          
          for (let fila of this.pegs) {
            for (let peg of fila) {
              if (!peg.active) continue;

              let d = dist(ball.x, ball.y, peg.pos.x, peg.pos.y);
              if (d < this.ballRadius + 3) {
                let probabilidadDerecha = 0.5 + (this.bias * 0.5); 
                let direccion = random(1) < probabilidadDerecha ? 1 : -1;
                
                ball.x = peg.pos.x; 
                ball.vx = direccion * 2.0; 
                ball.vy = 1; 
                ball.y = peg.pos.y + this.ballRadius + 2; 
              }
            }
          }
          
          if (ball.y >= baseY) {
            let inicio = this.getInicioHistogramaX();
            let index = constrain(floor((ball.x - inicio) / this.spacingX), 0, this.cols - 1);
            
            this.totalGraficadas++;
            this.histogramBins[index]++; 
            this.balls.splice(i, 1);     
            continue;                    
          }
        }
              
        fill(0);
        noStroke();
        circle(ball.x, ball.y, this.ballRadius * 2);
      }
    }

    // HISTOGRAMA Y CÁLCULOS ESTADÍSTICOS
    let mean = this.getMean(this.histogramBins);
    let median = this.getMedian(this.histogramBins);
    let mode = this.getMode(this.histogramBins);
    let std = this.getStd(this.histogramBins, mean);
    let skew = mean - median > 0.3 ? "positivo" : mean - median < -0.3 ? "negativo" : "simétrico";
  
    this.drawHistogram(this.histogramBins);
    this.drawCurve(this.histogramBins);
    this.drawReferenceLines(mean, median, mode);
    this.drawStats(mean, std, mode, median, skew);

    // INFORMACIÓN EN PANTALLA
    fill(0);
    noStroke();
    textSize(14);
    textAlign(LEFT);

    text("Filas/Capas: " + this.rows, 130, 140);
    text("Clavijas Activas: " + this.contarClavijas(), 130, 170);
    text("Pelotas en caída: " + this.balls.length, 130, 200);
    text("Total bolitas graficadas: " + this.totalGraficadas, 130, 230); 
    text("Sesgo Slider (Bias): " + this.bias, 260, 30);
    
    // Etiquetas descriptivas para los cuadros numéricos en pantalla
    textSize(12);
    text("Cant. Filas:", 50, 114);
    text("Cant. Pelotas:", 50, 84);
  }
          
  contarClavijas() {
    let total = 0; 
    for (let fila of this.pegs) {
      for (let peg of fila) {
        if (peg.active) total++; 
      }
    }
    return total; 
  }

  // ESTADÍSTICAS 
  getMean(bins) {
    let sum = 0, total = 0;
    for (let i = 0; i < bins.length; i++) {
      sum += i * bins[i];
      total += bins[i];
    }
    return total === 0 ? 0 : sum / total;
  }

  getMedian(bins) {
    let total = bins.reduce((a, b) => a + b, 0);
    if (total === 0) return 0;

    let pos1 = Math.floor((total + 1) / 2);
    let pos2 = Math.floor((total + 2) / 2);

    let acum = 0;
    let m1 = null, m2 = null;

    for (let i = 0; i < bins.length; i++) {
      acum += bins[i];

      if (m1 === null && acum >= pos1) m1 = i;
      if (m2 === null && acum >= pos2) {
        m2 = i;
        break;
    }
  }
    return (m1 + m2) / 2;
  }

  getMode(bins) {
    let maxV = -1, idx = 0;
    for (let i = 0; i < bins.length; i++) {
      if (bins[i] > maxV) {
        maxV = bins[i];
        idx = i;
      }
    }
    return idx;
  }

  getStd(bins, mean) {
    let sum = 0, total = 0;
    for (let i = 0; i < bins.length; i++) {
      sum += bins[i] * pow(i - mean, 2);
      total += bins[i];
    }
    return total === 0 ? 0 : sqrt(sum / total);
  }

  drawHistogram(bins) {
    let total = bins.reduce((a, b) => a + b, 0);
    if (total === 0) total = 1;
    let maxPercent = 0;
    for (let i = 0; i < bins.length; i++) {
      let percent = bins[i] / total;
      if (percent > maxPercent) maxPercent = percent;
    }  
    if (maxPercent === 0) maxPercent = 1;

    let scaleY = 150 / maxPercent; 
    let baseY = height - 100;
    
    let inicioX = this.getInicioHistogramaX();
    let colWidth = this.spacingX;
    
    stroke(0);
    strokeWeight(1);
    line(inicioX, baseY, inicioX + this.cols * colWidth, baseY);
    
    let step = 1;
    if (this.cols > 12) step = 2;
    if (this.cols > 25) step = 5;
    if (this.cols > 50) step = 10;

    for (let i = 0; i < bins.length; i++) {
      let porcentaje = bins[i] / total;
      let h = porcentaje * scaleY;
      let x = inicioX + i * colWidth;

      fill(0, 200, 255, 120);
      noStroke();
      rect(x, baseY - h, colWidth - 2, h);

      if (bins[i] > 0 && this.cols <= 20) {
        fill(0);
        noStroke();
        textSize(14);
        textAlign(CENTER);
        let tx = x + colWidth / 2; 
        let ty = h < 15 ? baseY - h - 5 : baseY - h / 2 + 4;
        text(bins[i], tx, ty);
      }
      
      if (i % step === 0 || i === bins.length - 1) {
        fill(50); 
        noStroke();
        textSize(14);
        textAlign(CENTER);
        
        let labelX = x + colWidth / 2; 
        let labelY = baseY + 18;       

        text(i, labelX, labelY);
        stroke(150);
        line(labelX, baseY, labelX, baseY + 4);
      }
    }
    
    stroke(0);
    line(0, baseY, width, baseY);
  }

  drawCurve(bins) {
    let total = bins.reduce((a, b) => a + b, 0);
    if (total === 0) return;

    let mean = this.getMean(bins);
    let std = this.getStd(bins, mean);
    if (std === 0) std = 0.5; 

    let maxPercent = 0;
    for (let i = 0; i < bins.length; i++) {
        let percent = bins[i] / total;
        if (percent > maxPercent) maxPercent = percent;
    }
    if (maxPercent === 0) maxPercent = 1;

    let scaleY = 150 / maxPercent; 
    let baseY = height - 100;

    let inicioX = this.getInicioHistogramaX();
    let colWidth = this.spacingX;

    noFill();
    stroke(0, 128, 96); 
    strokeWeight(3);

    beginShape();

    let getGaussianY = (iFloat) => {
        let exponente = -pow(iFloat - mean, 2) / (2 * pow(std, 2));
        let yNormal = (1 / (std * sqrt(TWO_PI))) * exp(exponente);
        let maxTheoreticalY = 1 / (std * sqrt(TWO_PI));
        let ratio = yNormal / maxTheoreticalY;
        let h = ratio * (maxPercent * scaleY);
        return baseY - h;
    };

    let xInicio = inicioX + colWidth / 2;
    curveVertex(xInicio, baseY); 
    curveVertex(xInicio, baseY); 

    let paso = 0.05; 
    for (let i = 0; i <= this.cols - 1; i += paso) {
        let x = inicioX + i * colWidth + colWidth / 2;
        let y = getGaussianY(i); 
        curveVertex(x, y);
    }

    let xFinal = inicioX + (this.cols - 1) * colWidth + colWidth / 2;
    let yFinal = getGaussianY(this.cols - 1);
    curveVertex(xFinal, yFinal);
    curveVertex(xFinal, baseY); 
    curveVertex(xFinal, baseY); 

    endShape();
  }

  drawReferenceLines(mean, median, mode) {
    let baseY = height - 100;
    let topY = baseY - 170;

    let inicioX = this.getInicioHistogramaX();
    let colWidth = this.spacingX;

    let meanX = inicioX + mean * colWidth + colWidth / 2;
    let medianX = inicioX + median * colWidth + colWidth / 2;
    let modeX = inicioX + mode * colWidth + colWidth / 2;

    textAlign(CENTER);
    textSize(12);

    stroke(255, 140, 0);       
    strokeWeight(2);
    line(meanX, topY, meanX, baseY);
    noStroke();
    fill(255, 140, 0);
    text("Media", meanX, topY - 8);

    stroke(0, 180, 0);       
    strokeWeight(2);
    line(medianX, topY, medianX, baseY);
    noStroke();
    fill(0, 180, 0);
    text("Mediana", medianX, topY - 22);

    stroke(142, 69, 133);       
    strokeWeight(2);
    line(modeX, topY, modeX, baseY);
    noStroke();
    fill(142, 69, 133);
    text("Moda", modeX, topY - 36);
  }
  
  drawStats(m, s, mo, me, sk) {
    fill(0);
    noStroke();
    textAlign(LEFT);
    textSize(14);

    let x = width - 220;   

    textAlign(CENTER);
    text("MÓDULO 3", width / 2, 30);
    textAlign(LEFT);
    text("Media: " + nf(m, 1, 2), x, 40); 
    text("Desv. estándar: " + nf(s, 1, 2), x, 60);
    text("Moda: " + mo, x, 80); 
    text("Mediana: " + me, x, 100);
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
  const estilo = document.createElement('style');
  estilo.textContent = `
body {
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #f5f5f5;
  font-family: Arial, sans-serif;
}

canvas {
  display: block;
}
`;
  document.head.appendChild(estilo);
}

// ============================================================
// AJUSTE AL ANCHO DE LA PÁGINA (2026)
// Reduce la vista cuando el panel es más angosto que la simulación
// y corrige la posición del ratón. No cambia la física.
// ============================================================
{
  const ANCHO = 1300; // ancho original en píxeles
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
