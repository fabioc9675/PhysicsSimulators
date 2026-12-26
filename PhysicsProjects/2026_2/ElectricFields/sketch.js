/**************************************************************
 ** CAMPOS ELÉCTRICOS 3D
 ** Autoras: Sofía Moscoso, Laura Bolívar y Angélica Vanegas
 ** Institución: Universidad de Antioquia
 ** Curso: Laboratorio avanzado 3 
 **************************************************************/
// Librería necesaria: p5.js 1.11.1 (p5.js, archivo local).
// Física de referencia: Fisica_Simulacion.pdf, pp. 1–6, ecuaciones (2),
// (6), (7), (8) y (9). Modelo electrostático de distribuciones fijas:
// la carga de prueba es ideal; no modifica ni polariza al objeto fuente.
// =====================================================================
//  Problemas: 1) alambre infinito  2) esfera conductora  3) anillo conductor
//  Cómo funciona un programa de p5.js:
//   - setup() se ejecuta UNA sola vez al principio: ahí se crean el
//     lienzo (la zona de dibujo) y los controles (deslizadores, etc.).
//   - draw() se ejecuta una y otra vez, hasta 30 veces por segundo.
//     Cada vez borra la pantalla y vuelve a dibujar todo. Por eso, si
//     movemos un deslizador, el dibujo cambia de inmediato.
// =====================================================================


// ---------------------------------------------------------------------
// 1. VARIABLES GENERALES

// Variables del background
let escala = 45;
let anchoPanel = 270;
let anguloVista = 0.35;
let inclinacionVista = Math.PI / 4;
let zoomVista = 1, desplazamientoX = 0, desplazamientoY = 0;
let arrastreVista = null;
let modoVista = 'orbitar', barraVista, botonesVista = {};
let anchoEscena, altoEscena;
let panel, lienzo;
let nivelesEquip = [];
let pasoV = 0;
let k = 8.99e9;         // constante de Coulomb, k = 1/(4·π·ε0), en N·m²/C²  (8.99e9 significa 8.99 × 10^9)
let tolerancia = 1e-8; // tolerancia en metros para comparar posiciones
let nano = 1e-9;        // 1 nC (nanocoulomb) = 10^-9 C. Las cargas las escribimos en nC
let fuerzaPorMetroVisual = 1e-8; // 1 m del dibujo representa 10 nN de fuerza

// Variables donde guardaremos los controles de la pantalla
let selProblema; //deslizador problema
let sCarga, sRadio; // deslizadores de la carga y el radio del objeto
let sQ0, sQ0X, sQ0Y; // deslizadores de la carga de prueba
let chkLineas, chkEquipotenciales, chkSoloFuerza, sDensidad; // controles de visualización
let selEjePlano, sPlano;
let cajaResultados;     // resultados
let yPanel = 10;        // posición vertical del siguiente control (va bajando a medida que creamos controles)


// ---------------------------------------------------------------------

// 2. setup()
function setup() {
  frameRate(30);
  medirEscena();
  lienzo = createCanvas(anchoEscena, altoEscena, WEBGL);
  configurarNavegacion3D();
  panel = createDiv();
  panel.style('width', anchoPanel + 'px');
  // El panel conserva su posición a la izquierda; si la ventana es
  // muy angosta (editor p5.js) aparece debajo del dibujo.
  panel.position(0, 0);
  
  //Paso 1: sistema de referencia
  titulo('1. Sistema de referencia');
  texto('Ejes: x morado, y gris, z naranja.');

  // ---- Paso 2: escoger el problema ----
  titulo('2. Problema');
  selProblema = createSelect();                // menú desplegable
  selProblema.option('Alambre infinito');
  selProblema.option('Esfera conductora');
  selProblema.option('Anillo conductor');
  selProblema.parent(panel);
  selProblema.position(10, yPanel);
  yPanel += 34;
  selProblema.changed(cambioDeProblema);   
  // ---- Paso 3: el objeto cargado ----
  titulo('3. Fuente del campo eléctrico');
  sCarga = crearDeslizador(-50, 50, 3, 0.5); // carga: de -50 a 50 nC o nC/m
  sRadio = crearDeslizador(0.1, 3, 0.15, 0.05);
  
  // ---- Paso 4: la carga de prueba ----
  titulo('4. Carga de prueba q0');
  texto('q0 es una carga de prueba ideal. Si q0 = 0, no hay fuerza, pero el campo de la fuente puede existir.');
  sQ0  = crearDeslizador(-5, 5, 1, 0.5); 
  sQ0X = crearDeslizador(-5, 5, 2.5, 0.1);
  sQ0Y = crearDeslizador(-5, 5, 0, 0.1);

  // ---- Paso 5: líneas de campo y resultados ----
  titulo('5. Visualización');
  chkLineas = createCheckbox(' Campo de la fuente E', true);
  chkLineas.parent(panel);
  chkLineas.position(10, yPanel);
  yPanel += 25;
  sDensidad = crearDeslizador(1, 2.5, 1.5, 0.25);
  texto('Plano de inspección 3D: eje perpendicular');
  selEjePlano = createSelect();
  selEjePlano.option('Eje z · plano xy', 'z');
  selEjePlano.option('Eje x · plano yz', 'x');
  selEjePlano.option('Eje y · plano xz', 'y');
  selEjePlano.parent(panel);
  selEjePlano.position(10, yPanel);
  yPanel += 30;
  sPlano = crearDeslizador(-5, 5, 0, 0.1);
  chkEquipotenciales = createCheckbox(' Equipotenciales (plano xy)', true);
  chkEquipotenciales.parent(panel);
  chkEquipotenciales.position(10, yPanel);
  yPanel += 26;
  chkSoloFuerza = createCheckbox(' Mostrar solo la fuerza F', false);
  chkSoloFuerza.parent(panel);
  chkSoloFuerza.position(10, yPanel);
  yPanel += 26;
  texto('Rojo/azul: campo E. Violeta: equipotenciales. Verde: fuerza F. Cruz gris: punto P sin carga.');

  crearBarraVista();


  cajaResultados = createDiv('');              // recuadro vacío; lo llenamos en draw()
  cajaResultados.parent(panel);
  cajaResultados.position(10, yPanel);
  cajaResultados.style('width', '245px');
  cajaResultados.style('font-size', '13px');
  cajaResultados.style('font-family', 'sans-serif');
  cajaResultados.style("padding-bottom", "16px");
  panel.style('min-height', (yPanel + 320) + 'px');
  ubicarInterfaz();
}

