/* ***********************************************************
 * ******* SIMULACIÓN LABORATORIO AVANZADO 3 *****************
 * ***********************************************************
 * * Autores: Kevin Albeiro Zapata Ciro                         *
 * * Institución: Universidad de Antioquia                   *
 * * Curso: Laboratorio avanzado III                         *
 * ***********************************************************/


// creacion de las variables generales que se usaran en la simulacion,
// como el tamaño del canvas, el radio del disco, el arreglo de los proyectiles,
// los controles y las variables de la simulacion como omega y la direccion del hemisferio (1 norte, -1 sur)
let canvasW = 520, canvasH = 420;
let diskR;
let projectiles = [];
let completedProjectile = null;
let omegaSlider, v0Slider, dirSlider, hemisphereCheckbox, launchBtn, clearBtn;
let omega = 0.02;
let toNorth = 1;

// setup de la simulacion, donde se crea el canvas,
// se definen los controles y se asignan las funciones a los botones y sliders
function setup() {
  // se selecciona el contenedor del canvas y se crea el canvas principal
  const container = select('#canvas-row');
  const mainCanvas = createCanvas(canvasW*2 + 18, canvasH + 180);
  mainCanvas.parent('canvas-row');

  // se calcula el radio del disco en base al tamaño del canvas
  diskR = min(canvasW, canvasH) * 0.42;

  // se selecciona el contenedor de los controles y se crean los botones y sliders para controlar la simulacion
  const ctrl = select('#controls');
  ctrl.html('');

  // boton para lanzar un nuevo proyectil, que llama a la funcion launchProjectile al ser presionado
  launchBtn = createButton('Lanzar');
  launchBtn.parent('controls');
  launchBtn.class('control');
  launchBtn.mousePressed(()=>launchProjectile());

  // boton para reiniciar la simulacion, que limpia los proyectiles y el proyectil completado al ser presionado
  clearBtn = createButton('Reiniciar');
  clearBtn.parent('controls');
  clearBtn.class('control');
  clearBtn.mousePressed(()=>{ projectiles=[]; completedProjectile=null; });

  // control para la velocidad angular omega, con un slider que va de 0 a 1.0 y muestra su valor actual
  let c1 = createDiv().parent('controls');
  c1.class('control');
  createSpan('Velocidad angular ω').parent(c1);

  // se muestra el valor actual de omega con un span, que se actualiza cada vez que se mueve el slider
  let omegaVal = createSpan(nf(omega, 1, 3)); omegaVal.class('value');
  omegaVal.parent(c1);

  // se crea el slider para controlar omega, con un rango de 0 a 1.0 y un paso de 0.001
  omegaSlider = createSlider(0,1.0,omega,0.001);
  omegaSlider.parent(c1);
  omegaSlider.input(()=>{ omega = omegaSlider.value(); omegaVal.html(nf(omega,1,3)); });

  // control para la velocidad inicial v0, con un slider que va de 0.5 a 6.0 y muestra su valor actual
  let c2 = createDiv().parent('controls');
  c2.class('control');
  createSpan('Velocidad inicial v₀').parent(c2);
  let v0Val = createSpan(nf(v0Slider ? v0Slider.value() : 1.0,1,1));
  v0Val.class('value');
  v0Val.parent(c2);
  v0Slider = createSlider(0.5, 6, 1.0, 0.1);
  v0Slider.parent(c2);
  v0Slider.input(()=>{ v0Val.html(nf(v0Slider.value(),1,1)); });

  // control para la dirección de lanzamiento, con un slider que va de 0 a 360 grados y muestra su valor actual
  let c3 = createDiv().parent('controls');
  c3.class('control');
  createSpan('Dirección (°)').parent(c3);
  let dirVal = createSpan(nf(dirSlider ? dirSlider.value() : 0,0,0));
  dirVal.class('value');
  dirVal.parent(c3);
  dirSlider = createSlider(0, 360, 0, 1);
  dirSlider.parent(c3);
  dirSlider.input(()=>{ dirVal.html(int(dirSlider.value())); });

  // checkbox para seleccionar el hemisferio, que cambia la variable toNorth +
  // a -1 para el hemisferio sur y a 1 para el hemisferio norte
  hemisphereCheckbox = createCheckbox('Hemisferio Sur', false); hemisphereCheckbox.parent('controls');
  hemisphereCheckbox.changed(()=> toNorth = hemisphereCheckbox.checked() ? -1 : 1);
}

