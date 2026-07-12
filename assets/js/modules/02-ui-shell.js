/* ============================================================
   02-ui-shell.js
   Toast, navegación entre vistas, sidebar y bottom-nav móvil
   (líneas originales 134-353 de script.js)
   ============================================================ */

/* ── Toast ── */
function toast(msg,type){
  type=type||'success';
  var icons={success:'fa-check-circle',warn:'fa-triangle-exclamation',error:'fa-circle-xmark'};
  var el=document.createElement('div');
  el.className='toast '+type;
  el.innerHTML='<svg class="icon toast-icon-'+type[0]+'"><use href="#i-'+icons[type].replace('fa-','')+'"></use></svg><span>'+esc(msg)+'</span>';
  document.getElementById('toastContainer').appendChild(el);
  // El toast es solo visual: sin esto, alguien usando lector de pantalla
  // nunca se entera de que algo se guardó, falló, etc.
  var announcer = document.getElementById('srAnnouncer');
  if(announcer) announcer.textContent = msg;
  setTimeout(function(){
    el.style.cssText+='opacity:0;transform:translateX(20px);transition:all .3s ease';
    setTimeout(function(){el.remove()},320);
  },2800);
}

/* ── Navigation ── */
function navigate(id){
  if(currentView==='session' && id!=='session' && liveSession && liveSession.timerId){
    clearInterval(liveSession.timerId);
    liveSession.timerId=null;
  }
  // FIX: mismo resguardo que en switchRutinaTab() — si el tutorial de
  // Rutinas quedó abierto y el usuario salta a otra sección principal
  // (Atletas, Calendario...) sin cerrarlo, su fondo oscuro de pantalla
  // completa (#tutorialBackdrop) se quedaba pegado sobre toda la app.
  if(id!=='rutinas' && typeof endTutorial==='function' && document.getElementById('tutorialBackdrop')){
    endTutorial();
  }
  currentView=id;
  document.body.classList.toggle('in-live-session', id==='session');
  document.querySelectorAll('.view').forEach(function(v){v.classList.remove('active')});
  var v=document.getElementById('view-'+id);
  if(v){v.classList.add('active')}
  document.querySelectorAll('.nav-item,.mobile-nav-item').forEach(function(n){n.classList.remove('active')});
  document.querySelectorAll('[data-view="'+id+'"]').forEach(function(n){n.classList.add('active')});
  moveSidebarBlob(false);
  renderView(id);
  moveMobileNavBlob(false);
  // Scroll to top
  var main=document.getElementById('mainContent');
  if(main) main.scrollTop=0;
}

function renderView(id){
  var map={dashboard:renderDashboard,atletas:renderAthletes,rutinas:renderRutinaView,session:renderSessionView,rendimiento:renderMetrics,calendario:renderCalendar,nutricion:renderNutrition,pagos:renderPayments,documentos:renderDocs};
  if(map[id]) map[id]();
}

function renderRutinaView(){
  // Ensure crear tab is visible
  var crear = document.getElementById('tabPanelCrear');
  var ver   = document.getElementById('tabPanelVer');
  var bib   = document.getElementById('tabPanelBiblioteca');
  if(crear) crear.style.display = 'flex';
  if(ver)   ver.style.display   = 'none';
  if(bib)   bib.style.display   = 'none';
  var btnC = document.getElementById('tabCrear');
  var btnV = document.getElementById('tabVer');
  var btnB = document.getElementById('tabBiblioteca');
  if(btnC){ btnC.classList.add('rtab-active'); }
  if(btnV){ btnV.classList.remove('rtab-active'); }
  if(btnB){ btnB.classList.remove('rtab-active'); }
  var filtersBar = document.getElementById('rutinasFiltersBar');
  if(filtersBar) filtersBar.style.display = 'none'; // arranca en "Crear"
  renderDaysTabs();
  updateBuilderSummary();
  // Init body-muscles after DOM is painted
  setTimeout(function(){
    initBodyMuscles();
  }, 200);
}