// 3. draw()
function draw() {
  background(248, 249, 246);  // fondo claro y neutro
  actualizarTextos();                // escribimos junto a cada deslizador su valor actual

  // Proyección ortogonal: las distancias no se deforman por perspectiva.
  escala = Math.min((width - 12) / 11.5, (height - 96) / 12.8);
  ortho(-width / (2 * zoomVista), width / (2 * zoomVista), -height / (2 * zoomVista), height / (2 * zoomVista), 0.1, 10000);
  translate(desplazamientoX, desplazamientoY, 0);
  rotateX(inclinacionVista);
  rotateZ(anguloVista);
  lights();

  // Leemos los valores de los controles y los guardamos en variables
  let problema = selProblema.value();
  let carga = Number(sCarga.value());
  let R = Number(sRadio.value());
  let centro = createVector(0, 0, 0);
  let q0 = Number(sQ0.value());                                  
  let ejePlano = selEjePlano.value();
  let posicionPlano = Number(sPlano.value());
  let u = Number(sQ0X.value()), v = Number(sQ0Y.value());
  let posQ0 = ejePlano === 'x' ? createVector(posicionPlano, u, v) :
    ejePlano === 'y' ? createVector(u, posicionPlano, v) : createVector(u, v, posicionPlano);
  dibujarEjes();
  // El modo Solo fuerza oculta la representación de la fuente,
  // pero no altera las magnitudes físicas calculadas.
  if (carga !== 0) {
    if (!chkSoloFuerza.checked()) {
      if (chkEquipotenciales.checked()) dibujarEquipotenciales(problema, centro, R, carga);
      if (chkLineas.checked()) dibujarCampo(problema, centro, R, carga);
    }
  } else {
    // V es constante en todo el espacio; no hay curvas aisladas.
    // No conservar flechas ni niveles del estado anterior.
    flechasCampo = [];
    segmentosEquip = [];
    nivelesEquip = [];
    pasoV = 0;
    datosCampo = '';
    datosEquip = '';
  }

  // Calculamos el campo de la fuente en P, incluso sin carga de prueba.
  // E = F/q0 permite una medición experimental solo cuando q0 != 0.
  // Aquí E sale directamente de la ley de Coulomb o de Gauss.
  // null identifica un punto donde el modelo ideal no está definido.
  let medida = evaluarPunto(problema, posQ0, centro, R, carga, q0);

  dibujarObjeto(problema, centro, R);
  dibujarCargaDePrueba(posQ0, q0, medida.F);
  escribirResultados(problema, posQ0, centro, R, carga, q0, medida);
}

// 4. EL CAMPO ELÉCTRICO DE CADA PROBLEMA
// Todas las cargas de los controles están en nC (o nC/m).
// Se multiplican por nano al usar las fórmulas del Sistema Internacional.

function campo(problema, p, centro, R, carga) {
  // Sin carga fuente no hay campo, independientemente de q0.
  if (carga === 0) return createVector(0, 0, 0);
  if (problema === 'Alambre infinito') return campoAlambre(p, centro, R, carga);
  if (problema === 'Esfera conductora') return campoEsfera(p, centro, R, carga);
  return campoAnillo(p, centro, R, carga);
}

// Vector perpendicular al eje z para el alambre, o vector desde el
// centro para la esfera. Con este vector obtenemos la distancia r.
function vectorRadial(problema, p, centro) {
  let z = problema === 'Alambre infinito' ? 0 : p.z - centro.z;
  return createVector(p.x - centro.x, p.y - centro.y, z);
}

// La superficie del conductor presenta un salto en E.
// Como en la ecuación (6) del documento, r = R se interpreta
// como el límite exterior (r -> R desde afuera).
function regionConductor(r, R) {
  if (Math.abs(r - R) <= tolerancia) return 'superficie';
  if (r < R) return 'interior';
  return 'exterior';
}

// Alambre infinito conductor de radio R (eje z).
// E = 2 k λ / r * r_hat; dentro del conductor E = 0.
// r.mult(...) equivale a multiplicar el vector unitario por 2kλ/r.
function campoAlambre(p, centro, R, lambda) {
  let r = vectorRadial('Alambre infinito', p, centro);
  let d = r.mag();
  if (lambda === 0 || regionConductor(d, R) === 'interior') return createVector(0, 0, 0);
  return r.mult(2 * k * lambda * nano / (d * d));
}

