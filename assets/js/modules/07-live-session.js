/* ============================================================
   07-live-session.js
   Sesión en vivo + guardado de rutina desde el constructor
   (líneas originales 1659-2166 de script.js)
   ============================================================ */

/* ══════════════════════════════════════════
   SESIÓN EN VIVO
══════════════════════════════════════════ */

/* Agrupa los ejercicios de una rutina por músculo (campo notas).
   Si notas no corresponde a un músculo conocido, se agrupan en 'General'. */
function guessMuscleByExerciseName(nombre){
  if(!nombre) return null;
  var n = String(nombre).toLowerCase().trim();
  var libMatch = (state.ejercicios||[]).find(function(ex){ return ex.nombre.toLowerCase()===n; });
  if(libMatch) return libMatch.grupoMuscular;
  var found=null;
  Object.keys(MUSCLE_EXERCISES).some(function(m){
    var hit = MUSCLE_EXERCISES[m].some(function(ex){ return ex.toLowerCase()===n; });
    if(hit){ found=m; return true; }
    return false;
  });
  return found;
}

function groupRoutineByMuscle(r, dia){
  var groups={};
  (r.ejercicios||[]).forEach(function(e){
    if(dia && e.dia !== dia) return; // si se pidió un día específico, solo sus ejercicios
    var m = (e.notas && MUSCLE_ICONS[e.notas]) ? e.notas : (guessMuscleByExerciseName(e.nombre) || 'General');
    if(!groups[m]) groups[m]=[];
    groups[m].push({nombre:e.nombre, series:e.series, reps:e.reps, peso:e.peso, descanso:e.descanso, rpe:e.rpe||'', rir:e.rir||'', log:[]});
  });
  return groups;
}

/* Días de la plantilla que realmente tienen ejercicios asignados, en orden Lunes→Domingo */
function diasConEjercicios(r){
  var set={};
  (r.ejercicios||[]).forEach(function(e){ if(e.dia) set[e.dia]=true; });
  return PLAN_DIAS.filter(function(d){ return set[d]; });
}

/* Músculos que le tocan a la plantilla en un día específico (para mostrar en el selector) */
function diaMusculos(r, dia){
  var list=[];
  (r.ejercicios||[]).forEach(function(e){
    if(e.dia===dia && e.notas && list.indexOf(e.notas)===-1) list.push(e.notas);
  });
  return list;
}

function startLiveSession(atletaId, rutinaId){
  var r=state.rutinas.find(function(x){return x.id===rutinaId});
  if(!r){ toast('Rutina no encontrada','error'); return; }
  var dias = diasConEjercicios(r);
  if(dias.length <= 1){
    // Rutina de un solo día (o plantilla antigua sin días) → comportamiento de siempre, sin preguntar
    startLiveSessionForDay(atletaId, rutinaId, dias[0] || null);
    return;
  }
  showDayPickerModal(atletaId, rutinaId, dias);
}

/* Mini-modal: "¿Qué día entrenas hoy?" — el entrenador elige manualmente
   cuál de los días de la plantilla va a entrenar el alumno en esta sesión. */
function showDayPickerModal(atletaId, rutinaId, dias){
  var r=state.rutinas.find(function(x){return x.id===rutinaId});
  if(!r) return;
  showModal('<div class="modal">'
    + '<div class="modal-header"><h2 class="modal-title"><svg class="icon" style="margin-right:8px;color:var(--coral2)"><use href="#i-calendar-day"></use></svg>¿Qué día entrena hoy?</h2>'
    + '<button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    + '<p class="text-sm text-muted" style="margin-bottom:14px">'+esc(r.nombre)+' · elige el día de la plantilla que toca entrenar</p>'
    + '<div style="display:flex;flex-direction:column;gap:8px">'
    + dias.map(function(d){
        var muscles = diaMusculos(r, d);
        var ef = (r.planSemanal && r.planSemanal[d] && r.planSemanal[d].enfoque) || '';
        return '<button class="btn btn-outline btn-md" style="justify-content:space-between;text-align:left;padding:12px 14px;height:auto" onclick="startLiveSessionForDay('+atletaId+','+rutinaId+',\''+d+'\')">'
          + '<span><strong>'+d+'</strong>'+(ef?' <span class="text-xs text-muted">· '+esc(ef)+'</span>':'')
          + '<br><span class="text-xs text-muted">'+esc(muscles.join(', ') || 'Sin músculos')+'</span></span>'
          + '<svg class="icon" style="flex:none;margin-left:8px"><use href="#i-chevron-right"></use></svg>'
          + '</button>';
      }).join('')
    + '</div></div>');
}

