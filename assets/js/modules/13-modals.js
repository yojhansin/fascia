/* ============================================================
   13-modals.js
   Sistema de modales y confirmaciones
   (líneas originales 2718-2830 de script.js)
   ============================================================ */

/* ════════════════════════════
   MODAL SYSTEM
════════════════════════════ */
var _modalClosing = false;
var _lastFocusedEl = null; // elemento que tenía el foco antes de abrir el modal

function showModal(html){
  _modalClosing = false;
  _lastFocusedEl = document.activeElement;
  var c=document.getElementById('modalContainer');
  c.innerHTML='<div class="modal-overlay" onclick="handleOvClick(event)">'+html+'</div>';
  document.body.style.overflow='hidden';
  bindModalSwipeDismiss();
  focusModal();
}
function closeModal(){
  if(_modalClosing) return;
  _modalClosing = true;
  var c=document.getElementById('modalContainer');
  // Animate out
  var m=c.querySelector('.modal');
  if(m){
    m.style.cssText+='animation:none;transform:translateY(30px);opacity:0;transition:transform 0.22s ease,opacity 0.22s ease';
    setTimeout(function(){
      c.innerHTML='';
      document.body.style.overflow='';
      _modalClosing = false;
      restoreFocus();
    },230);
  } else {
    c.innerHTML='';document.body.style.overflow='';
    _modalClosing = false;
    restoreFocus();
  }
}
function handleOvClick(e){
  if(e.target!==e.currentTarget || _modalClosing) return;
  if(document.querySelector('.modal-confirm')){ confirmCancel(); return; }
  closeModal();
}

/* ══════════════════════════════════════════
   ACCESIBILIDAD DE TECLADO EN MODALES
   Sin esto, alguien navegando solo con teclado (o con lector de
   pantalla) al abrir un modal seguía "detrás" de él, podía tabular
   hacia elementos ocultos, y al cerrar perdía su lugar en la página.
   - focusModal(): mueve el foco DENTRO del modal al abrirlo.
   - Tab/Shift+Tab quedan atrapados dentro mientras esté abierto.
   - restoreFocus(): al cerrar, el foco vuelve exactamente al botón
     que lo abrió (ej. "Editar" en la tarjeta del atleta).
══════════════════════════════════════════ */
function getFocusable(container){
  if(!container) return [];
  return Array.prototype.slice.call(container.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )).filter(function(el){ return el.offsetParent !== null; });
}
function markModalDialog(modal){
  if(!modal) return;
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  if(!modal.hasAttribute('tabindex')) modal.setAttribute('tabindex','-1');
}
function focusModal(){
  var modal = document.querySelector('#modalContainer .modal');
  if(!modal) return;
  markModalDialog(modal);
  var focusables = getFocusable(modal);
  // Preferir el primer campo de texto real antes que el botón de cerrar,
  // para no obligar a tabular de más en formularios largos.
  var target = focusables.find(function(el){ return el.tagName==='INPUT' || el.tagName==='TEXTAREA' || el.tagName==='SELECT'; }) || focusables[0] || modal;
  setTimeout(function(){ target.focus({preventScroll:true}); }, 60);
}
function restoreFocus(){
  if(_lastFocusedEl && document.body.contains(_lastFocusedEl)){
    _lastFocusedEl.focus({preventScroll:true});
  }
  _lastFocusedEl = null;
}
document.addEventListener('keydown', function(e){
  if(e.key !== 'Tab') return;
  var modal = document.querySelector('#modalContainer .modal');
  if(!modal) return;
  var focusables = getFocusable(modal);
  if(focusables.length === 0) return;
  var first = focusables[0], last = focusables[focusables.length-1];
  if(e.shiftKey && document.activeElement === first){
    e.preventDefault(); last.focus();
  } else if(!e.shiftKey && document.activeElement === last){
    e.preventDefault(); first.focus();
  }
});

/* Deslizar hacia abajo para cerrar cualquier modal (gesto estándar de
   hoja nativa). Se re-vincula cada vez que se pinta un modal, incluso
   cuando renderMuscleCard() lo reemplaza in-place sin pasar por showModal(). */
