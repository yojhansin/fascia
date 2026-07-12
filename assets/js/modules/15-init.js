/* ============================================================
   15-init.js
   Arranque de la aplicación
   (líneas originales 3080-3098 de script.js)
   ============================================================ */

/* ════════════════════════════
   INIT
════════════════════════════ */
/* FIX: en iOS Safari, :active de CSS no se activa al tocar a menos
   que haya algún listener de touch registrado en el documento (bug/
   comportamiento viejo y muy conocido de WebKit). Sin esto, el
   efecto de "presionar botón" en CSS (01-base-variables.css) no
   se vería en iPhone/iPad. */
document.addEventListener('touchstart', function(){}, {passive:true});

function init(){
  loadState();
  seedExerciseLibrary();
  buildSidebar();
  buildMobileNav();
  requestAnimationFrame(function(){ moveMobileNavBlob(true); });
  renderDashboard();
  setInterval(saveState, 4000);
  window.addEventListener('beforeunload', saveState);
  window.addEventListener('resize', function(){
    moveSidebarBlob(true);
    moveMobileNavBlob(true);
  });
}

init();