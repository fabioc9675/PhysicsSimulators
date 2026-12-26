/*********************************************************************
 **************** SIMULACIÓN DE INTERVALO POST-MORTEM ****************
 *********************************************************************

 ** Autores: Luisa Fernanda Giraldo Valencia & David Gomez Vallejo **
 ** Correos: luisa.giraldo7@udea.edu.co, david.gomezv@udea.edu.co **
 ** Institución: Universidad de Antioquia - Simulaciones 2026-1 **

 ********************************************************************/

// ======================================================================
// DEFINIR LAS COSAS PA' EVITAR CONFUNDIRNOS
// ======================================================================

  // --- Variables globales ---
  let sliderTemp, sliderHum, sliderPeso;
  let checkInsectos;
  let selectEtapa, selectRopa;
  let textoValorTemp, textoValorHum, textoValorPeso;
  let textoInsectosImg;
  let panelCasos, panelCentral, panelResultados;
  let casoDisplay;
  let fechaDisplay;
  let casoActual = null;
  let simulacionIniciada = false;

  // --- Elementos de los resultados ---
  let ipmDisplay, estadioDisplay, explicacionDisplay;

  // --- Elementos de los casos ---
  let casoCheckboxes = [];
  let casoDetallesDisplay;

  // --- Slider de la descomposión ---
  let sliderSimulacion;
  let textoSIM;

  // --- Imágenes ---
  let banner;
  let imgTempIcon, imgHumIcon, imgPesoIcon;
  let imgInicial, imgFresco, imgHinchado, imgDescomposicion, imgEsqueleto;
  let imgMosca, imgReloj;
  let imgFolder;
  let imgControl;
  let imgResultado;
  let imgAdv;
  
  // --- Moscas animadas ---
  let moscas = [];

  // --- Tipos de IPM ---
  let ipmTotalMin = 0, ipmTotalMax = 0;
  let ipmMedio = 0;

  // --- Pa' las imagenes 
let imgFrameEstadio, imgFrameEtapa, imgBannerFondo;
let panelEstadio, panelEtapa;
let imgEstadioActual, imgEtapaActual;
let textoEstadioPanel, textoEtapaPanel;
let contenedorSketch;
let recorridoManual = false;

    // --- Etapas de descomposición para el slider (índice 0-3)
    const ETAPAS_DECOMP = [
      { key: 'Fresco',         label: 'Fresco',                horas: 24  },
      { key: 'Hinchado',       label: 'Hinchado',               horas: 96  },
      { key: 'Descomposicion', label: 'Descomposición activa',  horas: 380 },
      { key: 'Esqueleto',      label: 'Esqueletización',        horas: 700 }
    ];

// ======================================================================
//  PRECARGAR LAS IMAGENES
// ======================================================================
  function preload() {
    banner = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Banner4.png');
  imgTempIcon = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Temp.png');
  imgHumIcon = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Hum.png');
  imgPesoIcon = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Peso.png');
  
  imgInicial = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/1_C_Inicial.png');
  imgFresco = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/2_C_Fresco.png');
  imgHinchado = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/3_C_Hinchado.png');
  imgDescomposicion = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/4_C_DescomposicionActiva.png');
  imgEsqueleto = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/5_C_Esqueletizacion.png');
  
  imgMosca = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Deco_Mosca.png');
  imgReloj = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Deco_Reloj.png');
  imgCasos = loadImage ('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Casos.png');
  imgFolder = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Fondo4.jpg');
  imgResultado = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Resultado.png');

  imgFrameEstadio = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_FrameEstadio.png');
  imgFrameEtapa   = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_FrameEtapa.png');   
  imgBannerFondo  = loadImage('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_BannerFondo.png');
}

