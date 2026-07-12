/* ============================================================
   06-routine-builder.js
   Constructor de rutinas: mapa muscular interactivo, días, tutorial
   (líneas originales 969-1658 de script.js)
   ============================================================ */

/* ══════════════════════════════════════════════════════════════════
   RUTINAS — react-muscle-highlighter + Builder
   CDN: https://esm.sh/react-muscle-highlighter (loader <script type="module"> en <head>)
══════════════════════════════════════════════════════════════════ */

/* ── Colores del mapa muscular ── */
var BM_COLOR_DEFAULT = '#23232E';  // músculo sin actividad
var BM_COLOR_BORDER  = 'rgba(255,255,255,0.10)';
var BM_COLOR_ACTIVE  = '#FF6A3D';  // coral — agregado al constructor
var BM_COLOR_PENDING = '#FF9F0A';  // ámbar — pendiente en sesión
var BM_COLOR_DONE    = '#30D158';  // verde — completado en sesión
var BM_COLOR_VOL_LOW  = '#5A5866'; // gris — volumen bajo (1-5 series/semana)
var BM_COLOR_VOL_MED  = '#8E3BFF'; // violeta — volumen óptimo (6-12 series/semana)
var BM_COLOR_VOL_HIGH = '#FF6A3D'; // coral — volumen alto (13+ series/semana)

/* ── Partes del modelo sin uso para entrenamiento (se ocultan) ── */
var BM_HIDDEN_PARTS = ['knees','hands','ankles','feet','head','hair'];

/* ── Mapa slug del modelo → nombre del grupo muscular en español ──
   Algunos slugs son compartidos por frontal/posterior con nombre distinto,
   ej. 'deltoids' = Deltoides en vista frontal y Deltoides Posterior en posterior */
var BM_SLUG_MAP = {
  front: {
    chest:'Pectorales', obliques:'Oblicuos', abs:'Abdominales', biceps:'Bíceps',
    triceps:'Tríceps', neck:'Cuello', trapezius:'Trapecios', deltoids:'Deltoides',
    adductors:'Aductores', quadriceps:'Cuádriceps', tibialis:'Tibial Anterior',
    calves:'Gemelos', forearm:'Antebrazos'
  },
  back: {
    neck:'Cuello', trapezius:'Trapecios', deltoids:'Deltoides Posterior',
    'upper-back':'Dorsales', triceps:'Tríceps', 'lower-back':'Lumbar',
    forearm:'Antebrazos', gluteal:'Glúteos', adductors:'Aductores',
    hamstring:'Isquiotibiales', calves:'Gemelos'
  }
};

/* ── React roots (constructor y sesión) ── */
var bmCurrentView = 'FRONT';
var bmSessionView = 'FRONT';
var bmRoot        = null;
var bmSessionRoot = null;

/* ── Builder state ── */
var builderData  = {};  // { 'Bíceps': { exercises:[], done:false } } — datos del día activo

/* Nombre + enfoque de la rutina: antes vivían en inputs siempre visibles
   arriba del modelo (le quitaban espacio todo el tiempo, aunque se
   configuran una sola vez). Ahora se guardan acá y se editan desde un
   modal (openRoutineMetaModal), no desde una barra fija en pantalla. */
var builderMeta = {nombre:'', enfoque:''};

/* ── Multi-day plan state ── */
var weekPlan     = {};  // { 'Lunes': { enfoque:'Empuje', muscles:{ 'Bíceps':{...} } }, ... }
var activePlanDay = null; // día seleccionado actualmente en el constructor

var DIAS_SEMANA = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

/* Día sugerido para un ejercicio nuevo: simplemente el día que se está
   editando ahora mismo (activePlanDay). Antes existía un selector de
   "días sugeridos" aparte (botón "Días" con ícono de calendario en la
   barra superior) que no tenía ninguna conexión con el día que en
   realidad se estaba armando — dos sistemas de días distintos y
   desconectados que confundían más de lo que ayudaban. Se eliminó por
   completo: el único lugar donde se eligen días es en las pestañas
   Lunes…Domingo, que es lo que de verdad arma la rutina. */
function suggestedDay(){
  return activePlanDay || '';
}

/* ══════════════════════════════════════════
   MULTI-DAY TABS — sistema de pestañas por día
══════════════════════════════════════════ */

var PLAN_DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

/* Guarda los datos del día activo en weekPlan antes de cambiar */
function saveActiveDay(){
  if(!activePlanDay) return;
  if(!weekPlan[activePlanDay]) weekPlan[activePlanDay] = { enfoque:'', muscles:{} };
  weekPlan[activePlanDay].muscles = JSON.parse(JSON.stringify(builderData));
  // El enfoque del día se guarda directo desde el modal (openRoutineMetaModal),
  // ya no hay un input inline que leer acá.
}

/* Carga los datos del día en builderData */
function loadDay(dia){
  if(!weekPlan[dia]) weekPlan[dia] = { enfoque:'', muscles:{} };
  builderData = JSON.parse(JSON.stringify(weekPlan[dia].muscles));
}

/* Cambia al día seleccionado */
function switchPlanDay(dia){
  saveActiveDay();
  activePlanDay = dia;
  loadDay(dia);
  renderDaysTabs();
  // Re-renderizar el modelo para el nuevo día
  bmRender(bmRoot, bmCurrentView, 'build');
  updateBuilderSummary();
  updateBmHint();
}