// Esfera conductora: E = k Q / r² * r_hat afuera; E = 0 adentro.
function campoEsfera(p, centro, R, Q) {
  let r = vectorRadial('Esfera conductora', p, centro);
  let d = r.mag();
  if (Q === 0 || regionConductor(d, R) === 'interior') return createVector(0, 0, 0);
  return r.mult(k * Q * nano / (d * d * d));
}

// Anillo delgado ideal de carga uniforme, en el plano yz (eje x).
// Es la misma suma de Coulomb de la ecuación (9) del primer sketch:
// dE = k dq * (r - ri)/|r - ri|³, más dV = k dq / |r - ri|.
// Aprovechamos la simetría para sumar las componentes axial y radial.
let cosenosAnillo = {};

function distanciaAnillo(p, centro, a) {
  let rho = Math.hypot(p.y - centro.y, p.z - centro.z);
  return Math.hypot(p.x - centro.x, rho - a);
}

function integralAnillo(p, centro, a, Q) {
  let x = p.x - centro.x;
  let rho = Math.hypot(p.y - centro.y, p.z - centro.z);
  if (Q === 0) return { Ex: 0, Er: 0, V: 0, N: 0 };

  // Sobre el eje: ecuación (8), exacta. En el centro Ex = 0.
  if (rho < tolerancia) {
    let d = Math.sqrt(x * x + a * a);
    return { Ex: k * Q * nano * x / (d * d * d), Er: 0, V: k * Q * nano / d, N: 0 };
  }

  // Distancia al punto más próximo del hilo ideal.
  let distancia = Math.hypot(x, rho - a);
  // Si Q != 0, sobre el hilo del modelo ideal E y V no son finitos.
  // No se reemplazan por cero: se devuelve null.
  if (distancia <= tolerancia) return null;

  // Partimos de las 60 divisiones del código original; duplicamos
  // cuando P está cerca del hilo. Los deslizadores permiten como
  // distancia no nula mínima 0.05 m al hilo, por lo que 1920 bastan.
  let N = 60;
  while (N < 1920 && N < 30 * a / distancia) N *= 2;

  // Los cosenos no dependen de la posición ni de la carga:
  // se guardan solo para que redibujar la simulación sea rápido.
  if (!cosenosAnillo[N]) {
    cosenosAnillo[N] = [];
    for (let i = 0; i < N; i++) {
      let phi = TWO_PI * (i + 0.5) / N;
      cosenosAnillo[N].push(Math.cos(phi));
    }
  }

  let Ex = 0, Er = 0, V = 0;
  let kdq = k * Q * nano / N;
  for (let c of cosenosAnillo[N]) {
    let d2 = distancia * distancia + 2 * rho * a * (1 - c);
    let d = Math.sqrt(d2);
    // Proyecciones del vector de cada dq hacia P.
    Ex += kdq * x / (d2 * d);
    Er += kdq * (rho - a * c) / (d2 * d);
    V += kdq / d;
  }
  return { Ex, Er, V, N };
}

// Transformar la componente radial del anillo en Ey y Ez.
function vectorAnillo(p, centro, suma) {
  if (suma === null) return null;
  let y = p.y - centro.y, z = p.z - centro.z;
  let rho = Math.hypot(y, z);
  if (rho < tolerancia) return createVector(suma.Ex, 0, 0);
  return createVector(suma.Ex, suma.Er * y / rho, suma.Er * z / rho);
}

function campoAnillo(p, centro, a, Q) {
  return vectorAnillo(p, centro, integralAnillo(p, centro, a, Q));
}

// Medición física. Se calcula E primero y F = q0 E después.
// Así q0 = 0 nunca elimina el campo de la fuente.
function evaluarPunto(problema, p, centro, R, carga, q0) {
  let E, V, N = 0;
  if (problema === 'Anillo conductor') {
    let suma = integralAnillo(p, centro, R, carga);
    if (suma === null) return { E: null, V: null, F: null, N: 0 };
    E = vectorAnillo(p, centro, suma);
    V = suma.V;
    N = suma.N;
  } else {
    E = campo(problema, p, centro, R, carga);
    V = potencial(problema, p, centro, R, carga);
  }
  let F = p5.Vector.mult(E, q0 * nano);
  return { E, V, F, N };
}


// 5. FLECHAS DEL CAMPO ELÉCTRICO
// Se muestrea el campo en una malla uniforme sobre un único plano.
let flechasCampo = [];
let datosCampo = '';

function dentroDelDibujo(p) {
  return Math.abs(p.x) <= 5.15 && Math.abs(p.y) <= 5.15;
}

function puntoVisible(problema, p, centro, R) {
  if (problema === 'Anillo conductor') return distanciaAnillo(p, centro, R) > 0.10;
  if (problema === 'Esfera conductora') return p5.Vector.dist(p, centro) > R + 0.05;
  return Math.hypot(p.x - centro.x, p.y - centro.y) > R + 0.05;
}

function guardarFlecha(problema, p, centro, R, carga, paso) {
  if (!puntoVisible(problema, p, centro, R)) return;
  let E = campo(problema, p, centro, R, carga);
  if (E === null) return;
  let intensidad = E.mag();
  // En puntos de campo nulo no existe una dirección que dibujar.
  if (!Number.isFinite(intensidad) || intensidad < 1e-8) return;
  let d = E.copy().normalize();
  // Escala saturada común: mayor |E| siempre produce una flecha mayor.
  let largo = paso * 0.75 * intensidad / (intensidad + 12);
  let a = p5.Vector.sub(p, p5.Vector.mult(d, largo / 2));
  let b = p5.Vector.add(p, p5.Vector.mult(d, largo / 2));
  // Elegir un vector perpendicular también funciona para direcciones 3D.
  let referencia = Math.abs(d.z) < 0.9 ? createVector(0, 0, 1) : createVector(0, 1, 0);
  let lado = d.copy().cross(referencia).normalize().mult(largo * 0.20);
  let atras = p5.Vector.sub(b, p5.Vector.mult(d, largo * 0.30));
  flechasCampo.push({ a, b, ala1: p5.Vector.add(atras, lado), ala2: p5.Vector.sub(atras, lado) });
}

