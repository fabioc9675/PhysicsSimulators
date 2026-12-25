/*************************************************************
 *********** Motor de Simulación Física de Cohetes ***********
 *************************************************************
 ** Autor: Mateo Chavarria Gonzalez                                            **
 ** Institución: Universidad de Antioquia                                **
 ** Curso: Simulaciones para la ciencia  2026-1                    **
 *************************************************************/


// --- CONSTANTES ---
const G_CONST = 6.674e-11;
const M_T     = 5.972e24;
const R_T     = 6371000;
const rho0    = 1.225;
const H_ATM   = 8500;

// --- CONFIG FALCON 9 BLOCK 5 ---
let g0 = 9.80665;
let ETAPAS_CONFIG = [
  { nombre: 'Primera', m_estr: 22200, m_comb: 411000, u0: 3049, D: 2772, Cd: 0.3, r: 1.85 },
  { nombre: 'Segunda', m_estr: 4000,  m_comb: 107500, u0: 3412, D: 900,  Cd: 0.3, r: 1.85 },
];
let alt_inicio_giro  = 400;
let angulo_kick      = 3;
let altitud_fin_giro = 45000;

// --- ESTADO 2D ---
let px, py, vx, vy, ax, ay;
let altitud, speed, rho;
let T, Fd_mag;
let angulo_cohete;
let E_cinetica, E_potencial, E_mecanica, trabajo_arrastre;
let t, dt;
let pausado, simulacion_terminada, fase;
let delta_v_real, delta_v_teorico;
let v_radial_prev;

// --- ETAPAS ---
let etapas = [], etapa_actual = 0;
let objetos_caidos = [];

// --- EVENTOS ---
let apogeo_registrado, max_q_registrado;
let orbita_detectada, impacto_registrado;
let datos_apogeo, datos_max_q, datos_orbita, datos_impacto;
let eventos_etapas;

let ang_lanzamiento = 0;
let hist_t = [], hist_alt = [], hist_v = [], hist_fase = [];
let paso_hist = 0;

// --- SIM ---
let sim_iniciada = false;

// --- ANIMACIÓN ---
let estrellas = [], particulas = [], flashes = [];
let nubes = [];

// --- DRAWER ---
let drawer_abierto = false;

// --- MODO MISIÓN ---
let modo_mision      = 'leo';
let umbral_encendido = 10;
let VEL_MIN_SES = 2500;
let APOGEO_MIN_ENCENDIDO = 120000;
let ALTURA_SEGURIDAD = 50000;
let APOGEO_OBJETIVO = 1300000;  // 1300 km para órbita LEO alta

// --- CUTOFF POR APOGEO ---
let cutoff_por_apogeo = false;
let esperando_apogeo_fisico = false;
let segunda_quema_realizada = false;

// --- THROTTLE ---
let THROTTLE_MARGEN = 30000;
let THROTTLE_MIN    = 0.08;
let throttle_actual = 1.0;

// --- CÁMARA ---
let cam_x = 0, cam_y = 0;
let cam_zoom = 1;
let cam_siguiendo = true;
let mouse_drag = false;
let drag_start_x = 0, drag_start_y = 0;
let cam_x_drag = 0, cam_y_drag = 0;

// --- VELOCIDAD DE SIMULACIÓN ---
let sim_speed = 1;

// --- GUIADO ---
let modo_guiado      = 'vertical';

// --- TRAYECTORIA MUNDO ---
let tray_wx = [], tray_wy = [], tray_wfase = [];

// --- SNAPSHOTS ---
let snapshots = [];
let modo_inspeccion = false;
let snap_idx = 0;

// --- DOM ---
let syncRefs = {}, asyncRefs = {};

// ============================================================
// SETUP
// ============================================================
function setup() {
  montar_interfaz(); // inserta el HTML y el CSS definidos al final del archivo
  let cnv = createCanvas(windowWidth, windowHeight);
  cnv.style('z-index', '-1');
  textFont('Share Tech Mono, Courier New, monospace');
  textSize(12);

  cnv.elt.addEventListener('wheel', e => {
    if (mouseX <= 310) return;
    e.preventDefault();
    let factor = e.deltaY < 0 ? 1.15 : 0.87;
    cam_zoom = constrain(cam_zoom * factor, 1e-7, 0.05);
    cam_siguiendo = false;
  }, { passive: false });

  for (let i = 0; i < 300; i++) {
    estrellas.push({ x: random(-1,1), y: random(-1,1), tam: random(0.5,2.5), brillo: random(100,255) });
  }
  for (let i = 0; i < 20; i++) {
    nubes.push({ x_rel: random(-0.8,0.8), alt_m: random(300,9000), ancho: random(80,200), alto: random(20,45), alpha: random(150,220) });
  }

  construir_panel_config();
  construir_panel_sincrono();
  construir_panel_asincrono();
  crear_slider_tiempo();

  document.querySelectorAll('.panel-content').forEach(c => c.style.display = '');
  document.querySelectorAll('.panel-btn').forEach(b => b.textContent = '▼');
}