function startLiveSessionForDay(atletaId, rutinaId, dia){
  var r=state.rutinas.find(function(x){return x.id===rutinaId});
  if(!r){ toast('Rutina no encontrada','error'); return; }
  var groups=groupRoutineByMuscle(r, dia);
  if(Object.keys(groups).length===0){ toast('Esta rutina no tiene ejercicios','warn'); return; }
  liveSession={ atletaId:atletaId, rutinaId:rutinaId, dia:dia||null, startedAt:Date.now(), finishedAt:null, timerId:null, muscles:{} };
  Object.keys(groups).forEach(function(m){
    liveSession.muscles[m]={ exercises:groups[m], completado:false, startedAt:null, finishedAt:null };
  });
  closeModalThen(function(){ navigate('session'); });
}

function renderSessionView(){
  var view=document.getElementById('view-session');
  if(!view) return;
  if(!liveSession){
    view.innerHTML='';
    navigate('atletas');
    return;
  }
  var a=state.atletas.find(function(x){return x.id===liveSession.atletaId});
  var r=state.rutinas.find(function(x){return x.id===liveSession.rutinaId});

  view.innerHTML = ''
    + '<div class="session-header">'
    +   '<div style="flex:1;min-width:160px">'
    +     '<h1 class="page-title" style="font-size:1.3rem;margin-bottom:2px"><span class="page-title-bar"></span>Sesión en vivo</h1>'
    +     '<p class="page-sub" style="margin:0">'+esc(a?(a.nombre+' '+a.apellido):'—')+' · '+esc(r?r.nombre:'—')+(liveSession.dia?' · <span style="color:var(--coral2);font-weight:600">'+esc(liveSession.dia)+'</span>':'')+'</p>'
    +   '</div>'
    +   '<div class="session-timer-box">'
    +     '<p class="session-timer" id="sessionTimer">00:00</p>'
    +     '<p class="sum-lbl">Tiempo total</p>'
    +   '</div>'
    +   '<button class="btn btn-primary btn-md session-finish-btn" onclick="finishLiveSession()"><svg class="icon"><use href="#i-flag-checkered"></use></svg> Finalizar Rutina</button>'
    + '</div>'
    + '<div class="session-body">'
    +   '<div class="session-bodymap">'
    +     '<div class="bm-view-toggle">'
    +       '<button class="bm-vtbtn bm-vtbtn-active" id="sbtnFront" onclick="bmSessionSwitchView(\'FRONT\')">Frontal</button>'
    +       '<button class="bm-vtbtn" id="sbtnBack" onclick="bmSessionSwitchView(\'BACK\')">Posterior</button>'
    +     '</div>'
    +     '<div id="bmSessionContainer" style="flex:1;display:flex;align-items:center;justify-content:center;min-height:300px;height:100%;padding:8px 0"></div>'
    +     '<div class="bm-hint"><svg class="icon" style="color:var(--coral);margin-right:5px"><use href="#i-hand-pointer"></use></svg>Toca un músculo para registrar la serie</div>'
    +   '</div>'
    +   '<div class="session-sheet" id="sessionSheet">'
    +     '<button class="session-sheet-grabber" id="sessionSheetGrabber" onclick="toggleSessionSheet()" aria-label="Ver músculos">'
    +       '<span class="builder-sheet-grabber-bar"></span>'
    +       '<span class="session-sheet-summary" id="sessionSheetSummary"></span>'
    +       '<svg class="icon session-sheet-chevron"><use href="#i-chevron-up"></use></svg>'
    +     '</button>'
    +     '<div class="session-muscle-list" id="sessionMuscleList"></div>'
    +   '</div>'
    + '</div>'
    + '<div class="session-finish-bar"><button class="btn btn-primary btn-md session-finish-btn" onclick="finishLiveSession()"><svg class="icon"><use href="#i-flag-checkered"></use></svg> Finalizar Rutina</button></div>';

  renderSessionMuscleList();
  setTimeout(function(){ initSessionBodyMuscles(); }, 80);

  // El grabber se recrea cada vez que se renderiza esta vista (innerHTML),
  // así que el gesto de arrastre se re-vincula acá, no al cargar el módulo.
  var sessGrabber = document.getElementById('sessionSheetGrabber');
  var sessList = document.getElementById('sessionMuscleList');
  if(sessGrabber && sessList){
    sessGrabber._accordionBound = false; // es un elemento nuevo cada vez
    enableAccordionSheetDrag(sessGrabber, sessList, {
      direction: 'up-expands', // hoja anclada abajo: arrastrar hacia arriba la expande
      isExpanded: function(){ var el=document.getElementById('sessionSheet'); return el && el.classList.contains('expanded'); },
      setExpanded: function(exp){
        var el = document.getElementById('sessionSheet');
        if(el) el.classList.toggle('expanded', exp);
      }
    });
  }

  if(liveSession.timerId) clearInterval(liveSession.timerId);
  liveSession.timerId=setInterval(updateSessionTimer, 1000);
  updateSessionTimer();
}