function bindModalSwipeDismiss(){
  var modal = document.querySelector('#modalContainer .modal');
  if(!modal) return;
  var handle = modal.querySelector('.modal-header') || modal.querySelector('.mc-head') || modal;
  handle._swipeBound = false; // el modal es un nodo nuevo cada vez: siempre re-vincular
  enableSwipeToDismiss(modal, handle, function(){
    if(document.querySelector('.modal-confirm')){ confirmCancel(); } else { closeModal(); }
  });
}

/* ════════════════════════════
   CONFIRM MODAL
   Reemplaza el confirm() nativo del navegador por un modal
   con el diseño del sistema. Uso:
   showConfirm({
     title:'Eliminar atleta',
     message:'¿Seguro que quieres eliminar a Juan Pérez? Esta acción no se puede deshacer.',
     confirmText:'Eliminar', cancelText:'Cancelar', danger:true,
     onConfirm:function(){ ...acción real... }
   });
════════════════════════════ */
var _confirmCallback = null;
var _confirmSnapshot  = null;

function showConfirm(opts){
  opts = opts || {};
  _confirmCallback = typeof opts.onConfirm === 'function' ? opts.onConfirm : function(){};
  // Si ya había un modal abierto (ej. el detalle de un atleta), lo guardamos
  // para poder restaurarlo si el usuario cancela.
  var c = document.getElementById('modalContainer');
  _confirmSnapshot = c.innerHTML || null;
  var danger = opts.danger !== false; // por defecto las confirmaciones son de "alerta"
  var icon = opts.icon || (danger ? 'fa-triangle-exclamation' : 'fa-circle-question');
  showModal('<div class="modal modal-confirm">'
    + '<div class="confirm-icon'+(danger?' confirm-icon-danger':'')+'"><svg class="icon"><use href="#i-'+icon.replace('fa-','')+'"></use></svg></div>'
    + (opts.title?'<h3 class="confirm-title">'+esc(opts.title)+'</h3>':'')
    + '<p class="confirm-text">'+esc(opts.message||'¿Confirmas esta acción?')+'</p>'
    + '<div class="confirm-actions">'
    +   '<button class="btn btn-ghost btn-md" onclick="confirmCancel()">'+esc(opts.cancelText||'Cancelar')+'</button>'
    +   '<button class="btn '+(danger?'btn-danger-solid':'btn-primary')+' btn-md" onclick="confirmAccept()">'+esc(opts.confirmText||'Aceptar')+'</button>'
    + '</div></div>');
}
function confirmAccept(){
  var cb = _confirmCallback;
  _confirmCallback = null;
  _confirmSnapshot = null;
  closeModal();
  if(cb) cb();
}
function confirmCancel(){
  var snap = _confirmSnapshot;
  _confirmCallback = null;
  _confirmSnapshot = null;
  if(snap){
    // Volver al modal que estaba abierto antes de pedir confirmación
    var c = document.getElementById('modalContainer');
    c.innerHTML = snap;
    document.body.style.overflow = 'hidden';
  } else {
    closeModal();
  }
}
/* Cierra el modal actual y ejecuta callback luego de la animación de salida */
function closeModalThen(fn){  if(_modalClosing){ setTimeout(function(){ fn(); }, 240); return; }
  _modalClosing = true;
  var c=document.getElementById('modalContainer');
  var m=c.querySelector('.modal');
  if(m){
    m.style.cssText+='animation:none;transform:translateY(30px);opacity:0;transition:transform 0.22s ease,opacity 0.22s ease';
    setTimeout(function(){
      c.innerHTML='';
      document.body.style.overflow='';
      _modalClosing = false;
      restoreFocus();
      fn();
    },230);
  } else {
    c.innerHTML='';document.body.style.overflow='';
    _modalClosing = false;
    restoreFocus();
    fn();
  }
}
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){
    if(document.getElementById('tutorialBackdrop')){ endTutorial(); return; }
    if(document.querySelector('.modal-confirm')){ confirmCancel(); return; }
    closeModal();
  }
});