// ======================================================================
//  DEFINIR CANVA Y DECORACIONES
// ======================================================================
  function setup() {
  let cnv = createCanvas(1200, 700);
  cnv.style('border-radius', '24px');
  cnv.style('overflow', 'hidden'); 
  pixelDensity(1);
    
  contenedorSketch = createDiv();
  contenedorSketch.position(0, 0);
  contenedorSketch.size(1200, 700);
  contenedorSketch.style('position', 'absolute'); 
  contenedorSketch.style('overflow', 'hidden');
    
    // --- Inicializar moscas (10) ---
  for (let i = 0; i < 10; i++) {
    moscas.push({
      x: random(100, 700),
      y: random(400, 700),
      vx: random(-1, 1),
      vy: random(-1, 1),
      size: random(25, 45)
    });
  }
  
// ============================================================
//              PANEL 1: CASOS FORENSES (CEPEDA) 
// ============================================================
  
  panelCasos = createDiv();
  panelCasos.position(20, 160);
  panelCasos.size(230, 480);

// --- Definir el Fondo de Bikini ---
  panelCasos.style('background-image', 'url("https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Casos.png")');
  panelCasos.style('background-size', '100% 100%');
  panelCasos.style('background-position', 'center');
  panelCasos.style('background-repeat', 'no-repeat');   
  panelCasos.style('border-radius', '2px');
  panelCasos.style('padding', '20px');
  panelCasos.style('z-index', '10');
  panelCasos.style('color', '#3a2b1a');
  panelCasos.style('font-family', "'Montserrat', sans-serif");
  panelCasos.style('transform', 'rotate(-1.2deg)');

  // --- Stylear el titulo --- 
  let tituloCasos = createP('📂 ARCHIVO DEL CASO');
  tituloCasos.parent(panelCasos);
  tituloCasos.style('font-size', '18px');
  tituloCasos.style('font-weight', 'bold');
  tituloCasos.style('color', '#000000');
  tituloCasos.style('margin', '35px 10px 20px 0');
  tituloCasos.style('padding-bottom', '2px');
  tituloCasos.style('font-family', "'Courier New', monospace");

  // --- Detalles del caso ---
  casoDetallesDisplay = createP('Selecciona un caso para ver detalles');
  casoDetallesDisplay.parent(panelCasos);
  casoDetallesDisplay.style('font-size', '13px');
  casoDetallesDisplay.style('color', '#3a2b1a');
  casoDetallesDisplay.style('margin', '0px 6px 15px -3px');
  casoDetallesDisplay.style('padding', '14px');
  casoDetallesDisplay.style('background', 'rgba(207, 177, 147, 0.7)');
  casoDetallesDisplay.style('border-radius', '8px');
  casoDetallesDisplay.style('line-height', '1.2');
  casoDetallesDisplay.style('font-family', "'Montserrat', sans-serif")
  
  // --- Definir los casos ---
  const casos = [
    { 
      id: 1, 
      nombre: 'Picnic Sin Retorno', 
      temp: 22, hum: 78, peso: 78, 
      ropa: 'Ropa casual', 
      insectos: true, etapa: 'Larvas tempranas',
      descripcion: 'Cuerpo en zona boscosa, a la sombra, con larvas de Sarcophaga ruficornis en estado temprano.'
    },
    { 
      id: 2, 
      nombre: 'Home Office Perpetuo', 
      temp: 18, hum: 40, peso: 70, 
      ropa: 'Sin ropa (desnudo)', 
      insectos: false, etapa: 'Ninguna',
      descripcion: 'Cuerpo encontrado en el interior de una casa, frente a su PC y sin signos de descomposición avanzada.'
    },
    { 
      id: 3, 
      nombre: 'Guardería de Moscas', 
      temp: 25, hum: 70, peso: 85, 
      ropa: 'Ropa casual', 
      insectos: true, etapa: 'Larvas tempranas',
      descripcion: 'Cuerpo encontrado en una alcantarilla, con signos de hinchazón, coloración verdosa y larvas tempranas presentes.'
    },
    { 
      id: 4, 
      nombre: 'Jugaremos en el Bosque', 
      temp: 28, hum: 85, peso: 65, 
      ropa: 'Ropa casual', 
      insectos: true, etapa: 'Larvas tardías',
      descripcion: 'Cuerpo con pérdida de tejidos, olor fuerte, con larvas tardías de mosca y pocos escarabajos.'
    },
    { 
      id: 5, 
      nombre: 'Dieta a Extrema Altura', 
      temp: 10, hum: 30, peso: 60, 
      ropa: 'Cubierto por vegetación', 
      insectos: true, etapa: 'Adultos',
      descripcion: 'Cuerpo con restos óseos expuestos, ausencia de tejidos blandos y con muchos escarabajos carroñeros .'
    }
  ];

  // --- Crear checkbox para cada caso ---- 
  casos.forEach((caso, index) => {
  let casoRow = createDiv();
  casoRow.style('background', 'rgba(245, 216, 179,0.7)');
  casoRow.style('border', '1px dashed rgba(90,60,30,0.3)');
  casoRow.style('border-radius', '3px');
  casoRow.parent(panelCasos);
  casoRow.style('display', 'flex');
  casoRow.style('align-items', 'center');
  casoRow.style('gap', '8px');
  casoRow.style('margin-bottom', '8px');
  casoRow.style('padding', '5px');
  casoRow.style('cursor', 'pointer');
  casoRow.mouseOver(() =>
  casoRow.style('background', 'rgba(245, 216, 179,0.7)'));
  casoRow.mouseOut(() => casoRow.style('background', 'rgba(245, 216, 179,0.5)'));

  let cb = createCheckbox(caso.nombre, false);
  cb.parent(casoRow);
  cb.style('font-size', '13px');
  cb.style('margin', '0');
  cb.changed(() => {

    // --- Pa' desmarcar los demás casos --- 
    casoCheckboxes.forEach((other, i) => {
      if (i !== index) {other.checked(false);}});
    if (cb.checked()) {casoActual = caso; cargarCaso(caso);} else {casoActual = null;}});
  casoCheckboxes.push(cb);});

  // ============================================================
//            PANEL 2: CONTROLES DE LA ESCENA (FAJARDO) 
// ============================================================
    
  panelCentral = createDiv();
  panelCentral.position(300, 160);
  panelCentral.size(560, 310);

  // --- Panel central de los sliders ---
  panelCentral.style('background', 'rgba(189, 167, 128,0.7)');
  panelCentral.style('box-shadow', '0 8px 20px rgba(0,0,0,0.3)');
  panelCentral.style('z-index', '10');

    // --- Borde externo grueso  
    panelCentral.style('border', '5px solid #731907');
    panelCentral.style('border-radius', '10px');
    panelCentral.style('padding', '6px'); 

    // --- Primer borde delgado
    let capaBordeExterno = createDiv();
    capaBordeExterno.parent(panelCentral);
    capaBordeExterno.style('border', '2px solid #A6270D');
    capaBordeExterno.style('border-radius', '6px');
    capaBordeExterno.style('padding', '2px'); // separación entre los dos bordes
    capaBordeExterno.style('height', '100%');
    capaBordeExterno.style('box-sizing', 'border-box');

    // --- Segundo borde delgado
    let capaBordeInterno = createDiv();
    capaBordeInterno.parent(capaBordeExterno);
    capaBordeInterno.style('border', '2px solid #A6270D');
    capaBordeInterno.style('border-radius', '4px');
    capaBordeInterno.style('padding', '14px');
    capaBordeInterno.style('height', '100%');
    capaBordeInterno.style('box-sizing', 'border-box');
    capaBordeInterno.style('display', 'flex');
    capaBordeInterno.style('flex-direction', 'column');
    
  // --- Titulo de los controles ---
  let tituloControles = createP('🎛️ CONTROLES DE LA ESCENA');
  tituloControles.parent(capaBordeInterno)
  tituloControles.style('font-size', '20px');
  tituloControles.style('font-weight', 'bold');
  tituloControles.style('color', '#000000');
  tituloControles.style('margin', '0 0 10px 0');
  tituloControles.style('padding-bottom', '5px');
  tituloControles.style('border-bottom', '5px dashed #731907');
  tituloControles.style('padding-bottom', '5px');
  tituloControles.style('font-family', "'Courier New', monospace");

  // --- Contenedor de controles ---
  let controlesWrapper = createDiv();
  controlesWrapper.parent(capaBordeInterno);
  controlesWrapper.style('display', 'flex');
  controlesWrapper.style('flex-wrap', 'wrap');
  controlesWrapper.style('gap', '8px');
  controlesWrapper.style('margin-bottom', '8px');
  
    // ---- Temperatura
    let divTempRow = createDiv(); 
    divTempRow.parent(controlesWrapper);
    divTempRow.style('display', 'flex');
    divTempRow.style('align-items', 'center');
    divTempRow.style('gap', '8px');
    divTempRow.style('flex', '1 1 45%');
    divTempRow.style('min-width', '150px');
    
    let tempIconImg = createImg('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Temp.png', 'Temperatura');
    tempIconImg.parent(divTempRow);
    tempIconImg.size(30, 30);
    tempIconImg.style('flex-shrink', '0');
    
    let divTemp = crearGrupo('Temperatura (°C)', 0, 40, 20, 0.5, '°C');
    sliderTemp = divTemp.slider;
    textoValorTemp = divTemp.texto;
    divTemp.div.parent(divTempRow);
    sliderTemp.input(() => {
    simulacionIniciada = true; casoActual = null;});
    
    // ---- Humedad
    let divHumRow = createDiv();
    divHumRow.parent(controlesWrapper);
    divHumRow.style('display', 'flex');
    divHumRow.style('align-items', 'center');
    divHumRow.style('gap', '8px');
    divHumRow.style('flex', '1 1 45%');
    divHumRow.style('min-width', '150px');
    
    let humIconImg = createImg('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Hum.png', 'Humedad');
    humIconImg.parent(divHumRow);
    humIconImg.size(30, 30);
    humIconImg.style('flex-shrink', '0');
    
    let divHum = crearGrupo('Humedad (%)', 0, 100, 50, 1, '%');
    sliderHum = divHum.slider;
    textoValorHum = divHum.texto;
    divHum.div.parent(divHumRow);
    sliderHum.input(() => {
    simulacionIniciada = true; casoActual = null;});
    
    // ---- Peso
    let divPesoRow = createDiv();
    divPesoRow.parent(controlesWrapper);
    divPesoRow.style('display', 'flex');
    divPesoRow.style('align-items', 'center');
    divPesoRow.style('gap', '8px');
    divPesoRow.style('flex', '1 1 45%');
    divPesoRow.style('min-width', '150px');
    
    let pesoIconImg = createImg('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Peso.png', 'Peso');
    pesoIconImg.parent(divPesoRow);
    pesoIconImg.size(30, 30);
    pesoIconImg.style('flex-shrink', '0');
    
    let divPeso = crearGrupo('Peso (kg)', 40, 120, 70, 1, 'kg');
    sliderPeso = divPeso.slider;
    textoValorPeso = divPeso.texto;
    divPeso.div.parent(divPesoRow);
    sliderPeso.input(() => {
    simulacionIniciada = true; casoActual = null;});
    
    // ---- Ropa
    let divRopa = createDiv('¿Esta cubierto?');
    divRopa.parent(controlesWrapper);
    divRopa.style('flex', '1 1 45%');
    divRopa.style('display', 'flex');
    divRopa.style('align-items', 'center');
    divRopa.style('gap', '8px');
    divRopa.style('min-width', '150px');
    divRopa.style('font-family', "'Montserrat', sans-serif");
    divRopa.style('font-size', '11px');
    divRopa.style('font-weight', 'bold');
    divRopa.style('color', '#3a2b1a');
    
    selectRopa = createSelect();
    selectRopa.parent(divRopa);
    selectRopa.option('Sin ropa (desnudo)');
    selectRopa.option('Ropa casual');
    selectRopa.option('Cubierto por vegetación');
    selectRopa.style('font-size', '13px');
    selectRopa.style('flex', '1');
    selectRopa.changed(() => {
    simulacionIniciada = true; casoActual = null;});
    
    // ---- Insectos
    let divInsectos = createDiv();
    divInsectos.parent(controlesWrapper);
    divInsectos.style('flex', '1 1 100%');
    divInsectos.style('display', 'flex');
    divInsectos.style('align-items', 'center');
    divInsectos.style('gap', '8px');
    divInsectos.style('flex-wrap', 'wrap');
    divInsectos.style('font-family', "'Montserrat', sans-serif");
    divInsectos.style('color', '#3a2b1a');
    
    checkInsectos = createCheckbox(' ¿Hay insectos?', false);
    checkInsectos.parent(divInsectos);
    checkInsectos.style('font-size', '14px');
    checkInsectos.changed(() => {actualizarVisibilidadEtapa();
    simulacionIniciada = true; casoActual = null;});
    
    selectEtapa = createSelect();
    selectEtapa.parent(divInsectos);
    selectEtapa.option('Huevos');
    selectEtapa.option('Larvas tempranas');
    selectEtapa.option('Larvas tardías');
    selectEtapa.option('Pupas');
    selectEtapa.option('Adultos');
    selectEtapa.option('Escarabajos carroñeros');
    selectEtapa.style('font-size', '13px');
    selectEtapa.hide();
    selectEtapa.changed(() => {
    simulacionIniciada = true; casoActual = null;});
    
    textoInsectosImg = createP('🪰 Sin insectos');
    textoInsectosImg.parent(divInsectos);
    textoInsectosImg.style('margin', '0');
    textoInsectosImg.style('font-size', '13px');
    textoInsectosImg.style('padding', '2px 10px');
    textoInsectosImg.style('border-radius', '5px');
    textoInsectosImg.style('background', '#fff');
    textoInsectosImg.style('border', '1px solid #ccc');
    
    // ---- Slider de simulación ----
    let divSimulacion = createDiv('Recorrido de la descomposición');
    divSimulacion.parent(controlesWrapper);
    divSimulacion.style('flex', '1 1 100%');
    divSimulacion.style('margin-top', '5px');
    divSimulacion.style('font-family', "'Montserrat', sans-serif");
    divSimulacion.style('font-size', '12px');
    divSimulacion.style('font-weight', 'bold');
    divSimulacion.style('color', '#3a2b1a');
    
    sliderSimulacion = createSlider(0, ETAPAS_DECOMP.length - 1, 0, 1);
    sliderSimulacion.parent(divSimulacion);
    sliderSimulacion.style('width', '100%');
    sliderSimulacion.input(() => {
      recorridoManual = true;
    });
    
    textoSIM = createP('Etapa mostrada: Fresco');
    textoSIM.parent(divSimulacion);
    textoSIM.style('margin', '2px 0');
    textoSIM.style('font-size', '13px');
    textoSIM.style('color', '#3a2b1a');
    textoSIM.style('font-family', "'Montserrat', sans-serif");
    
    // ---- Botón Reset ----
    let resetBtn = createButton('🔄 Restablecer valores');
    resetBtn.parent(controlesWrapper);
    resetBtn.style('flex', '1 1 100%');
    resetBtn.style('padding', '8px');
    resetBtn.style('background', '#800020');
    resetBtn.style('color', 'white');
    resetBtn.style('border', 'none');
    resetBtn.style('border-radius', '5px');
    resetBtn.style('cursor', 'pointer');
    resetBtn.style('transition', 'background 0.3s');
    resetBtn.style('font-family', "'Courier New', monospace");
    resetBtn.style('font-size', '15px'); 
    resetBtn.style('font-weight', 'bold');
    resetBtn.style('letter-spacing', '1px'); 
    resetBtn.mouseOver(() => resetBtn.style('background', '#a00030'));
    resetBtn.mouseOut(() => resetBtn.style('background', '#800020'));
    resetBtn.mousePressed(resetSimulacion);

// ============================================================
//     PANELES DEBAJO DEL PANEL DE CONTROLES: ESTADIO + ETAPA
// ============================================================

  // --- Coordenadas y tamaño ---
  let ETIQ_TOP    = 495;
  let ETIQ_IZQ_X  = 295;  
  let ETIQ_ANCHO  = 300;  
  let ETIQ_ALTO   = 180; 
  let ETIQ_GAP    = 10; 
  let ETIQ_DER_X  = ETIQ_IZQ_X + ETIQ_ANCHO + ETIQ_GAP;

  // --- Etiqueta izquierda: ESTADIO ---
  panelEstadio = createDiv();
  panelEstadio.parent(contenedorSketch);
  panelEstadio.position(ETIQ_IZQ_X, ETIQ_TOP);
  panelEstadio.size(ETIQ_ANCHO, ETIQ_ALTO);
  panelEstadio.style('background-image', 'url("https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_FrameEstadio.png")');
  panelEstadio.style('background-size', '100% 100%');
  panelEstadio.style('background-repeat', 'no-repeat');
  panelEstadio.style('display', 'flex');
  panelEstadio.style('align-items', 'center');
  panelEstadio.style('justify-content', 'center');
  panelEstadio.style('gap', '8px');
  panelEstadio.style('z-index', '10');
  
  imgEstadioActual = createImg('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/1_C_Inicial.png', 'Estadio actual');
  imgEstadioActual.parent(panelEstadio);
  imgEstadioActual.size(200, 150);
  imgEstadioActual.style('flex-shrink', '0');
    
  // --- Etiqueta derecha: ETAPA ENTOMOLÓGICA ---
  panelEtapa = createDiv();
  panelEtapa.parent(contenedorSketch);
  panelEtapa.position(ETIQ_DER_X, ETIQ_TOP);
  panelEtapa.size(ETIQ_ANCHO, ETIQ_ALTO);
  panelEtapa.style('background-image', 'url("https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_FrameEtapa.png")');
  panelEtapa.style('background-size', '100% 100%');
  panelEtapa.style('background-repeat', 'no-repeat');
  panelEtapa.style('display', 'flex');
  panelEtapa.style('align-items', 'center');
  panelEtapa.style('justify-content', 'center');
  panelEtapa.style('gap', '8px');
  panelEtapa.style('z-index', '10');
  
  imgEtapaActual = createImg('https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Deco_Mosca.png', 'Etapa entomológica');
  imgEtapaActual.parent(panelEtapa);
  imgEtapaActual.size(100, 100);
  imgEtapaActual.style('flex-shrink', '0');

  // --- Cuadro de texto de la especie: posición 100% independiente ---
  let ESPECIE_X = 300; 
  let ESPECIE_Y = 660;  
  let ESPECIE_ANCHO = 560;
  let textoEspecie = createP('Especie de referencia: <em>Sarcophaga ruficornis</em>');
  textoEspecie.parent(contenedorSketch);
  textoEspecie.position(475, 635);
  textoEspecie.size(ESPECIE_ANCHO, 20);
  textoEspecie.style('margin', '0');
  textoEspecie.style('font-size', '9px');
  textoEspecie.style('color', '#000000');
  textoEspecie.style('font-family', "'Montserrat', sans-serif");
  textoEspecie.style('text-align', 'center');
  textoEspecie.style('z-index', '10');
   
// ============================================================
//            PANEL 3: INFORME FORENSE (PALOMA) 
// ============================================================
    
panelResultados = createDiv();
panelResultados.position(width - 315, 70);
panelResultados.size(300, 599);
   
    // --- Definir el Fondo de Bikini ---
  panelResultados.style('background-image', 'url("https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Sim_Resultado.png")');
  panelResultados.style('background-size', '100% 100%');
  panelResultados.style('background-repeat', 'no-repeat');
  panelResultados.style('background-position', 'center');
  panelResultados.style('padding', '0');
  panelResultados.style('border', 'none');
  panelResultados.style('background-color', 'transparent');
  panelResultados.style('z-index', '10');

  /// --- Posicionador de contenido ---
  let cajaResultados = createDiv();
  cajaResultados.parent(panelResultados);
  cajaResultados.position(40,189);     // ← MOVER SOLAMENTE ESTOS DOS NÚMEROS
  cajaResultados.size(240,330);       // ← ancho y alto del papel
  cajaResultados.style('position','absolute');
  cajaResultados.style('display','flex');
  cajaResultados.style('flex-direction','column');
  cajaResultados.style('align-items','flex-start');
  cajaResultados.style('justify-content','flex-start');
  cajaResultados.style('gap','8px');

  // --- Stylish de los titulos ---
    // --- Titulo: Informe Forense
    let tituloResultados = createP("INFORME FORENSE");
    tituloResultados.parent(cajaResultados);
    tituloResultados.style('margin','0');
    tituloResultados.style('font-size','18px');
    tituloResultados.style('font-weight','700');
    tituloResultados.style('font-weight', 'bold');
    tituloResultados.style('font-family', "'Courier New', monospace");
    tituloResultados.style('color','#000000');
    tituloResultados.style('letter-spacing','1px');
    tituloResultados.style('border-bottom','5px dashed #6b4c2b');
    tituloResultados.style('padding-bottom','4px');
    tituloResultados.style('width','95%');
 
    // --- Titulo: Caso
    casoDisplay = createP("CASO:");
    casoDisplay.parent(cajaResultados);
    casoDisplay.style('margin','0');
    casoDisplay.style('font-size','16px');
    casoDisplay.style('font-family',"'Courier New',monospace");
    casoDisplay.style('font-weight','bold');
    
    // --- Titulo: Feche
    fechaDisplay = createP("FECHA: --");
    fechaDisplay.parent(cajaResultados);
    fechaDisplay.style('margin','0');
    fechaDisplay.style('font-size','12px');
    fechaDisplay.style('font-family',"'Courier New',monospace");
    
     // --- Titulo: IMP
    ipmDisplay = createP("IPM ESTIMADO:\n--");
    ipmDisplay.parent(cajaResultados);
    ipmDisplay.style('margin','6px 0');
    ipmDisplay.style('font-size','20px');
    ipmDisplay.style('font-weight','bold');
    ipmDisplay.style('font-family',"'Courier New',monospace");
    ipmDisplay.style('color','#A6270D');
    
     // --- Titulo: Estadio
    estadioDisplay = createP();
    estadioDisplay.parent(cajaResultados);
    estadioDisplay.style('margin','0');
    estadioDisplay.style('font-size','13px');
    estadioDisplay.style('font-family',"'Courier New',monospace");
    estadioDisplay.style('font-weight','bold');
    
     // --- Titulo: Observaciones
    explicacionDisplay = createP();
    explicacionDisplay.parent(cajaResultados);
    explicacionDisplay.style('margin','6px 0');
    explicacionDisplay.style('font-size','15px');
    explicacionDisplay.style('font-family',"'Courier New',monospace");
    explicacionDisplay.style('line-height','1.3');
    explicacionDisplay.style('width','100%');} 

    