// funcion para lanzar un nuevo proyectil, que se crea con la velocidad inicial
// y direccion seleccionadas en los sliders, y se agrega al array de proyectiles
// con su tiempo de lanzamiento y un historial vacio para su trayectoria y fuerzas
function launchProjectile(){
  // se calcula el vector de velocidad inicial en base al ángulo seleccionado
  // en el slider de dirección y la magnitud del slider de velocidad inicial
  const angle = radians(dirSlider.value());
  const v0 = createVector(cos(angle), sin(angle)).mult(v0Slider.value());

  // se agrega un nuevo proyectil al array de proyectiles, con su tiempo de lanzamiento,
  // su velocidad inicial y un historial vacío para su trayectoria y fuerzas
  projectiles.push({
    t0: millis()/1000,
    v0: v0.copy(),
    historyI:[],
    historyR:[],
    forcesCoriolis:[],
    forcesCentrifuga:[],
    forcesNet:[]
  });
}

// funcion draw que se ejecuta en cada frame de la simulacion,
// donde se dibujan los paneles de los marcos inercial y rotante,
// se dibuja el grafico de fuerzas y se actualizan las posiciones de los proyectiles
function draw() {
  // se dibuja el fondo de la simulacion con un color blanco
  background('#f6f6f7');

  // se dibujan los paneles para el marco inercial y el marco rotante, con sus respectivas funciones de dibujo
  push();
  translate(0,0);
  drawPanel(0,0,'Marco inercial', false);
  pop();

  // se dibuja el panel para el marco rotante,
  // desplazado a la derecha del panel del marco inercial, con su función de dibujo
  push();
  translate(canvasW + 18, 0);
  drawPanel(0,0,'Marco rotante', true);
  pop();

  // se dibuja el grafico de fuerzas debajo de los paneles, con su función de dibujo
  push();
  translate(0, canvasH + 10);
  drawForcesGraph();
  pop();

  // se actualizan las posiciones de los proyectiles en cada frame,
  // calculando su trayectoria y las fuerzas que actúan sobre ellos
  updateProjectiles();
}