/* ── Sidebar ── */
var _sidebarBlobLastTop = null;

function buildSidebar(){
  var el=document.getElementById('suName'); if(el) el.textContent=state.entrenador.nombre;
  var es2=document.getElementById('suSport'); if(es2) es2.textContent=state.entrenador.deporte;
  var nav=document.getElementById('sidebarNav');
  nav.innerHTML='<div class="sidebar-blob" id="sidebarBlob"></div>'
    + NAV_ITEMS.map(function(item){
    var badge=item.id==='atletas'?state.atletas.filter(function(a){return a.estado==='Activo'}).length
             :item.id==='pagos'?state.pagos.filter(function(p){return p.estado==='Pendiente'||p.estado==='Vencido'}).length:0;
    return '<button class="nav-item'+(currentView===item.id?' active':'')+'" data-view="'+item.id+'" onclick="navigate(\''+item.id+'\')"'+(currentView===item.id?' aria-current="page"':'')+'>'
      +'<svg class="icon nav-icon"><use href="#i-'+item.icon.replace('fa-','')+'"></use></svg>'
      +'<span class="nav-label">'+item.label+'</span>'
      +(badge>0?'<span class="nav-badge">'+badge+'</span>':'')
      +'</button>';
  }).join('');
  _sidebarBlobLastTop = null;
  requestAnimationFrame(function(){ moveSidebarBlob(true); });
}

/* Slide + vertical-jelly-stretch the active blob to the current nav item.
   Mirrors the horizontal liquid effect from the reference nav, adapted to a
   vertical list: scaleY instead of scaleX, transform-origin flips top/bottom
   based on travel direction. */
function moveSidebarBlob(instant){
  var blob = document.getElementById('sidebarBlob');
  var navEl = document.getElementById('sidebarNav');
  var activeBtn = navEl ? navEl.querySelector('.nav-item.active') : null;
  if(!blob || !navEl || !activeBtn) { if(blob) blob.classList.remove('show'); return; }

  var btnRect = activeBtn.getBoundingClientRect();
  var navRect = navEl.getBoundingClientRect();
  var targetTop = btnRect.top - navRect.top + navEl.scrollTop;

  blob.classList.add('show');

  if(instant || _sidebarBlobLastTop === null){
    blob.style.transition = 'none';
    blob.style.top = targetTop + 'px';
    blob.style.transform = 'scaleY(1)';
    // Force reflow so the next transition isn't merged with this instant set
    void blob.offsetHeight;
    blob.style.transition = '';
    _sidebarBlobLastTop = targetTop;
    return;
  }

  var goingDown = targetTop > _sidebarBlobLastTop;
  blob.style.transformOrigin = goingDown ? 'center top' : 'center bottom';

  // Phase 1: stretch toward the target while still at the old position
  blob.style.transition = 'transform 0.1s cubic-bezier(0.42,0,0.58,1)';
  blob.style.transform = 'scaleY(1.4)';

  setTimeout(function(){
    blob.style.transition = 'top 0.22s cubic-bezier(0.25,1,0.5,1), transform 0.2s cubic-bezier(0.25,1,0.5,1)';
    blob.style.top = targetTop + 'px';
    blob.style.transform = 'scaleY(1)';
  }, 60);

  _sidebarBlobLastTop = targetTop;
}

function buildMobileNav(){
  var nav=document.getElementById('mobileNavInner');
  if(!nav) return;
  nav.innerHTML='<div class="mnav-blob" id="mnavBlob"></div>'
    + MOBILE_NAV.map(function(item){
    return '<button class="mobile-nav-item'+(currentView===item.id?' active':'')+'" data-view="'+item.id+'" onclick="navigate(\''+item.id+'\')"'+(currentView===item.id?' aria-current="page"':'')+'>'
      +'<svg class="icon"><use href="#i-'+item.icon.replace('fa-','')+'"></use></svg>'
      +'<span class="mnav-label">'+item.label+'</span>'
      +'</button>';
  }).join('');
  nav.querySelectorAll('.mobile-nav-item').forEach(function(btn){
    btn.addEventListener('click', mnavCreateRipple);
  });
}