// ============================================================
//              FUNCIONES AUXILIARES DE LOS PANELES
// ============================================================

  // --- Función Auxiliar del contenedor general ---
  function crearGrupo(etiqueta, min, max, valor, step, unidad) {
  let div = createDiv();
  div.style('flex', '1');
  div.style('min-width', '60px');
  div.style('display', 'flex');
  div.style('flex-direction', 'column');

  // --- Label del slider encima del panel ---
  let label = createP(etiqueta);
  label.parent(div);
  label.style('margin', '0 0 2px 0');
  label.style('font-size', '12px');
  label.style('font-weight', 'bold');
  label.style('color', '#3a2b1a');
  label.style('font-family', "'Montserrat', sans-serif");

  // --- Slider ---
  let slider = createSlider(min, max, valor, step);
  slider.parent(div);
  slider.style('width', '100%');
  slider.style('height', '6px');
  slider.style('border-radius', '3px');
  slider.style('background', '#ddd');
  slider.style('outline', 'none');
    
 // --- Texto del slider ---
  let texto = createP(valor + ' ' + unidad);
  texto.parent(div);
  texto.style('margin', '2px 0');
  texto.style('font-size', '12px');
  texto.style('font-weight', 'bold');
  texto.style('color', '#3a2b1a');
  texto.style('font-family', "'Montserrat', sans-serif");
  return { div, slider, texto };}

  // --- Actualizar el color de los sliders ---
  function actualizarColorSlider(slider, valor, min, max, colorMin, colorMax) {
  let t = constrain(map(valor, min, max, 0, 1), 0, 1);
  let c = lerpColor(colorMin, colorMax, t);
  let hex = '#' + c.toString().slice(2, 8);
  slider.style('background', hex);
  slider.style('opacity', '0.7');}

 // --- Cargar casos ---
  function cargarCaso(caso) {
  casoActual = caso;
  sliderTemp.value(caso.temp);
  sliderHum.value(caso.hum);
  sliderPeso.value(caso.peso);
  selectRopa.value(caso.ropa);
  checkInsectos.checked(caso.insectos);
  
    if (caso.insectos && caso.etapa !== 'Ninguna') {
    selectEtapa.value(caso.etapa);
    selectEtapa.show();
    textoInsectosImg.html('🪰 ' + caso.etapa);
    textoInsectosImg.style('background', '#e8f5e9');
  } else {
    selectEtapa.hide();
    textoInsectosImg.html('🪰 Sin insectos');
    textoInsectosImg.style('background', '#fff');
  }
  simulacionIniciada = true;

      // --- Actualizar los detalles
      let detalles = `
        <strong>${caso.nombre}</strong><br>
        🌡️ ${caso.temp}°C | 💧 ${caso.hum}% | ⚖️ ${caso.peso}kg<br>
        👕 ${caso.ropa}<br>
        ${caso.insectos ? '🪰 ' + caso.etapa : '🪰 Sin insectos'}<br><br>
        <em>${caso.descripcion}</em>`;
      casoDetallesDisplay.html(detalles);}

  // --- Reset de la Simulación ---
  function resetSimulacion() {
  sliderTemp.value(20);
  sliderHum.value(50);
  sliderPeso.value(70);
  selectRopa.value('Sin ropa (desnudo)');
  checkInsectos.checked(false);
  selectEtapa.value('Huevos');
  selectEtapa.hide();
  textoInsectosImg.html('🪰 Sin insectos');
  textoInsectosImg.style('background', '#fff');
  simulacionIniciada = false;
  casoActual = null; 
  recorridoManual = false; 
  sliderSimulacion.value(0);
  textoSIM.html('Etapa mostrada: Fresco');
  
      // --- Desmarcar casos
      casoCheckboxes.forEach(cb => cb.checked(false));
      casoDetallesDisplay.html('Selecciona un caso para ver detalles');}