/* Activa o desactiva un día del plan */
function togglePlanDay(dia){
  if(weekPlan[dia] !== undefined){
    // Ya está activo — si tiene ejercicios, confirmar eliminación
    var hasEx = Object.keys(weekPlan[dia].muscles || {}).length > 0;
    if(hasEx){
      showConfirm({
        title:'Quitar día',
        message:'¿Eliminar todos los ejercicios de '+dia+'? Esta acción no se puede deshacer.',
        confirmText:'Eliminar', danger:true,
        onConfirm:function(){ _doTogglePlanDayOff(dia); }
      });
      return;
    }
    _doTogglePlanDayOff(dia);
  } else {
    // Agregar el día
    weekPlan[dia] = { enfoque:'', muscles:{} };
    activePlanDay = dia;
    loadDay(dia);
    renderDaysTabs();
    bmRender(bmRoot, bmCurrentView, 'build');
    updateBuilderSummary();
    updateBmHint();
  }
}
function _doTogglePlanDayOff(dia){
  delete weekPlan[dia];
  if(activePlanDay === dia){
    var remaining = PLAN_DIAS.filter(function(d){ return weekPlan[d] !== undefined; });
    activePlanDay = remaining.length > 0 ? remaining[0] : null;
    if(activePlanDay) loadDay(activePlanDay);
    else builderData = {};
  }
  renderDaysTabs();
  bmRender(bmRoot, bmCurrentView, 'build');
  updateBuilderSummary();
  updateBmHint();
}

/* Renderiza los tabs de días */
/* ══════════════════════════════════════════
   FRANJA DE DÍAS — siempre visible, sin gestos ni animaciones que puedan
   fallar. El botón de engranaje abre un modal simple para lo que se
   configura una sola vez (nombre, enfoque); los días, que se tocan todo
   el tiempo, quedan siempre a mano en la misma fila.
══════════════════════════════════════════ */
function renderDaysTabs(){
  var container = document.getElementById('builderDaysTabs');
  if(!container) return;
  var nombreLabel = builderMeta.nombre.trim() ? builderMeta.nombre.trim() : 'Configurar';
  container.innerHTML =
    '<button class="bds-gear" onclick="openRoutineMetaModal()" title="Nombre y enfoque de la rutina">'
    + '<svg class="icon"><use href="#i-gear"></use></svg><span class="bds-gear-label">' + esc(nombreLabel) + '</span>'
    + '</button>'
    + '<div class="bds-sep"></div>'
    + '<div class="bds-days">'
    + PLAN_DIAS.map(function(d){
        var isActive = weekPlan[d] !== undefined;
        var isCurrent = d === activePlanDay;
        var muscleCnt = isActive ? Object.keys(weekPlan[d].muscles || {}).length : 0;
        return '<button class="bdt-tab'
          + (isActive ? ' bdt-tab--on' : '')
          + (isCurrent ? ' bdt-tab--current' : '')
          + '" onclick="isActiveDay(\'' + d + '\') ? switchPlanDay(\'' + d + '\') : togglePlanDay(\'' + d + '\')">'
          + '<span class="bdt-day">' + d.slice(0,3) + '</span>'
          + (isActive && muscleCnt > 0 ? '<span class="bdt-cnt">' + muscleCnt + '</span>' : '')
          + '</button>';
      }).join('')
    + '</div>';
}

function isActiveDay(d){ return weekPlan[d] !== undefined; }

/* Modal de configuración: nombre + enfoque de la rutina, y el enfoque
   del día activo (si hay uno). Sin gestos, sin capas — el mismo modal
   robusto que se usa en todo el resto del sistema. */
function openRoutineMetaModal(){
  var dayFocusRow = activePlanDay
    ? '<div class="form-group"><label class="form-label">Enfoque de ' + esc(activePlanDay) + ' <span style="font-weight:400;color:var(--text4)">(opcional)</span></label>'
      + '<input class="form-control" id="rmm-dayfocus" placeholder="Ej: Empuje, Pierna…" value="' + esc((weekPlan[activePlanDay] && weekPlan[activePlanDay].enfoque) || '') + '"></div>'
    : '';
  showModal('<div class="modal" style="max-width:420px">'
    + '<div class="modal-header"><h3 class="modal-title"><svg class="icon" style="margin-right:8px;color:var(--coral2)"><use href="#i-gear"></use></svg>Configurar rutina</h3>'
    + '<button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    + '<div class="form-group"><label class="form-label">Nombre de la rutina</label>'
    + '<input class="form-control" id="rmm-nombre" placeholder="Ej: Torso-Pierna Avanzado" value="' + esc(builderMeta.nombre) + '"></div>'
    + '<div class="form-group"><label class="form-label">Enfoque principal</label>'
    + '<select class="form-control" id="rmm-enfoque">'
    + '<option value="">— Seleccionar —</option>'
    + ['Hipertrofia','Fuerza','Pérdida de Grasa','Resistencia','Readaptación'].map(function(o){
        return '<option' + (builderMeta.enfoque===o?' selected':'') + '>' + o + '</option>';
      }).join('')
    + '</select></div>'
    + dayFocusRow
    + '<div class="modal-footer"><button class="btn btn-primary btn-md" onclick="saveRoutineMetaModal()" style="width:100%">Listo</button></div>'
    + '</div>');
}
function saveRoutineMetaModal(){
  builderMeta.nombre = (document.getElementById('rmm-nombre')||{value:''}).value;
  builderMeta.enfoque = (document.getElementById('rmm-enfoque')||{value:''}).value;
  var dayFocusEl = document.getElementById('rmm-dayfocus');
  if(dayFocusEl && activePlanDay && weekPlan[activePlanDay]){
    weekPlan[activePlanDay].enfoque = dayFocusEl.value;
  }
  renderDaysTabs();
  closeModal();
}