// ============================================================
// TOGGLE PANELES
// ============================================================
function togglePanel(id) {
  let panel = document.getElementById(id);
  if (!panel) return;
  let content = panel.querySelector('.panel-content');
  let btn = panel.querySelector('.panel-btn');
  if (!content) return;
  let abierto = content.style.display !== 'none';
  content.style.display = abierto ? 'none' : '';
  if (btn) btn.textContent = abierto ? '▲' : '▼';
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function mousePressed() {
  if (mouseX > 310 && !drawer_abierto) {
    let opciones = [1, 2, 5, 10];
    let bw = 38, bh = 26;
    let bx0 = width - (bw + 4) * opciones.length - 10;
    let by0 = height - 90;
    for (let i = 0; i < opciones.length; i++) {
      let bx = bx0 + i * (bw + 4);
      if (mouseX >= bx && mouseX <= bx + bw && mouseY >= by0 && mouseY <= by0 + bh) {
        sim_speed = opciones[i];
        return;
      }
    }
    if (!cam_siguiendo && sim_iniciada) {
      let bx = width - 110, by0 = 44;
      let btnW = (38+4)*4 - 4;
      if (mouseX >= bx && mouseX <= bx + btnW && mouseY >= by0 && mouseY <= by0 + 26) {
        cam_siguiendo = true;
        return;
      }
    }
    mouse_drag = true;
    drag_start_x = mouseX; drag_start_y = mouseY;
    cam_x_drag = cam_x; cam_y_drag = cam_y;
    cam_siguiendo = false;
  }
}
function mouseReleased() { mouse_drag = false; }
function mouseDragged() {
  if (mouse_drag) {
    cam_x = cam_x_drag - (mouseX - drag_start_x) / cam_zoom;
    cam_y = cam_y_drag + (mouseY - drag_start_y) / cam_zoom;
  }
}

function keyPressed() {
  if (key === ' ') { pausado = !pausado; return false; }
  if (key === 'r' || key === 'R') { reiniciar_todo(); return false; }
  if (key === 'f' || key === 'F') { cam_siguiendo = true; return false; }
}

// ============================================================
// DRAWER
// ============================================================
function toggleDrawer() {
  drawer_abierto = !drawer_abierto;
  let drawer  = document.getElementById('grafica-drawer');
  let overlay = document.getElementById('drawer-overlay');
  let tab     = document.getElementById('grafica-tab');
  drawer.classList.toggle('abierto', drawer_abierto);
  overlay.classList.toggle('activo', drawer_abierto);
  tab.classList.toggle('abierto', drawer_abierto);
  if (drawer_abierto) setTimeout(dibujar_grafica_html, 60);
}

// ============================================================
// PANEL CONFIG
// ============================================================
function construir_panel_config() {
  let body = document.getElementById('config-body');
  if (!body) return;
  body.innerHTML = '';

  let secN = mkCfgSec('cohete', 'Número de Etapas');
  secN.appendChild(mkInputRow({ id: 'cfg-n', label: 'Cantidad', val: ETAPAS_CONFIG.length, unit: '', step: 1 }));
  body.appendChild(secN);
  let inpN = document.getElementById('cfg-n');
  if (inpN) { inpN.min = 1; inpN.oninput = regenerar_masa; }

  let secC = mkCfgSec('cohete', 'Aerodinámica Global');
  let c0 = ETAPAS_CONFIG[0];
  [
    { id: 'cfg-Cd', label: 'Cd (arrastre)', val: c0.Cd, unit: '—', step: 0.01 },
    { id: 'cfg-r',  label: 'r (radio)',      val: c0.r,  unit: 'm', step: 0.01 },
  ].forEach(f => secC.appendChild(mkInputRow(f)));
  let nota = document.createElement('p'); nota.className = 'cfg-nota';
  nota.textContent = 'Aplica igual a todas las etapas';
  secC.appendChild(nota);
  body.appendChild(secC);

  let secM = mkCfgSec('masa', 'Masa por Etapa');
  secM.id = 'cfg-sec-masa';
  body.appendChild(secM);
  regenerar_masa();

  let secG = mkCfgSec('guiado', 'Gravity Turn');
  [
    { id: 'cfg-alt-giro',     label: 'Alt. inicio giro', val: alt_inicio_giro,  unit: 'm', step: 100  },
    { id: 'cfg-kick',         label: 'Kick inicial',      val: angulo_kick,      unit: '°', step: 0.5  },
    { id: 'cfg-alt-fin-giro', label: 'Alt. fin giro',     val: altitud_fin_giro, unit: 'm', step: 1000 },
  ].forEach(f => secG.appendChild(mkInputRow(f)));
  let notaG = document.createElement('p'); notaG.className = 'cfg-nota';
  notaG.textContent = 'El giro sigue el vector velocidad (gravity turn clásico). "Alt. fin giro" ya no afecta el guiado.';
  secG.appendChild(notaG);
  body.appendChild(secG);

  let secModo = mkCfgSec('mision', 'Modo de Misión');
  let filaM = document.createElement('div'); filaM.className = 'cfg-fila';
  let lblM = document.createElement('span'); lblM.className = 'cfg-label'; lblM.textContent = 'Tipo';
  let sel = document.createElement('select'); sel.id = 'cfg-modo'; sel.className = 'cfg-select';
  [['leo','🧑‍🚀 Tripulada (LEO)'],['satelital','🛰️ Satelital']].forEach(([val,txt]) => {
    let opt = document.createElement('option'); opt.value = val; opt.textContent = txt;
    if (val === modo_mision) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.onchange = () => {
    let div = document.getElementById('cfg-umbral-fila');
    if (div) div.style.display = sel.value === 'satelital' ? 'flex' : 'none';
  };
  filaM.appendChild(lblM); filaM.appendChild(sel);
  secModo.appendChild(filaM);

  let filaU = document.createElement('div'); filaU.id = 'cfg-umbral-fila'; filaU.className = 'cfg-fila';
  filaU.style.display = modo_mision === 'satelital' ? 'flex' : 'none';
  let lblU = document.createElement('span'); lblU.className = 'cfg-label'; lblU.textContent = 'Encender a ≤';
  let inpU = document.createElement('input'); inpU.type='number'; inpU.id='cfg-umbral';
  inpU.value = umbral_encendido; inpU.step=1; inpU.min=1; inpU.max=50; inpU.className='cfg-input';
  inpU.onfocus = () => inpU.style.borderColor='rgba(0,200,255,0.7)';
  inpU.onblur  = () => inpU.style.borderColor='rgba(0,200,255,0.2)';
  let lblPct = document.createElement('span'); lblPct.className='cfg-unit'; lblPct.textContent='% alt.';
  filaU.appendChild(lblU); filaU.appendChild(inpU); filaU.appendChild(lblPct);
  secModo.appendChild(filaU);
  body.appendChild(secModo);

  let secSeg = mkCfgSec('seguridad', 'Corrección de Altitud Mínima');
  secSeg.appendChild(mkInputRow({ id: 'cfg-alt-seguridad', label: 'Altitud mínima',  val: ALTURA_SEGURIDAD, unit: 'm', step: 5000 }));
  secSeg.appendChild(mkInputRow({ id: 'cfg-apogeo-obj',    label: 'Apogeo objetivo', val: APOGEO_OBJETIVO,  unit: 'm', step: 10000 }));
  let notaSeg = document.createElement('p'); notaSeg.className = 'cfg-nota';
  notaSeg.textContent = 'Si el cohete cae por debajo de la altitud mínima con combustible, corrige automáticamente';
  secSeg.appendChild(notaSeg);
  body.appendChild(secSeg);

  let secP = mkCfgSec('planeta', 'Planeta');
  secP.appendChild(mkInputRow({ id: 'cfg-g0', label: 'g₀', val: g0, unit: 'm/s²', step: 0.001 }));
  body.appendChild(secP);

  let btn = document.createElement('button');
  btn.id = 'cfg-apply-btn'; btn.className = 'cfg-apply-btn';
  btn.textContent = '▶  INICIAR SIMULACIÓN';
  btn.onclick = iniciar_simulacion;
  body.appendChild(btn);
}

function regenerar_masa() {
  let secM = document.getElementById('cfg-sec-masa');
  if (!secM) return;
  let inpN = document.getElementById('cfg-n');
  let n = inpN ? Math.max(1, parseInt(inpN.value) || 1) : ETAPAS_CONFIG.length;
  let vals = [];
  for (let i = 0; i < n; i++) {
    let e_estr = document.getElementById('cfg-e'+i+'-estr');
    let e_comb = document.getElementById('cfg-e'+i+'-comb');
    let e_u0   = document.getElementById('cfg-e'+i+'-u0');
    let e_D    = document.getElementById('cfg-e'+i+'-D');
    vals.push({
      m_estr: e_estr ? parseFloat(e_estr.value) : (ETAPAS_CONFIG[i] ? ETAPAS_CONFIG[i].m_estr : 20),
      m_comb: e_comb ? parseFloat(e_comb.value) : (ETAPAS_CONFIG[i] ? ETAPAS_CONFIG[i].m_comb : 50),
      u0:     e_u0   ? parseFloat(e_u0.value)   : (ETAPAS_CONFIG[i] ? ETAPAS_CONFIG[i].u0     : 3000),
      D:      e_D    ? parseFloat(e_D.value)     : (ETAPAS_CONFIG[i] ? ETAPAS_CONFIG[i].D      : 100),
    });
  }
  let tit = secM.querySelector('.cfg-titulo');
  secM.innerHTML = '';
  if (tit) secM.appendChild(tit);
  let nombres = ['Primera','Segunda','Tercera','Cuarta','Quinta'];
  for (let i = 0; i < n; i++) {
    let lbl = document.createElement('div');
    lbl.className = 'cfg-etapa-label';
    lbl.textContent = '▸ Etapa ' + i + ' — ' + (nombres[i] || 'E'+i);
    secM.appendChild(lbl);
    secM.appendChild(mkInputRow({ id: 'cfg-e'+i+'-estr', label: 'Masa estructural', val: vals[i].m_estr, unit: 'kg',  step: 100  }));
    secM.appendChild(mkInputRow({ id: 'cfg-e'+i+'-comb', label: 'Combustible',       val: vals[i].m_comb, unit: 'kg', step: 1000 }));
    secM.appendChild(mkInputRow({ id: 'cfg-e'+i+'-u0',   label: 'u0 (Isp×g₀)',       val: vals[i].u0,     unit: 'm/s', step: 10   }));
    secM.appendChild(mkInputRow({ id: 'cfg-e'+i+'-D',    label: 'D (flujo másico)',   val: vals[i].D,      unit: 'kg/s',step: 10   }));
    if (i < n-1) { let hr = document.createElement('hr'); hr.className = 'cfg-divider'; secM.appendChild(hr); }
  }
}

function mkCfgSec(tipo, titulo) {
  let sec = document.createElement('div');
  sec.className = 'cfg-seccion cfg-seccion-' + tipo;
  let tit = document.createElement('div');
  tit.className = 'cfg-titulo'; tit.textContent = titulo;
  sec.appendChild(tit);
  return sec;
}

function mkInputRow({ id, label, val, unit, step }) {
  let row = document.createElement('div'); row.className = 'cfg-fila';
  let lbl = document.createElement('span'); lbl.className = 'cfg-label'; lbl.textContent = label;
  let inp = document.createElement('input');
  inp.type = 'number'; inp.id = id; inp.value = val; inp.step = step;
  inp.className = 'cfg-input';
  inp.onfocus = () => inp.style.borderColor = 'rgba(0,200,255,0.7)';
  inp.onblur  = () => inp.style.borderColor = 'rgba(0,200,255,0.2)';
  let uni = document.createElement('span'); uni.className = 'cfg-unit'; uni.textContent = unit;
  row.appendChild(lbl); row.appendChild(inp); row.appendChild(uni);
  return row;
}

function aplicar_config() {
  let get = id => { let el = document.getElementById(id); return el ? parseFloat(el.value) : 0; };
  let n = Math.max(1, parseInt(document.getElementById('cfg-n')?.value) || 2);
  let Cd = get('cfg-Cd') || 0.3;
  let r  = get('cfg-r')  || 1.85;
  g0               = get('cfg-g0')          || 9.80665;
  alt_inicio_giro  = get('cfg-alt-giro')    || 400;
  angulo_kick      = get('cfg-kick')        || 3;
  altitud_fin_giro = get('cfg-alt-fin-giro')|| 45000;
  let selModo = document.getElementById('cfg-modo');
  modo_mision      = selModo ? selModo.value : 'leo';
  umbral_encendido = get('cfg-umbral') || 10;
  ALTURA_SEGURIDAD = get('cfg-alt-seguridad') || 50000;
  APOGEO_OBJETIVO  = get('cfg-apogeo-obj')    || 1300000;
  let nombres = ['Primera','Segunda','Tercera','Cuarta','Quinta'];
  ETAPAS_CONFIG = [];
  for (let i = 0; i < n; i++) {
    ETAPAS_CONFIG.push({
      nombre: nombres[i] || 'E'+i,
      m_estr: get('cfg-e'+i+'-estr') || 20,
      m_comb: get('cfg-e'+i+'-comb') || 50,
      u0:     get('cfg-e'+i+'-u0')   || 3000,
      D:      get('cfg-e'+i+'-D')    || 100,
      Cd, r,
    });
  }
}

function iniciar_simulacion() {
  aplicar_config();
  construir_panel_asincrono();
  reiniciar_simulacion();
  sim_iniciada = true;
  let btn = document.getElementById('cfg-apply-btn');
  if (btn) { btn.textContent = '↺  REINICIAR'; btn.onclick = reiniciar_todo; }
}

function reiniciar_todo() {
  aplicar_config();
  construir_panel_asincrono();
  reiniciar_simulacion();
  sim_iniciada = false;
  let btn = document.getElementById('cfg-apply-btn');
  if (btn) { btn.textContent = '▶  INICIAR SIMULACIÓN'; btn.onclick = iniciar_simulacion; }
}

// ============================================================
// PANELES SÍNCRONOS Y ASÍNCRONOS
// ============================================================
function construir_panel_sincrono() {
  let body = document.getElementById('sync-body');
  if (!body) return;
  body.innerHTML = ''; syncRefs = {};
  function mkSec(titulo, filas) {
    let sec = document.createElement('div'); sec.className = 'panel-seccion';
    let tit = document.createElement('div'); tit.className = 'panel-titulo'; tit.textContent = titulo;
    sec.appendChild(tit);
    filas.forEach(({ key, label, cls }) => {
      let row = document.createElement('div'); row.className = 'panel-fila';
      let lbl = document.createElement('span'); lbl.className = 'panel-label'; lbl.textContent = label + ':';
      let val = document.createElement('span'); val.className = cls || 'panel-valor';
      val.id = key; val.textContent = '---'; syncRefs[key] = val;
      row.appendChild(lbl); row.appendChild(val); sec.appendChild(row);
    });
    body.appendChild(sec);
  }
  mkSec('Fase',   [{ key: 's-fase', label: 'Modo', cls: 'panel-fase' }]);
  mkSec('Estado', [
    { key: 's-t',   label: 'Tiempo'       },
    { key: 's-alt', label: 'Altitud'      },
    { key: 's-spd', label: 'Velocidad'    },
    { key: 's-vx',  label: 'vx'           },
    { key: 's-vy',  label: 'vy'           },
    { key: 's-ang', label: 'Ángulo vuelo' },
    { key: 's-m',   label: 'Masa total'   },
    { key: 's-T',   label: 'Empuje'       },
    { key: 's-throttle', label: 'Throttle' },
    { key: 's-Fd',  label: 'Arrastre'     },
    { key: 's-rho', label: 'Densidad'     },
  ]);
  mkSec('Orbital', [
    { key: 's-vorb',  label: 'V orbital req.' },
    { key: 's-vesc',  label: 'V escape'        },
    { key: 's-ecc',   label: 'Excentricidad'   },
    { key: 's-eps',   label: 'E específica'    },
    { key: 's-rp',    label: 'Periapsis'       },
    { key: 's-ra',    label: 'Apoapsis'        },
  ]);
  mkSec('Etapa', [
    { key: 's-etapa', label: 'Etapa'       },
    { key: 's-comb',  label: 'Combustible' },
    { key: 's-Isp',   label: 'Isp'         },
  ]);
  mkSec('Eficiencia', [
    { key: 's-dv-teo',  label: 'Δv teórico'  },
    { key: 's-dv-real', label: 'Δv real'      },
    { key: 's-efic',    label: 'Eficiencia', cls: 'panel-valor-efic' },
  ]);
  mkSec('Energía', [
    { key: 's-Ec', label: 'E cinética',     cls: 'panel-valor-energia' },
    { key: 's-Ep', label: 'E potencial',    cls: 'panel-valor-energia' },
    { key: 's-Em', label: 'E mecánica',     cls: 'panel-valor-energia' },
    { key: 's-Wd', label: 'Pérd. arrastre', cls: 'panel-valor-energia' },
  ]);
}

function construir_panel_asincrono() {
  let body = document.getElementById('async-body');
  if (!body) return;
  body.innerHTML = ''; asyncRefs = {};
  function mkEvt(id, titulo, clase, filas) {
    let sec = document.createElement('div');
    sec.id = id; sec.className = 'panel-seccion ' + clase + ' oculto';
    let tit = document.createElement('div'); tit.className = 'panel-titulo'; tit.textContent = titulo;
    sec.appendChild(tit);
    filas.forEach(({ key, label }) => {
      let row = document.createElement('div'); row.className = 'panel-fila';
      let lbl = document.createElement('span'); lbl.className = 'panel-label'; lbl.textContent = label + ':';
      let val = document.createElement('span'); val.className = 'panel-valor';
      val.id = key; val.textContent = '---'; asyncRefs[key] = val;
      row.appendChild(lbl); row.appendChild(val); sec.appendChild(row);
    });
    body.appendChild(sec);
  }
  for (let i = 0; i < ETAPAS_CONFIG.length; i++) {
    mkEvt('ae-bo-'+i, 'BURNOUT ETAPA '+i, 'evento-burnout', [
      { key: 'ae-bo'+i+'-t',   label: 'Tiempo'        },
      { key: 'ae-bo'+i+'-alt', label: 'Altitud'       },
      { key: 'ae-bo'+i+'-v',   label: 'Velocidad'     },
      { key: 'ae-bo'+i+'-ang', label: 'Ángulo'        },
      { key: 'ae-bo'+i+'-dv',  label: 'Δv aportado'   },
      { key: 'ae-bo'+i+'-ecc', label: 'Excentricidad' },
      { key: 'ae-bo'+i+'-rp',  label: 'Periapsis'     },
      { key: 'ae-bo'+i+'-ra',  label: 'Apoapsis'      },
    ]);
  }
  mkEvt('ae-maxq',   'MÁXIMO Q',         'evento-maxq',   [
    { key: 'ae-mq-t', label: 'Tiempo' }, { key: 'ae-mq-alt', label: 'Altitud' },
    { key: 'ae-mq-v', label: 'Vel.'   }, { key: 'ae-mq-q',   label: 'Q (Pa)'  },
  ]);
  mkEvt('ae-apogeo', 'APOGEO',           'evento-apogeo', [
    { key: 'ae-ap-t',   label: 'Tiempo'    },
    { key: 'ae-ap-alt', label: 'Altitud'   },
    { key: 'ae-ap-v',   label: 'Velocidad' },
  ]);
  mkEvt('ae-orbita', 'ÓRBITA DETECTADA', 'evento-orbita', [
    { key: 'ae-orb-t',   label: 'Tiempo'       },
    { key: 'ae-orb-alt', label: 'Altitud'       },
    { key: 'ae-orb-v',   label: 'Velocidad'     },
    { key: 'ae-orb-ecc', label: 'Excentricidad' },
    { key: 'ae-orb-rp',  label: 'Periapsis'     },
    { key: 'ae-orb-ra',  label: 'Apoapsis'      },
  ]);
  mkEvt('ae-impacto', 'IMPACTO',         'evento-impacto', [
    { key: 'ae-im-t', label: 'Tiempo total' },
    { key: 'ae-im-v', label: 'Vel. impacto' },
  ]);
}

// ============================================================
// REINICIAR
// ============================================================
function reiniciar_simulacion() {
  t = 0; dt = 0.25;
  px = 0; py = R_T;
  vx = 0; vy = 0;
  ax = 0; ay = 0;
  altitud = 0; speed = 0; rho = rho0;
  T = 0; Fd_mag = 0;
  angulo_cohete = PI / 2;
  E_cinetica = 0; E_potencial = 0; E_mecanica = 0; trabajo_arrastre = 0;
  delta_v_real = 0; delta_v_teorico = 0;
  pausado = false; simulacion_terminada = false;
  fase = 'vertical'; modo_guiado = 'vertical';
  v_radial_prev = 0;
  cutoff_por_apogeo = false;
  esperando_apogeo_fisico = false;
  segunda_quema_realizada = false;

  etapas = ETAPAS_CONFIG.map((cfg, i) => ({
    ...cfg, indice: i,
    m_comb_restante: cfg.m_comb,
    activa: i === 0, separada: false,
    burnout_registrado: false, datos_burnout: null,
    v_inicio: 0,
  }));
  etapa_actual = 0; objetos_caidos = [];

  apogeo_registrado = false; max_q_registrado = false;
  orbita_detectada = false; impacto_registrado = false;
  datos_apogeo = {}; datos_max_q = { q: -Infinity };
  datos_orbita = {}; datos_impacto = {};
  eventos_etapas = [];

  calcular_dv_teorico_total();

  ang_lanzamiento = Math.atan2(py, px);

  tray_wx = [px]; tray_wy = [py]; tray_wfase = ['vertical'];
  hist_t = []; hist_alt = []; hist_v = []; hist_fase = [];
  paso_hist = 0;

  snapshots = []; modo_inspeccion = false; snap_idx = 0;
  let cont = document.getElementById('time-scrubber-container');
  if (cont) cont.style.display = 'none';

  particulas = []; flashes = [];
  window.advertencia_seguridad = false;

  cam_x = px; cam_y = py;
  cam_zoom = min(width, height) * 0.3 / 500000;
  cam_siguiendo = true;
  sim_speed = 1;

  let body = document.getElementById('async-body');
  if (body) body.querySelectorAll('.panel-seccion').forEach(el => {
    el.classList.add('oculto');
    el.querySelectorAll('.panel-valor').forEach(v => v.textContent = '---');
  });
}

// ============================================================
// FÍSICA — UTILIDADES
// ============================================================
function masa_total() {
  return etapas.reduce((s, e) => e.separada ? s : s + e.m_estr + e.m_comb_restante, 0);
}
function area_frontal() {
  for (let i = etapas.length-1; i >= 0; i--)
    if (!etapas[i].separada) return Math.PI * etapas[i].r * etapas[i].r;
  return 0;
}
function Cd_actual() {
  for (let i = etapas.length-1; i >= 0; i--)
    if (!etapas[i].separada) return etapas[i].Cd;
  return 0;
}
function calcular_dv_teorico_etapa(i) {
  let m0 = 0, mf = 0;
  for (let j = i; j < etapas.length; j++) {
    if (!etapas[j].separada) {
      m0 += etapas[j].m_estr + etapas[j].m_comb;
      mf += etapas[j].m_estr + (j === i ? 0 : etapas[j].m_comb);
    }
  }
  if (mf <= 0) return 0;
  return etapas[i].u0 * Math.log(m0 / mf);
}
function calcular_dv_teorico_total() {
  delta_v_teorico = 0;
  for (let i = 0; i < etapas.length; i++) delta_v_teorico += calcular_dv_teorico_etapa(i);
}
function v_orbital(h) { return Math.sqrt(G_CONST * M_T / (R_T + h)); }
function v_escape(h)  { return Math.sqrt(2 * G_CONST * M_T / (R_T + h)); }

function calcular_elementos_orbitales() {
  let r   = Math.sqrt(px*px + py*py);
  let v2  = vx*vx + vy*vy;
  let mu  = G_CONST * M_T;
  let eps = v2/2 - mu/r;
  let Lz  = px*vy - py*vx;

  let arg = 1 + 2*eps*(Lz*Lz)/(mu*mu);
  let ecc = arg >= 0 ? Math.sqrt(arg) : 0;

  let p = (Lz*Lz) / mu;

  let rp = p / (1 + ecc);
  let ra = ecc < 1 ? p / (1 - ecc) : Infinity;

  return {
    ecc,
    eps,
    rp: rp - R_T,
    ra: ecc < 1 ? ra - R_T : Infinity,
  };
}

// ============================================================
// GUIADO
// ============================================================
function calcular_guiado() {
  let r = Math.sqrt(px*px + py*py);

  if (modo_guiado === 'vertical') {
    return { tx: px/r, ty: py/r };
  }

  if (modo_guiado === 'gravity_turn') {
    let radial_x = px / r, radial_y = py / r;
    let tx, ty;
    if (speed < 5) {
      tx = radial_x; ty = radial_y;
    } else {
      tx = vx / speed; ty = vy / speed;
    }

    let gamma = tx * radial_x + ty * radial_y;
    if (gamma <= 0) {
      let gamma_min = Math.sin(5 * Math.PI / 180);
      tx += gamma_min * radial_x;
      ty += gamma_min * radial_y;
      let n2 = Math.sqrt(tx*tx + ty*ty);
      tx /= n2; ty /= n2;
    }

    return { tx, ty };
  }

  if (modo_guiado === 'prograde') {
    if (speed < 1) return { tx: px/r, ty: py/r };
    return { tx: vx/speed, ty: vy/speed };
  }

  if (modo_guiado === 'circularizacion') {
    if (speed < 1) return { tx: px/r, ty: py/r };
    return { tx: vx/speed, ty: vy/speed };
  }

  if (modo_guiado === 'prograde_seguro') {
    if (speed < 1) return { tx: px/r, ty: py/r };
    let pg_x = vx / speed, pg_y = vy / speed;
    let rad_x = px / r,    rad_y = py / r;
    let tx = 0.5 * pg_x + 0.5 * rad_x;
    let ty = 0.5 * pg_y + 0.5 * rad_y;
    let n = Math.sqrt(tx*tx + ty*ty);
    return { tx: tx/n, ty: ty/n };
  }

  return { tx: px/r, ty: py/r };
}

// ============================================================
// CAPA 2: FÍSICA
// ============================================================
function calcular_throttle() {
  if (fase !== 'circularizacion') return 1;

  let orb = calcular_elementos_orbitales();
  let falta = ALTURA_SEGURIDAD - orb.rp;

  if (falta <= 0) return THROTTLE_MIN;
  if (falta >= THROTTLE_MARGEN) return 1;

  let frac = falta / THROTTLE_MARGEN;
  return THROTTLE_MIN + (1 - THROTTLE_MIN) * frac;
}

function paso_fisica() {
  let r = Math.sqrt(px*px + py*py);
  altitud = r - R_T;
  speed   = Math.sqrt(vx*vx + vy*vy);

  let g_mag = G_CONST * M_T / (r * r);
  let gx = -g_mag * (px / r);
  let gy = -g_mag * (py / r);

  rho = altitud > 0 ? rho0 * Math.exp(-altitud / H_ATM) : rho0;

  let etapa = etapas[etapa_actual];
  let Tx = 0, Ty = 0;
  if (etapa && etapa.activa && etapa.m_comb_restante > 0) {
    throttle_actual = calcular_throttle();
    let D_efectivo = etapa.D * throttle_actual;
    T = etapa.u0 * D_efectivo;
    etapa.m_comb_restante = Math.max(0, etapa.m_comb_restante - D_efectivo * dt);
    let guia = calcular_guiado();
    Tx = T * guia.tx;
    Ty = T * guia.ty;
    angulo_cohete = Math.atan2(guia.ty, guia.tx);
  } else {
    T = 0;
    throttle_actual = 1.0;
  }

  Fd_mag = 0;
  let Fdx = 0, Fdy = 0;
  if (speed > 0.01) {
    Fd_mag = 0.5 * rho * Cd_actual() * area_frontal() * speed * speed;
    Fdx = -Fd_mag * (vx / speed);
    Fdy = -Fd_mag * (vy / speed);
  }

  let m = masa_total();
  ax = (Tx + Fdx) / m + gx;
  ay = (Ty + Fdy) / m + gy;

  vx += ax * dt;
  vy += ay * dt;
  px += vx * dt;
  py += vy * dt;

  E_cinetica  = 0.5 * m * speed * speed;
  E_potencial = -G_CONST * M_T * m / r;
  E_mecanica  = E_cinetica + E_potencial;
  trabajo_arrastre += Fd_mag * speed * dt;

  let q = 0.5 * rho * speed * speed;
  if (q > datos_max_q.q) datos_max_q = { t, alt: altitud, v: speed, q };
}

// ============================================================
// CAPA 3: MISIÓN — HOHMANN AUTOMÁTICO
// ============================================================
function actualizar_mision() {
  if (altitud < 0 && !impacto_registrado && t > 1.0) {
    datos_impacto = { t, v: speed };
    impacto_registrado = true;
    simulacion_terminada = true;
    fase = 'impacto';
    return;
  }

  let r = Math.sqrt(px*px + py*py);
  let v_radial = (vx*px + vy*py) / r;
  let etapa = etapas[etapa_actual];

  let tiene_combustible = etapa && !etapa.separada && etapa.m_comb_restante > 0;

  let en_peligro = altitud < ALTURA_SEGURIDAD && v_radial < -30 &&
                   tiene_combustible && fase !== 'impacto' && fase !== 'vertical';

  if (en_peligro) {
    modo_guiado = 'prograde_seguro';
    if (!window.advertencia_seguridad) {
      console.warn('⚠ Altitud crítica ('+altitud.toFixed(0)+'m). Corrigiendo rumbo.');
      window.advertencia_seguridad = true;
    }
  } else if (window.advertencia_seguridad && altitud > ALTURA_SEGURIDAD * 1.1) {
    window.advertencia_seguridad = false;
  }

  // FASE 1: CUTOFF AUTOMÁTICO
  let orb_actual = calcular_elementos_orbitales();
  let ra_actual = orb_actual.ra;
  let apogeo_objetivo_alcanzado = ra_actual >= APOGEO_OBJETIVO && ra_actual !== Infinity;
  let subiendo = v_radial >= 0;

  if (apogeo_objetivo_alcanzado && subiendo && tiene_combustible && !cutoff_por_apogeo && etapa.activa) {
    cutoff_por_apogeo = true;
    esperando_apogeo_fisico = true;
    etapa.activa = false;
    console.log('✂ CUTOFF POR APOGEO: ra=' + (ra_actual/1000).toFixed(1) + 'km');
    console.log('⏳ Esperando apogeo físico para segunda quema...');
    console.log('💾 Combustible preservado: ' + etapa.m_comb_restante.toFixed(0) + ' kg');
  }

  // FASE 2: DETECCIÓN DE APOGEO FÍSICO Y REENCENDIDO
  let paso_por_apogeo_fisico = v_radial_prev >= 0 && v_radial < 0;

  if (esperando_apogeo_fisico && paso_por_apogeo_fisico && tiene_combustible && !segunda_quema_realizada) {
    segunda_quema_realizada = true;
    esperando_apogeo_fisico = false;
    etapa.activa = true;
    etapa.v_inicio = speed;
    fase = 'circularizacion';
    modo_guiado = 'circularizacion';
    flashes.push({ vida: 1.0 });
    console.log('🔥 SEGUNDA QUEMA ACTIVADA en apogeo físico');
    console.log('📍 Altitud apogeo: ' + (altitud/1000).toFixed(1) + ' km');
    console.log('🎯 Objetivo: circularizar a periapsis >= ' + (ALTURA_SEGURIDAD/1000).toFixed(0) + ' km');
  }

  if (!apogeo_objetivo_alcanzado && cutoff_por_apogeo) {
    cutoff_por_apogeo = false;
  }

  // ----------------------------------------------------------
  if (fase === 'vertical') {
    modo_guiado = 'vertical';
    if (altitud >= alt_inicio_giro) {
      fase = 'gravity_turn';
      modo_guiado = 'gravity_turn';
      let kick_rad = angulo_kick * Math.PI / 180;
      let perp_x =  py / r;
      let perp_y = -px / r;
      vx += perp_x * speed * Math.sin(kick_rad);
      vy += perp_y * speed * Math.sin(kick_rad);
      let ns = Math.sqrt(vx*vx + vy*vy);
      if (ns > 0) { vx = vx/ns*speed; vy = vy/ns*speed; }
    }

  } else if (fase === 'gravity_turn') {
    if (!en_peligro) modo_guiado = 'gravity_turn';

    let alguna_con_combustible = etapas.some(e => !e.separada && e.m_comb_restante > 0);
    if (!alguna_con_combustible && !en_peligro) {
      fase = 'coasting';
      modo_guiado = 'prograde';
      delta_v_real = speed;
      max_q_registrado = true;
    }

  } else if (fase === 'coasting_interetapa') {
    if (!en_peligro) modo_guiado = 'prograde';

    let puede_encender = etapa && !etapa.separada && etapa.m_comb_restante > 0;
    let orb = calcular_elementos_orbitales();
    let periapsis_bajo_tierra = orb.rp < 0;
    let ra_finita = orb.ecc < 1 && orb.ra !== Infinity;
    let altura_al_apogeo = ra_finita ? orb.ra - altitud : Infinity;
    let umbral_m = ra_finita ? Math.max(orb.ra * (umbral_encendido / 100), 5000) : 0;
    let ventana_hohmann = ra_finita && altura_al_apogeo <= umbral_m && v_radial >= 0;
    let paso_apogeo = v_radial_prev >= 0 && v_radial < 0;
    let no_esperando_segunda = !esperando_apogeo_fisico;

    if (puede_encender && no_esperando_segunda && (periapsis_bajo_tierra || ventana_hohmann || paso_apogeo || en_peligro)) {
      etapa.activa = true;
      etapa.v_inicio = speed;
      if (en_peligro) {
        fase = 'gravity_turn';
        modo_guiado = 'prograde_seguro';
      } else {
        fase = 'circularizacion';
        modo_guiado = 'circularizacion';
      }
      flashes.push({ vida: 0.7 });
    }

    if (!puede_encender && paso_apogeo) {
      fase = 'coasting';
      modo_guiado = 'prograde';
    }
    v_radial_prev = v_radial;

  } else if (fase === 'circularizacion') {
    if (!en_peligro) modo_guiado = 'circularizacion';

    let orb = calcular_elementos_orbitales();
    let sin_combustible = !etapa || !etapa.activa || etapa.m_comb_restante <= 0;
    let periapsis_ok = orb.rp >= ALTURA_SEGURIDAD;

    // Corrección 2026: si la etapa se agotó y queda otra, verificar_burnout()
    // hace la separación. Antes se apagaba aquí y la etapa siguiente no encendía.
    let falta_separar = etapa && etapa.activa && etapa.m_comb_restante <= 0 &&
                        etapa_actual + 1 < etapas.length;

    if (periapsis_ok || (sin_combustible && !falta_separar)) {
      fase = 'coasting';
      modo_guiado = 'prograde';
      if (etapa) etapa.activa = false;
      delta_v_real = speed;
    }

  } else if (fase === 'coasting') {
    if (!en_peligro) modo_guiado = 'prograde';
    else if (tiene_combustible) {
      fase = 'gravity_turn';
    }
    if (v_radial_prev >= 0 && v_radial < 0 && !apogeo_registrado) {
      apogeo_registrado = true;
      datos_apogeo = { t, alt: altitud, v: speed };
    }
    v_radial_prev = v_radial;

  } else if (fase === 'impacto') {
    // ya manejado al inicio
  }

  v_radial_prev = v_radial;
}

// ============================================================
// BURNOUT Y SEPARACIÓN
// ============================================================
function verificar_burnout() {
  let etapa = etapas[etapa_actual];
  if (!etapa || etapa.separada || etapa.burnout_registrado) return;
  if (!etapa.activa || etapa.m_comb_restante > 0) return;

  let r_bo     = Math.sqrt(px*px + py*py);
  let rad_x_bo = px/r_bo, rad_y_bo = py/r_bo;
  let v_rad_bo = vx*rad_x_bo + vy*rad_y_bo;
  let v_tan_bo = Math.sqrt(Math.max(0, speed*speed - v_rad_bo*v_rad_bo));
  let ang_bo   = (Math.atan2(v_rad_bo, v_tan_bo) * 180 / Math.PI).toFixed(1);
  let dv       = speed - etapa.v_inicio;
  let orb_bo   = calcular_elementos_orbitales();
  etapa.burnout_registrado = true;
  etapa.datos_burnout = {
    t, alt: altitud, v: speed,
    ang: ang_bo, dv,
    ecc: orb_bo.ecc.toFixed(6),
    rp:  orb_bo.rp, ra: orb_bo.ra,
  };
  eventos_etapas.push({ tipo: 'burnout', etapa: etapa_actual, t });

  if (etapa_actual + 1 < etapas.length) {
    objetos_caidos.push({ px, py, vx, vy, m: etapa.m_estr, Cd: etapa.Cd, r: etapa.r });
    flashes.push({ vida: 1.0 });
    etapa.activa = false; etapa.separada = true;
    etapa_actual++;
    if (modo_mision === 'leo' && speed > VEL_MIN_SES) {
      etapas[etapa_actual].activa = true;
      etapas[etapa_actual].v_inicio = speed;
      fase = 'circularizacion';
      modo_guiado = 'circularizacion';
    } else {
      fase = 'coasting_interetapa';
    }
    eventos_etapas.push({ tipo: 'separacion', etapa: etapa_actual-1, t });
  } else {
    etapa.activa = false;
  }
}

// ============================================================
// DETECCIÓN DE ÓRBITA
// ============================================================
function verificar_orbita() {
  if (orbita_detectada) return;
  if (fase !== 'coasting' && fase !== 'circularizacion') return;
  let orb = calcular_elementos_orbitales();
  if (orb.ecc >= 0 && orb.ecc < 1.0 && altitud > 80000 && orb.rp > 0) {
    orbita_detectada = true;
    datos_orbita = { t, alt: altitud, v: speed, ecc: orb.ecc, rp: orb.rp, ra: orb.ra };
  }
}

// ============================================================
// DRAW
// ============================================================
function draw() {
  if (!sim_iniciada) {
    dibujar_estrellas_pantalla(1.0);
    dibujar_tierra_pantalla();
    noStroke(); fill(50, 90, 120); textAlign(CENTER); textSize(13);
    text('Configura los parámetros y pulsa  ▶ INICIAR SIMULACIÓN', width/2, height*0.85);
    textAlign(LEFT);
    return;
  }

  let atm_t = constrain(altitud / 80000, 0, 1);
  background(int(lerp(8,2,atm_t)), int(lerp(18,4,atm_t)), int(lerp(40,8,atm_t)));

  if (!pausado && !simulacion_terminada) {
    let pasos = sim_speed * 2;
    for (let i = 0; i < pasos; i++) {
      if (simulacion_terminada) break;
      paso_fisica();
      actualizar_mision();
      verificar_burnout();
      verificar_orbita();
      t += dt;
      if (paso_hist++ % 4 === 0) {
        tray_wx.push(px); tray_wy.push(py); tray_wfase.push(fase);
        hist_t.push(t); hist_alt.push(altitud); hist_v.push(speed); hist_fase.push(fase);
        if (tray_wx.length > 30000) { tray_wx.shift(); tray_wy.shift(); tray_wfase.shift(); }

        let orb_snap = calcular_elementos_orbitales();
        snapshots.push({
          t, px, py, vx, vy, altitud, speed,
          fase, modo_guiado, T,
          etapa_idx: etapa_actual,
          ecc: orb_snap.ecc, rp: orb_snap.rp, ra: orb_snap.ra,
          combustibles: etapas.map(e => e.m_comb_restante),
        });
        if (snapshots.length > 5000) snapshots.shift();
        actualizar_slider_tiempo();
      }
    }
    for (let obj of objetos_caidos) {
      let ro = Math.sqrt(obj.px*obj.px + obj.py*obj.py);
      if (ro < R_T) continue;
      let g_o  = G_CONST * M_T / (ro*ro);
      let rho_o = rho0 * Math.exp(-(ro-R_T)/H_ATM);
      let spd_o = Math.sqrt(obj.vx*obj.vx + obj.vy*obj.vy);
      let Fd_o  = 0.5 * rho_o * obj.Cd * (Math.PI*obj.r*obj.r) * spd_o * spd_o;
      let ax_o  = -g_o*(obj.px/ro) + (spd_o>0.01 ? -Fd_o*obj.vx/(spd_o*obj.m) : 0);
      let ay_o  = -g_o*(obj.py/ro) + (spd_o>0.01 ? -Fd_o*obj.vy/(spd_o*obj.m) : 0);
      obj.vx += ax_o * dt; obj.vy += ay_o * dt;
      obj.px += obj.vx * dt; obj.py += obj.vy * dt;
    }
  }

  dibujar_escena();
  dibujar_hud();

  if (drawer_abierto) dibujar_grafica_html();
  if (frameCount % 2 === 0) {
    actualizar_panel_sincrono();
    actualizar_panel_asincrono();
  }
}

// ============================================================
// ESCENA
// ============================================================
function dibujar_escena() {
  let cx = width / 2, cy = height / 2;

  if (cam_siguiendo && sim_iniciada) {
    cam_x += (px - cam_x) * 0.05;
    cam_y += (py - cam_y) * 0.05;
  }

  push();
  translate(cx, cy);
  scale(cam_zoom, -cam_zoom);
  translate(-cam_x, -cam_y);

  noStroke();
  for (let s of estrellas) {
    fill(s.brillo, s.brillo, s.brillo+20, s.brillo*0.7);
    ellipse(s.x * R_T * 10, s.y * R_T * 10, s.tam/cam_zoom, s.tam/cam_zoom);
  }

  noStroke();
  let capas = [
    { r: R_T+100000, c: [60,120,200,12] },
    { r: R_T+50000,  c: [50,110,180,18] },
    { r: R_T+12000,  c: [70,140,220,22] },
  ];
  for (let c of capas) {
    fill(c.c[0],c.c[1],c.c[2],c.c[3]);
    ellipse(0, 0, c.r*2, c.r*2);
  }

  fill(15,45,90); noStroke(); ellipse(0,0,R_T*2,R_T*2);
  fill(25,100,50); ellipse(0,0,R_T*2-80000,R_T*2-80000);
  fill(20,60,130,160); ellipse(0,0,R_T*2-20000,R_T*2-20000);

  dibujar_trayectoria_mundo();
  dibujar_orbita_analitica();

  for (let obj of objetos_caidos) {
    let ro = Math.sqrt(obj.px*obj.px+obj.py*obj.py);
    if (ro >= R_T) {
      push(); translate(obj.px, obj.py);
      let sz = max(R_T*0.002, 3000);
      fill(140,140,140,160); stroke(100); strokeWeight(sz*0.02);
      rect(-sz*0.3,-sz*0.5,sz*0.6,sz);
      pop();
    }
  }

  dibujar_cohete_mundo();

  pop();

  let sx_cohete = cx + (px - cam_x) * cam_zoom;
  let sy_cohete = cy - (py - cam_y) * cam_zoom;
  dibujar_particulas_pantalla(sx_cohete, sy_cohete);

  if (altitud < 12000) dibujar_nubes_overlay(cx, cy);

  dibujar_escala_mundo();

  if (sim_iniciada) {
    let opciones = [1, 2, 5, 10];
    let bw = 38, bh = 26;
    let bx0 = width - (bw + 4) * opciones.length - 10;
    let by0 = height - 90;
    for (let i = 0; i < opciones.length; i++) {
      let bx = bx0 + i * (bw + 4);
      let activo = sim_speed === opciones[i];
      noStroke();
      fill(activo ? color(0,200,120,220) : color(20,40,60,180));
      rect(bx, by0, bw, bh, 4);
      fill(activo ? 255 : 140);
      textAlign(CENTER); textSize(11);
      text(opciones[i]+'x', bx + bw/2, by0 + 17);
    }
  }

  if (!cam_siguiendo && sim_iniciada) {
    let bx = width - 110, by0 = 44;
    noStroke(); fill(0, 200, 120, 200);
    rect(bx, by0, (38+4)*4 - 4, 26, 4);
    fill(255); textAlign(CENTER); textSize(11);
    text('⊙ seguir cohete', bx + ((38+4)*4-4)/2, by0 + 17);
  }
  textAlign(LEFT); textSize(12);
}

function dibujar_trayectoria_mundo() {
  if (tray_wx.length < 2) return;
  const COL = {
    'vertical':            [255,200,  0],
    'gravity_turn':        [  0,220,255],
    'coasting':            [140,160,180],
    'coasting_interetapa': [  0,160,220],
    'circularizacion':     [180, 80,255],
    'impacto':             [255, 50, 50],
  };
  let w = max(500, 1/cam_zoom);
  strokeWeight(w); noFill();
  for (let i = 1; i < tray_wx.length; i++) {
    let f = tray_wfase[i];
    let col = COL[f] || [180,180,180];
    stroke(col[0],col[1],col[2],180);
    line(tray_wx[i-1], tray_wy[i-1], tray_wx[i], tray_wy[i]);
  }
}

// ============================================================
// ÓRBITA ANALÍTICA
// ============================================================
function dibujar_orbita_analitica() {
  let r = Math.sqrt(px*px + py*py);
  if (r < 1) return;

  let mu = G_CONST * M_T;
  let Lz = px*vy - py*vx;
  if (Math.abs(Lz) < 1e-3) return;

  let ex = (vy*Lz)/mu - px/r;
  let ey = (-vx*Lz)/mu - py/r;
  let e  = Math.sqrt(ex*ex + ey*ey);
  if (e >= 0.999) return;

  let omega = Math.atan2(ey, ex);
  let p = (Lz*Lz) / mu;
  let a = p / (1 - e*e);
  let b = a * Math.sqrt(Math.max(0, 1 - e*e));
  let c = a * e;

  let rp = p / (1 + e);
  let ra = p / (1 - e);
  let h_pe = rp - R_T;
  let h_ap = ra - R_T;

  let ecx = -c * Math.cos(omega);
  let ecy = -c * Math.sin(omega);

  let pe_x = rp * Math.cos(omega);
  let pe_y = rp * Math.sin(omega);
  let ap_x = -ra * Math.cos(omega);
  let ap_y = -ra * Math.sin(omega);

  push();
  translate(ecx, ecy);
  rotate(omega);
  noFill();
  
  if (orbita_detectada) {
    stroke(0, 255, 150, 180);
    strokeWeight(max(500, 1.5/cam_zoom));
  } else {
    stroke(0, 200, 255, 140);
    strokeWeight(max(400, 1.2/cam_zoom));
  }
  
  drawingContext.setLineDash([8/cam_zoom, 6/cam_zoom]);
  ellipse(0, 0, a*2, b*2);
  drawingContext.setLineDash([]);
  pop();

  dibujar_marcador_orbital(pe_x, pe_y, 'Pe', h_pe, [255, 100, 100]);
  dibujar_marcador_orbital(ap_x, ap_y, 'Ap', h_ap, [100, 255, 100]);
}

function dibujar_marcador_orbital(x, y, etiqueta, altura_m, color_rgb) {
  let screen_x = width/2 + (x - cam_x) * cam_zoom;
  let screen_y = height/2 - (y - cam_y) * cam_zoom;
  
  if (screen_x < -100 || screen_x > width+100 || screen_y < -100 || screen_y > height+100) {
    return;
  }

  push();
  translate(x, y);
  
  noStroke();
  fill(color_rgb[0], color_rgb[1], color_rgb[2], 220);
  let tam_punto = max(8000, 30000 * cam_zoom);
  ellipse(0, 0, tam_punto, tam_punto);
  
  let altura_texto = altura_m < 1000 ? nf(altura_m, 1, 0) + ' m' : nf(altura_m/1000, 1, 1) + ' km';
  let label = etiqueta + ': ' + altura_texto;
  
  resetMatrix();
  
  let text_x = screen_x;
  let text_y = screen_y - 30;
  
  textSize(14);
  let text_w = textWidth(label) + 16;
  let text_h = 22;
  
  fill(0, 0, 0, 200);
  noStroke();
  rectMode(CENTER);
  rect(text_x, text_y, text_w, text_h, 4);
  
  stroke(color_rgb[0], color_rgb[1], color_rgb[2], 150);
  strokeWeight(1);
  noFill();
  rect(text_x, text_y, text_w, text_h, 4);
  
  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(14);
  text(label, text_x, text_y);
  
  pop();
}

function dibujar_cohete_mundo() {
  let n   = etapas.filter(e => !e.separada).length;
  let sz  = max(R_T*0.006, 1/cam_zoom*10);
  let etapa = etapas[etapa_actual];
  let motor_on = etapa && etapa.activa && etapa.m_comb_restante > 0;
  let ang_mundo = angulo_cohete;

  push();
  translate(px, py);
  rotate(ang_mundo - HALF_PI);

  if (motor_on) {
    noStroke();
    fill(255,100,0,120); ellipse(0,-sz*0.4,sz*0.6,sz*1.4);
    fill(255,220,50,200); ellipse(0,-sz*0.2,sz*0.3,sz*0.7);
  }

  fill(200,210,225); stroke(100,120,140); strokeWeight(sz*0.04);
  triangle(-sz*0.3,sz*n, sz*0.3,sz*n, 0,sz*(n+0.7));

  for (let i=0; i<n; i++) {
    let tono = i%2===0?220:185;
    fill(tono,tono,tono); stroke(100,120,140); strokeWeight(sz*0.04);
    rect(-sz*0.3, sz*i, sz*0.6, sz, sz*0.04);
  }

  fill(160,170,185); noStroke();
  triangle(-sz*0.3,0,-sz*0.8,-sz*0.5,-sz*0.3,sz*0.4);
  triangle( sz*0.3,0, sz*0.8,-sz*0.5, sz*0.3,sz*0.4);

  pop();
  
  let altura_actual = altitud;
  let altura_texto = altura_actual < 1000 ? nf(altura_actual, 1, 0) + ' m' : nf(altura_actual/1000, 1, 1) + ' km';
  
  let screen_x = width/2 + (px - cam_x) * cam_zoom;
  let screen_y = height/2 - (py - cam_y) * cam_zoom;
  
  push();
  resetMatrix();
  
  let label = 'Alt: ' + altura_texto;
  textSize(13);
  let tw = textWidth(label) + 12;
  let th = 20;
  
  fill(0, 0, 0, 200);
  noStroke();
  rectMode(CENTER);
  rect(screen_x, screen_y - 35, tw, th, 4);
  
  stroke(255, 220, 100, 150);
  strokeWeight(1);
  noFill();
  rect(screen_x, screen_y - 35, tw, th, 4);
  
  noStroke();
  fill(255, 220, 100);
  textAlign(CENTER, CENTER);
  textSize(13);
  text(label, screen_x, screen_y - 35);
  
  pop();
}

function dibujar_particulas_pantalla(sx, sy) {
  let etapa = etapas[etapa_actual];
  if (!pausado && etapa && etapa.activa && etapa.m_comb_restante > 0) {
    let dir_x = Math.cos(angulo_cohete + Math.PI);
    let dir_y = -Math.sin(angulo_cohete + Math.PI);
    for (let i = 0; i < 3; i++) {
      particulas.push({
        x: sx+dir_x*8+random(-3,3), y: sy+dir_y*8+random(-3,3),
        vx: dir_x*random(1.5,3.5)+random(-0.5,0.5),
        vy: dir_y*random(1.5,3.5)+random(-0.5,0.5),
        vida:1.0, tipo:random()<0.6?'llama':'humo', tam:random(4,10)
      });
    }
  }
  noStroke();
  for (let i=particulas.length-1;i>=0;i--) {
    let p=particulas[i]; p.x+=p.vx; p.y+=p.vy;
    p.vida-=p.tipo==='llama'?0.07:0.04;
    if(p.vida<=0){particulas.splice(i,1);continue;}
    if(p.tipo==='llama') fill(255,map(p.vida,0,1,80,240),0,p.vida*255);
    else{let br=map(p.vida,0,1,50,120);fill(br,br,br,p.vida*100);}
    ellipse(p.x,p.y,p.tam*p.vida,p.tam*p.vida);
  }
  for(let i=flashes.length-1;i>=0;i--){
    let f=flashes[i];f.vida-=0.08;
    if(f.vida<=0){flashes.splice(i,1);continue;}
    fill(255,220,80,f.vida*200); ellipse(sx,sy,f.vida*50,f.vida*18);
  }
}

function dibujar_nubes_overlay(cx, cy) {
  let cohete_sy = cy;
  let zona_v = max(altitud*3, 2000);
  let escala = (height*0.6)/zona_v;
  let fade = constrain(map(altitud,6000,12000,1,0),0,1);
  noStroke();
  for (let n of nubes) {
    let nube_sy = cohete_sy + (altitud-n.alt_m)*escala;
    if (nube_sy<-80||nube_sy>height+80) continue;
    let nube_sx = cx+n.x_rel*(width*0.4);
    let a=n.alpha*fade;
    fill(225,235,248,a);
    ellipse(nube_sx,nube_sy,n.ancho,n.alto);
    ellipse(nube_sx-n.ancho*0.28,nube_sy+n.alto*0.12,n.ancho*0.65,n.alto*0.8);
    ellipse(nube_sx+n.ancho*0.28,nube_sy+n.alto*0.12,n.ancho*0.65,n.alto*0.8);
  }
}

function dibujar_escala_mundo() {
  let bx=320, by=height-50;
  let metros_ref = Math.pow(10, Math.round(Math.log10(200/cam_zoom)));
  let px_barra = metros_ref * cam_zoom;
  if (px_barra<20){metros_ref*=5;px_barra*=5;}
  if (px_barra>300){metros_ref/=5;px_barra/=5;}
  stroke(100,150,200,150); strokeWeight(1);
  line(bx,by,bx+px_barra,by);
  line(bx,by-4,bx,by+4); line(bx+px_barra,by-4,bx+px_barra,by+4);
  noStroke(); fill(100,150,200,180); textAlign(CENTER); textSize(10);
  let lbl = metros_ref>=1000?(metros_ref/1000).toFixed(0)+' km':metros_ref.toFixed(0)+' m';
  text(lbl, bx+px_barra/2, by-8);
  textAlign(LEFT); textSize(12);
}

// ============================================================
// SLIDER DE TIEMPO
// ============================================================
function crear_slider_tiempo() {
  if (document.getElementById('time-scrubber-container')) return;
  let cont = document.createElement('div');
  cont.id = 'time-scrubber-container';
  cont.style.cssText = 'position:fixed; left:320px; right:10px; bottom:108px; ' +
    'background:rgba(8,16,26,0.92); border:1px solid rgba(0,200,255,0.25); ' +
    'border-radius:6px; padding:8px 12px; z-index:50; font-family:"Share Tech Mono",monospace; ' +
    'color:#7fa8c9; font-size:11px; display:none;';

  let row = document.createElement('div');
  row.style.cssText = 'display:flex; align-items:center; gap:10px;';

  let lbl = document.createElement('span');
  lbl.id = 'time-scrubber-label';
  lbl.style.cssText = 'white-space:nowrap; min-width:130px;';
  lbl.textContent = 'Inspección: t=0.0s';

  let slider = document.createElement('input');
  slider.type = 'range'; slider.id = 'time-scrubber';
  slider.min = 0; slider.max = 0; slider.value = 0;
  slider.style.cssText = 'flex:1; accent-color:#00c8ff;';
  slider.oninput = () => {
    snap_idx = parseInt(slider.value);
    modo_inspeccion = true;
    pausado = true;
    cam_siguiendo = false;
    aplicar_snapshot(snap_idx);
  };

  let btnLive = document.createElement('button');
  btnLive.textContent = '⏵ EN VIVO';
  btnLive.style.cssText = 'background:rgba(0,200,120,0.25); color:#0f8; border:1px solid rgba(0,200,120,0.5); ' +
    'border-radius:4px; padding:4px 10px; cursor:pointer; font-family:inherit; font-size:10px;';
  btnLive.onclick = () => {
    modo_inspeccion = false;
    pausado = false;
  };

  row.appendChild(lbl); row.appendChild(slider); row.appendChild(btnLive);
  cont.appendChild(row);
  document.body.appendChild(cont);
}

function actualizar_slider_tiempo() {
  let slider = document.getElementById('time-scrubber');
  let cont = document.getElementById('time-scrubber-container');
  if (!slider || !cont) return;
  cont.style.display = snapshots.length > 1 ? 'block' : 'none';
  slider.max = snapshots.length - 1;
  if (!modo_inspeccion) slider.value = snapshots.length - 1;
}

function aplicar_snapshot(idx) {
  let s = snapshots[idx];
  if (!s) return;
  px = s.px; py = s.py; vx = s.vx; vy = s.vy;
  altitud = s.altitud; speed = s.speed;
  fase = s.fase; modo_guiado = s.modo_guiado; T = s.T;
  etapa_actual = s.etapa_idx;
  t = s.t;
  if (s.combustibles) {
    s.combustibles.forEach((c, i) => { if (etapas[i]) etapas[i].m_comb_restante = c; });
  }
  let lbl = document.getElementById('time-scrubber-label');
  if (lbl) lbl.textContent = 'Inspección: t=' + nf(s.t,1,1) + 's';
}

// ============================================================
// HUD
// ============================================================
function dibujar_hud() {
  let bx=320, by=height-58, bw=width-bx-110;
  noFill(); stroke(20,40,60); strokeWeight(0.5);
  rect(bx, by, bw, 45);

  noStroke(); fill(50,80,110); textAlign(LEFT); textSize(11);
  let orb_hud = calcular_elementos_orbitales();
  text('t='+nf(t,1,1)+'s', bx+10, by+14);
  text('alt='+(altitud<1000?nf(altitud,1,0)+'m':nf(altitud/1000,1,1)+'km'), bx+90, by+14);
  text('v='+nf(speed,1,0)+'m/s', bx+210, by+14);
  text('fase='+fase, bx+10, by+32);
  let rp_str = orb_hud.rp < 0 ? nf(orb_hud.rp/1000,1,0)+'km⚠' : nf(orb_hud.rp/1000,1,0)+'km';
  let ra_str = orb_hud.ecc >= 1 ? '∞' : nf(orb_hud.ra/1000,1,0)+'km';
  text('Pe='+rp_str+'  Ap='+ra_str+'  e='+orb_hud.ecc.toFixed(4), bx+200, by+32);

  textAlign(RIGHT); fill(40,60,85);
  text('[ESPACIO] pausa   [R] reiniciar   [scroll] zoom   [F] seguir cohete', width-20, by+24);

  if (pausado && !modo_inspeccion) { textAlign(CENTER); fill(255,80,60); textSize(13); text('◼ PAUSADO', width/2, by-10); }
  if (modo_inspeccion) { textAlign(CENTER); fill(200,180,0); textSize(13); text('◉ MODO INSPECCIÓN (t='+nf(t,1,1)+'s)', width/2, by-10); }
  if (simulacion_terminada) { noStroke(); fill(0,255,180); textAlign(CENTER); textSize(14); text('■ SIMULACIÓN COMPLETADA ■', width/2, 36); }
  if (impacto_registrado && !orbita_detectada) { noStroke(); fill(255,80,60); textAlign(CENTER); textSize(12); text('✖ IMPACTO — No se alcanzó órbita', width/2, 56); }
  if (orbita_detectada) { noStroke(); fill(200,80,255); textAlign(CENTER); textSize(12); text('◈ ÓRBITA ESTABLE DETECTADA', width/2, 56); }
  if (modo_guiado === 'prograde_seguro') { noStroke(); fill(255,180,0); textAlign(CENTER); textSize(11); text('⚠ CORRIGIENDO ALTITUD', width/2, 76); }
  if (modo_guiado === 'circularizacion') { noStroke(); fill(180,80,255); textAlign(CENTER); textSize(11); text('◉ QUEMA DE CIRCULARIZACIÓN — throttle '+nf(throttle_actual*100,1,0)+'%', width/2, 76); }
  
  if (cutoff_por_apogeo && esperando_apogeo_fisico) {
    noStroke(); fill(255, 200, 0); textAlign(CENTER); textSize(11);
    text('⏳ COASTING — Esperando apogeo para segunda quema', width/2, 96);
  }
  if (segunda_quema_realizada && fase === 'circularizacion') {
    noStroke(); fill(0, 255, 180); textAlign(CENTER); textSize(11);
    text('🔥 SEGUNDA QUEMA — Circularización en apogeo', width/2, 96);
  }
}

// ============================================================
// TIERRA (pantalla de inicio)
// ============================================================
function dibujar_tierra_pantalla() {
  let cx=width/2, cy=height/2;
  let rp = min(width,height)*0.28;
  noStroke(); fill(15,45,90); ellipse(cx,cy,rp*2,rp*2);
  fill(25,100,50); ellipse(cx,cy,rp*1.93,rp*1.93);
  fill(20,60,130,160); ellipse(cx,cy,rp*1.96,rp*1.96);
  noFill(); stroke(80,140,220,30); strokeWeight(rp*0.05);
  ellipse(cx,cy,rp*2.08,rp*2.08);
}

function dibujar_estrellas_pantalla(op) {
  noStroke();
  for (let s of estrellas) {
    let br = s.brillo*op;
    fill(br,br,br+20,br);
    ellipse(s.x*width, s.y*height, s.tam, s.tam);
  }
}

// ============================================================
// PANELES — ACTUALIZAR
// ============================================================
function actualizar_panel_sincrono() {
  if (!etapas.length) return;
  let etapa = etapas[etapa_actual] || etapas[etapas.length-1];
  let m = masa_total();
  function set(k,v) { if(syncRefs[k]) syncRefs[k].textContent=v; }

  set('s-fase', fase.replace('_',' ').toUpperCase() + ' [' + modo_guiado + ']');
  set('s-t',    nf(t,1,2)+' s');
  set('s-alt',  altitud<1000?nf(altitud,1,1)+' m':nf(altitud/1000,1,2)+' km');
  set('s-spd',  nf(speed,1,1)+' m/s');
  set('s-vx',   nf(vx,1,1)+' m/s');
  set('s-vy',   nf(vy,1,1)+' m/s');

  let r_now = Math.sqrt(px*px + py*py);
  if (r_now > 0) {
    let rad_x = px/r_now, rad_y = py/r_now;
    let v_rad  = vx*rad_x + vy*rad_y;
    let v_tan  = Math.sqrt(Math.max(0, speed*speed - v_rad*v_rad));
    let ang_local = (Math.atan2(v_rad, v_tan) * 180 / Math.PI).toFixed(1);
    set('s-ang', ang_local + '° (local)');
  } else {
    set('s-ang', '---');
  }
  set('s-m',    nf(m,1,1)+' kg');
  set('s-T',    nf(T,1,1)+' N' + (T > 0 ? ' 🔥' : ' ⭕'));
  set('s-throttle', T > 0 ? nf(throttle_actual*100,1,0)+' %' + (throttle_actual<1 ? ' ⚙' : '') : '---');
  set('s-Fd',   nf(Fd_mag,1,2)+' N');
  set('s-rho',  nf(rho,1,5)+' kg/m³');
  let h_safe = max(altitud, 0);
  let orb = calcular_elementos_orbitales();
  set('s-vorb', nf(v_orbital(h_safe),1,0)+' m/s');
  set('s-vesc', nf(v_escape(h_safe),1,0)+' m/s');
  set('s-ecc',  orb.ecc.toFixed(6));
  set('s-eps',  (orb.eps/1000).toFixed(3)+' kJ/kg');
  if (orb.rp < 0)      set('s-rp', nf(orb.rp/1000,1,1)+' km ⚠');
  else                  set('s-rp', nf(orb.rp/1000,1,1)+' km');
  if (orb.ecc >= 1)    set('s-ra', '∞ hiperbólica');
  else                  set('s-ra', nf(orb.ra/1000,1,1)+' km');
  if (etapa && !etapa.separada) {
    set('s-etapa', etapa.indice+' — '+etapa.nombre);
    set('s-comb',  nf(etapa.m_comb_restante,1,1)+' / '+etapa.m_comb+' kg');
    set('s-Isp',   nf(etapa.u0/g0,1,1)+' s');
  }
  set('s-dv-teo',  nf(delta_v_teorico,1,0)+' m/s');
  set('s-dv-real', nf(delta_v_real,1,0)+' m/s');
  set('s-efic', delta_v_teorico>0?nf((delta_v_real/delta_v_teorico)*100,1,1)+' %':'---');
  set('s-Ec', nf(E_cinetica/1e6,1,3)+' MJ');
  set('s-Ep', nf(E_potencial/1e6,1,3)+' MJ');
  set('s-Em', nf(E_mecanica/1e6,1,3)+' MJ');
  set('s-Wd', nf(trabajo_arrastre/1e6,1,3)+' MJ');
}

function actualizar_panel_asincrono() {
  if (!etapas.length) return;
  function set(k,v) { if(asyncRefs[k]) asyncRefs[k].textContent=v; }
  function show(id) { let el=document.getElementById(id); if(el) el.classList.remove('oculto'); }

  for (let i=0; i<etapas.length; i++) {
    if (etapas[i].burnout_registrado && etapas[i].datos_burnout) {
      show('ae-bo-'+i);
      let db = etapas[i].datos_burnout;
      set('ae-bo'+i+'-t',   nf(db.t,1,2)+' s');
      set('ae-bo'+i+'-alt', db.alt<1000?nf(db.alt,1,0)+'m':nf(db.alt/1000,1,2)+'km');
      set('ae-bo'+i+'-v',   nf(db.v,1,1)+' m/s');
      set('ae-bo'+i+'-ang', db.ang+'°');
      set('ae-bo'+i+'-dv',  nf(db.dv,1,1)+' m/s');
      set('ae-bo'+i+'-ecc', db.ecc);
      set('ae-bo'+i+'-rp',  db.rp<0?nf(db.rp/1000,1,1)+' km ⚠':nf(db.rp/1000,1,1)+' km');
      if (db.ra === Infinity) set('ae-bo'+i+'-ra', '∞');
      else set('ae-bo'+i+'-ra', nf(db.ra/1000,1,1)+' km');
    }
  }

  if (datos_max_q.q > 0 && t > 1) {
    show('ae-maxq');
    set('ae-mq-t',   nf(datos_max_q.t,1,2)+' s');
    set('ae-mq-alt', datos_max_q.alt<1000?nf(datos_max_q.alt,1,0)+'m':nf(datos_max_q.alt/1000,1,2)+'km');
    set('ae-mq-v',   nf(datos_max_q.v,1,1)+' m/s');
    set('ae-mq-q',   nf(datos_max_q.q,1,0)+' Pa');
  }

  if (apogeo_registrado && datos_apogeo.t !== undefined) {
    show('ae-apogeo');
    set('ae-ap-t',   nf(datos_apogeo.t,1,2)+' s');
    set('ae-ap-alt', datos_apogeo.alt<1000?nf(datos_apogeo.alt,1,0)+'m':nf(datos_apogeo.alt/1000,1,2)+'km');
    set('ae-ap-v',   nf(datos_apogeo.v,1,1)+' m/s');
  }

  if (orbita_detectada && datos_orbita.t !== undefined) {
    show('ae-orbita');
    set('ae-orb-t',   nf(datos_orbita.t,1,2)+' s');
    set('ae-orb-alt', datos_orbita.alt<1000?nf(datos_orbita.alt,1,0)+'m':nf(datos_orbita.alt/1000,1,2)+'km');
    set('ae-orb-v',   nf(datos_orbita.v,1,1)+' m/s');
    set('ae-orb-ecc', datos_orbita.ecc.toFixed(6));
    set('ae-orb-rp',  nf(datos_orbita.rp/1000,1,1)+' km');
    if (datos_orbita.ra === Infinity) set('ae-orb-ra', '∞');
    else set('ae-orb-ra', nf(datos_orbita.ra/1000,1,1)+' km');
  }

  if (impacto_registrado && datos_impacto.t !== undefined) {
    show('ae-impacto');
    set('ae-im-t', nf(datos_impacto.t,1,2)+' s');
    set('ae-im-v', nf(datos_impacto.v,1,1)+' m/s');
  }
}

// ============================================================
// GRÁFICA HTML (drawer) — ESTILO HUD AEROESPACIAL
// ============================================================
function dibujar_grafica_html() {
  let canvas = document.getElementById('grafica-canvas');
  if (!canvas) return;

  let body = document.getElementById('grafica-body');
  if (!body) return;

  // Ajustar tamaño al contenedor
  canvas.width  = body.clientWidth - 40;
  canvas.height = body.clientHeight - 40;

  let ctx = canvas.getContext('2d');
  let W = canvas.width;
  let H = canvas.height;

  // Márgenes internos
  let ml = 70, mr = 70, mt = 40, mb = 50;
  let gw = W - ml - mr;
  let gh = H - mt - mb;

  // Fondo
  ctx.fillStyle = '#0a0e18';
  ctx.fillRect(0, 0, W, H);

  if (!sim_iniciada || hist_t.length < 2) {
    ctx.fillStyle = 'rgba(60,90,120,0.6)';
    ctx.font = '12px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Inicia la simulación para ver la gráfica', W / 2, H / 2);
    return;
  }

  // Escalas
  let maxT = hist_t[hist_t.length - 1] || 1;
  let maxAlt = Math.max(...hist_alt, 1);
  let maxVel = Math.max(...hist_v, 1);
  let minVel = 0;

  // Grid
  ctx.strokeStyle = 'rgba(30,50,70,0.8)';
  ctx.lineWidth = 0.5;
  let gridN = 6;
  for (let i = 0; i <= gridN; i++) {
    let x = ml + gw * i / gridN;
    let y_ = mt + gh * i / gridN;
    ctx.beginPath(); ctx.moveTo(x, mt); ctx.lineTo(x, mt + gh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ml, y_); ctx.lineTo(ml + gw, y_); ctx.stroke();
  }

  // Colores por fase
  const COL_FASE = {
    'vertical':            '#ffc800',
    'gravity_turn':        '#00dcff',
    'coasting':            '#8ca0b4',
    'coasting_interetapa': '#5599cc',
    'circularizacion':     '#ff3cff',
    'impacto':             '#ff3232',
  };

  // — Curva altitud por fase —
  let fases_unicas = [...new Set(hist_fase)];
  for (let faseKey of fases_unicas) {
    let col = COL_FASE[faseKey] || '#666';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    let primero = true;
    for (let i = 0; i < hist_t.length; i++) {
      if (hist_fase[i] !== faseKey) continue;
      let px_ = ml + (hist_t[i] / maxT) * gw;
      let py_ = mt + gh - (hist_alt[i] / maxAlt) * gh;
      if (primero) { ctx.moveTo(px_, py_); primero = false; }
      else ctx.lineTo(px_, py_);
    }
    ctx.stroke();
  }

  // — Curva velocidad (eje derecho, gris) —
  ctx.strokeStyle = 'rgba(120,140,165,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < hist_t.length; i++) {
    let px_ = ml + (hist_t[i] / maxT) * gw;
    let py_ = mt + gh - ((hist_v[i] - minVel) / (maxVel - minVel)) * gh;
    if (i === 0) ctx.moveTo(px_, py_);
    else ctx.lineTo(px_, py_);
  }
  ctx.stroke();

  // — Líneas de eventos —
  ctx.font = '10px "Share Tech Mono", monospace';
  ctx.textAlign = 'center';
  for (let ev of eventos_etapas) {
    let ex = ml + (ev.t / maxT) * gw;
    if (ev.tipo === 'burnout') {
      ctx.strokeStyle = 'rgba(255,200,0,0.4)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(ex, mt); ctx.lineTo(ex, mt + gh); ctx.stroke();
      ctx.fillStyle = '#ffc800';
      ctx.fillText('B' + ev.etapa, ex, mt - 6);
    } else if (ev.tipo === 'separacion') {
      ctx.strokeStyle = 'rgba(255,255,200,0.3)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(ex, mt); ctx.lineTo(ex, mt + gh); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,200,0.7)';
      ctx.fillText('S' + ev.etapa, ex, mt - 18);
    }
  }
  if (apogeo_registrado && datos_apogeo.t !== undefined) {
    let ex = ml + (datos_apogeo.t / maxT) * gw;
    ctx.strokeStyle = 'rgba(0,255,200,0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(ex, mt); ctx.lineTo(ex, mt + gh); ctx.stroke();
    ctx.fillStyle = '#00ffc8';
    ctx.fillText('↑', ex, mt - 6);
  }
  if (impacto_registrado && datos_impacto.t !== undefined) {
    let ex = ml + (datos_impacto.t / maxT) * gw;
    ctx.strokeStyle = 'rgba(255,50,50,0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(ex, mt); ctx.lineTo(ex, mt + gh); ctx.stroke();
    ctx.fillStyle = '#ff3232';
    ctx.fillText('I', ex, mt - 6);
  }

  // — Ejes y etiquetas —
  ctx.font = '10px "Share Tech Mono", monospace';

  // Eje X — tiempo
  ctx.fillStyle = 'rgba(80,110,140,0.8)';
  ctx.textAlign = 'center';
  ctx.fillText('Tiempo (s)', ml + gw / 2, mt + gh + 42);
  for (let i = 0; i <= gridN; i++) {
    let val = (i / gridN) * maxT;
    ctx.fillText(val.toFixed(1), ml + gw * i / gridN, mt + gh + 16);
  }

  // Eje Y izq — altitud
  ctx.fillStyle = '#00dcff';
  ctx.textAlign = 'right';
  ctx.fillText('Alt (m)', ml - 8, mt - 6);
  for (let i = 0; i <= gridN; i++) {
    let val = (i / gridN) * maxAlt;
    let label = val < 1000 ? val.toFixed(0) : (val / 1000).toFixed(1) + 'k';
    ctx.fillText(label, ml - 6, mt + gh - gh * i / gridN + 4);
  }

  // Eje Y der — velocidad
  ctx.fillStyle = 'rgba(120,140,165,0.7)';
  ctx.textAlign = 'left';
  ctx.fillText('Vel (m/s)', ml + gw + 8, mt - 6);
  for (let i = 0; i <= gridN; i++) {
    let val = minVel + (i / gridN) * (maxVel - minVel);
    ctx.fillText(val.toFixed(0), ml + gw + 6, mt + gh - gh * i / gridN + 4);
  }

  // — Leyenda dinámica —
  const NOMBRE_FASE = {
    'vertical':            'Vertical',
    'gravity_turn':        'Gravity turn',
    'coasting':            'Coasting',
    'coasting_interetapa': 'Coast. inter.',
    'circularizacion':     'Circularización',
    'impacto':             'Impacto',
  };
  let leyenda = [];
  for (let fk of fases_unicas) {
    if (COL_FASE[fk]) leyenda.push({ c: COL_FASE[fk], t: NOMBRE_FASE[fk] || fk });
  }
  leyenda.push({ c: 'rgba(120,140,165,0.6)', t: 'Vel.' });

  let lx = ml + gw - 140;
  let ly = mt + 12;
  ctx.textAlign = 'left';
  for (let l of leyenda) {
    ctx.strokeStyle = l.c; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 16, ly); ctx.stroke();
    ctx.fillStyle = l.c;
    ctx.fillText(l.t, lx + 20, ly + 4);
    ly += 16;
  }

  // Borde
  ctx.strokeStyle = 'rgba(40,60,80,0.8)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(ml, mt, gw, gh);
}