/* Liquid blob para el mobile nav — replica exacta de la mecánica de nav.html:
   1) mide el botón activo real (getBoundingClientRect) → así el blob siempre
      encaja con el ancho real del botón (ícono + texto), nunca un tamaño fijo.
   2) detecta dirección comparando con la última posición.
   3) fase 1: estira (scaleX) hacia el destino desde el origen correcto
      (left/right center según dirección) mientras sigue en la posición vieja.
   4) fase 2 (tras un timeout corto): mueve left/width al botón destino y
      vuelve a scaleX(1) con una curva más elástica — efecto "aterrizaje". */
var _mnavBlobLastLeft = null;

function moveMobileNavBlob(instant){
  var blob = document.getElementById('mnavBlob');
  var inner = document.getElementById('mobileNavInner');
  var activeBtn = inner ? inner.querySelector('.mobile-nav-item.active') : null;
  if(!blob || !inner || !activeBtn){ if(blob) blob.classList.remove('show'); return; }

  // Si la sección activa quedó fuera de la parte visible de la barra
  // (por ejemplo Documentos estando lejos a la derecha), la trae al centro.
  // Scroll instantáneo (no smooth) para no desincronizar la medición
  // de posición que usa el blob líquido justo debajo.
  activeBtn.scrollIntoView({behavior:'auto', inline:'center', block:'nearest'});

  // IMPORTANTE: usar offsetLeft/offsetWidth (posición dentro del contenido,
  // independiente del scroll) y NO getBoundingClientRect (posición en
  // pantalla). Desde que la barra es deslizable (8 secciones), con
  // getBoundingClientRect el blob quedaba mal calculado apenas la barra
  // tenía scroll acumulado — offsetLeft es siempre correcto sin importar
  // cuánto esté desplazada la barra.
  var pad = 4; // pequeño respiro horizontal, igual de sutil que en el nav de referencia
  var targetLeft = activeBtn.offsetLeft + pad;
  var targetWidth = activeBtn.offsetWidth - (pad * 2);

  blob.classList.add('show');

  if(instant || _mnavBlobLastLeft === null){
    blob.style.transition = 'none';
    blob.style.width = targetWidth + 'px';
    blob.style.left = targetLeft + 'px';
    blob.style.transform = 'scaleX(1)';
    void blob.offsetHeight; // forzar reflow para que la próxima transición no se mezcle con esta
    blob.style.transition = '';
    _mnavBlobLastLeft = targetLeft;
    return;
  }

  var goingRight = targetLeft > _mnavBlobLastLeft;
  blob.style.transformOrigin = goingRight ? 'left center' : 'right center';

  // Fase 1: estiramiento líquido hacia el destino
  blob.style.transition = 'transform 0.1s cubic-bezier(0.42,0,0.58,1)';
  blob.style.transform = 'scaleX(1.5)';

  setTimeout(function(){
    // Fase 2: aterriza en la posición/ancho real del botón destino
    // FIX: esta animación de respaldo (sin GSAP) tardaba 660ms totales
    // (160ms + 500ms) — más del doble que la versión con GSAP (~280ms),
    // sintiéndose lenta/pegajosa cuando GSAP no llega a cargar.
    blob.style.transition = 'left 0.22s cubic-bezier(0.25,1,0.5,1), width 0.18s ease, transform 0.2s cubic-bezier(0.25,1,0.5,1)';
    blob.style.width = targetWidth + 'px';
    blob.style.left = targetLeft + 'px';
    blob.style.transform = 'scaleX(1)';
  }, 60);

  _mnavBlobLastLeft = targetLeft;
}