/* ══════════════════════════════════════════
   INDICADOR PERMANENTE DE DÍA ACTIVO
   Reutiliza la barra .bm-hint que ya existe debajo del modelo
   (no agrega altura nueva al layout). Se llama cada vez que
   cambia el día seleccionado para que nunca quede ambiguo
   "para qué día estoy armando esto ahora mismo".
══════════════════════════════════════════ */
function updateBmHint(){
  var hint = document.getElementById('bmHint');
  if(!hint) return;
  if(activePlanDay){
    hint.classList.add('bm-hint-active');
    hint.innerHTML = '<svg class="icon" style="margin-right:5px"><use href="#i-pen"></use></svg>'
      + 'Editando <strong>' + esc(activePlanDay) + '</strong> — toca un músculo para agregar ejercicios';
  } else {
    hint.classList.remove('bm-hint-active');
    hint.innerHTML = '<svg class="icon" style="color:var(--coral);margin-right:5px"><use href="#i-hand-pointer"></use></svg>'
      + 'Activa un día arriba para empezar a armar la rutina';
  }
}


/* ── Color a pintar para un grupo muscular según el modo ── */
var _athleteVolumeColors = {}; // {musculo: colorHex} — lo llena renderAthleteVolumeCard()
var _routineHighlightMuscles = {}; // {musculo: true} — lo llena renderRoutineBodyPreview()
function bmColorForGroup(name, mode){
  if(mode === 'build'){
    return builderData[name] ? BM_COLOR_ACTIVE : null;
  }
  if(mode === 'volume'){
    return _athleteVolumeColors[name] || null;
  }
  if(mode === 'routine'){
    return _routineHighlightMuscles[name] ? BM_COLOR_ACTIVE : null;
  }
  if(!liveSession) return null;
  var d = liveSession.muscles[name];
  if(!d) return null;
  return d.completado ? BM_COLOR_DONE : BM_COLOR_PENDING;
}

/* ── Arma el arreglo `data` que espera react-muscle-highlighter ── */
function bmBuildData(view, mode){
  var slugMap = view === 'FRONT' ? BM_SLUG_MAP.front : BM_SLUG_MAP.back;
  var data = [];
  Object.keys(slugMap).forEach(function(slug){
    var color = bmColorForGroup(slugMap[slug], mode);
    if(color) data.push({ slug: slug, color: color });
  });
  return data;
}

/* ── Renderiza (o re-renderiza) el modelo en un root de React ya creado ── */
function bmRender(root, view, mode){
  if(!root || !window.RMH) return;
  var slugMap = view === 'FRONT' ? BM_SLUG_MAP.front : BM_SLUG_MAP.back;
  root.render(window.RMH.h(window.RMH.Body, {
    data: bmBuildData(view, mode),
    side: view === 'FRONT' ? 'front' : 'back',
    gender: 'male',
    defaultFill: BM_COLOR_DEFAULT,
    border: BM_COLOR_BORDER,
    hiddenParts: BM_HIDDEN_PARTS,
    onBodyPartPress: function(part){
      if(mode === 'volume' || mode === 'routine') return; // solo lectura
      var muscleName = slugMap[part.slug];
      if(!muscleName) return;
      if(mode === 'build') bmOnClick(muscleName);
      else sessionBmOnClick(muscleName);
    }
  }));
}

/* ── Feedback táctil al tocar un músculo — event delegation sobre el
   contenedor (que no se destruye entre renders de React), en vez de
   depender solo de :active en <path> (soporte inconsistente en algunos
   navegadores móviles para elementos sin listener nativo por elemento). ── */
function _bindBmTactileFeedback(container){
  if(!container || container._tactileBound) return;
  container._tactileBound = true;
  var activeEl = null;
  function press(e){
    var t = e.target;
    if(!t || t.tagName !== 'path') return;
    activeEl = t;
    t.classList.add('bm-path-active');
  }
  function release(){
    if(activeEl){ activeEl.classList.remove('bm-path-active'); activeEl = null; }
  }
  container.addEventListener('pointerdown', press);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);
  container.addEventListener('pointerleave', release);
}

/* ── Inicializar modelo del constructor ── */
var _bmInitAttempts = 0;
function initBodyMuscles(){
  var container = document.getElementById('bmChartContainer');
  if(!container) return;
  if(!window.RMH){
    _bmInitAttempts++;
    // FIX: antes esto reintentaba cada 200ms PARA SIEMPRE si la librería
    // externa del modelo (cargada desde esm.sh) no llegaba a cargar —
    // dejando un cuadro vacío con "Cargando mapa muscular…" de por vida,
    // sin ningún aviso ni forma de reintentar. Esto es justo lo que pasa
    // cuando el navegador bloquea o corta ese script externo (muy común
    // en navegadores integrados como el de Instagram). Después de ~6s
    // sin éxito, se corta el reintento silencioso y se muestra un estado
    // de error real con botón para reintentar a mano.
    if(_bmInitAttempts > 30){
      container.innerHTML = '<div class="bm-load-error">'
        + '<svg class="icon"><use href="#i-triangle-exclamation"></use></svg>'
        + '<p>No se pudo cargar el modelo muscular.</p>'
        + '<p class="bm-load-error-sub">Si estás dentro de Instagram, TikTok u otra app, abrí este link directo en Safari o Chrome.</p>'
        + '<button class="btn btn-outline btn-sm" onclick="_bmInitAttempts=0;initBodyMuscles()"><svg class="icon"><use href="#i-rotate-right"></use></svg> Reintentar</button>'
        + '</div>';
      return;
    }
    container.innerHTML = '<p class="bm-loading">Cargando mapa muscular…</p>';
    setTimeout(initBodyMuscles, 200);
    return;
  }
  _bmInitAttempts = 0;
  if(!bmRoot){
    container.innerHTML = '';
    bmRoot = window.RMH.createRoot(container);
    _bindBmTactileFeedback(container);
  }
  bmRender(bmRoot, bmCurrentView, 'build');
  bmReserveSpaceForOverlays();
}