// ============================================================
// INTERFAZ (HTML Y CSS)
// Adaptación para la página: contenido original de index.html y
// style.css, que la página no carga como archivos separados.
// ============================================================
function montar_interfaz() {
  let lienzo_base = document.getElementById('canvas');
  if (lienzo_base) lienzo_base.remove();
  let fuente = document.createElement('link');
  fuente.rel = 'stylesheet';
  fuente.href = 'https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap';
  document.head.appendChild(fuente);
  let estilo = document.createElement('style');
  estilo.textContent = CSS_INTERFAZ;
  document.head.appendChild(estilo);
  document.body.insertAdjacentHTML('beforeend', HTML_INTERFAZ);
}

const HTML_INTERFAZ = `
<!-- DRAWER GRÁFICA -->
<div id="grafica-drawer">
  <div id="grafica-header">
    <span id="grafica-titulo">📈 Gráfica de Vuelo</span>
    <button id="grafica-close-btn" onclick="if(window.toggleDrawer)toggleDrawer()">✕</button>
  </div>
  <div id="grafica-body">
    <canvas id="grafica-canvas"></canvas>
  </div>
</div>
<div id="drawer-overlay" onclick="if(window.toggleDrawer)toggleDrawer()"></div>
<!-- PANELES -->
<div id="paneles-container">
  <!-- CONFIG -->
  <div id="panel-config" class="panel-flotante">
    <div class="panel-header" onclick="if(window.togglePanel)togglePanel('panel-config')">
      <span class="panel-header-title">⚙ Configuración</span>
      <button class="panel-btn" id="btn-panel-config">▲</button>
    </div>
    <div class="panel-content" id="config-body"></div>
  </div>
  <!-- DATOS SÍNCRONOS -->
  <div id="panel-sync" class="panel-flotante">
    <div class="panel-header" onclick="if(window.togglePanel)togglePanel('panel-sync')">
      <span class="panel-header-title">◈ Datos Síncronos</span>
      <button class="panel-btn" id="btn-panel-sync">▲</button>
    </div>
    <div class="panel-content" id="sync-body"></div>
  </div>
  <!-- EVENTOS -->
  <div id="panel-async" class="panel-flotante">
    <div class="panel-header" onclick="if(window.togglePanel)togglePanel('panel-async')">
      <span class="panel-header-title">◉ Eventos</span>
      <button class="panel-btn" id="btn-panel-async">▲</button>
    </div>
    <div class="panel-content" id="async-body"></div>
  </div>
</div>
<!-- PESTAÑA GRÁFICA -->
<div id="grafica-tab" onclick="if(window.toggleDrawer)toggleDrawer()">
  <span id="grafica-tab-arrow">◀</span>
  <span id="grafica-tab-texto">Gráfica de vuelo</span>
</div>
`;