function calcularFlechas(problema, centro, R, carga, paso, eje, posicion) {
  flechasCampo = [];
  if (carga === 0) return;
  let limite = Math.floor(5 / paso);
  for (let i = -limite; i <= limite; i++) {
    for (let j = -limite; j <= limite; j++) {
      let u = i * paso, v = j * paso;
      let p = eje === 'x' ? createVector(posicion, u, v) :
        eje === 'y' ? createVector(u, posicion, v) : createVector(u, v, posicion);
      guardarFlecha(problema, p, centro, R, carga, paso);
    }
  }
}

function vertice(p) {
  vertex(p.x * escala, -p.y * escala, p.z * escala);
}

function segmento(a, b) {
  vertice(a);
  vertice(b);
}

function dibujarCampo(problema, centro, R, carga) {
  let paso = Number(sDensidad.value());
  let eje = selEjePlano.value();
  let posicion = Number(sPlano.value());
  let datos = [problema, centro.x, centro.y, R, carga, paso, eje, posicion].join(',');
  if (datos !== datosCampo) {
    calcularFlechas(problema, centro, R, carga, paso, eje, posicion);
    datosCampo = datos;
  }
  // Contorno discreto para indicar dónde se evalúa el campo.
  let punto = (u, v) => eje === 'x' ? createVector(posicion, u, v) :
    eje === 'y' ? createVector(u, posicion, v) : createVector(u, v, posicion);
  let esquinas = [punto(-5, -5), punto(5, -5), punto(5, 5), punto(-5, 5)];
  stroke(110, 120, 135, 110);
  strokeWeight(1);
  beginShape(LINES);
  for (let i = 0; i < 4; i++) segmento(esquinas[i], esquinas[(i + 1) % 4]);
  endShape();
  if (carga > 0) stroke(188, 45, 43, 220);
  else stroke(33, 85, 184, 220);
  strokeWeight(1.65);
  noFill();
  push();
  beginShape(LINES);
  for (let f of flechasCampo) {
    segmento(f.a, f.b);
    segmento(f.b, f.ala1);
    segmento(f.b, f.ala2);
  }
  endShape();
  pop();
}

// 5B. EQUIPOTENCIALES (corte del espacio z = 0).
// V de la esfera y del anillo se mide respecto al infinito.
// Para el alambre, V = 0 a 12 m del eje (referencia arbitraria).
function potencial(problema, p, centro, R, carga) {
  if (carga === 0) return 0;
  if (problema === 'Alambre infinito') {
    let r = vectorRadial(problema, p, centro).mag();
    // V(r) - V(12 m) = -integral(E dr); dentro es constante V(R).
    return 2 * k * carga * nano * Math.log(12 / Math.max(r, R));
  }
  if (problema === 'Esfera conductora') {
    let r = vectorRadial(problema, p, centro).mag();
    // Referencia V = 0 en el infinito. Dentro, V = kQ/R.
    return k * carga * nano / Math.max(r, R);
  }
  let suma = integralAnillo(p, centro, R, carga);
  return suma === null ? null : suma.V;
}

let segmentosEquip = [];
let datosEquip = '';

// Niveles equiespaciados en POTENCIAL, no en distancia. Al aumentar
// |Q| crece el número de niveles visibles; limitamos la cantidad para
// que se puedan leer.
function definirNiveles(bajo, alto, carga) {
  nivelesEquip = [];
  pasoV = 0;
  if (!(alto > bajo) || carga === 0) return;
  let cantidad = 3 + Math.floor(8 * Math.sqrt(Math.abs(carga) / 50));
  pasoV = (alto - bajo) / (cantidad + 1);
  for (let i = 1; i <= cantidad; i++) nivelesEquip.push(bajo + i * pasoV);
}