function toggleSessionSheet(){
  var el = document.getElementById('sessionSheet');
  if(el) el.classList.toggle('expanded');
}

function updateSessionTimer(){
  if(!liveSession) return;
  var el=document.getElementById('sessionTimer'); if(!el) return;
  var sec=Math.max(0,Math.floor((Date.now()-liveSession.startedAt)/1000));
  var h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60), s=sec%60;
  var mm=(m<10?'0':'')+m, ss=(s<10?'0':'')+s;
  el.textContent = (h>0 ? h+':'+mm : mm) + ':' + ss;
}

function renderSessionMuscleList(){
  var box=document.getElementById('sessionMuscleList');
  if(!box || !liveSession) return;
  var muscles=Object.keys(liveSession.muscles);
  var done=muscles.filter(function(m){return liveSession.muscles[m].completado}).length;
  var summary=document.getElementById('sessionSheetSummary');
  if(summary) summary.textContent = done+'/'+muscles.length+' músculos completados';
  box.innerHTML = muscles.map(function(m){
    var d=liveSession.muscles[m];
    var icon=MUSCLE_ICONS[m]||'fa-circle';
    return '<button class="session-muscle-btn '+(d.completado?'done':'')+'" onclick="openMuscleCard(\''+esc(m)+'\',\'session\')">'
      + '<span class="session-muscle-check">'+(d.completado?'<svg class="icon"><use href="#i-check"></use></svg>':'')+'</span>'
      + '<svg class="icon" style="width:16px;text-align:center;color:var(--text4)"><use href="#i-'+icon.replace('fa-','')+'"></use></svg>'
      + '<span style="flex:1;text-align:left">'+esc(m)+'</span>'
      + '<span class="session-muscle-meta">'+d.exercises.length+' ejerc.</span>'
      + '</button>';
  }).join('');
}

var _bmSessionInitAttempts = 0;
function initSessionBodyMuscles(){
  var container=document.getElementById('bmSessionContainer');
  if(!container) return;
  if(!window.RMH){
    _bmSessionInitAttempts++;
    if(_bmSessionInitAttempts > 30){
      container.innerHTML = '<div class="bm-load-error">'
        + '<svg class="icon"><use href="#i-triangle-exclamation"></use></svg>'
        + '<p>No se pudo cargar el modelo muscular.</p>'
        + '<p class="bm-load-error-sub">Si estás dentro de Instagram, TikTok u otra app, abrí este link directo en Safari o Chrome.</p>'
        + '<button class="btn btn-outline btn-sm" onclick="_bmSessionInitAttempts=0;initSessionBodyMuscles()"><svg class="icon"><use href="#i-rotate-right"></use></svg> Reintentar</button>'
        + '</div>';
      return;
    }
    container.innerHTML='<p class="bm-loading">Cargando mapa muscular…</p>';
    setTimeout(initSessionBodyMuscles,200);
    return;
  }
  _bmSessionInitAttempts = 0;
  container.innerHTML='';
  bmSessionRoot = window.RMH.createRoot(container);
  _bindBmTactileFeedback(container);
  bmRender(bmSessionRoot, bmSessionView, 'session');
}