// funcion para actualizar las posiciones de los proyectiles, calculando su trayectoria
// en el marco inercial y rotante, y las fuerzas de Coriolis y centrífuga que actúan sobre ellos
function updateProjectiles(){
  // se calcula el tiempo actual en segundos y la velocidad angular efectiva en el marco rotante
  const t = millis()/1000;
  const omegaEff = toNorth * omega;

  // se itera sobre cada proyectil en el array de proyectiles para actualizar su trayectoria y fuerzas
  for(let p of projectiles){
    // se calcula el tiempo transcurrido desde el lanzamiento del proyectil, y su posición en el marco inercial
    let dt = t - p.t0;
    let posI = p.v0.copy().mult(dt);

    // se agrega la posición actual al historial del marco inercial del proyectil
    p.historyI.push(posI.copy());

    // se calcula la posición del proyectil en el marco rotante aplicando
    // una rotación inversa a la posición del marco inercial
    let ang = -omegaEff * dt;
    let cosA = cos(ang), sinA = sin(ang);
    let x = posI.x * cosA - posI.y * sinA;
    let y = posI.x * sinA + posI.y * cosA;

    // se agrega la posición actual al historial del marco rotante del proyectil
    p.historyR.push(createVector(x,y));

    // se calcula la distancia del proyectil al centro del disco en el marco rotante,
    // para calcular las fuerzas de Coriolis y centrífuga
    let distR = sqrt(x*x + y*y);

    // se calcula la fuerza centrífuga en base a la velocidad angular y la distancia al centro
    let F_cf = omega * omega * distR;

    // si el proyectil tiene al menos dos posiciones en su historial del marco rotante,
    // se calcula la fuerza de Coriolis
    if(p.historyR.length >= 2){
      // se calcula la velocidad actual del proyectil en el marco rotante como la diferencia entre las dos últimas posiciones
      let vnow = p.historyR[p.historyR.length-1].copy().sub(p.historyR[p.historyR.length-2]);
      // se calcula la fuerza de Coriolis en base a la velocidad angular efectiva y la magnitud de la velocidad actual
      let F_cor = 2 * abs(omegaEff) * vnow.mag();

      // se agregan las fuerzas de Coriolis y centrífuga a los historiales del proyectil
      p.forcesCoriolis.push(F_cor);
      p.forcesCentrifuga.push(F_cf);

      // se calcula la fuerza neta como la suma vectorial de la fuerza de Coriolis y la fuerza centrífuga,
      let aC = createVector(2*omegaEff*vnow.y, -2*omegaEff*vnow.x);

      // se calcula la dirección hacia el centro del disco para aplicar la fuerza centrífuga,
      let centerDir = distR > 0.01 ? createVector(x, y).normalize() : createVector(0, 0);
      let F_cfVec = centerDir.mult(F_cf);

      // se calcula la fuerza neta como la suma vectorial de la fuerza de Coriolis
      // y la fuerza centrífuga, y se agrega al historial del proyectil
      let netForce = aC.add(F_cfVec);
      p.forcesNet.push(netForce.mag());
    }

    // se verifica si el proyectil ha salido del disco, es decir,
    // si su distancia al centro en el marco rotante es mayor que el radio del disco,
    if(distR * 20 > diskR){
      // si el proyectil ha salido del disco, se guarda como el proyectil completado
      // y se limpia el array de proyectiles para detener la simulacion
      completedProjectile = p;
      projectiles = [];
      break;
    }

    // para evitar que los historiales de posiciones y fuerzas crezcan indefinidamente,
    // se limita su tamaño a 1000 elementos eliminando los más antiguos
    if(p.historyI.length>1000) p.historyI.splice(0, p.historyI.length-1000);
    if(p.historyR.length>1000) p.historyR.splice(0, p.historyR.length-1000);
    if(p.forcesCoriolis.length>1000) p.forcesCoriolis.splice(0, p.forcesCoriolis.length-1000);
    if(p.forcesCentrifuga.length>1000) p.forcesCentrifuga.splice(0, p.forcesCentrifuga.length-1000);
    if(p.forcesNet.length>1000) p.forcesNet.splice(0, p.forcesNet.length-1000);
  }
}