function calcularEquipotenciales(problema, centro, R, carga) {
  segmentosEquip = [];
  nivelesEquip = [];
  pasoV = 0;
  let Q = Math.abs(carga);
  if (Q === 0) return;

  // Para esfera y alambre las equipotenciales del corte son círculos
  // exactos. Obtenemos su radio despejando V(r).
  if (problema !== 'Anillo conductor') {
    let cerca = Math.max(R + 0.28, 0.68);
    let lejos = Math.max(5.0, cerca + 1.0);
    let bajo = potencial(problema, createVector(centro.x + lejos, centro.y, 0), centro, R, Q);
    let alto = potencial(problema, createVector(centro.x + cerca, centro.y, 0), centro, R, Q);
    definirNiveles(bajo, alto, Q);
    for (let V of nivelesEquip) {
      let r = problema === 'Alambre infinito' ?
        12 * Math.exp(-V / (2 * k * Q * nano)) : k * Q * nano / V;
      for (let j = 0; j < 180; j++) {
        let t1 = TWO_PI * j / 180, t2 = TWO_PI * (j + 1) / 180;
        let a = createVector(centro.x + r * Math.cos(t1), centro.y + r * Math.sin(t1), 0);
        let b = createVector(centro.x + r * Math.cos(t2), centro.y + r * Math.sin(t2), 0);
        if (dentroDelDibujo(a) && dentroDelDibujo(b)) segmentosEquip.push([a, b]);
      }
    }
    return;
  }

  // Anillo: muestreamos su potencial exacto sobre una malla fina
  // e interpolamos los puntos que tienen el mismo V.
  let inicio = -5.2, paso = 0.065, N = 160;
  let malla = [], valores = [];
  for (let i = 0; i <= N; i++) {
    malla[i] = [];
    for (let j = 0; j <= N; j++) {
      let p = createVector(inicio + i * paso, inicio + j * paso, 0);
      let v = distanciaAnillo(p, centro, R) < 0.085 ? NaN : potencial(problema, p, centro, R, Q);
      malla[i][j] = { p, v };
      if (Number.isFinite(v) && distanciaAnillo(p, centro, R) > 0.27) valores.push(v);
    }
  }
  if (!valores.length) return;
  valores.sort((a, b) => a - b);
  let bajo = valores[Math.floor(valores.length * 0.10)];
  // Incluir curvas cercanas a los dos puntos donde el anillo corta xy.
  // Así aparecen también las dos regiones separadas por el punto silla
  // del potencial (en el centro del anillo), si son resolubles.
  let Vcerca = potencial(problema, createVector(centro.x + 0.12, centro.y + R, 0),
    centro, R, Q);
  let alto = Math.max(valores[Math.floor(valores.length * 0.965)], Vcerca);
  definirNiveles(bajo, alto, Q);

  for (let nivel of nivelesEquip) {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        let esquinas = [malla[i][j], malla[i+1][j], malla[i+1][j+1], malla[i][j+1]];
        if (esquinas.some(e => !Number.isFinite(e.v))) continue;
        let cruces = [];
        for (let e = 0; e < 4; e++) {
          let a = esquinas[e], b = esquinas[(e + 1) % 4];
          if ((a.v >= nivel) !== (b.v >= nivel)) {
            let t = (nivel - a.v) / (b.v - a.v);
            cruces.push(p5.Vector.lerp(a.p, b.p, t));
          }
        }
        if (cruces.length === 2) segmentosEquip.push(cruces);
        else if (cruces.length === 4) {
          let medio = esquinas.reduce((s, e) => s + e.v, 0) / 4;
          if ((medio >= nivel) === (esquinas[0].v >= nivel)) {
            segmentosEquip.push([cruces[0], cruces[1]], [cruces[2], cruces[3]]);
          } else {
            segmentosEquip.push([cruces[0], cruces[3]], [cruces[1], cruces[2]]);
          }
        }
      }
    }
  }
}

function dibujarEquipotenciales(problema, centro, R, carga) {
  let datos = [problema, centro.x, centro.y, R, Math.abs(carga)].join(',');
  if (datos !== datosEquip) {
    calcularEquipotenciales(problema, centro, R, carga);
    datosEquip = datos;
  }
  stroke(117, 79, 164, 150);
  strokeWeight(1.1);
  noFill();
  push();
  translate(0, 0, 0.25);
  beginShape(LINES);
  for (let par of segmentosEquip) segmento(par[0], par[1]);
  endShape();
  pop();
}


// 6. DIBUJOS: EJES, OBJETOS, CARGA DE PRUEBA


function linea(a, b) {
  line(a.x * escala, -a.y * escala, a.z * escala, b.x * escala, -b.y * escala, b.z * escala);
}

function irA(p) {
  translate(p.x * escala, -p.y * escala, p.z * escala);
}

function flecha(punta, direccion, tam) {
  let d = direccion.copy().normalize();
  let ayuda = createVector(0, 0, 1);
  if (abs(d.z) > 0.9) ayuda = createVector(1, 0, 0);
  let lado1 = p5.Vector.cross(d, ayuda).normalize();  
  let lado2 = p5.Vector.cross(d, lado1);
  let atras = p5.Vector.sub(punta, p5.Vector.mult(d, tam));  
  linea(punta, p5.Vector.add(atras, p5.Vector.mult(lado1, tam * 0.5)));
  linea(punta, p5.Vector.sub(atras, p5.Vector.mult(lado1, tam * 0.5)));
  linea(punta, p5.Vector.add(atras, p5.Vector.mult(lado2, tam * 0.5)));
  linea(punta, p5.Vector.sub(atras, p5.Vector.mult(lado2, tam * 0.5)));
}

// Sistema de referencia: piso cuadriculado y ejes x, y, z
function dibujarEjes() {
  let L = 5.3;
  stroke(157, 170, 173, 64);
  strokeWeight(0.7);
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue;
    linea(createVector(i, -L, 0), createVector(i, L, 0));
    linea(createVector(-L, i, 0), createVector(L, i, 0));
  }
  strokeWeight(1.4);
  stroke(104, 76, 137, 175);
  linea(createVector(-L, 0, 0), createVector(L, 0, 0));
  puntaPlana(createVector(L, 0, 0), createVector(1, 0, 0), 0.20);
  stroke(95, 104, 111, 175);
  linea(createVector(0, -L, 0), createVector(0, L, 0));
  puntaPlana(createVector(0, L, 0), createVector(0, 1, 0), 0.20);
  stroke(221, 139, 34, 180);
  linea(createVector(0, 0, -4.8), createVector(0, 0, 4.8));
  flecha(createVector(0, 0, 4.8), createVector(0, 0, 1), 0.25);
}

