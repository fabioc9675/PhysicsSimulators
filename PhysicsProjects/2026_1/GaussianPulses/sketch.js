/*************************************************************
 ******** Pulsos Gaussianos Unidimensionales en el vacío ************************
 *************************************************************
 ** Autor: Jose Daniel Villada Godoy                        **
 ** Autor: Tomás Gómez Zuleta                               **
 ** Institución: Universidad de Antioquia                   **
 ** Curso: Laboratorio avanzado 3  2026-1                   **
 *************************************************************
 ** Dependencias (librerías):
 **  - p5.js (CDN): https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js
 ** - Math.js (nativa en JS)
**************************************************************
 *************************************************************/


        // --- PARÁMETROS GLOBALES ---
        const N = 500; 
        let ex = new Array(N).fill(0); 
        let hy = new Array(N).fill(0); 
        let ca = new Array(N).fill(1);
        let cb = new Array(N).fill(1);
        let epsProfile = new Array(N).fill(1);
        let timeStep = 0;
        let running = true;

        // Variables dinámicas desde la interfaz
        let params = { eps_val: 4, sigma: 40, f: 700, m: 5 };

        const margenX = 45;
        const margenY = 40;

        // Interfaz grafica
        function updateVal(key, val) {
            params[key] = parseFloat(val);
            document.getElementById('disp_' + key).value = params[key];
            
            // Si cambian las propiedades del medio, recalcular los coeficientes
            if (key === 'eps_val' || key === 'sigma') {
                recalcularMedio();
            }
        }

        function togglePause() { 
            running = !running; 
        }

        function resetSim() {
            ex.fill(0);
            hy.fill(0);
            timeStep = 0;
            running = true;
            recalcularMedio();
        }

        function recalcularMedio() {
            // Convertir mS/m del slider a S/m para la fórmula
            let sigma_real = params.sigma / 1000.0; 
            
            for (let i = 0; i < N; i++) {
                if (i >= N / 2) {
                    epsProfile[i] = params.eps_val;
                    ca[i] = (1 - sigma_real / 2) / (1 + sigma_real / 2);
                    cb[i] = (1 / params.eps_val) / (1 + sigma_real / 2);
                } else {
                    epsProfile[i] = 1; 
                    ca[i] = 1;
                    cb[i] = 1;
                }
            }
        }

        function updateStats() {
            let mid = Math.floor(N / 2);
            document.getElementById('stat_Ex').innerText = ex[mid].toFixed(3);
            document.getElementById('stat_Hy').innerText = hy[mid].toFixed(3);
            document.getElementById('stat_f').innerText = params.f.toFixed(1);
        }

        function setup() {
            let container = document.getElementById('sim-container');
            let w = container.clientWidth || 800; 
            let h = container.clientHeight || 600;
            
            let cnv = createCanvas(w, h);
            cnv.parent('sim-container');
            resetSim();
        }
        
        function windowResized() {
            let container = document.getElementById('sim-container');
            let rect = container.getBoundingClientRect();
            resizeCanvas(rect.width, rect.height);
        }

        function draw() {
            background(245);
            if (running) {
                for (let step = 0; step < params.m; step++) {
                    for (let i = 0; i < N - 1; i++) {
                        hy[i] = hy[i] + (ex[i] - ex[i + 1]);
                    }
                    for (let i = 1; i < N; i++) {
                        ex[i] = ca[i] * ex[i] + cb[i] * (hy[i - 1] - hy[i]);
                    }
                    // Fuente sinusoidal con la frecuencia ajustada por el slider
                    let freq_factor = (params.f / 700) * 0.1;
                    ex[0] = Math.sin(freq_factor * timeStep);
                    timeStep++;
                }
                updateStats();
            }

            // 2. VISUALIZACIÓN
            dibujarEjes();
            dibujarPerfilMedio();
            dibujarOnda(ex, color(0, 0, 255));      
            dibujarOnda(hy, color(255, 165, 0));   
            dibujarLeyenda();
        }

        function dibujarOnda(datos, colorOnda) {
            noFill();
            stroke(colorOnda);
            strokeWeight(2);
            beginShape();

            for (let i = 0; i < N; i++) {
                let xPos = map(i, 0, N, margenX, width - margenX);
                let yPos = map(datos[i], -1.5, 1.5, height - margenY, margenY);
                vertex(xPos, yPos);
            }
            endShape();
        }
        function dibujarPerfilMedio() {
          
            let xFrontera = map(Math.floor(N / 2), 0, N, margenX, width - margenX);
            stroke(100, 150); // Color gris semitransparente
            strokeWeight(1.5);
            drawingContext.setLineDash([5, 5]); // Trazo punteado para la frontera
            line(xFrontera, margenY, xFrontera, height - margenY);
            drawingContext.setLineDash([]); 
        }


        function dibujarEjes() {
            stroke(0);
            strokeWeight(1);
            
            // Eje X (Centro)
            let yCero = map(0, -1.5, 1.5, height - margenY, margenY);
            line(margenX, yCero, width - margenX, yCero);
            
            // Marco del gráfico
            noFill();
            rect(margenX, margenY, width - 2 * margenX, height - 2 * margenY);
            
            // Textos y etiquetas
            fill(0);
            noStroke();
            textSize(12); 
            textAlign(CENTER, CENTER);
            text("Paso Temporal: " + timeStep, width / 2, margenY / 2);
            
            // Etiqueta Eje Y rotada
            push();
            translate(margenX / 3, height / 2);
            rotate(-HALF_PI);
            text("Amplitud del Campo", 0, 0);
            pop();
        }

        function dibujarLeyenda() {
            let xLeyenda = margenX + 10;
            let yLeyenda = margenY + 10;
            
            // Caja de fondo
            fill(255, 255, 255, 200);
            stroke(0);
            strokeWeight(1);
            rect(xLeyenda, yLeyenda, 120, 50);
            
            noStroke();
            fill(0);
            textAlign(LEFT, CENTER);
            textSize(14); 
            
            // Ítem Permitividad relativa
            fill(150);
            rect(xLeyenda + 10, yLeyenda + 12, 12, 3);
            fill(0);
            text("ε = " + params.eps_val, xLeyenda + 30, yLeyenda + 13);
            
            // Ítem Conductividad
            fill(150);
            rect(xLeyenda + 10, yLeyenda + 32, 12, 3);
            fill(0);
            text("σ = " + params.sigma, xLeyenda + 30, yLeyenda + 33);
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
/* ESTILOS (CSS) */
        html, body { 
            margin: 0; 
            padding: 0; 
            height: 100%; 
            width: 100%; 
        }

        body { 
            margin: 0; 
            padding: 0; 
            font-family: 'Segoe UI', sans-serif; 
            background-color: #f0f2f5; 
            height: 100%; width: 100%; 
            overflow: hidden;
             display: flex; 
            }

        #sidebar { 
            width: 320px; 
            min-width: 320px; 
            background: #ffffff; 
            border-right: 1px solid #ddd; 
            display: flex; flex-direction: column; 
            padding: 20px; box-sizing: border-box; 
            z-index: 10; overflow-y: auto; 
            height: 100%; 
        }

        #sim-container { 
            flex: 1 1 auto; 
            min-width: 0; 
            height: 100%; 
            background-color: #e9ecef; 
            display: flex; align-items: center; 
            justify-content: center; 
            overflow: hidden; 
        }

        #sim-container canvas { 
        display: block; 
        height: 100%;
    }

        h2 { 
            margin-top: 0; 
            color: #2c3e50; 
            font-size: 1.2rem; 
        }

        .control-group { 
            margin-bottom: 15px; 
            background: #f8f9fa; 
            padding: 10px; 
            border-radius: 6px; 
            border: 1px solid #dee2e6; 
        }

        label { 
            display: block; 
            font-size: 0.85rem; 
            font-weight: 600; 
            color: #495057; 
            margin-bottom: 5px; 
        }

        .row { 
            display: flex; 
            gap: 10px; 
            align-items: center; 
        }

        input[type="range"] { flex-grow: 1; }
        input[type="number"] { width: 60px; 
            padding: 4px; 
            border: 1px solid #ced4da; 
            border-radius: 4px; }

        button { 
            width: 100%; 
            padding: 12px; 
            margin-top: 5px; 
            border: none; 
            border-radius: 6px; 
            cursor: pointer; 
            font-weight: 600; 
            color: white; 
            transition: 0.2s; 
        }

        .btn-start { background-color: #0A5E35; }
        .btn-start:hover { background-color: #0A5E35; }
        .btn-pause { background-color: #6c757d; }
        .btn-pause:hover { background-color: #5c636a; }
        .stats { margin-top: auto; font-size: 0.9rem; color: #666; background: #e2e3e5; padding: 10px; border-radius: 6px; }
        #sim-container canvas { display: block; }

        /* Cambio del estilo predeterminado de la barra deslizante (Compatible con Chrome, Safari, Edge y Opera) */

        input[type="range"] {
        -webkit-appearance: none; /* Quita el diseño por defecto */
        appearance: none;
        background: #dee2e6;       /* Color gris de la barra de fondo */
        height: 6px;               /* Grosor de la barra */
        border-radius: 5px;
        outline: none;
        }

        /* Personalización del boton deslizante */
        input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: rgb(0, 150, 115); 
        cursor: pointer;
        transition: background 0.2s ease;
        border: 2px solid #ffffff;    
        box-shadow: 0 1px 3px rgba(0,0,0,0.3);
        }

        /* Para Firefox */
        input[type="range"]::-moz-range-thumb {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: rgb(0, 150, 115); 
        cursor: pointer;
        transition: background 0.2s ease;
        border: 2px solid #ffffff;
        box-shadow: 0 1px 3px rgba(0,0,0,0.3);
        }

        /* Efecto al pasar el cursor */
        input[type="range"]::-webkit-slider-thumb:hover, 
        input[type="range"]::-webkit-slider-thumb:active {
        background: rgb(10, 94, 53); 
        }

        input[type="range"]::-moz-range-thumb:hover,
        input[type="range"]::-moz-range-thumb:active {
        background: rgb(10, 94, 53); 
        }
`;
  document.head.appendChild(estilo);
  document.body.insertAdjacentHTML('beforeend', `
<div id="sidebar">
        <h2>Pulsos Gaussianos Unidimensionales en medios materiales</h2>
        
        <div class="control-group">
            <label>Permitividad relativa del medio dielectrico ε</label>
            <div class="row">
                <input type="range" min="1" max="100" step="1" value="4" oninput="updateVal('eps_val', this.value)">
                <input type="number" id="disp_eps_val" value="4" readonly>
            </div>
        </div>

        <div class="control-group">
            <label>Conductividad electrica σ [mS/m]</label>
            <div class="row">
                <input type="range" min="1" max="100" step="0.5" value="40" oninput="updateVal('sigma', this.value)">
                <input type="number" id="disp_sigma" value="40" readonly>
            </div>
        </div>

        <div class="control-group">
            <label>Frecuencia f [MHz]</label>
            <div class="row">
                <input type="range" min="0.0" max="1000" step="0.1" value="700" oninput="updateVal('f', this.value)">
                <input type="number" id="disp_f" value="700" readonly>
            </div>
        </div>

        <div class="control-group">
            <label>Pasos temporales</label>
            <div class="row">
                <input type="range" min="0.0" max="20" step="1" value="5" oninput="updateVal('m', this.value)">
                <input type="number" id="disp_m" value="5" readonly>
            </div>
        </div>

        <button class="btn-start" onclick="resetSim()">Reiniciar Simulación</button>
        <button class="btn-pause" onclick="togglePause()">Pausar / Reanudar</button>

        <div class="stats">
            <strong>Datos en Vivo:</strong><br>
            <span style="color: #0000FF; font-size: 1.1em;">■</span> Campo Eléctrico (Ex): <span id="stat_Ex">0.000</span> V/m<br>
            <span style="color: #FFA500; font-size: 1.1em;">■</span> Campo Magnético (Hy): <span id="stat_Hy">0.000</span> A/m<br>
            Frecuencia (f): <span id="stat_f">700</span> MHz 
        </div>
    </div>

    <div id="sim-container"></div>
`);
}