// funcion para dibujar los paneles del marco inercial y rotante, que muestra la trayectoria de los proyectiles
function drawPanel(offX, offY, title, rotating){
  // se dibuja el fondo del panel con un color oscuro y un borde redondeado
  push();
  translate(offX, offY);
  noStroke();
  fill('#0b1220');
  rect(0,0,canvasW,canvasH,8);

  // se dibuja el disco central del panel, con círculos concéntricos para marcar las distancias y líneas para marcar los ejes
  push();
  translate(canvasW/2, canvasH/2);
  stroke(60);
  noFill();
  ellipse(0,0,diskR*2,diskR*2);
  for(let r=0.2;r<=1;r+=0.2){ stroke(40); ellipse(0,0,diskR*2*r,diskR*2*r); }
  stroke(40);
  line(-diskR,0,diskR,0);
  line(0,-diskR,0,diskR);

  // se itera sobre cada proyectil para dibujar su trayectoria en el panel,
  // usando el historial del marco rotante o inercial según corresponda
  for(let p of projectiles){
    // se selecciona el historial de posiciones del proyectil según el panel que se esté dibujando (rotante o inercial)
    let hist = rotating ? p.historyR : p.historyI;
    if(hist.length<2) continue;

    // se dibuja la trayectoria del proyectil como una línea que conecta los puntos de su historial,
    //  con un color diferente según el panel
    noFill();
    stroke(rotating? color(255,120,120) : color(100,170,255));
    strokeWeight(2);
    beginShape();
    for(let v of hist){
       vertex(v.x*20, v.y*20);
    };
    endShape();

    // se dibuja el proyectil actual como un círculo en su posición más reciente en el panel
    let cur = hist[hist.length-1];
    fill(255);
    noStroke();
    ellipse(cur.x*20, cur.y*20,6,6);

    // si el panel es el rotante y el proyectil tiene al menos dos posiciones en su historial del marco rotante
    if(rotating && hist.length>=2){
      // se calcula la velocidad actual del proyectil en el marco rotante como la diferencia entre las dos últimas posiciones
      let vnow = p.historyR[hist.length-1].copy().sub(p.historyR[hist.length-2]);
      // se calcula la fuerza de Coriolis en base a la velocidad angular efectiva y la magnitud de la velocidad actual
      let omegaEff = toNorth * omega;
      // se calcula la aceleración de Coriolis como un vector perpendicular a la velocidad actual,
      // con magnitud proporcional a la velocidad angular efectiva y la velocidad actual
      let aC = createVector(2*omegaEff*vnow.y, -2*omegaEff*vnow.x);

      // se dibuja la fuerza de Coriolis como una línea que parte del proyectil actual, con un color verde
      // y una longitud proporcional a su magnitud
      stroke(255,160,40);
      strokeWeight(3);
      push();
      translate(cur.x*20, cur.y*20);
      line(0,0,aC.x*80,aC.y*80);
      pop();

      // se calcula la distancia del proyectil al centro del disco en el marco rotante,
      // para calcular la fuerza centrífuga
      let distR = sqrt(cur.x*cur.x + cur.y*cur.y);
      // si la distancia al centro es mayor que un umbral (0.01), se calcula la fuerza centrífuga
      // y se dibuja como una línea que parte del proyectil actual,
      if(distR > 0.01){
        // se calcula la fuerza centrífuga en base a la velocidad angular y la distancia al centro,
        // y se dibuja como una línea con un color verde claro
        let F_cf_mag = omega * omega * distR;
        let centerDir = createVector(cur.x, cur.y).normalize();
        let F_cfVec = centerDir.mult(F_cf_mag * 80);
        stroke(100,255,100);
        strokeWeight(3);
        push();
        translate(cur.x*20, cur.y*20);
        line(0,0,F_cfVec.x,F_cfVec.y);
        pop();
      }
    }
  }

  // si el panel es el rotante,
  // se dibuja un marcador que gira alrededor del centro del disco para ilustrar la rotación del marco
  {
    // se calcula el tiempo actual en segundos y la velocidad angular efectiva en el marco rotante
    const t = millis()/1000;
    const omegaEff = toNorth * omega;
    const rMark = diskR * 0.6;
    const xm = rMark * cos(omegaEff * t);
    const ym = rMark * sin(omegaEff * t);

    // se dibuja el marcador como un círculo con un color azul claro,
    // que gira alrededor del centro del disco en el panel rotante
    if(!rotating){
      fill(120,200,255); noStroke(); ellipse(xm, ym, 8, 8);
    } else {
      const ang = -omegaEff * t;
      const xR = xm * cos(ang) - ym * sin(ang);
      const yR = xm * sin(ang) + ym * cos(ang);
      fill(120,200,255);
      noStroke();
      ellipse(xR, yR, 8, 8);
    }
  }

  // se dibuja el título del panel en la esquina superior izquierda
  pop();
  noStroke();
  fill(220);
  textSize(14);
  text(title, 12,18);
  pop();
}