function mnavCreateRipple(e){
  var btn = e.currentTarget;
  var circle = document.createElement('span');
  circle.className = 'mnav-ripple';
  var rect = btn.getBoundingClientRect();
  var size = Math.max(rect.width, rect.height);
  circle.style.width = circle.style.height = size + 'px';
  var x = (e.clientX || (rect.left+rect.width/2)) - rect.left - size/2;
  var y = (e.clientY || (rect.top+rect.height/2)) - rect.top - size/2;
  circle.style.left = x + 'px';
  circle.style.top = y + 'px';
  btn.appendChild(circle);
  circle.addEventListener('animationend', function(){ circle.remove(); });
}

function toggleSidebar(){
  sidebarCollapsed=!sidebarCollapsed;
  document.getElementById('sidebar').classList.toggle('collapsed',sidebarCollapsed);
  var _ci = document.getElementById('collapseIcon');
  if(_ci) _ci.querySelector('use').setAttribute('href', '#i-'+(sidebarCollapsed?'chevron-right':'chevron-left'));
  if(!sidebarCollapsed){
    setTimeout(function(){ moveSidebarBlob(true); }, 320);
  }
}

/* ══════════════════════════════════════════
   GESTOS TÁCTILES — deslizar para abrir/cerrar
   Antes esto estaba escrito a mano con eventos touchstart/touchmove/
   touchend crudos, lo que traía bugs recurrentes: competía con el
   scroll de la página, y un simple toque a veces se confundía con un
   arrastre. Ahora corre sobre interact.js (librería especializada en
   gestos táctiles, probada en miles de sitios), guardada localmente en
   assets/js/vendor/ para que funcione también sin conexión a internet.
   Reutilizadas por el constructor de rutinas, la sesión en vivo y
   los modales.
══════════════════════════════════════════ */

/* Para hojas que se abren/cierran (colapsan) sin salir del DOM,
   ej. la barra de resumen del constructor o la de sesión en vivo.
   El contenido interno crece/achica en vivo, exactamente al ritmo
   del dedo (progreso 0→1); solo al soltar se decide si queda
   expandido o colapsado, dejando que la transición CSS ya existente
   termine el movimiento con suavidad. */
function enableAccordionSheetDrag(handle, inner, opts){
  if(!handle || !inner || handle._accordionBound) return;
  handle._accordionBound = true;
  var range = opts.dragRange || 90;      // px de recorrido del dedo = 0→100% de progreso
  var sign = opts.direction === 'down-expands' ? 1 : -1; // 'up-expands' (hoja de abajo) o 'down-expands' (hoja de arriba)
  var naturalHeight = 0, startProgress = 0, totalMoved = 0, _rafPending = false, _lastProgress = 0;

  function measureNatural(){
    var prevTransition = inner.style.transition, prevMax = inner.style.maxHeight;
    inner.style.transition = 'none';
    inner.style.maxHeight = 'none';
    var h = inner.scrollHeight;
    inner.style.maxHeight = prevMax;
    inner.style.transition = prevTransition;
    return h;
  }

  function flushDrag(){
    _rafPending = false;
    inner.style.maxHeight = (_lastProgress * naturalHeight) + 'px';
    inner.style.opacity = _lastProgress;
    if(opts.onDrag) opts.onDrag(_lastProgress);
  }

  interact(handle).draggable({
    listeners: {
      start: function(){
        naturalHeight = measureNatural();
        startProgress = opts.isExpanded() ? 1 : 0;
        totalMoved = 0;
        inner.style.transition = 'none';
      },
      move: function(event){
        if(naturalHeight===0) return;
        totalMoved += event.dy;
        var dy = totalMoved * sign;
        _lastProgress = Math.min(1, Math.max(0, startProgress + dy/range));
        // Un solo write al DOM por frame de pantalla, no uno por cada
        // evento pointermove (que puede disparar mucho más seguido que
        // los ~60 refrescos por segundo de la pantalla) — animar
        // max-height fuerza un reflow, así que escribirlo decenas de
        // veces por segundo de más es lo que se sentía trabado/tardío.
        if(!_rafPending){ _rafPending = true; requestAnimationFrame(flushDrag); }
      },
      end: function(){
        if(_rafPending){ _rafPending=false; inner.style.maxHeight=(_lastProgress*naturalHeight)+'px'; inner.style.opacity=_lastProgress; }
        // Un simple toque (sin arrastrar) no debe tocar el estado —
        // se deja que el propio onclick del botón decida abrir/cerrar,
        // evitando que ambos compitan y den resultados inconsistentes.
        if(Math.abs(totalMoved) < 10){
          inner.style.transition = '';
          inner.style.maxHeight = '';
          inner.style.opacity = '';
          return;
        }
        var currentMax = parseFloat(inner.style.maxHeight) || 0;
        var finalProgress = naturalHeight > 0 ? currentMax/naturalHeight : (opts.isExpanded()?1:0);
        var expand = finalProgress > 0.4;
        // Fuerza un reflow con el estado actual (dedo recién soltado) antes
        // de reactivar la transición y saltar al valor final — si ambos
        // cambios ocurren en el mismo tick, algunos navegadores móviles no
        // alcanzan a registrar un frame "de partida" y el panel salta en
        // seco en vez de animar. offsetHeight fuerza ese frame intermedio.
        void inner.offsetHeight;
        inner.style.transition = '';
        requestAnimationFrame(function(){
          inner.style.maxHeight = '';
          inner.style.opacity = '';
          opts.setExpanded(expand);
        });
      }
    }
  });
}