function bmSessionSwitchView(view){
  bmSessionView=view;
  var f=document.getElementById('sbtnFront'), b=document.getElementById('sbtnBack');
  if(f) f.className='bm-vtbtn'+(view==='FRONT'?' bm-vtbtn-active':'');
  if(b) b.className='bm-vtbtn'+(view==='BACK'?' bm-vtbtn-active':'');
  bmRender(bmSessionRoot, bmSessionView, 'session');
}

function updateSessionBodyMap(){
  bmRender(bmSessionRoot, bmSessionView, 'session');
}

function sessionBmOnClick(muscleName){
  if(!liveSession) return;
  if(liveSession.muscles[muscleName]){
    openMuscleCard(muscleName,'session');
  } else {
    toast('Ese músculo no forma parte de la rutina de hoy','warn');
  }
}

/* ── Card en modo sesión: registro en vivo ── */
function buildSessionMuscleCardHtml(muscle){
  var d = liveSession && liveSession.muscles[muscle];
  if(!d) return '<div class="modal"></div>';
  var icon = MUSCLE_ICONS[muscle] || 'fa-circle';
  var sid = safeId(muscle);

  var exHtml = d.exercises.map(function(ex, exi){
    var logHtml = ex.log.map(function(l, li){
      return '<div class="mc-ex" style="margin-bottom:5px">'
        + '<div class="mc-ex-num">'+l.serie+'</div>'
        + '<span class="mc-ex-name">'+esc(l.reps)+' reps'+(l.peso?' · '+esc(l.peso):'')+'</span>'
        + '<span class="mc-ex-meta">'+esc(l.hora)+'</span>'
        + '<button class="mc-ex-del" onclick="sessionRemoveSet(\''+esc(muscle)+'\','+exi+','+li+')" aria-label="Eliminar ejercicio"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
        + '</div>';
    }).join('');
    return '<div class="session-ex-block">'
      + '<div class="session-ex-head">'
      +   '<span class="mc-ex-name" style="font-weight:600;flex:none">'+esc(ex.nombre)+'</span>'
      +   '<span class="mc-ex-meta">Objetivo: '+esc(String(ex.series))+'×'+esc(ex.reps)+(ex.peso?' · '+esc(ex.peso):'')+(ex.rpe?' · RPE '+esc(ex.rpe):'')+(ex.rir?' · RIR '+esc(ex.rir):'')+'</span>'
      + '</div>'
      + (logHtml || '<p style="font-size:0.7rem;color:var(--text4);padding:2px 0 6px">Sin series registradas aún</p>')
      + '<div class="session-set-form">'
      +   '<input id="sslog-reps-'+sid+'-'+exi+'" class="form-control" placeholder="Reps" value="'+esc(ex.reps)+'">'
      +   '<input id="sslog-peso-'+sid+'-'+exi+'" class="form-control" placeholder="Peso" value="'+esc(ex.peso)+'">'
      +   '<button class="btn btn-sm btn-primary" onclick="sessionAddSet(\''+esc(muscle)+'\','+exi+')"><svg class="icon"><use href="#i-plus"></use></svg> Serie</button>'
      + '</div>'
      + '</div>';
  }).join('');

  return '<div class="modal modal-muscle">'
    + '<div class="mc-head">'
    +   '<div class="mc-icon" style="background:'+(d.completado?'rgba(48,209,88,0.15)':'rgba(255,106,61,0.15)')+';border:1px solid '+(d.completado?'rgba(48,209,88,0.3)':'rgba(255,106,61,0.3)')+'">'
    +     '<svg class="icon" style="font-size:0.72rem;color:'+(d.completado?'var(--green)':'var(--coral2)')+'"><use href="#i-'+icon.replace('fa-','')+'"></use></svg>'
    +   '</div>'
    +   '<span class="mc-name">'+esc(muscle)+'</span>'
    +   '<span class="mc-badge '+(d.completado?'mc-badge-done':'mc-badge-edit')+'">'+(d.completado?'✓ COMPLETADO':'EN PROGRESO')+'</span>'
    +   '<button class="modal-close" onclick="closeMuscleCard()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
    + '</div>'
    + '<div class="mc-body">'
    +   (exHtml || '<p style="font-size:0.76rem;color:var(--text4);text-align:center;padding:10px 0">Sin ejercicios</p>')
    + '</div>'
    + '<div class="modal-footer">'
    +   '<button class="btn btn-outline btn-md" onclick="closeMuscleCard()">Cerrar</button>'
    +   '<button class="btn '+(d.completado?'btn-outline':'btn-primary')+' btn-md" onclick="sessionMarkMuscleDone(\''+esc(muscle)+'\')"><svg class="icon"><use href="#i-check"></use></svg> '+(d.completado?'Marcar pendiente':'Marcar completado')+'</button>'
    + '</div></div>';
}