function puntaPlana(punta, d, tam) {
  let atras = p5.Vector.sub(punta, p5.Vector.mult(d, tam));
  let lado = createVector(-d.y, d.x, 0).mult(tam * 0.55);
  linea(punta, p5.Vector.add(atras, lado));
  linea(punta, p5.Vector.sub(atras, lado));
}


function colorCarga(q) {
  if (q > 0) return color(225, 80, 75);
  if (q < 0) return color(60, 130, 230);
  return color(150);
}

function dibujarObjeto(problema, centro, R) {
  push();
  irA(centro);
  noStroke();
  if (problema === 'Esfera conductora') {
    fill(185, 188, 195);
    sphere(R * escala);
  }
  if (problema === 'Alambre infinito') {
    fill(185, 188, 195);
    rotateX(PI / 2);
    cylinder(R * escala, 10 * escala);
  }
  if (problema === 'Anillo conductor') {
    fill(212, 175, 55);
    rotateY(PI / 2);
    torus(R * escala, 0.06 * escala);
  }
  pop();
}

function dibujarCargaDePrueba(pos, q0, F) {
  // Si q0 = 0 no existe una partícula cargada. La cruz gris
  // únicamente permite escoger el punto P donde se calcula E.
  if (q0 === 0) {
    dibujarPuntoMedicion(pos);
    return;
  }
  push();
  irA(pos);
  noStroke();
  fill(colorCarga(q0));
  sphere(0.115 * escala);
  pop();
  if (F !== null && F.mag() > 0) {
    let dir = F.copy().normalize();
    // Escala lineal fija: duplicar |F| duplica la longitud de la flecha.
    let largo = F.mag() / fuerzaPorMetroVisual;
    let punta = p5.Vector.add(pos, p5.Vector.mult(dir, largo));
    let tamPunta = Math.min(0.24, largo * 0.3);
    push();
    stroke(0, 133, 85);
    strokeWeight(3);
    linea(pos, punta);
    flecha(punta, dir, tamPunta);
    pop();
  }
}

// Marca un punto del espacio, NO una carga.
function dibujarPuntoMedicion(p) {
  let d = 0.14;
  push();
  stroke(90, 100, 110);
  strokeWeight(2);
  linea(createVector(p.x - d, p.y, p.z), createVector(p.x + d, p.y, p.z));
  linea(createVector(p.x, p.y - d, p.z), createVector(p.x, p.y + d, p.z));
  linea(createVector(p.x, p.y, p.z - d), createVector(p.x, p.y, p.z + d));
  pop();
}

// 7. TEXTOS DEL PANEL


function titulo(t) {
  let p = createP('<b>' + t + '</b>');
  p.parent(panel);
  p.position(10, yPanel);
  p.style('margin', '0');
  p.style('font-family', 'sans-serif');
  yPanel += 26;
}


function texto(t) {
  let p = createP(t);
  p.parent(panel);
  p.position(10, yPanel);
  p.style('margin', '0');
  p.style('width', '245px');
  p.style('font-size', '12px');
  p.style('font-family', 'sans-serif');
  yPanel += (t.length > 40) ? 52 : 26;   
}


function crearDeslizador(min, max, inicial, paso) {
  let etiqueta = createP('');
  etiqueta.parent(panel);
  etiqueta.position(10, yPanel);
  etiqueta.style('margin', '0');
  etiqueta.style('font-size', '12px');
  etiqueta.style('font-family', 'sans-serif');
  let s = createSlider(min, max, inicial, paso);
  s.parent(panel);
  s.position(10, yPanel + 16);
  s.style('width', '240px');
  s.etiqueta = etiqueta;       
  yPanel += 44;
  return s;
}


function actualizarTextos() {
  let problema = selProblema.value();
  let nombreCarga = (problema === 'Alambre infinito') ? 'Carga fuente λ (nC/m)' : 'Carga fuente Q (nC)';
  let nombreRadio = (problema === 'Anillo conductor') ? 'Radio del anillo a (m)' : 'Radio R (m)';
  sCarga.etiqueta.html(nombreCarga + ': ' + sCarga.value());
  sRadio.etiqueta.html(nombreRadio + ': ' + sRadio.value());
  sQ0.etiqueta.html('Carga de prueba q0 (nC): ' + sQ0.value());
  let paso = Number(sDensidad.value());
  let eje = selEjePlano.value();
  let coordenadas = eje === 'x' ? ['y', 'z'] : eje === 'y' ? ['x', 'z'] : ['x', 'y'];
  sQ0X.etiqueta.html('Posición ' + coordenadas[0] + ' del punto P (m): ' + sQ0X.value());
  sQ0Y.etiqueta.html('Posición ' + coordenadas[1] + ' del punto P (m): ' + sQ0Y.value());
  sDensidad.etiqueta.html('Densidad: ' + (1 / (paso * paso)).toFixed(2) + ' flechas/m² (paso ' + paso + ' m)');
  sPlano.etiqueta.html('Posición ' + eje + ' del plano (m): ' + sPlano.value());
}

// Cuando cambia el problema, ponemos un radio razonable para esa figura
function cambioDeProblema() {
  let problema = selProblema.value();
  if (problema === 'Alambre infinito') sRadio.value(0.15);
  if (problema === 'Esfera conductora') sRadio.value(1);
  if (problema === 'Anillo conductor') sRadio.value(1.5);
}


function formato(n) {
  if (n === null || !Number.isFinite(n)) return 'No definido';
  if (n === 0) return '0';
  if (Math.abs(n) >= 0.01 && Math.abs(n) < 10000) return n.toFixed(2);
  return n.toExponential(2);
}