/* ── Switch front / back (constructor) ── */
function bmSwitchView(view){
  bmCurrentView = view;
  var btnF = document.getElementById('btnFront');
  var btnB = document.getElementById('btnBack');
  if(btnF) btnF.className = 'bm-vtbtn' + (view==='FRONT'?' bm-vtbtn-active':'');
  if(btnB) btnB.className = 'bm-vtbtn' + (view==='BACK' ?' bm-vtbtn-active':'');
  if(!bmRoot) initBodyMuscles();
  else bmRender(bmRoot, bmCurrentView, 'build');
}

/* ── Cuando el usuario toca un músculo en el modelo (constructor) ── */
function bmOnClick(muscleName){
  if(!activePlanDay){
    toast('Activa un día primero tocando uno de los botones de días arriba','warn');
    return;
  }
  if(!builderData[muscleName]){
    builderData[muscleName] = { exercises:[], done:false };
    // Sincronizar al weekPlan del día activo
    if(weekPlan[activePlanDay]) weekPlan[activePlanDay].muscles = builderData;
    bmRender(bmRoot, bmCurrentView, 'build');
    updateBuilderSummary();
  }
  openMuscleCard(muscleName, 'build');
}

/* ── Tab switch ── */
function switchRutinaTab(tab){
  // FIX: el backdrop del tutorial (#tutorialBackdrop) solo tiene sentido
  // sobre la pestaña "Crear" (ahí están sus 3 pasos). Si el usuario cambia
  // de pestaña sin cerrarlo explícitamente (tocando la X o "Entendido"),
  // antes quedaba viviendo por encima de TODO el resto de la app —
  // incluida la barra inferior— como una capa oscura pegada para siempre.
  if(tab!=='crear' && typeof endTutorial==='function' && document.getElementById('tutorialBackdrop')){
    endTutorial();
  }
  var crear = document.getElementById('tabPanelCrear');
  var ver   = document.getElementById('tabPanelVer');
  var bib   = document.getElementById('tabPanelBiblioteca');
  var btnC  = document.getElementById('tabCrear');
  var btnV  = document.getElementById('tabVer');
  var btnB  = document.getElementById('tabBiblioteca');
  if(crear) crear.style.display = tab==='crear' ? 'flex' : 'none';
  if(ver)   ver.style.display   = tab==='ver' ? 'block' : 'none';
  if(bib)   bib.style.display   = tab==='biblioteca' ? 'block' : 'none';
  // Transición suave al panel que acaba de aparecer (antes era un
  // cambio abrupto de display:none a block, sin ninguna animación).
  var shown = tab==='crear' ? crear : tab==='ver' ? ver : bib;
  if(shown){
    shown.classList.remove('tab-panel-fade');
    void shown.offsetWidth; // fuerza reflow para poder re-disparar la animación
    shown.classList.add('tab-panel-fade');
  }
  if(btnC) btnC.classList.toggle('rtab-active', tab==='crear');
  if(btnC) btnC.setAttribute('aria-selected', tab==='crear');
  if(btnV) btnV.classList.toggle('rtab-active', tab==='ver');
  if(btnV) btnV.setAttribute('aria-selected', tab==='ver');
  if(btnB) btnB.classList.toggle('rtab-active', tab==='biblioteca');
  if(btnB) btnB.setAttribute('aria-selected', tab==='biblioteca');
  // Buscar/filtros solo tienen sentido en "Ver Rutinas" — en "Crear" solo
  // restan espacio de pantalla que el mapa muscular necesita mucho más.
  var filtersBar = document.getElementById('rutinasFiltersBar');
  if(filtersBar) filtersBar.style.display = tab==='ver' ? 'flex' : 'none';
  if(tab==='crear'){
    renderDaysTabs();
    updateBmHint();
    // Init body-muscles if not yet done
    setTimeout(function(){
      if(!bmRoot) initBodyMuscles();
      maybeStartTutorial();
    }, 80);
  } else if(tab==='ver'){
    renderRoutines();
  } else if(tab==='biblioteca'){
    renderExerciseLibrary();
  }
}

/* ══════════════════════════════════════════
   BUILDER CORE
══════════════════════════════════════════ */
function getBuilderTotals(){
  // Guardar día activo antes de contar
  saveActiveDay();
  var muscles=new Set(), totalEx=0, dias=new Set();
  PLAN_DIAS.forEach(function(d){
    if(!weekPlan[d]) return;
    dias.add(d);
    Object.keys(weekPlan[d].muscles || {}).forEach(function(m){
      muscles.add(m);
      totalEx += weekPlan[d].muscles[m].exercises.length;
    });
  });
  return {muscles:muscles.size, exercises:totalEx, dias:dias.size, min:totalEx*8};
}