// funcion para dibujar el grafico de fuerzas, que muestra la evolución de las fuerzas de Coriolis,
// centrífuga y neta a lo largo del tiempo para el último proyectil lanzado
function drawForcesGraph(){

  // se obtiene el último proyectil lanzado o el proyectil completado, para mostrar sus fuerzas en el grafico
  let p = projectiles.length > 0 ? projectiles[projectiles.length - 1] : completedProjectile;
  if(!p) return;

  // se dibuja el fondo del grafico con un color oscuro y un borde redondeado
  const graphW = canvasW * 2 + 18;
  const graphH = 160;
  noStroke();
  fill('#0b1220');
  rect(0, 0, graphW, graphH, 8);

  // se dibuja el título del grafico en la esquina superior izquierda
  fill(220);
  textSize(12);
  text('Fuerzas (Marco rotante)', 12, 16);

  // se dibujan las leyendas para las fuerzas de Coriolis, centrífuga y neta, con sus respectivos colores
  stroke(255, 160, 40);
  strokeWeight(2);
  line(graphW - 280, 8, graphW - 240, 8);
  fill(220);
  textSize(10);
  text('Coriolis', graphW - 230, 12);

  // se dibuja la leyenda para la fuerza centrífuga, con un color verde claro
  stroke(100, 255, 100);
  strokeWeight(2);
  line(graphW - 140, 8, graphW - 100, 8);
  fill(220);
  textSize(10);
  text('Centrífuga', graphW - 90, 12);

  // se dibuja la leyenda para la fuerza neta, con un color amarillo claro
  stroke(220, 220, 100);
  strokeWeight(2);
  line(graphW - 30, 8, graphW + 10, 8);
  fill(220);
  textSize(10);
  text('Neta', graphW + 20, 12);

  // se dibuja el marco del grafico con un rectángulo,
  // y se verifica que el proyectil tenga fuerzas registradas para mostrar en el grafico
  stroke(60);
  noFill();
  rect(10, 25, graphW - 20, graphH - 35);
  if(!p || p.forcesCoriolis.length === 0) return;

  // se calcula la fuerza máxima entre las fuerzas de Coriolis,
  // centrífuga y neta para escalar el grafico adecuadamente
  let maxForce = 0;
  for(let f of p.forcesCoriolis) maxForce = max(maxForce, f);
  for(let f of p.forcesCentrifuga) maxForce = max(maxForce, f);
  for(let f of p.forcesNet) maxForce = max(maxForce, f);
  maxForce = max(maxForce, 0.1);

  // se calcula el área del grafico restando los márgenes, para escalar las fuerzas a la altura del grafico
  let graphArea_W = graphW - 30;
  let graphArea_H = graphH - 45;

  // se dibujan las fuerzas de Coriolis, centrífuga
  // y neta como líneas que conectan los puntos de sus respectivos historiales,
  // con colores diferentes para cada fuerza
  noFill();
  stroke(255, 160, 40);
  strokeWeight(2);
  beginShape();
  for(let i = 0; i < p.forcesCoriolis.length; i++){
    let x = 15 + (i / p.forcesCoriolis.length) * graphArea_W;
    let y = 25 + graphArea_H - (p.forcesCoriolis[i] / maxForce) * graphArea_H;
    vertex(x, y);
  }
  endShape();

  // se dibuja la fuerza centrífuga con un color verde claro,
  // y la fuerza neta con un color amarillo claro
  noFill();
  stroke(100, 255, 100);
  strokeWeight(2);
  beginShape();
  for(let i = 0; i < p.forcesCentrifuga.length; i++){
    let x = 15 + (i / p.forcesCentrifuga.length) * graphArea_W;
    let y = 25 + graphArea_H - (p.forcesCentrifuga[i] / maxForce) * graphArea_H;
    vertex(x, y);
  }
  endShape();

  noFill();
  stroke(220, 220, 100);
  strokeWeight(2);
  beginShape();
  for(let i = 0; i < p.forcesNet.length; i++){
    let x = 15 + (i / p.forcesNet.length) * graphArea_W;
    let y = 25 + graphArea_H - (p.forcesNet[i] / maxForce) * graphArea_H;
    vertex(x, y);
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
  const estilo = document.createElement('style');
  estilo.textContent = `
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; background: #f6f6f7; color: #111; margin: 18px; }
#app { max-width: 1100px; margin: 0 auto; }
h2 { margin: 6px 0 12px 0; }
#canvas-row { display:flex; gap:18px; }
#controls { margin-top:12px; display:flex; gap:12px; flex-wrap:wrap; align-items:center; }
.control { background:#fff; padding:8px 10px; border-radius:6px; box-shadow:0 1px 0 rgba(0,0,0,0.06); }
.control label { display:block; font-size:13px; color:#333; margin-bottom:6px; }
.control .value { font-weight:600; margin-left:8px; }
canvas { border-radius:8px; background:#0f1720; }
`;
  document.head.appendChild(estilo);
  document.body.insertAdjacentHTML('beforeend', `
<div id="app">
      <h2>Efecto Coriolis — simulación interactiva</h2>
      <div id="canvas-row"></div>
      <div id="controls"></div>
    </div>
`);
}

// ============================================================
// AJUSTE AL ANCHO DE LA PÁGINA (2026)
// Reduce la vista cuando el panel es más angosto que la simulación
// y corrige la posición del ratón. No cambia la física.
// ============================================================
{
  const ANCHO = 1078; // ancho original en píxeles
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