/* Para modales/tarjetas que deben cerrarse por completo al arrastrar
   hacia abajo (drag-to-dismiss estilo hoja nativa de iOS/Android). */
function enableSwipeToDismiss(panel, handle, onDismiss){
  if(!panel || !handle || handle._dismissBound) return;
  handle._dismissBound = true;
  var panelH = 0, totalMoved = 0;
  interact(handle).draggable({
    listeners: {
      start: function(){
        panelH = panel.getBoundingClientRect().height;
        totalMoved = 0;
        panel.style.transition = 'none';
      },
      move: function(event){
        totalMoved = Math.max(0, totalMoved + event.dy);
        panel.style.transform = 'translateY(' + totalMoved + 'px)';
      },
      end: function(){
        panel.style.transition = 'transform 0.22s cubic-bezier(0.4,0,0.2,1)';
        if(totalMoved > Math.min(110, panelH*0.28)){
          panel.style.transform = 'translateY(' + panelH + 'px)';
          setTimeout(function(){ panel.style.transform=''; panel.style.transition=''; onDismiss(); }, 200);
        } else {
          panel.style.transform = '';
        }
      }
    }
  });
}

/* ── Teclado en iOS + modales/paneles fijos ──
   FIX: en iOS Safari, position:fixed no reacciona bien a la apertura
   del teclado — el visor sigue creyendo que tiene 100dvh de alto
   aunque el teclado le tape casi la mitad, así que los paneles
   anclados abajo (la tarjeta de músculo, la hoja de resumen) quedan
   mal ubicados, se ven "empujados" o recortados apenas el usuario
   toca un campo de texto. La Visual Viewport API sí conoce el alto
   REAL visible (sin el teclado) y se usa para corregir la altura
   máxima del modal/overlay abierto en cada momento. */
if(window.visualViewport){
  var _vvFix = function(){
    var vv = window.visualViewport;
    var openModal = document.querySelector('.modal-overlay .modal');
    var kbGap = window.innerHeight - vv.height; // alto aproximado del teclado
    document.documentElement.style.setProperty('--kb-inset', Math.max(0,kbGap) + 'px');
    if(openModal){
      // Deja que el modal se acomode al alto real visible, no al de la
      // pantalla completa (que el teclado ya no deja ver).
      openModal.style.maxHeight = Math.min(
        parseFloat(getComputedStyle(openModal).maxHeight) || vv.height,
        vv.height - 12
      ) + 'px';
    }
  };
  window.visualViewport.addEventListener('resize', _vvFix);
  window.visualViewport.addEventListener('scroll', _vvFix);
}