function updateBuilderSummary(){
  var t = getBuilderTotals();
  var bar  = document.getElementById('builderSummaryBar');
  var btnF = document.getElementById('btnFinalizar');
  var stat = document.getElementById('builderStatus');
  var hint = document.getElementById('builderEmptyHint');
  if(t.muscles > 0){
    if(bar) bar.style.display='flex';
    if(hint) hint.style.display='none';
    if(btnF){ btnF.classList.toggle('disabled', t.exercises===0); }
    var s1=document.getElementById('sumMusculos'); if(s1) s1.textContent=t.muscles;
    var s2=document.getElementById('sumEjercicios'); if(s2) s2.textContent=t.exercises;
    var s3=document.getElementById('sumDias'); if(s3) s3.textContent=t.dias||'—';
    var s4=document.getElementById('sumMin'); if(s4) s4.textContent='~'+t.min;
    var chips=document.getElementById('sumMuscleChips');
    if(chips){
      chips.innerHTML = Object.keys(builderData).map(function(m){
        var d=builderData[m];
        var n=d.exercises.length;
        return '<span class="sum-chip" onclick="openMuscleCard(\''+esc(m)+'\',\'build\')">'+esc(m)+(n>0?' · '+n:'')+'</span>';
      }).join('');
    }
    if(stat) stat.textContent = t.muscles+' músculo'+(t.muscles>1?'s':'')+' · '+t.exercises+' ejercicio'+(t.exercises!==1?'s':'');
  } else {
    if(bar) bar.style.display='none';
    if(hint) hint.style.display = localStorage.getItem('fasciaRoutineHintSeen') ? 'none' : 'flex';
    if(btnF) btnF.classList.add('disabled');
    if(stat) stat.textContent = 'Toca un músculo para comenzar';
  }
  bmReserveSpaceForOverlays();
}

/* ══════════════════════════════════════════
   AJUSTE AUTOMÁTICO DE ESPACIO DEL MODELO
   La barra de resumen flotante crece o se achica según cuántos
   músculos/ejercicios haya (más chips = más alta). En vez de adivinar
   un tamaño fijo, medimos su alto real y le dejamos ese espacio libre
   al modelo, para que ninguna zona del cuerpo quede tapada ni fuera
   de alcance del dedo. Se recalcula cada vez que cambia el contenido
   y también al rotar/cambiar el tamaño de la pantalla.
══════════════════════════════════════════ */
function bmReserveSpaceForOverlays(){
  ['bmChartContainer','bmSessionContainer'].forEach(function(id){
    var container = document.getElementById(id);
    if(!container) return;
    var bar = document.getElementById('builderSummaryBar') || document.getElementById('sessionSummaryBar');
    // FIX: antes se reservaba el alto REAL de la barra (que crece
    // mucho al expandirse, hasta 340px) como padding-bottom del
    // diagrama — esto lo "achicaba" cada vez que el usuario abría el
    // resumen, exactamente la queja de "el cuerpo se ve pequeño
    // cuando se ven los detalles". Ahora solo se reserva el alto del
    // grabber colapsado (fijo, chico); al expandirse, el panel flota
    // POR ENCIMA del diagrama en vez de empujarlo — el cuerpo
    // mantiene siempre su tamaño completo.
    var extra = 16;
    var collapsedH = 0;
    if(bar && bar.style.display !== 'none' && getComputedStyle(bar).display !== 'none'){
      var grabber = bar.querySelector('.builder-sheet-grabber, .session-sheet-grabber');
      collapsedH = grabber ? grabber.getBoundingClientRect().height : 48;
    }
    container.style.paddingBottom = (collapsedH > 0 ? collapsedH + extra : 16) + 'px';
  });
}

/* Recalcular al cambiar tamaño de pantalla o rotar el dispositivo */
window.addEventListener('resize', function(){
  clearTimeout(window._bmResizeT);
  window._bmResizeT = setTimeout(bmReserveSpaceForOverlays, 120);
});

/* Cierra el recuadro de ayuda "Crea tu rutina" y recuerda que ya fue visto (solo se muestra la primera vez) */
function dismissBuilderHint(){
  var hint = document.getElementById('builderEmptyHint');
  if(hint) hint.style.display='none';
  try{ localStorage.setItem('fasciaRoutineHintSeen','1'); }catch(e){}
}

/* ── Hoja deslizable inferior (solo tiene efecto visual en mobile) ── */
function toggleBuilderSheet(){
  var el = document.getElementById('builderSummaryBar');
  if(el) el.classList.toggle('expanded');
  // Esperar a que termine la transición CSS (0.32s) antes de remedir el alto real
  setTimeout(bmReserveSpaceForOverlays, 340);
}
/* Gesto real de arrastre en el "grabber": la barra de resumen crece
   en vivo con el dedo (no salta de golpe al soltar). */
(function bindBuilderSheetSwipe(){
  var grabber = document.getElementById('builderSheetGrabber');
  var details = document.querySelector('#builderSummaryBar .builder-summary-details');
  if(!grabber || !details) return;
  enableAccordionSheetDrag(grabber, details, {
    direction: 'up-expands', // hoja anclada abajo: arrastrar hacia arriba la expande
    isExpanded: function(){ var el=document.getElementById('builderSummaryBar'); return el && el.classList.contains('expanded'); },
    onDrag: bmReserveSpaceForOverlays, // el mapa se ajusta en vivo, no solo al soltar
    setExpanded: function(exp){
      var el = document.getElementById('builderSummaryBar');
      if(el) el.classList.toggle('expanded', exp);
      setTimeout(bmReserveSpaceForOverlays, 340);
    }
  });
})();
/* ══════════════════════════════════════════
   CARD FLOTANTE DE MÚSCULO (modal estilo iOS)
   Reutilizada en modo 'build' (constructor) y 'session' (en vivo)
══════════════════════════════════════════ */
var _muscleCard = null; // { muscle, mode, formOpen, prefillName }