function sessionAddSet(muscle, exIdx){
  if(!liveSession) return;
  var d=liveSession.muscles[muscle]; if(!d) return;
  var ex=d.exercises[exIdx]; if(!ex) return;
  var sid=safeId(muscle);
  var repsEl=document.getElementById('sslog-reps-'+sid+'-'+exIdx);
  var pesoEl=document.getElementById('sslog-peso-'+sid+'-'+exIdx);
  var reps=(repsEl&&repsEl.value.trim())||ex.reps;
  var peso=(pesoEl&&pesoEl.value.trim())||ex.peso;
  ex.log.push({serie:ex.log.length+1, reps:reps, peso:peso, hora:new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',second:'2-digit'})});
  if(!d.startedAt) d.startedAt=Date.now();
  renderMuscleCard();
}

function sessionRemoveSet(muscle, exIdx, setIdx){
  if(!liveSession) return;
  var ex=liveSession.muscles[muscle].exercises[exIdx]; if(!ex) return;
  ex.log.splice(setIdx,1);
  ex.log.forEach(function(l,i){ l.serie=i+1; });
  renderMuscleCard();
}

function sessionMarkMuscleDone(muscle){
  if(!liveSession) return;
  var d=liveSession.muscles[muscle]; if(!d) return;
  d.completado=!d.completado;
  if(d.completado){
    d.finishedAt=Date.now();
    if(!d.startedAt) d.startedAt=d.finishedAt;
    toast(muscle+' completado ✓');
  } else {
    d.finishedAt=null;
  }
  updateSessionBodyMap();
  renderSessionMuscleList();
  renderMuscleCard();
}

function finishLiveSession(){
  if(!liveSession) return;
  var pendientes=Object.keys(liveSession.muscles).filter(function(m){ return !liveSession.muscles[m].completado; });
  if(pendientes.length>0){
    showConfirm({
      title:'Finalizar sesión',
      message:'Quedan '+pendientes.length+' músculo(s) sin marcar como completados ('+pendientes.join(', ')+'). ¿Finalizar la rutina igual?',
      confirmText:'Finalizar', danger:true,
      onConfirm:function(){ _doFinishLiveSession(); }
    });
    return;
  }
  _doFinishLiveSession();
}
function _doFinishLiveSession(){
  liveSession.finishedAt=Date.now();
  var totalSec=Math.max(0,Math.round((liveSession.finishedAt-liveSession.startedAt)/1000));
  var musculos={};
  Object.keys(liveSession.muscles).forEach(function(m){
    var d=liveSession.muscles[m];
    musculos[m]={
      completado: d.completado,
      duracionSeg: (d.startedAt && d.finishedAt) ? Math.max(0,Math.round((d.finishedAt-d.startedAt)/1000)) : null,
      ejercicios: d.exercises
    };
  });
  state.sesiones.push({
    id: uid(),
    atletaId: liveSession.atletaId,
    rutinaId: liveSession.rutinaId,
    dia: liveSession.dia || null,
    fecha: today(),
    horaInicio: new Date(liveSession.startedAt).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'}),
    horaFin: new Date(liveSession.finishedAt).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'}),
    duracionTotalSeg: totalSec,
    musculos: musculos
  });
  saveState();
  if(liveSession.timerId) clearInterval(liveSession.timerId);
  var atletaId=liveSession.atletaId;
  closeMuscleCard();
  liveSession=null;
  toast('¡Sesión guardada! ✓');
  navigate('atletas');
  setTimeout(function(){ showAthleteDetail(atletaId); }, 250);
}

function fmtDuration(sec){
  if(sec==null) return '—';
  var m=Math.floor(sec/60), s=sec%60;
  return m+' min'+(s>0?' '+s+'s':'');
}

/* ── Detalle completo de una sesión guardada (progreso del atleta) ── */
function showSessionDetail(id){
  var s=(state.sesiones||[]).find(function(x){return x.id===id}); if(!s) return;
  var a=state.atletas.find(function(x){return x.id===s.atletaId});
  var r=state.rutinas.find(function(x){return x.id===s.rutinaId});
  var musc=Object.keys(s.musculos||{});
  var completados=musc.filter(function(m){return s.musculos[m].completado}).length;

  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+esc(r?r.nombre:'Sesión')+'</h2>'
    +'<button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<p class="text-sm" style="margin-bottom:12px"><svg class="icon text-muted" style="margin-right:6px"><use href="#i-user"></use></svg><strong>'+esc(a?(a.nombre+' '+a.apellido):'—')+'</strong>'+(s.dia?' <span style="color:var(--coral2)">· '+esc(s.dia)+'</span>':'')+'</p>'
    +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px">'
    +[['Fecha',esc(s.fecha)],['Horario',esc(s.horaInicio)+' – '+esc(s.horaFin)],['Duración',fmtDuration(s.duracionTotalSeg)],['Completados',completados+'/'+musc.length]].map(function(x){
      return '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:10px;text-align:center">'
        +'<p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.1em">'+x[0]+'</p>'
        +'<p style="font-family:var(--font-display);font-size:1.05rem;color:var(--text);margin-top:4px">'+x[1]+'</p></div>';
    }).join('')+'</div>'
    +(musc.length>0 ? musc.map(function(m){
      var d=s.musculos[m]||{};
      var icon=MUSCLE_ICONS[m]||'fa-circle';
      var totalSets=(d.ejercicios||[]).reduce(function(acc,e){return acc+((e.log||[]).length)},0);
      return '<div class="session-ex-block">'
        +'<div class="session-ex-head">'
        +  '<span class="mc-ex-name" style="font-weight:700;flex:none"><svg class="icon" style="margin-right:6px;color:'+(d.completado?'var(--green)':'var(--coral2)')+'"><use href="#i-'+icon.replace('fa-','')+'"></use></svg>'+esc(m)+'</span>'
        +  '<span class="badge '+(d.completado?'badge-green':'badge-gray')+'">'+(d.completado?'Completado':'Pendiente')+'</span>'
        +  '<span class="mc-ex-meta">'+fmtDuration(d.duracionSeg)+' · '+totalSets+' serie'+(totalSets!==1?'s':'')+' registrada'+(totalSets!==1?'s':'')+'</span>'
        +'</div>'
        + (d.ejercicios||[]).map(function(ex){
            var logHtml=(ex.log||[]).map(function(l){
              return '<div class="mc-ex" style="margin-bottom:5px">'
                +'<div class="mc-ex-num">'+l.serie+'</div>'
                +'<span class="mc-ex-name">'+esc(l.reps)+' reps'+(l.peso?' · '+esc(l.peso):'')+'</span>'
                +'<span class="mc-ex-meta">'+esc(l.hora)+'</span>'
                +'</div>';
            }).join('');
            return '<div style="margin-top:8px">'
              +'<p class="mc-ex-name" style="font-weight:600;margin-bottom:4px">'+esc(ex.nombre)+' <span class="mc-ex-meta">Objetivo: '+esc(String(ex.series))+'×'+esc(ex.reps)+(ex.peso?' · '+esc(ex.peso):'')+(ex.rpe?' · RPE '+esc(ex.rpe):'')+(ex.rir?' · RIR '+esc(ex.rir):'')+'</span></p>'
              +(logHtml || '<p style="font-size:0.7rem;color:var(--text4);padding:2px 0 6px">Sin series registradas</p>')
              +'</div>';
          }).join('')
        +'</div>';
    }).join('') : '<p class="text-sm text-muted">Sin datos registrados en esta sesión.</p>')
    +'<div class="modal-footer"><button class="btn btn-outline btn-md" onclick="closeModal()">Cerrar</button></div></div>');
}

/* ── Finalize and save routine ── */
function finalizarRutina(){
  // Guardar el día activo antes de finalizar
  saveActiveDay();

  var activeDays = PLAN_DIAS.filter(function(d){ return weekPlan[d] !== undefined; });
  if(activeDays.length === 0){ toast('Agrega al menos un día con ejercicios','warn'); return; }

  var allMuscles = [];
  activeDays.forEach(function(dia){
    Object.keys(weekPlan[dia].muscles || {}).forEach(function(m){
      if(allMuscles.indexOf(m) === -1) allMuscles.push(m);
    });
  });
  if(allMuscles.length === 0){ toast('Agrega al menos un músculo en algún día','warn'); return; }

  // Construir lista plana de ejercicios con campo dia y notas=músculo
  var allExercises = [];
  activeDays.forEach(function(dia){
    var dayMuscles = weekPlan[dia].muscles || {};
    Object.keys(dayMuscles).forEach(function(muscle){
      dayMuscles[muscle].exercises.forEach(function(e){
        allExercises.push({id:uid(), nombre:e.nombre, series:e.series, reps:e.reps,
          peso:e.peso, descanso:e.descanso, dia:dia, notas:muscle, rpe:e.rpe||'', rir:e.rir||''});
      });
    });
  });

  _exercises = allExercises;

  // Nombre y enfoque desde config inicial
  var nombreConfig = builderMeta.nombre.trim();
  var enfoqueConfig = builderMeta.enfoque;
  if(!nombreConfig){
    var muscleName = allMuscles.slice(0,2).join(' + ') + (allMuscles.length>2?' +'+(allMuscles.length-2)+' más':'');
    nombreConfig = 'Rutina ' + muscleName;
  }

  editId.routine = null;

  // Resumen de días con enfoque
  var diasResumenHtml = activeDays.map(function(d){
    var ef = (weekPlan[d] && weekPlan[d].enfoque) ? ' · ' + weekPlan[d].enfoque : '';
    var cnt = Object.keys(weekPlan[d].muscles || {}).length;
    return '<span class="badge badge-gray"><svg class="icon" style="margin-right:4px;font-size:0.55rem"><use href="#i-calendar-day"></use></svg>'
      + d.slice(0,3) + ef + (cnt ? ' · ' + cnt + 'M' : '') + '</span>';
  }).join('');

  showModal('<div class="modal modal-wide">'
    + '<div class="modal-header"><h2 class="modal-title">Guardar Plantilla</h2>'
    + '<button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:16px">' + diasResumenHtml + '</div>'
    + '<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;margin-bottom:12px">'
    + '<div class="form-group"><label class="form-label">Nombre *</label><input class="form-control" id="rf-nombre" value="' + esc(nombreConfig) + '"></div>'
    + '<div class="form-group"><label class="form-label">Tipo</label><select class="form-control" id="rf-tipo">'
    + TIPOS_RUTINA.map(function(t){ return '<option' + ((enfoqueConfig && t.toLowerCase().indexOf(enfoqueConfig.toLowerCase().slice(0,4)) !== -1) ? ' selected' : '') + '>' + t + '</option>'; }).join('')
    + '</select></div>'
    + '<div class="form-group"><label class="form-label">Dificultad</label><select class="form-control" id="rf-dificultad">' + DIFICULTADES.map(function(d){return '<option'+(d==='Media'?' selected':'')+'>'+d+'</option>'}).join('') + '</select></div>'
    + '</div>'
    + '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:10px 14px;margin-bottom:12px">'
    + '<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px"><svg class="icon" style="margin-right:6px;color:var(--coral2)"><use href="#i-calendar-week"></use></svg>Plan semanal (' + activeDays.length + ' días)</p>'
    + activeDays.map(function(d){
        var ef = (weekPlan[d] && weekPlan[d].enfoque) || '—';
        var cnt = Object.keys(weekPlan[d].muscles || {}).length;
        var exCnt = 0;
        Object.keys(weekPlan[d].muscles || {}).forEach(function(m){ exCnt += weekPlan[d].muscles[m].exercises.length; });
        return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--line2)">'
          + '<span class="text-sm" style="color:var(--text2);font-weight:600">' + d + '</span>'
          + '<span class="text-xs text-muted">' + ef + '</span>'
          + '<span class="text-xs" style="color:var(--coral2)">' + cnt + ' músc · ' + exCnt + ' ejerc.</span>'
          + '</div>';
      }).join('')
    + '</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">'
    + '<div class="form-group"><label class="form-label">Deporte</label><select class="form-control" id="rf-deporte"><option value="">General</option>'+DEPORTES.map(function(d){return '<option>'+esc(d)+'</option>'}).join('')+'</select></div>'
    + '<div class="form-group"><label class="form-label">Duración (min)</label><input class="form-control" type="number" id="rf-duracion" value="' + (allExercises.length*8||45) + '"></div>'
    + '<div class="form-group"><label class="form-label">Fecha de inicio</label><input class="form-control" type="date" id="rf-fecha" value="' + today() + '"></div>'
    + '</div>'
    + '<div class="form-group" style="margin-bottom:12px"><label class="form-label">Semanas que dura este plan</label>'
    + '<input class="form-control" type="number" id="rf-semanas" min="1" max="12" value="1" style="max-width:120px">'
    + '<p style="font-size:0.68rem;color:var(--text4);margin-top:4px">Referencia para saber hasta cuándo aplica antes de renovarla</p></div>'
    + '<div class="form-group" style="margin-bottom:12px"><label class="form-label">Descripción</label>'
    + '<textarea class="form-control" id="rf-descripcion" rows="2">Plantilla ' + activeDays.length + ' días. Enfoque: ' + (enfoqueConfig || 'General') + '. Músculos: ' + esc(allMuscles.join(', ')) + '</textarea></div>'
    + '<div class="form-group" style="margin-bottom:12px"><label class="form-label">Etiquetas (separadas por coma)</label><input class="form-control" id="rf-etiquetas" placeholder="fuerza, torso, avanzado…"></div>'
    + '<div id="rf-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    + '<div class="modal-footer">'
    + '<button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button>'
    + '<button class="btn btn-primary btn-md" onclick="saveRoutineFromBuilder()"><svg class="icon"><use href="#i-floppy-disk"></use></svg> Guardar Plantilla</button>'
    + '</div></div>');
}