// #############################################################
//                DRAW DRAW DRAW DRAW DRAW DRAW
// #############################################################
    
  // --- Fondo de Bikini del Bikini ---
  function draw() {
  background(255);
  if (imgFolder){
  image(imgFolder, 0, 0, 1210, 700);}  

  // --- Paper detrás del banner  ---
  if (imgBannerFondo) {
    image(imgBannerFondo, 0, 0, 2500, 700);}

  // --- Banner --- 
  if (banner) {image(banner, 0, 0, 1200, 200);}
  
  // --- Parámetros ---
  let temp = sliderTemp.value();
  let hum = sliderHum.value();
  let peso = sliderPeso.value();
  let tipoRopa = selectRopa.value();
  let hayInsectos = checkInsectos.checked();;
  let etapa = (hayInsectos && selectEtapa.elt.value) ? selectEtapa.value() : 'Ninguna';
  
  textoValorTemp.html(temp.toFixed(1) + ' °C');
  textoValorHum.html(hum + ' %');
  textoValorPeso.html(peso + ' kg');
  
  actualizarColorSlider(sliderTemp, temp, 0, 40, color(0,100,255), color(255,50,0));
  actualizarColorSlider(sliderHum, hum, 0, 100, color(255), color(0,80,150));
  actualizarColorSlider(sliderPeso, peso, 40, 120, color(200), color(255,140,0));

     // --- Emoji de insectos --- 
  if (hayInsectos && etapa !== 'Ninguna') {
    let emoji = '';
    let nombre = '';
    switch(etapa) {
      case 'Huevos': emoji = '🥚'; nombre = 'Huevos'; break;
      case 'Larvas tempranas': emoji = '🐛'; nombre = 'Larvas tempranas'; break;
      case 'Larvas tardías': emoji = '🐛'; nombre = 'Larvas tardías'; break;
      case 'Pupas': emoji = '🟤'; nombre = 'Pupas'; break;
      case 'Adultos': emoji = '🦟'; nombre = 'Adultos'; break;
      case 'Escarabajos carroñeros': emoji = '🪲'; nombre = 'Escarabajos carroñeros'; break;
    }
    textoInsectosImg.html(emoji + ' ' + nombre);
    textoInsectosImg.style('background', '#e8f5e9');
  } else {
    textoInsectosImg.html('🪰 Sin insectos');
    textoInsectosImg.style('background', '#fff');
  }
    
  // --- Cálculo IPM ---
  let resultadoTotal = calcularIPM(temp, hum, peso, tipoRopa, hayInsectos, etapa);
  ipmTotalMin = resultadoTotal.ipmMin;
  ipmTotalMax = resultadoTotal.ipmMax;
  ipmMedio = (ipmTotalMin + ipmTotalMax) / 2;

  // --- Determinar en qué etapa cae el IPM calculado ---
  let indiceAutomatico = 0;
  if (ipmMedio < 48) indiceAutomatico = 0;        // Fresco
  else if (ipmMedio < 144) indiceAutomatico = 1;  // Hinchado
  else if (ipmMedio < 624) indiceAutomatico = 2;  // Descomposición activa
  else indiceAutomatico = 3;                       // Esqueletización

    if (!recorridoManual) {
    sliderSimulacion.value(indiceAutomatico);}

  let indiceEtapa = sliderSimulacion.value();
  let etapaSeleccionada = ETAPAS_DECOMP[indiceEtapa];
  textoSIM.html('Etapa mostrada: ' + etapaSeleccionada.label);

  // --- Dibujar imagen del cuerpo segun la etapa del slider---
  let tiempoParaImagen = etapaSeleccionada.horas;
  
  // --- Actualizar panel de resultados ---
    ipmDisplay.html('⏱️ IPM: ' + formatoTiempo(ipmTotalMin) + ' - ' + formatoTiempo(ipmTotalMax));

 // --- Panel de fechas y casos ---
  if (!simulacionIniciada) {
    casoDisplay.html("CASO: ---");
  } else if (casoActual) {
    casoDisplay.html("CASO: " + casoActual.nombre.toUpperCase());
  } else {
  casoDisplay.html("CASO: PERSONALIZADO");}
  fechaDisplay.html("FECHA: " + day() + "/" + month() + "/" + year());
  
  // --- Determinar el estadio, la explicación y el IPM --- 
  let estadio = '';
  let explicacion = '';
  if (!simulacionIniciada) {
    estadio = 'Esperando datos';
    explicacion = 'Ajusta los parámetros de la escena para comenzar el análisis.';
    ipmDisplay.html('⏱️ IPM:\n--');
  } else {
    let resultado = obtenerEstadioYExplicacion(tiempoParaImagen, hayInsectos, etapa);
    estadio = resultado.estadio;
    explicacion = resultado.explicacion;
    ipmDisplay.html('⏱️ IPM: ' + formatoTiempo(ipmTotalMin) + ' - ' + formatoTiempo(ipmTotalMax));}
  estadioDisplay.html('📌 Estadio: ' + estadio);
  explicacionDisplay.html('📝 ' + explicacion);

  // --- Actualizar la etiqueta de "Estadio" debajo del panel de controles ---
   let rutaEstadioImg = 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/1_C_Inicial.png';
  if (estadio === 'Fresco') rutaEstadioImg = 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/2_C_Fresco.png';
  else if (estadio === 'Hinchado') rutaEstadioImg = 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/3_C_Hinchado.png';
  else if (estadio === 'Descomposición activa') rutaEstadioImg = 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/4_C_DescomposicionActiva.png';
  else if (estadio === 'Esqueletización') rutaEstadioImg = 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/5_C_Esqueletizacion.png';
  imgEstadioActual.elt.src = rutaEstadioImg;

 // --- Actualizar la imagen de "Etapa entomológica" debajo del panel de controles ---
  if (!hayInsectos || etapa === 'Ninguna') {
    // Sin insectos: mosca decorativa, transparentada
    imgEtapaActual.elt.src = 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Deco_Mosca.png';
    imgEtapaActual.style('opacity', '0.3');
  } else {
    imgEtapaActual.elt.src = rutaImagenEtapa(etapa);
    imgEtapaActual.style('opacity', '1');
  }

    // --- Dibujar moscas volando si hay insectos ---
  if (hayInsectos && imgMosca) {
    dibujarMoscas();
  }
}

  // ---- Pa' obtener estadio y explicación ---
  function obtenerEstadioYExplicacion(ipm, hayInsectos, etapa) {
  let etapaBase = '';
  if (ipm <= 48) {
    etapaBase = 'Fresco';
  } else if (ipm <= 144) {
    etapaBase = 'Hinchado';
  } else if (ipm <= 624) {
    etapaBase = 'Descomposición activa';
  } else {
    etapaBase = 'Esqueletización';
  }
  
  let etapaFinal = etapaBase;
  let explicacion = '';
  
  // --- Corrección por entomología ---
  if (hayInsectos && etapa !== 'Ninguna') {
    switch (etapa) {
      case 'Huevos':
        if (etapaBase === 'Hinchado' || etapaBase === 'Descomposición activa') {
          etapaFinal = 'Fresco';
        }
        break;
      case 'Larvas tempranas':
        if (etapaBase === 'Descomposición activa') {
          etapaFinal = 'Hinchado';
        }
        break;
      case 'Larvas tardías':
      case 'Pupas':
        if (etapaBase === 'Fresco' || etapaBase === 'Hinchado') {
          etapaFinal = 'Descomposición activa';
        }
        break;
      case 'Adultos':
        if (etapaBase === 'Fresco' || etapaBase === 'Hinchado') {
          etapaFinal = 'Descomposición activa';
        }
        break;
      case 'Escarabajos carroñeros': // ← NUEVO: fuerza esqueletización siempre
        etapaFinal = 'Esqueletización';
        break;
    }
  }
  
  // --- Generar explicación --- 
  switch (etapaFinal) {
  case 'Fresco':
      explicacion = 'El cuerpo se enfría, los músculos se rigidizan y las bacterias internas comienzan a activarse.';
      if (hayInsectos && etapa === 'Huevos') {
        explicacion += ' Además, la presencia de huevos indica colonización reciente, al menos 24h.';
      }
      break;
    case 'Hinchado':
      explicacion = ' El cuerpo se inflama por la acumulación de gases producidos por bacterias internas, y así, la piel cambia a un tono verdoso.';
      if (hayInsectos && etapa === 'Larvas tempranas') {
        explicacion += ' Las larvas tempranas estiman el IPM entre 1 a 4 días.';
      }
      break;
    case 'Descomposición activa':
      explicacion = 'Hay pérdida de tejidos, olor fuerte a podrido y presencia de insectos necrófagos en estado avanzado.';
      if (hayInsectos) {
        if (etapa === 'Larvas tardías') explicacion += ' Las larvas tardías indican una colonización de 3-10 días.';
        else if (etapa === 'Pupas') explicacion += ' Las Pupas indican una colonización de 7-14 días.';
        else if (etapa === 'Adultos') explicacion += ' Adultos indican una colonización >14 días.';
      }
      break;
    case 'Esqueletización':
      explicacion = 'Restos óseos expuestos por la ausencia de los tejidos blandos del cuerpo.';
      if (hayInsectos && etapa === 'Escarabajos carroñeros') {
        explicacion += ' La presencia de escarabajos carroñeros indican un IPM prolongado (>26 días).';
      }
      break;
  }
  
  return { estadio: etapaFinal, explicacion };
}

 
// #############################################################
//            CÁLCULO IPM CON BASE EN NEWTON + HENSSGE
// #############################################################