function safeId(s){ return String(s||'').replace(/[^a-zA-Z0-9_-]/g,'_'); }

function openMuscleCard(muscle, mode){
  _muscleCard = { muscle:muscle, mode:mode||'build', formOpen:false, prefillName:'' };
  if(mode==='session' && liveSession && liveSession.muscles[muscle] && !liveSession.muscles[muscle].startedAt){
    liveSession.muscles[muscle].startedAt = Date.now();
  }
  renderMuscleCard();
}
function closeMuscleCard(){
  _muscleCard = null;
  closeModal();
}
function renderMuscleCard(){
  if(!_muscleCard) return;
  var html = _muscleCard.mode==='session'
    ? buildSessionMuscleCardHtml(_muscleCard.muscle)
    : buildBuilderMuscleCardHtml(_muscleCard.muscle);
  // Si ya hay un modal abierto del mismo músculo, actualizar in-place para evitar flash
  var existing = document.querySelector('.modal-overlay .modal');
  if(existing){
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    var newModal = tmp.querySelector('.modal');
    if(newModal){
      // Animar suavemente actualizando contenido
      existing.style.transition = 'opacity 0.1s';
      existing.style.opacity = '0.7';
      setTimeout(function(){
        existing.outerHTML = newModal.outerHTML;
        var updated = document.querySelector('.modal-overlay .modal');
        if(updated){
          updated.style.opacity = '0.7';
          updated.style.transition = 'opacity 0.15s';
          setTimeout(function(){ updated.style.opacity = '1'; }, 10);
          markModalDialog(updated);
        }
        bindModalSwipeDismiss();
      }, 80);
      return;
    }
  }
  showModal(html);
}

/* ── Card en modo construcción ── */
function buildBuilderMuscleCardHtml(muscle){
  var d = builderData[muscle];
  if(!d) return '<div class="modal"></div>';
  var icon = MUSCLE_ICONS[muscle] || 'fa-circle';
  var exs = libraryExercisesForMuscle(muscle);
  var sid = safeId(muscle);

  var suggestHtml = '';
  if(exs.length > 0){
    suggestHtml = '<p class="mc-suggest-label">Sugeridos de la biblioteca — toca para agregar</p>'
      + '<div class="mc-suggest-chips">'
      + exs.slice(0,6).map(function(ex){
          return '<button class="mc-chip" onclick="builderAddSuggested(\''+esc(muscle)+'\','+ex.id+')">'
            + '<svg class="icon" style="font-size:0.6rem;margin-right:4px;color:var(--coral)"><use href="#i-plus"></use></svg>'+esc(ex.nombre)+'</button>';
        }).join('')
      + '</div>';
  }

  var exHtml = d.exercises.map(function(e, ei){
    var rpeRir = (e.rpe?' · RPE '+esc(e.rpe):'') + (e.rir!==undefined && e.rir!==''?' · RIR '+esc(e.rir):'');
    return '<div class="mc-ex">'
      + '<div class="mc-ex-num">'+(ei+1)+'</div>'
      + '<span class="mc-ex-name">'+esc(e.nombre)+'</span>'
      + '<span class="mc-ex-meta">'+e.series+'×'+esc(e.reps)+(e.peso?' · '+esc(e.peso):'')+rpeRir+(e.dia?' · '+esc(e.dia):'')+'</span>'
      + '<button class="mc-ex-del" onclick="builderRemoveEx(\''+esc(muscle)+'\','+ei+')" aria-label="Eliminar ejercicio"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
      + '</div>';
  }).join('');

  var DIAS=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  var formHtml = '';
  if(_muscleCard.formOpen){
    var sugDay = suggestedDay();
    formHtml = '<div class="mc-form">'
      + '<div class="mc-form-row cols1">'
      +   '<div class="mc-field"><label>Ejercicio *</label>'
      +   '<input id="bmfi-nom-'+sid+'" class="form-control" list="bmfi-list-'+sid+'" placeholder="Ej: Press de banca…" value="'+esc(_muscleCard.prefillName||'')+'">'
      +   '<datalist id="bmfi-list-'+sid+'">'+exs.map(function(ex){return '<option value="'+esc(ex.nombre)+'">'}).join('')+'</datalist>'
      + '</div>'
      + '</div>'
      + '<div class="mc-form-row cols3">'
      +   '<div class="mc-field"><label>Series</label><input id="bmfi-ser-'+sid+'" type="number" value="4" class="form-control"></div>'
      +   '<div class="mc-field"><label>Reps</label><input id="bmfi-rep-'+sid+'" value="8-12" class="form-control"></div>'
      +   '<div class="mc-field"><label>Peso</label><input id="bmfi-pes-'+sid+'" placeholder="kg" class="form-control"></div>'
      + '</div>'
      + '<div class="mc-form-row cols3">'
      +   '<div class="mc-field"><label>RPE <span style="font-weight:400;color:var(--text5)">(opcional)</span></label><input id="bmfi-rpe-'+sid+'" type="number" min="1" max="10" placeholder="—" class="form-control"></div>'
      +   '<div class="mc-field"><label>RIR <span style="font-weight:400;color:var(--text5)">(opcional)</span></label><input id="bmfi-rir-'+sid+'" type="number" min="0" max="10" placeholder="—" class="form-control"></div>'
      +   '<div class="mc-field"><label>Descanso</label><input id="bmfi-des-'+sid+'" value="90s" class="form-control"></div>'
      + '</div>'
      + '<div class="mc-form-row cols1">'
      +   '<div class="mc-field"><label>Día'+(sugDay?' <span style="color:var(--coral2);font-weight:400">· sugerido</span>':'')+'</label><select id="bmfi-dia-'+sid+'" class="form-control">'
      +   '<option value=""'+(!sugDay?' selected':'')+'>Sin asignar</option>'+DIAS.map(function(d){return '<option'+(d===sugDay?' selected':'')+'>'+d+'</option>'}).join('')
      +   '</select></div>'
      + '</div>'
      + '<div class="mc-form-actions">'
      +   '<button class="mc-form-save" onclick="builderSaveForm(\''+esc(muscle)+'\')"><svg class="icon" style="margin-right:5px"><use href="#i-check"></use></svg>Guardar</button>'
      +   '<button class="mc-form-cancel" onclick="builderToggleForm()">Cancelar</button>'
      + '</div></div>';
  }

  return '<div class="modal modal-muscle">'
    + '<div class="mc-head">'
    +   '<div class="mc-icon" style="background:rgba(255,106,61,0.15);border:1px solid rgba(255,106,61,0.3)">'
    +     '<svg class="icon" style="font-size:0.72rem;color:var(--coral2)"><use href="#i-'+icon.replace('fa-','')+'"></use></svg>'
    +   '</div>'
    +   '<span class="mc-name">'+esc(muscle)+'</span>'
    +   '<span class="mc-badge '+(d.exercises.length>0?'mc-badge-done':'mc-badge-edit')+'">'
    +     (d.exercises.length > 0 ? d.exercises.length+' ejerc.' : 'NUEVO')
    +   '</span>'
    +   '<button class="modal-close" onclick="closeMuscleCard()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
    + '</div>'
    + '<div class="mc-body">'
    +   suggestHtml
    +   (exHtml || '<p style="font-size:0.76rem;color:var(--text4);text-align:center;padding:10px 0">Sin ejercicios aún</p>')
    +   (formHtml || '<button class="mc-add-btn" onclick="builderToggleForm()"><svg class="icon" style="margin-right:5px"><use href="#i-plus"></use></svg>Agregar ejercicio</button>')
    + '</div>'
    + '<div class="modal-footer">'
    +   '<button class="btn btn-danger btn-md" onclick="builderRemoveMuscle(\''+esc(muscle)+'\')"><svg class="icon"><use href="#i-trash"></use></svg> Quitar músculo</button>'
    +   '<button class="btn btn-primary btn-md" onclick="closeMuscleCard()"><svg class="icon"><use href="#i-check"></use></svg> Listo</button>'
    + '</div></div>';
}

