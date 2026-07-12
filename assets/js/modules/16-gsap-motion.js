/* ============================================================
   16-gsap-motion.js
   Capa de animación GSAP — transiciones "estilo Apple" para la
   navegación (vistas, modales, sidebar, bottom-nav móvil).

   IMPORTANTE — filosofía de esta capa:
   No reemplaza ni reescribe la lógica original (navigate(),
   showModal(), toggleSidebar(), etc.), la ENVUELVE. Cada función
   original sigue existiendo y sigue siendo responsable del estado
   real de la app (qué vista está activa, qué hay en el modal...).
   GSAP sólo se encarga de CÓMO se ve la transición. Si por algún
   motivo GSAP no llegó a cargar (red bloqueada, CDN caído), todo
   el sistema sigue funcionando exactamente igual que antes de
   este archivo, con las animaciones CSS originales — por eso cada
   wrapper empieza comprobando `motionReady`.
   ============================================================ */

(function(){

  var motionReady = (typeof gsap !== 'undefined') &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if(!motionReady) return; // sin GSAP (o con "reducir movimiento" activado): no se toca nada más

  document.body.classList.add('gsap-motion');
  gsap.defaults({ overwrite: 'auto' });

  /* ══════════════════════════════════════════
     1) TRANSICIÓN ENTRE VISTAS (navigate)
     El navigate() original cambia .active de forma instantánea
     (display:none → block), lo que en el bottom-nav móvil se
     siente como un corte seco al tocar cada pestaña. Acá se
     envuelve: primero se desvanece la vista saliente (rápido,
     power2.in), luego corre la lógica original íntegra (que ya
     se encarga de estado, blobs y render), y por último la vista
     entrante aparece con un deslizamiento suave (power3.out,
     curva "premium" típica de transiciones iOS).
  ══════════════════════════════════════════ */
  var _origNavigate = navigate;
  var _viewTl = null;

  navigate = function(id){
    if(id === currentView){ return; } // ya estamos ahí: no animar nada

    // El resaltado del nav (blob líquido + estado activo) se actualiza
    // DE INMEDIATO, sin esperar al fundido del contenido. Antes el blob
    // recién arrancaba a moverse después del delay de la transición de
    // vista (ver más abajo) + su propia animación — el selector se
    // sentía atrasado respecto al toque. _origNavigate() se vuelve a
    // llamar más abajo igual (reaplica las mismas clases, no hace nada
    // extra), así que esto es seguro y no duplica lógica de estado real.
    document.querySelectorAll('.nav-item,.mobile-nav-item').forEach(function(n){ n.classList.remove('active'); });
    document.querySelectorAll('[data-view="' + id + '"]').forEach(function(n){ n.classList.add('active'); });
    moveSidebarBlob(false);
    moveMobileNavBlob(false);

    var oldView = document.querySelector('.view.active');
    if(_viewTl) _viewTl.kill();

    if(!oldView){ _origNavigate(id); return; }

    _viewTl = gsap.timeline();
    _viewTl.to(oldView, {
      opacity: 0, y: -8, duration: 0.12, ease: 'power2.in'
    }).add(function(){
      _origNavigate(id); // acá corre TODA la lógica original sin tocarla
      var newView = document.getElementById('view-' + id);
      if(!newView) return;
      if(id === 'dashboard'){
        // El dashboard es la pantalla que más se visita — le damos una
        // entrada en cascada (cada tarjeta aparece un poco después que
        // la anterior) en vez de un fundido plano de todo el bloque.
        gsap.set(newView, { opacity: 1, y: 0 });
        var pieces = newView.querySelectorAll('.dash-hero > *, .dash-grid > .card, .dash-grid-3 > .card');
        if(pieces.length){
          gsap.fromTo(pieces,
            { opacity: 0, y: 16 },
            { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.05 }
          );
        }
      } else {
        gsap.fromTo(newView,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }
        );
      }
    });
  };

  /* ══════════════════════════════════════════
     2) MODALES (showModal / closeModal / closeModalThen)
     Reemplaza la animación CSS por una entrada/salida con GSAP:
     el overlay funde su opacidad mientras el panel entra desde
     abajo con una leve escala — mismo lenguaje visual que ya
     tenía el sistema (slideUp), pero con curva y timing afinados
     para sentirse más "de plataforma" en dedo/táctil.
  ══════════════════════════════════════════ */
  var _origShowModal = showModal;
  var _origCloseModal = closeModal;
  var _origCloseModalThen = closeModalThen;

  showModal = function(html){
    _origShowModal(html);
    var overlay = document.querySelector('#modalContainer .modal-overlay');
    var modal = overlay && overlay.querySelector('.modal');
    if(!overlay || !modal) return;
    gsap.set(overlay, { opacity: 0 });
    gsap.set(modal, { opacity: 0, y: 36, scale: 0.98 });
    gsap.timeline()
      .to(overlay, { opacity: 1, duration: 0.22, ease: 'power2.out' }, 0)
      .to(modal, { opacity: 1, y: 0, scale: 1, duration: 0.38, ease: 'power2.out' }, 0.03);
  };

  function animatedClose(afterClose){
    if(_modalClosing){ if(afterClose) setTimeout(afterClose, 240); return; }
    _modalClosing = true;
    var c = document.getElementById('modalContainer');
    var overlay = c.querySelector('.modal-overlay');
    var modal = c.querySelector('.modal');
    if(!modal){
      c.innerHTML = ''; document.body.style.overflow = '';
      _modalClosing = false; restoreFocus();
      if(afterClose) afterClose();
      return;
    }
    gsap.to(modal, { opacity: 0, y: 30, scale: 0.98, duration: 0.22, ease: 'power2.inOut' });
    gsap.to(overlay, {
      opacity: 0, duration: 0.24, ease: 'power2.inOut',
      onComplete: function(){
        c.innerHTML = ''; document.body.style.overflow = '';
        _modalClosing = false; restoreFocus();
        if(afterClose) afterClose();
      }
    });
  }

  closeModal = function(){ animatedClose(); };
  closeModalThen = function(fn){ animatedClose(fn); };

  /* ══════════════════════════════════════════
     3) SIDEBAR — fade de etiquetas al colapsar/expandir
     Antes, al colapsar, el texto (nav-label, etc.) desaparecía
     de golpe (display:none) mientras el riel angosto todavía
     estaba a mitad de su animación de ancho. Ahora el texto se
     desvanece primero (rápido) y recién ahí colapsa el ancho;
     al expandir, el ancho crece primero y el texto entra con un
     fundido suave — evita el "parpadeo" de contenido cortado a
     mitad de camino.
  ══════════════════════════════════════════ */
  var _origToggleSidebar = toggleSidebar;
  toggleSidebar = function(){
    var sidebar = document.getElementById('sidebar');
    if(!sidebar) return _origToggleSidebar();
    var labels = sidebar.querySelectorAll('.nav-label, .collapse-label, .sidebar-user');
    var willCollapse = !sidebarCollapsed;

    if(willCollapse){
      gsap.to(labels, {
        opacity: 0, duration: 0.12, ease: 'power1.in',
        onComplete: _origToggleSidebar
      });
    } else {
      _origToggleSidebar();
      gsap.fromTo(labels, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.15, ease: 'power2.out' });
    }
  };

  /* ══════════════════════════════════════════
     4) MOBILE BOTTOM-NAV — entrada + feedback táctil
     a) Entrada: la barra sube desde abajo una sola vez al
        cargar, en vez de simplemente "estar ahí" al pintar la
        página (detalle sutil, no repetitivo — sólo ocurre una
        vez por carga, nunca al navegar entre secciones).
     b) Feedback táctil: al presionar un ítem, un "press" rápido
        (scale 0.90) con resorte suave al soltar — complementa el
        ripple y el blob líquido que ya existían, sin reemplazarlos.
  ══════════════════════════════════════════ */
  function initMobileNavMotion(){
    var nav = document.getElementById('mobileNav');
    if(nav){
      gsap.fromTo(nav,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', delay: 0.15 }
      );
    }
    var inner = document.getElementById('mobileNavInner');
    if(!inner || inner._gsapPressBound) return;
    inner._gsapPressBound = true;

    inner.addEventListener('pointerdown', function(e){
      var btn = e.target.closest ? e.target.closest('.mobile-nav-item') : null;
      if(!btn) return;
      gsap.to(btn, { scale: 0.9, duration: 0.12, ease: 'power2.out' });
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(evt){
      inner.addEventListener(evt, function(e){
        var btn = e.target.closest ? e.target.closest('.mobile-nav-item') : null;
        if(!btn) return;
        gsap.to(btn, { scale: 1, duration: 0.35, ease: 'power2.out' });
      });
    });
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){
      requestAnimationFrame(initMobileNavMotion);
    });
  } else {
    requestAnimationFrame(initMobileNavMotion);
  }

  /* ══════════════════════════════════════════
     5) BLOB LÍQUIDO (sidebar + mobile-nav)
     Estos dos ya eran 100% JS (no CSS) — medían la posición del
     botón activo a mano y animaban con setTimeout + style.transition
     encadenados. Se reemplaza ese motor casero por un timeline de
     GSAP: misma mecánica de "estirar y aterrizar", pero con
     interpolación real (no cadenas de setTimeout) y un aterrizaje
     con leve rebote (back.out) — el toque elástico que le faltaba.
     La medición (getBoundingClientRect / offsetLeft) es idéntica a
     la original, así que el blob sigue encajando siempre con el
     tamaño real del botón activo.
  ══════════════════════════════════════════ */
  moveSidebarBlob = function(instant){
    var blob = document.getElementById('sidebarBlob');
    var navEl = document.getElementById('sidebarNav');
    var activeBtn = navEl ? navEl.querySelector('.nav-item.active') : null;
    if(!blob || !navEl || !activeBtn){ if(blob) blob.classList.remove('show'); return; }

    var btnRect = activeBtn.getBoundingClientRect();
    var navRect = navEl.getBoundingClientRect();
    var targetTop = btnRect.top - navRect.top + navEl.scrollTop;
    blob.classList.add('show');

    if(blob._gsapTl) blob._gsapTl.kill();

    if(instant || _sidebarBlobLastTop === null){
      gsap.set(blob, { top: targetTop, scaleY: 1, transformOrigin: 'center top' });
      _sidebarBlobLastTop = targetTop;
      return;
    }

    var goingDown = targetTop > _sidebarBlobLastTop;
    blob._gsapTl = gsap.timeline()
      .set(blob, { transformOrigin: goingDown ? 'center top' : 'center bottom' })
      .to(blob, { scaleY: 1.4, duration: 0.08, ease: 'power2.out' })
      .to(blob, { top: targetTop, scaleY: 1, duration: 0.22, ease: 'back.out(1.3)' }, '-=0.02');

    _sidebarBlobLastTop = targetTop;
  };

  moveMobileNavBlob = function(instant){
    var blob = document.getElementById('mnavBlob');
    var inner = document.getElementById('mobileNavInner');
    var activeBtn = inner ? inner.querySelector('.mobile-nav-item.active') : null;
    if(!blob || !inner || !activeBtn){ if(blob) blob.classList.remove('show'); return; }

    activeBtn.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });

    var pad = 4;
    var targetLeft = activeBtn.offsetLeft + pad;
    var targetWidth = activeBtn.offsetWidth - (pad * 2);
    blob.classList.add('show');

    if(blob._gsapTl) blob._gsapTl.kill();

    if(instant || _mnavBlobLastLeft === null){
      gsap.set(blob, { left: targetLeft, width: targetWidth, scaleX: 1 });
      _mnavBlobLastLeft = targetLeft;
      return;
    }

    var goingRight = targetLeft > _mnavBlobLastLeft;
    blob._gsapTl = gsap.timeline()
      .set(blob, { transformOrigin: goingRight ? 'left center' : 'right center' })
      .to(blob, { scaleX: 1.5, duration: 0.08, ease: 'power2.out' })
      .to(blob, { left: targetLeft, width: targetWidth, scaleX: 1, duration: 0.22, ease: 'back.out(1.3)' }, '-=0.02');

    _mnavBlobLastLeft = targetLeft;
  };

  /* ══════════════════════════════════════════
     6) TOASTS — entrada con leve rebote + deslizar para descartar
     Antes el toast solo aparecía (animación CSS) y se autodestruía
     con un setTimeout + cssText. Ahora entra con un pequeño overshoot
     (back.out, muy sutil) y se puede deslizar con el dedo hacia
     cualquier lado para cerrarlo antes de tiempo — como las
     notificaciones nativas de iOS — sin perder el anuncio para
     lectores de pantalla que ya tenía el sistema.
  ══════════════════════════════════════════ */
  var TOAST_ICONS = { success: 'fa-check-circle', warn: 'fa-triangle-exclamation', error: 'fa-circle-xmark' };

  toast = function(msg, type){
    type = type || 'success';
    var el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = '<i class="fa-solid ' + TOAST_ICONS[type] + ' toast-icon-' + type[0] + '" aria-hidden="true"></i><span>' + esc(msg) + '</span>';
    document.getElementById('toastContainer').appendChild(el);

    var announcer = document.getElementById('srAnnouncer');
    if(announcer) announcer.textContent = msg;

    gsap.fromTo(el, { x: 32, opacity: 0 }, { x: 0, opacity: 1, duration: 0.42, ease: 'back.out(1.6)' });

    var dismissTimer = null, dismissed = false, dragging = false, startX = 0, deltaX = 0;

    function dismiss(dir){
      if(dismissed) return;
      dismissed = true;
      clearTimeout(dismissTimer);
      gsap.to(el, {
        x: dir === 'left' ? -60 : 60, opacity: 0, duration: 0.26, ease: 'power2.in',
        onComplete: function(){ el.remove(); }
      });
    }
    dismissTimer = setTimeout(function(){ dismiss('right'); }, 2800);

    el.addEventListener('pointerdown', function(e){
      dragging = true; startX = e.clientX;
      clearTimeout(dismissTimer);
      try{ el.setPointerCapture(e.pointerId); }catch(err){}
    });
    el.addEventListener('pointermove', function(e){
      if(!dragging) return;
      deltaX = e.clientX - startX;
      gsap.set(el, { x: deltaX, opacity: 1 - Math.min(0.6, Math.abs(deltaX) / 220) });
    });
    function endDrag(){
      if(!dragging) return;
      dragging = false;
      if(Math.abs(deltaX) > 70){
        dismiss(deltaX < 0 ? 'left' : 'right');
      } else {
        gsap.to(el, { x: 0, opacity: 1, duration: 0.3, ease: 'power2.out' });
        dismissTimer = setTimeout(function(){ dismiss('right'); }, 1600);
      }
      deltaX = 0;
    }
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  };

  /* ══════════════════════════════════════════
     7) TABS DE RUTINAS (Crear / Rutinas / Biblioteca)
     El switchRutinaTab() original re-disparaba una animación CSS
     de fundido reiniciando una clase (truco de "forzar reflow").
     Acá se envuelve igual que navigate(): el panel saliente se
     desvanece con un leve desplazamiento lateral, y el entrante
     llega desde el lado correcto (izquierda o derecha según el
     orden de las pestañas) — el mismo lenguaje del selector
     segmentado de iOS.
  ══════════════════════════════════════════ */
  var RUTINA_TABS = ['crear', 'ver', 'biblioteca'];
  var RUTINA_PANELS = { crear: 'tabPanelCrear', ver: 'tabPanelVer', biblioteca: 'tabPanelBiblioteca' };
  var _origSwitchRutinaTab = switchRutinaTab;
  var _rutinaTabTl = null;

  switchRutinaTab = function(tab){
    var currentTab = RUTINA_TABS.filter(function(t){
      var el = document.getElementById(RUTINA_PANELS[t]);
      return el && el.style.display !== 'none';
    })[0];

    if(!currentTab || currentTab === tab || !RUTINA_PANELS[tab]){
      _origSwitchRutinaTab(tab);
      return;
    }

    var currentPanel = document.getElementById(RUTINA_PANELS[currentTab]);
    var dir = RUTINA_TABS.indexOf(tab) > RUTINA_TABS.indexOf(currentTab) ? 1 : -1;

    if(_rutinaTabTl) _rutinaTabTl.kill();
    _rutinaTabTl = gsap.timeline()
      .to(currentPanel, { opacity: 0, x: -18 * dir, duration: 0.15, ease: 'power2.in' })
      .add(function(){
        _origSwitchRutinaTab(tab);
        var newPanel = document.getElementById(RUTINA_PANELS[tab]);
        if(newPanel){
          gsap.fromTo(newPanel,
            { opacity: 0, x: 18 * dir },
            { opacity: 1, x: 0, duration: 0.36, ease: 'power3.out' }
          );
        }
      });
  };

  /* ══════════════════════════════════════════
     8) "CUIC" — efecto de click unificado en TODO botón del sistema
     Antes cada componente tenía su propio :active de CSS con un
     scale distinto (0.96 en .btn, 0.98 en .nav-item, 0.9 en
     .modal-close...) — cada botón "rebotaba" un poco distinto.
     Acá se centraliza en un solo efecto consistente: se aprieta al
     tocar (rápido, power2.out) y al soltar rebota con resorte real
     (elastic.out), en vez de simplemente volver a su tamaño. Es un
     único listener delegado en document (no hay que enganchar cada
     botón nuevo que se pinte dinámicamente — funciona para
     cualquier elemento que exista ahora o se agregue después).
     Se excluye el bottom-nav móvil porque ya tiene su propio
     feedback (sección 4) pensado específicamente para ese control.
  ══════════════════════════════════════════ */
  var CUIC_SELECTOR = 'button, .btn, .rtab, .tab, [role="button"], [onclick]';
  var _cuicEl = null;

  function cuicTarget(e){
    var el = e.target.closest ? e.target.closest(CUIC_SELECTOR) : null;
    if(!el) return null;
    if(el.closest('#mobileNavInner')) return null; // tiene su propio feedback (sección 4)
    if(el.classList.contains('nav-item')) return null; // el sidebar ya tiene su propio feedback (blob líquido, sección 5)
    if(el.disabled || el.classList.contains('disabled')) return null;
    return el;
  }

  document.addEventListener('pointerdown', function(e){
    var el = cuicTarget(e);
    if(!el) return;
    _cuicEl = el;
    gsap.killTweensOf(el);
    gsap.to(el, { scale: 0.94, duration: 0.1, ease: 'power2.out' });
  }, { passive: true });

  function cuicRelease(){
    if(!_cuicEl) return;
    gsap.to(_cuicEl, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' });
    _cuicEl = null;
  }
  document.addEventListener('pointerup', cuicRelease, { passive: true });
  document.addEventListener('pointercancel', cuicRelease, { passive: true });

})();