function calcularIPM(temp, hum, peso, tipoRopa, hayInsectos, etapa) {

  // --- Factores a tener en cuenta
  let tempFactor = Math.exp((20 - temp) / 10);  //Tiempo de enfriamiento base:  A 20°C -> 24h; A 30°C -> ~8,8h; A 10°C -> ~65h.
  let baseHoras = 24 * tempFactor;
  
  let humFactor = 1.3 - (hum / 100) * 0.6; //Factor de humedad (0,7 a 1,3)
  let horas = baseHoras * humFactor;
  
  let pesoFactor = 70 / peso; //Factor de peso; donde, la referencia es 70 kg
  horas *= pesoFactor;
  
  let extraRopa = 0; //Ropa (tiempo adicional en horas)
  if (tipoRopa === 'Ropa casual') extraRopa = 12;
  else if (tipoRopa === 'Cubierto por vegetación') extraRopa = 24;
  horas += extraRopa;
  
  let ipmMinBase = Math.round(horas * 0.7); // IPM base (sin insectos) con incertidumbre 30%
  let ipmMaxBase = Math.round(horas * 1.3);
  
  let ipmMinTotal = ipmMinBase; // Entomología (dependiente de la temperatura)
  let ipmTotalMax = ipmMaxBase;
  
  if (hayInsectos && etapa !== 'Ninguna') { // Factor de temperatura para el desarrollo de insectos
  let factorTempEnt = Math.exp((20 - temp) / 10);

        // -- Rangos base (en horas) para cada etapa
        let addMinBase = 0, addMaxBase = 0;
        switch (etapa) {
          case 'Huevos':
            addMinBase = 0;
            addMaxBase = 48;
            break;
          case 'Larvas tempranas':
            addMinBase = 24;
            addMaxBase = 96;
            break;
          case 'Larvas tardías':
            addMinBase = 72;
            addMaxBase = 240;
            break;
          case 'Pupas':
            addMinBase = 168;
            addMaxBase = 336;
            break;
          case 'Adultos':
            addMinBase = 336;
            addMaxBase = 600;
            break;
          case 'Escarabajos carroñeros':
            addMinBase = 700;
            addMaxBase = 1000;
            break;
        }

    // --- Ajustar los rangos por temperatura con un minimo biologico 
    let addMin = Math.round(addMinBase * factorTempEnt);
    let addMax = Math.round(addMaxBase * factorTempEnt);

    if (etapa === 'Escarabajos carroñeros') {  // Pal minimo
      addMin = Math.max(addMin, 168);  // mínimo 7 días (168h)
      addMax = Math.max(addMax, 336);  // mínimo 14 días (336h)
    }

    // --- Sumar al IPM total
    ipmMinTotal = ipmMinBase + addMin;
    ipmTotalMax = ipmMaxBase + addMax;
  }

  // --- Asegurar valores coherentes
  ipmMinTotal = max(0, ipmMinTotal);
  ipmTotalMax = max(ipmTotalMax, ipmMinTotal);

  return { ipmMin: ipmMinTotal, ipmMax: ipmTotalMax };
}