function escribirResultados(problema, p, centro, R, carga, q0, medida) {
  let E = medida.E, V = medida.V, F = medida.F;
  let t = '<b>Resultados</b><br>';
  t += 'P = (' + formato(p.x) + ', ' + formato(p.y) + ', ' + formato(p.z) + ') m<br>';
  if (problema === 'Alambre infinito' || problema === 'Esfera conductora') {
    let r = vectorRadial(problema, p, centro).mag();
    let region = regionConductor(r, R);
    if (problema === 'Alambre infinito') {
      t += 'Fuera: E = 2kλ/r (radial)<br>';
      t += 'Distancia al eje r = ' + formato(r) + ' m<br>';
    } else {
      t += 'Fuera: E = kQ/r² (radial)<br>';
      t += 'Distancia al centro r = ' + formato(r) + ' m<br>';
    }
    if (region === 'interior') t += '<b>Dentro del conductor:</b> E = 0 y V = V(R), constante.<br>';
    if (region === 'superficie') t += '<b>Sobre la superficie:</b> se muestra E justo afuera; dentro E = 0.<br>';
    if (region === 'exterior') t += 'Punto exterior al conductor.<br>';
    if (problema === 'Alambre infinito') t += 'Referencia: V = 0 a r = 12 m.<br>';
  } else {
    let x = p.x - centro.x;
    let rho = Math.hypot(p.y - centro.y, p.z - centro.z);
    t += 'x = ' + formato(x) + ' m; distancia al eje = ' + formato(rho) + ' m<br>';
    if (E === null) {
      t += '<b>Sobre el hilo ideal:</b> para Q ≠ 0, E y V no tienen un valor finito.';
      if (q0 === 0) t += '<br>No hay carga de prueba. No se puede evaluar E en P.';
      else t += '<br>F no se puede calcular aquí.';
      t += '<br>Mueve el punto de medición.';
      cajaResultados.html(t);
      return;
    }
    if (rho < tolerancia) {
      t += 'En el eje: Ex = kQx/(x²+a²)^(3/2), Ey = Ez = 0.<br>';
      if (Math.abs(x) < tolerancia) t += '<b>Centro:</b> E = 0 por simetría; V = kQ/a.<br>';
    } else if (carga !== 0) {
      t += 'Fuera del eje: suma de ' + medida.N + ' elementos de carga.<br>';
      if (distanciaAnillo(p, centro, R) < 0.12) t += 'Cerca del hilo ideal; su grosor dibujado es simbólico.<br>';
    }
  }

  t += '<b>V = ' + formato(V) + ' V</b><br>';
  t += '<b>|E| = ' + formato(E.mag()) + ' N/C</b><br>';
  t += 'E = (' + formato(E.x) + ', ' + formato(E.y) + ', ' + formato(E.z) + ') N/C<br>';
  t += '<b>|F| = ' + formato(F.mag()) + ' N</b><br>';
  t += 'F = (' + formato(F.x) + ', ' + formato(F.y) + ', ' + formato(F.z) + ') N<br>';
  if (carga === 0) t += 'Fuente neutra: E = 0 y F = 0 para cualquier q0.<br>';
  else if (q0 === 0) {
    t += '<b>q0 = 0: no hay carga de prueba ni fuerza.</b><br>';
    t += 'E y V se calculan a partir de la fuente; no dependen de q0. ';
    t += 'Sin carga de prueba no se puede medir E mediante F/q0.<br>';
  }
  else if (E.mag() === 0) t += 'Campo nulo en este punto; por tanto F = 0.<br>';
  else if (q0 > 0) t += 'q0 positiva: F va en el mismo sentido de E.<br>';
  else t += 'q0 negativa: F va en sentido contrario a E.<br>';
  t += 'Flecha verde: 1 m del dibujo representa 10 nN de fuerza.';
  cajaResultados.html(t);
}


function restablecerVista3D() {
  anguloVista = 0.35;
  inclinacionVista = Math.PI / 4;
  zoomVista = 1;
  desplazamientoX = 0;
  desplazamientoY = 0;
}

function crearBarraVista() {
  barraVista = createDiv('');
  barraVista.addClass('barra-vista');
  barraVista.attribute('role', 'toolbar');
  barraVista.attribute('aria-label', 'Controles de la vista 3D');
  // Mantener la barra visible también al copiar solo el sketch al editor p5.js.
  barraVista.style('z-index', '3');
  barraVista.style('transform', 'translate(-50%, -100%)');
  barraVista.style('gap', '4px');
  barraVista.style('padding', '5px');
  barraVista.style('border', '1px solid #b9c0c9');
  barraVista.style('border-radius', '7px');
  barraVista.style('background', 'rgba(255, 255, 255, 0.95)');
  const iconos = {
    orbitar: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-30 12 12)"/><path d="M3 14l-1 3 3-1"/>',
    zoom: '<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5M7 10h6M10 7v6"/>',
    desplazar: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
    inicio: '<path d="M3 11 12 3l9 8M5 10v10h14V10M9 20v-6h6v6"/>'
  };
  function icono(nombre) {
    return '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + iconos[nombre] + '</svg>';
  }
  function prepararBoton(boton) {
    boton.style('width', '38px');
    boton.style('height', '38px');
    boton.style('padding', '7px');
    boton.style('display', 'flex');
    boton.style('align-items', 'center');
    boton.style('justify-content', 'center');
    boton.style('border', '0');
    boton.style('border-radius', '4px');
    boton.style('color', '#273449');
    boton.style('background', 'transparent');
    boton.style('cursor', 'pointer');
  }
  for (let [modo, etiqueta] of [['orbitar', 'Orbitar'], ['zoom', 'Zoom'], ['desplazar', 'Desplazar']]) {
    let boton = createButton(icono(modo));
    boton.parent(barraVista);
    prepararBoton(boton);
    boton.attribute('aria-label', etiqueta);
    boton.attribute('title', etiqueta);
    boton.mouseClicked(() => { modoVista = modo; actualizarBarraVista(); });
    botonesVista[modo] = boton;
  }
  let inicio = createButton(icono('inicio'));
  inicio.parent(barraVista);
  prepararBoton(inicio);
  inicio.attribute('aria-label', 'Restablecer vista');
  inicio.attribute('title', 'Restablecer vista');
  inicio.mouseClicked(restablecerVista3D);
  actualizarBarraVista();
}