const CSS_INTERFAZ = `
/* ========================================
   RESET Y BASE
   ======================================== */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body { overflow: hidden; background: #030508; font-family: 'Share Tech Mono', 'Courier New', monospace; }
canvas { display: block; }

/* ========================================
   PANELES
   ======================================== */
#paneles-container {
  position: fixed; top: 10px; left: 10px;
  display: flex; flex-direction: column; gap: 8px;
  z-index: 100; width: 300px;
}

.panel-flotante {
  width: 300px;
  background: rgba(5, 8, 16, 0.93);
  border: 1px solid rgba(0, 255, 180, 0.15);
  border-radius: 4px; color: #c8d8e8; font-size: 12px;
  overflow: hidden; backdrop-filter: blur(8px);
}

.panel-header {
  padding: 8px 12px; cursor: pointer;
  display: flex; justify-content: space-between; align-items: center;
  border-bottom: 1px solid rgba(0,255,180,0.10);
  user-select: none; background: rgba(0,255,180,0.03);
  transition: background 0.15s;
}
.panel-header:hover { background: rgba(0,255,180,0.08); }

.panel-header-title {
  font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;
  color: rgba(0,255,180,0.7);
}

.panel-btn {
  background: none; border: none; color: rgba(0,255,180,0.5);
  font-size: 10px; cursor: pointer; font-family: inherit;
  letter-spacing: 1px; pointer-events: none;
}

.panel-content {
  padding: 10px 12px; max-height: 50vh; overflow-y: auto;
}
.panel-content::-webkit-scrollbar { width: 3px; }
.panel-content::-webkit-scrollbar-thumb { background: rgba(0,255,180,0.2); border-radius: 2px; }

/* ========================================
   SECCIONES
   ======================================== */
.panel-seccion {
  margin-bottom: 12px; padding-left: 8px;
  border-left: 2px solid rgba(0,255,180,0.3);
}
.panel-seccion:last-child { margin-bottom: 0; }
.panel-titulo {
  font-size: 9px; letter-spacing: 2px; text-transform: uppercase;
  color: rgba(0,255,180,0.45); margin-bottom: 6px;
}
.panel-fila {
  display: flex; justify-content: space-between; align-items: baseline;
  margin: 3px 0; font-size: 12px; line-height: 1.5;
}
.panel-label { color: rgba(180,200,220,0.5); font-size: 11px; flex-shrink: 0; margin-right: 6px; }
.panel-valor         { color: #00ffb4; font-weight: bold; text-align: right; }
.panel-valor-energia { color: #ff9020; font-weight: bold; text-align: right; }
.panel-valor-efic    { color: #40ff80; font-weight: bold; text-align: right; }
.panel-fase          { color: #ffff40; font-weight: bold; font-size: 13px; text-align: right; }

/* Eventos */
.evento-burnout  { border-left-color: #ffff00; }
.evento-apogeo   { border-left-color: #00ffb4; }
.evento-orbita   { border-left-color: #ff80ff; }
.evento-maxq     { border-left-color: #ff9020; }
.evento-impacto  { border-left-color: #ff3030; }
.evento-duracion { border-left-color: #667788; }
.evento-burnout  .panel-valor { color: #ffff00; }
.evento-apogeo   .panel-valor { color: #00ffb4; }
.evento-orbita   .panel-valor { color: #ff80ff; }
.evento-maxq     .panel-valor { color: #ff9020; }
.evento-impacto  .panel-valor { color: #ff3030; }
.evento-duracion .panel-valor { color: #99aabb; }

/* ========================================
   CONFIG
   ======================================== */
#panel-config { border-color: rgba(0,180,255,0.18); }
#panel-config .panel-header { background: rgba(0,160,255,0.05); border-bottom-color: rgba(0,180,255,0.10); }
#panel-config .panel-header:hover { background: rgba(0,160,255,0.10); }
#panel-config .panel-header-title { color: rgba(0,200,255,0.75); }
#panel-config .panel-btn { color: rgba(0,200,255,0.5); }

.cfg-seccion { margin-bottom: 12px; padding-left: 8px; }
.cfg-seccion-cohete  { border-left: 2px solid rgba(0,200,255,0.4); }
.cfg-seccion-masa    { border-left: 2px solid rgba(255,160,0,0.4); }
.cfg-seccion-guiado  { border-left: 2px solid rgba(180,80,255,0.4); }
.cfg-seccion-planeta { border-left: 2px solid rgba(64,255,128,0.4); }
.cfg-seccion-mision  { border-left: 2px solid rgba(255,200,0,0.4); }

.cfg-titulo { font-size: 9px; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 7px; }
.cfg-seccion-cohete  .cfg-titulo { color: rgba(0,200,255,0.5); }
.cfg-seccion-masa    .cfg-titulo { color: rgba(255,160,0,0.5); }
.cfg-seccion-guiado  .cfg-titulo { color: rgba(180,80,255,0.5); }
.cfg-seccion-planeta .cfg-titulo { color: rgba(64,255,128,0.5); }
.cfg-seccion-mision  .cfg-titulo { color: rgba(255,200,0,0.5); }

.cfg-etapa-label {
  font-size: 10px; letter-spacing: 1px; text-transform: uppercase;
  color: rgba(255,220,0,0.5); margin: 8px 0 4px;
}
.cfg-fila { display: flex; align-items: center; gap: 6px; margin: 4px 0; }
.cfg-label { color: rgba(180,200,220,0.5); font-size: 11px; flex: 1; min-width: 0; }
.cfg-input {
  background: rgba(0,20,40,0.8); border: 1px solid rgba(0,200,255,0.2);
  border-radius: 3px; color: #00c8ff;
  font-family: 'Share Tech Mono', monospace; font-size: 12px;
  padding: 3px 6px; width: 80px; text-align: right; outline: none;
  transition: border-color 0.15s;
}
.cfg-input:focus { border-color: rgba(0,200,255,0.7); }
.cfg-input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
.cfg-unit { color: rgba(100,130,160,0.6); font-size: 10px; width: 36px; text-align: left; flex-shrink: 0; }
.cfg-divider { border: none; border-top: 1px solid rgba(255,160,0,0.12); margin: 7px 0; }
.cfg-nota { font-size: 10px; color: rgba(100,130,160,0.4); text-align: center; margin-top: 5px; }

.cfg-select {
  background: rgba(0,20,40,0.8); border: 1px solid rgba(0,200,255,0.2);
  border-radius: 3px; color: #00c8ff;
  font-family: 'Share Tech Mono', monospace; font-size: 11px;
  padding: 3px 6px; flex: 1; outline: none;
}

.cfg-apply-btn {
  width: 100%; margin-top: 10px; padding: 7px 10px;
  background: rgba(0,255,100,0.05); border: 1px solid rgba(0,255,100,0.3);
  border-radius: 3px; color: #40ff80;
  font-family: 'Share Tech Mono', monospace; font-size: 11px;
  letter-spacing: 2px; text-transform: uppercase;
  cursor: pointer; transition: background 0.15s, border-color 0.15s;
}
.cfg-apply-btn:hover { background: rgba(0,255,100,0.12); border-color: rgba(0,255,100,0.6); }
.cfg-apply-btn:active { transform: scale(0.98); }

/* ========================================
   GRÁFICA TRIGGER
   ======================================== */
.panel-grafica-trigger { border-color: rgba(100,180,255,0.2); }
.panel-grafica-trigger .panel-header { background: rgba(0,140,255,0.05); border-bottom: none; }
.panel-grafica-trigger .panel-header:hover { background: rgba(0,140,255,0.12); }
.panel-grafica-trigger .panel-header-title { color: rgba(100,200,255,0.8); }
.panel-grafica-trigger .panel-btn { color: rgba(100,200,255,0.6); font-size: 12px; }

/* ========================================
   PESTAÑA VERTICAL
   ======================================== */
#grafica-tab {
  position: fixed; right: 0; top: 50%; transform: translateY(-50%);
  z-index: 200; display: flex; flex-direction: column; align-items: center; gap: 10px;
  background: rgba(5,8,16,0.93); border: 1px solid rgba(0,180,255,0.25);
  border-right: none; border-radius: 6px 0 0 6px;
  padding: 16px 10px; cursor: pointer; backdrop-filter: blur(8px);
  transition: background 0.15s, border-color 0.15s; user-select: none;
}
#grafica-tab:hover { background: rgba(0,140,255,0.12); border-color: rgba(0,180,255,0.55); }
#grafica-tab-arrow { color: rgba(100,200,255,0.7); font-size: 14px; transition: transform 0.35s; }
#grafica-tab.abierto #grafica-tab-arrow { transform: rotate(180deg); }
#grafica-tab-texto {
  writing-mode: vertical-rl; text-orientation: mixed; transform: rotate(180deg);
  font-family: 'Share Tech Mono', monospace; font-size: 11px;
  letter-spacing: 2px; text-transform: uppercase; color: rgba(100,200,255,0.7);
}

/* ========================================
   DRAWER
   ======================================== */
#grafica-drawer {
  position: fixed; top: 0; right: 0; width: 70vw; height: 100vh;
  background: rgba(4,7,14,0.97); border-left: 1px solid rgba(0,180,255,0.18);
  z-index: 500; display: flex; flex-direction: column;
  transform: translateX(100%); transition: transform 0.35s cubic-bezier(0.4,0,0.2,1);
  backdrop-filter: blur(12px);
}
#grafica-drawer.abierto { transform: translateX(0); }
#grafica-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 20px; border-bottom: 1px solid rgba(0,180,255,0.12);
  background: rgba(0,140,255,0.04); flex-shrink: 0;
}
#grafica-titulo { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: rgba(100,200,255,0.8); font-family: 'Share Tech Mono', monospace; }
#grafica-close-btn {
  background: none; border: 1px solid rgba(100,200,255,0.2); border-radius: 3px;
  color: rgba(100,200,255,0.6); font-size: 13px; width: 28px; height: 28px;
  cursor: pointer; font-family: inherit; transition: background 0.15s;
}
#grafica-close-btn:hover { background: rgba(100,200,255,0.1); color: rgba(100,200,255,1); }
#grafica-body { flex: 1; padding: 20px; display: flex; overflow: hidden; }
#grafica-canvas { width: 100%; height: 100%; display: block; }

/* ========================================
   OVERLAY
   ======================================== */
#drawer-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  z-index: 499; opacity: 0; pointer-events: none; transition: opacity 0.35s;
}
#drawer-overlay.activo { opacity: 1; pointer-events: all; }

.oculto { display: none !important; }
`;