// ############################################################
//  OTRAS VAINAS QUE NO SABEMOS DONDE METER
// ############################################################

  // --- Dibujar las "Flu, flu, voló"
  function dibujarMoscas() {
  let cx = 445; 
  let cy = 585;
  let margenX = 160;
  let margenSuperior = 90;
  let margenInferior = 90;

  for (let mosca of moscas) {
    mosca.x += mosca.vx;
    mosca.y += mosca.vy;
    if (mosca.x < cx - margenX || mosca.x > cx + margenX) {
      mosca.vx *= -1;
    }
    if (mosca.y < cy - margenSuperior || mosca.y > cy + margenInferior) {
      mosca.vy *= -1;
    }
    mosca.x = constrain(mosca.x, cx - margenX, cx + margenX);
    mosca.y = constrain(mosca.y, cy - margenSuperior, cy + margenInferior);
  }

  for (let mosca of moscas) {
    push();
    translate(mosca.x, mosca.y);
    let rot = atan2(mosca.vy, mosca.vx);
    rotate(rot);
    imageMode(CENTER);
    image(imgMosca, 0, 0, mosca.size, mosca.size);
    pop();
  }
}
  // --- Pal' time
  function formatoTiempo(horas) {
  if (horas < 1) return '0 h';
  let dias = Math.floor(horas / 24);
  let hrs = Math.round(horas % 24);
  if (dias > 0) return dias + ' d ' + hrs + ' h';
  else return hrs + ' h';}

 // --- Mostrar ocualtar etapa
  function actualizarVisibilidadEtapa() {
  if (checkInsectos.checked()) {
    selectEtapa.show();
  } else {
    selectEtapa.hide();
  }
}

// --- Ruta de imagen según la etapa entomológica seleccionada ---
function rutaImagenEtapa(etapa) {
  switch (etapa) {
    case 'Huevos': return 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Huevos.png';
    case 'Larvas tempranas': return 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/LarvaTemprana.png';
    case 'Larvas tardías': return 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/LarvaTardia.png';
    case 'Pupas': return 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Pupa.png'  
    case 'Adultos': return 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Mosca.png';
    case 'Escarabajos carroñeros': return 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Deco_Mosca.png';
    default: return 'https://raw.githubusercontent.com/fabioc9675/PhysicsSimulators/devFabian/PhysicsProjects/2026_1/PostMortemInterval/assets/Deco_Mosca.png';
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
html, body {
  margin: 0;
  padding: 0;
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
  const ANCHO = 1200; // ancho original en píxeles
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