function saveRoutineFromBuilder(){
  if(!gv('rf-nombre')){ document.getElementById('rf-err').textContent='Nombre requerido'; return; }
  // Construir metadata del weekPlan para guardarlo en la rutina
  var activeDays = PLAN_DIAS.filter(function(d){ return weekPlan[d] !== undefined; });
  var planSemanal = {};
  activeDays.forEach(function(d){
    planSemanal[d] = { enfoque: (weekPlan[d] && weekPlan[d].enfoque) || '' };
  });
  var etiquetas = gv('rf-etiquetas').split(',').map(function(t){return t.trim()}).filter(Boolean);
  var data = {
    nombre:gv('rf-nombre'), tipo:gv('rf-tipo'), dificultad:gv('rf-dificultad'),
    deporte:gv('rf-deporte'), duracion:+(document.getElementById('rf-duracion').value)||60,
    fecha:gv('rf-fecha'), fechaInicio:gv('rf-fecha'),
    semanas:+(document.getElementById('rf-semanas')||{value:1}).value||1,
    descripcion:gv('rf-descripcion'), etiquetas:etiquetas,
    atletaId: null, asignaciones: [],
    ejercicios:JSON.parse(JSON.stringify(_exercises)),
    planSemanal: planSemanal,
    activa:true
  };
  state.rutinas.push(Object.assign({}, data, {id:uid()}));
  saveState();
  toast('¡Plantilla guardada! ✓', 'success');
  closeModal();
  clearBuilderAll();
}