function builderToggleForm(){
  if(!_muscleCard) return;
  _muscleCard.formOpen = !_muscleCard.formOpen;
  if(!_muscleCard.formOpen) _muscleCard.prefillName = '';
  renderMuscleCard();
  if(_muscleCard.formOpen){
    setTimeout(function(){
      var i=document.getElementById('bmfi-nom-'+safeId(_muscleCard.muscle));
      if(i){ i.focus(); if(_muscleCard.prefillName) i.select(); }
    }, 60);
  }
}

/* Antes esto agregaba el ejercicio sugerido directo con valores fijos
   (4 series, 8-12 reps, sin peso) sin dejar personalizarlos. Ahora abre
   el mismo formulario que "Agregar ejercicio", con el nombre ya
   escrito — el entrenador ajusta series/reps/peso/RPE/RIR antes de
   confirmar, igual que si lo hubiera tipeado a mano. */
function builderAddSuggested(muscle, exId){
  if(!builderData[muscle] || !_muscleCard) return;
  var ex = (state.ejercicios||[]).find(function(x){return x.id===exId});
  if(!ex) return;
  _muscleCard.formOpen = true;
  _muscleCard.prefillName = ex.nombre;
  renderMuscleCard();
  setTimeout(function(){
    var i = document.getElementById('bmfi-ser-'+safeId(muscle));
    if(i) i.focus();
  }, 80);
}

function builderSaveForm(muscle){
  var sid = safeId(muscle);
  var nom = (document.getElementById('bmfi-nom-'+sid)||{value:''}).value.trim();
  if(!nom){ toast('Escribe el nombre del ejercicio','warn'); return; }
  var ser = parseInt((document.getElementById('bmfi-ser-'+sid)||{value:'4'}).value)||4;
  var rep = (document.getElementById('bmfi-rep-'+sid)||{value:'8-12'}).value||'8-12';
  var pes = (document.getElementById('bmfi-pes-'+sid)||{value:''}).value||'';
  var dia = (document.getElementById('bmfi-dia-'+sid)||{value:''}).value||'';
  var des = (document.getElementById('bmfi-des-'+sid)||{value:'90s'}).value||'90s';
  var rpe = (document.getElementById('bmfi-rpe-'+sid)||{value:''}).value||'';
  var rir = (document.getElementById('bmfi-rir-'+sid)||{value:''}).value||'';
  if(!builderData[muscle]) return;
  var matched = libraryExercisesForMuscle(muscle).find(function(ex){return ex.nombre.toLowerCase()===nom.toLowerCase()});
  var newEx = {nombre:nom, series:ser, reps:rep, peso:pes, descanso:des, dia:dia, rpe:rpe, rir:rir};
  if(matched) newEx.ejercicioId = matched.id;
  builderData[muscle].exercises.push(newEx);
  _muscleCard.formOpen = false;
  _muscleCard.prefillName = '';
  updateBuilderSummary();
  renderMuscleCard();
}