function actualizarBarraVista() {
  barraVista.style('display', 'flex');
  for (let modo in botonesVista) {
    let seleccionado = modo === modoVista;
    botonesVista[modo].attribute('aria-pressed', String(seleccionado));
    botonesVista[modo].style('background', seleccionado ? '#2f63e0' : 'transparent');
    botonesVista[modo].style('color', seleccionado ? 'white' : '#273449');
  }
  lienzo.style('cursor', modoVista === 'desplazar' ? 'grab' : 'crosshair');
}

function configurarNavegacion3D() {
  const canvas = lienzo.elt;
  canvas.addEventListener('pointerdown', function (evento) {
    if (evento.button !== 0) return;
    evento.preventDefault();
    arrastreVista = { x: evento.clientX, y: evento.clientY, id: evento.pointerId };
    canvas.setPointerCapture(evento.pointerId);
  });
  canvas.addEventListener('pointermove', function (evento) {
    if (!arrastreVista || evento.pointerId !== arrastreVista.id) return;
    let dx = evento.clientX - arrastreVista.x;
    let dy = evento.clientY - arrastreVista.y;
    if (modoVista === 'orbitar') {
      anguloVista += dx * 0.01;
      inclinacionVista = Math.max(-Math.PI, Math.min(Math.PI, inclinacionVista + dy * 0.01));
    } else if (modoVista === 'desplazar') {
      desplazamientoX += dx / zoomVista;
      desplazamientoY += dy / zoomVista;
    } else {
      zoomVista = Math.max(0.3, Math.min(5, zoomVista * Math.exp(-dy * 0.01)));
    }
    arrastreVista.x = evento.clientX;
    arrastreVista.y = evento.clientY;
  });
  function terminarArrastre(evento) {
    if (arrastreVista && evento.pointerId === arrastreVista.id) arrastreVista = null;
  }
  canvas.addEventListener('pointerup', terminarArrastre);
  canvas.addEventListener('pointercancel', terminarArrastre);
  canvas.addEventListener('lostpointercapture', terminarArrastre);
  window.addEventListener('blur', function () { arrastreVista = null; });
  canvas.addEventListener('wheel', function (evento) {
    evento.preventDefault();
    zoomVista = Math.max(0.3, Math.min(5, zoomVista * Math.exp(-evento.deltaY * 0.001)));
  }, { passive: false });
}
function medirEscena() {
  let estrecha = windowWidth < 620;
  anchoEscena = estrecha ? windowWidth : windowWidth - anchoPanel;
  altoEscena = estrecha ? Math.min(640, Math.max(320, windowWidth + 40)) : windowHeight;
}

function ubicarInterfaz() {
  let estrecha = windowWidth < 620;
  let x = estrecha ? 0 : anchoPanel;
  lienzo.position(x, 0);
  lienzo.style('position', estrecha ? 'absolute' : 'fixed');
  panel.position(0, estrecha ? altoEscena + 10 : 0);
  barraVista.position(x + anchoEscena / 2, altoEscena - 16);
  barraVista.style('position', estrecha ? 'absolute' : 'fixed');
}

function windowResized() {
  medirEscena();
  resizeCanvas(anchoEscena, altoEscena);
  ubicarInterfaz();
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
/* Este archivo dice cómo se ve la página (no cambia la física).
   Cada bloque empieza con el nombre de lo que queremos cambiar
   y entre llaves { } van las reglas. */

/* html y body son la página completa */
html, body {
  margin: 0;                        /* quitamos el borde blanco que el navegador pone por defecto */
  padding: 0;                       /* quitamos el relleno interno por defecto */
  background: #f4f2ec;              /* color claro para la columna de controles de la izquierda */
  font-family: sans-serif;          /* letra sencilla y fácil de leer */
  color: #1d1e22;                   /* color del texto: casi negro */
}

/* canvas es el lienzo donde p5.js dibuja la simulación */
canvas {
  display: block;                   /* evita un pequeño espacio en blanco debajo del lienzo */
}

/* Los deslizadores (input de tipo range) */
input[type=range] {
  accent-color: #2f63e0;            /* color azul para la barrita y el botón del deslizador */
}

/* Herramientas superpuestas al dibujo, accesibles con el touchpad. */
.barra-vista {
  z-index: 3;
  transform: translate(-50%, -100%);
  gap: 4px;
  padding: 5px;
  border: 1px solid #b9c0c9;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 2px 8px #0002;
}
.barra-vista button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 7px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #273449;
  cursor: pointer;
}
.barra-vista svg { width: 24px; height: 24px; }
.barra-vista button:hover { background: #e7ecf3; }
.barra-vista button[aria-pressed="true"] {
  background: #2f63e0;
  color: white;
}
`;
  document.head.appendChild(estilo);
}