function builderRemoveEx(muscle, idx){
  if(!builderData[muscle]) return;
  builderData[muscle].exercises.splice(idx,1);
  updateBuilderSummary();
  renderMuscleCard();
}

function builderRemoveMuscle(muscle){
  delete builderData[muscle];
  bmRender(bmRoot, bmCurrentView, 'build');
  if(_muscleCard && _muscleCard.muscle===muscle){ closeMuscleCard(); }
  updateBuilderSummary();
}

function clearBuilderAll(){
  builderData = {};
  weekPlan = {};
  activePlanDay = null;
  builderMeta = {nombre:'', enfoque:''};
  renderDaysTabs();
  bmRender(bmRoot, bmCurrentView, 'build');
  closeMuscleCard();
  updateBuilderSummary();
  updateBmHint();
}

/* ══════════════════════════════════════════
   TUTORIAL — burbujas de onboarding
══════════════════════════════════════════ */
var TUTORIAL_STEPS=[
  {target:'#bmChartContainer', title:'Modelo interactivo', text:'Este es el modelo de cuerpo completo, totalmente interactivo. Cada zona representa un grupo muscular.'},
  {target:'.bm-view-toggle', title:'Vista frontal / posterior', text:'Alterna entre frontal y posterior para acceder a todos los músculos del cuerpo.'},
  {target:'#tabPanelCrear', title:'Crea tu rutina', text:'Toca cualquier músculo para abrir su tarjeta y agregar ejercicios. El resumen y el botón Guardar Rutina aparecerán aquí abajo cuando agregues al menos un músculo.', placement:'bottom'}
];
var _tutorialStep=-1;

function maybeStartTutorial(){
  if(localStorage.getItem('fasciaTutorialSeen')) return;
  setTimeout(startTutorial, 450);
}
function startTutorial(){
  _tutorialStep=0;
  showTutorialStep();
}
function showTutorialStep(){
  var step=TUTORIAL_STEPS[_tutorialStep];
  if(!step){ endTutorial(); return; }
  var target=document.querySelector(step.target);
  var backdrop=document.getElementById('tutorialBackdrop');
  if(!backdrop){
    backdrop=document.createElement('div');
    backdrop.id='tutorialBackdrop';
    backdrop.className='tutorial-backdrop';
    // Cerrar si el usuario toca fuera de la burbuja (evita que la capa quede
    // "atascada" bloqueando toda la app si el usuario abandona el tutorial)
    backdrop.addEventListener('click', function(e){
      if(e.target === backdrop) endTutorial();
    });
    document.body.appendChild(backdrop);
  }
  var rect = target ? target.getBoundingClientRect() : {left:16,top:16,width:0,height:0,bottom:16,right:16};
  var highlightHtml = (target && rect.width>0) ? '<div class="tutorial-highlight" style="left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px"></div>' : '';
  var placement = step.placement || (rect.top > window.innerHeight/2 ? 'top' : 'bottom');
  var bubbleStyle;
  if(placement==='bottom'){
    var topPos = Math.min(rect.bottom+12, window.innerHeight-200);
    bubbleStyle = 'top:'+Math.max(topPos,12)+'px';
  } else {
    bubbleStyle = 'bottom:'+Math.max(window.innerHeight-rect.top+12,12)+'px';
  }
  var left = Math.min(Math.max(rect.left, 12), window.innerWidth-292);
  backdrop.innerHTML = highlightHtml
    + '<div class="tutorial-bubble" style="left:'+left+'px;'+bubbleStyle+'">'
    +   '<button class="tutorial-bubble-close" onclick="endTutorial()" title="Cerrar tutorial"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
    +   '<p class="tutorial-bubble-title">'+esc(step.title)+'</p>'
    +   '<p class="tutorial-bubble-text">'+esc(step.text)+'</p>'
    +   '<div class="tutorial-bubble-actions">'
    +     '<span class="tutorial-step-count">'+(_tutorialStep+1)+'/'+TUTORIAL_STEPS.length+'</span>'
    +     '<div style="display:flex;gap:8px">'
    +       (_tutorialStep>0?'<button class="btn btn-ghost btn-sm" onclick="tutorialPrev()">Atrás</button>':'')
    +       '<button class="btn btn-primary btn-sm" onclick="tutorialNext()">'+(_tutorialStep===TUTORIAL_STEPS.length-1?'Entendido':'Siguiente')+'</button>'
    +     '</div>'
    +   '</div>'
    + '</div>';
}
function tutorialNext(){ _tutorialStep++; showTutorialStep(); }
function tutorialPrev(){ _tutorialStep--; showTutorialStep(); }
function endTutorial(){
  var backdrop=document.getElementById('tutorialBackdrop');
  if(backdrop) backdrop.remove();
  try{ localStorage.setItem('fasciaTutorialSeen','1'); }catch(e){}
  _tutorialStep=-1;
}

