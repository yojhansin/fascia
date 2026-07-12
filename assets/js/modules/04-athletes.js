/* ============================================================
   04-athletes.js
   Vista Atletas (plantel): listar, crear, editar, detalle
   (líneas originales 452-732 de script.js)
   ============================================================ */

/* ════════════════════════════
   ATLETAS
════════════════════════════ */
function buildStatusFilters(){
  var el=document.getElementById('statusFilters');
  if(!el||el.dataset.built) return;
  el.dataset.built='1';
  ['Todos','Activo','Inactivo','Lesionado'].forEach(function(s){
    var b=document.createElement('button');
    b.textContent=s; b.dataset.status=s;
    b.className='btn btn-sm btn-outline';
    b.style.cssText=s==='Todos'?'border-color:var(--coral);color:var(--coral2)':'';
    b.onclick=function(){
      _statusFilter=s;
      el.querySelectorAll('button').forEach(function(x){x.style.cssText=''});
      b.style.cssText='border-color:var(--coral);color:var(--coral2)';
      renderAthletes();
    };
    el.appendChild(b);
  });
}

function renderAthletes(){
  buildStatusFilters();
  var q=(document.getElementById('athleteSearch')||{value:''}).value.toLowerCase();
  var sf=(document.getElementById('athleteSportFilter')||{value:''}).value;
  var sportSel=document.getElementById('athleteSportFilter');
  if(sportSel){
    var sports=[...new Set(state.atletas.map(function(a){return a.deporte}))].filter(Boolean);
    var cur=sportSel.value;
    sportSel.innerHTML='<option value="">Todos</option>'+sports.map(function(s){return '<option value="'+esc(s)+'"'+(cur===s?' selected':'')+'>'+esc(s)+'</option>'}).join('');
  }
  var sub=document.getElementById('atletasSub');
  if(sub){var act=state.atletas.filter(function(a){return a.estado==='Activo'}).length;var inj=state.atletas.filter(function(a){return a.estado==='Lesionado'}).length;sub.textContent=state.atletas.length+' atletas · '+act+' activos · '+inj+' lesionados'}
  var list=state.atletas;
  if(q) list=list.filter(function(a){return (a.nombre+' '+a.apellido+' '+a.email+' '+a.deporte).toLowerCase().includes(q)});
  if(sf) list=list.filter(function(a){return a.deporte===sf});
  if(_statusFilter!=='Todos') list=list.filter(function(a){return a.estado===_statusFilter});
  var c=document.getElementById('athletesContainer');
  if(!c) return;
  if(list.length===0){c.innerHTML='<div class="empty-state"><div class="empty-icon"><svg class="icon"><use href="#i-users"></use></svg></div><p class="empty-msg">No se encontraron atletas. ¡Agrega el primero!</p></div>';return}
  if(athleteViewMode==='grid'){
    c.innerHTML='<div class="athlete-grid stagger">'+list.map(function(a){return athleteCardHtml(a)}).join('')+'</div>';
  } else {
    c.innerHTML='<div style="background:var(--surf);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden">'
      +'<table class="table"><thead><tr>'+['Atleta','Deporte','Edad','Peso','IMC','Estado','','Acciones'].map(function(h){return '<th>'+h+'</th>'}).join('')+'</tr></thead>'
      +'<tbody>'+list.map(function(a){
        return '<tr onclick="showAthleteDetail('+a.id+')">'
          +'<td><div style="display:flex;align-items:center;gap:10px">'+avatarHtml(a.nombre+' '+a.apellido,32)+'<div><p style="font-weight:600;color:var(--text)">'+esc(a.nombre)+' '+esc(a.apellido)+'</p><p class="text-xs text-muted">'+esc(a.email)+'</p></div></div></td>'
          +'<td>'+esc(a.deporte)+'</td><td>'+(a.edad||'—')+'</td><td>'+(a.peso?a.peso+'kg':'—')+'</td>'
          +'<td>'+imc(a.peso,a.altura)+'</td>'
          +'<td><span class="badge badge-'+statusColor(a.estado)+'">'+a.estado+'</span></td>'
          +'<td class="text-xs text-muted"><svg class="icon"><use href="#i-clipboard-list"></use></svg> '+routinesForAthlete(a.id).length+' &nbsp;<svg class="icon"><use href="#i-chart-line"></use></svg> '+state.logsRendimiento.filter(function(m){return m.atletaId===a.id}).length+'</td>'
          +'<td onclick="event.stopPropagation()"><div style="display:flex;gap:6px">'
          +'<button class="btn btn-sm btn-outline" onclick="openAthleteModal('+a.id+')" aria-label="Editar"><svg class="icon"><use href="#i-pen"></use></svg></button>'
          +'<button class="btn btn-sm btn-danger" onclick="deleteAthlete('+a.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
          +'</div></td></tr>';
      }).join('')+'</tbody></table></div>';
  }
}

/* ════════════════════════════
   INDICADOR DE ZONA — cards de atleta
   Antes había un SVG casero simulando un cuerpo (círculo + rectángulos
   redondeados) que se veía muy tosco en un espacio tan chico. Se
   reemplaza por 3 barritas — una por zona (superior/core/inferior) —
   coloreadas con el mismo dato de volumen semanal que ya usábamos.
   Más liviano, más legible a ese tamaño, y no pretende ser una
   ilustración anatómica que a 26px no se puede lucir bien.
════════════════════════════ */
var MUSCLE_ZONE = {
  'Pectorales':'upper','Dorsales':'upper','Deltoides':'upper','Deltoides Posterior':'upper',
  'Bíceps':'upper','Tríceps':'upper','Antebrazos':'upper','Trapecios':'upper','Cuello':'upper',
  'Abdominales':'core','Oblicuos':'core','Lumbar':'core',
  'Cuádriceps':'lower','Isquiotibiales':'lower','Glúteos':'lower','Gemelos':'lower',
  'Aductores':'lower','Tibial Anterior':'lower'
};
function _zoneColor(sets){
  if(sets>=6) return '#FF6A3D'; // óptimo o más
  if(sets>=1) return '#8E3BFF'; // algo, bajo lo óptimo
  return '#3A3742'; // sin actividad — tono neutro apagado
}
function miniBodySvg(atletaId){
  var vol=computeAthleteVolume(atletaId,'semana');
  var zoneSets={upper:0,core:0,lower:0};
  Object.keys(vol).forEach(function(m){
    var z=MUSCLE_ZONE[m]; if(z) zoneSets[z]+=vol[m];
  });
  return '<div style="display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center" aria-hidden="true">'
    +['upper','core','lower'].map(function(z){
      return '<span style="display:block;width:20px;height:6px;border-radius:3px;background:'+_zoneColor(zoneSets[z])+'"></span>';
    }).join('')
    +'</div>';
}

function athleteCardHtml(a){
  var rc=routinesForAthlete(a.id).length;
  var mc=state.logsRendimiento.filter(function(m){return m.atletaId===a.id}).length;
  return '<div class="athlete-card" onclick="showAthleteDetail('+a.id+')">'
    +'<div class="athlete-card-top"></div>'
    +'<div class="athlete-card-body">'
    +'<div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:13px">'
    +avatarHtml(a.nombre+' '+a.apellido,46)
    +'<div style="flex:1;overflow:hidden">'
    +'<p style="font-weight:700;font-size:0.95rem;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(a.nombre)+' '+esc(a.apellido)+'</p>'
    +'<p class="text-xs text-muted mt-4">'+esc(a.deporte)+(a.posicion?' · '+esc(a.posicion):'')+'</p>'
    +'<div class="mt-8"><span class="badge badge-'+statusColor(a.estado)+'">'+a.estado+'</span></div>'
    +'</div>'
    +'<div style="flex-shrink:0;width:38px;height:38px;display:flex;align-items:center;justify-content:center;background:var(--bg3);border-radius:10px" title="Volumen semanal por zona">'+miniBodySvg(a.id)+'</div>'
    +'</div>'
    +'<div class="athlete-mini-stats">'
    +[['Edad',a.edad||'—',''],['Peso',a.peso||'—',a.peso?'kg':''],['Talla',a.altura||'—',a.altura?'cm':''],['IMC',imc(a.peso,a.altura),'']].map(function(x){
      return '<div class="mini-stat"><div class="mini-stat-label">'+x[0]+'</div><div class="mini-stat-val">'+x[1]+'<span style="font-size:0.58rem;color:var(--text4)">'+x[2]+'</span></div></div>';
    }).join('')
    +'</div>'
    +(a.objetivo?'<div style="background:var(--coral-pale);border:1px solid var(--danger-border);border-radius:8px;padding:8px 10px;margin-bottom:10px"><p class="text-xs" style="color:var(--text2);line-height:1.5"><svg class="icon" style="color:var(--coral2);margin-right:5px"><use href="#i-bullseye"></use></svg>'+esc(a.objetivo)+'</p></div>':'')
    +'<div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--line)">'
    +'<div style="display:flex;gap:12px">'
    +'<span class="text-xs text-muted"><svg class="icon" style="margin-right:4px"><use href="#i-clipboard-list"></use></svg>'+rc+'</span>'
    +'<span class="text-xs text-muted"><svg class="icon" style="margin-right:4px"><use href="#i-chart-line"></use></svg>'+mc+'</span>'
    +'</div>'
    +'<div style="display:flex;gap:6px" onclick="event.stopPropagation()">'
    +'<button class="btn btn-sm btn-outline" onclick="openAthleteModal('+a.id+')" aria-label="Editar"><svg class="icon"><use href="#i-pen"></use></svg></button>'
    +'<button class="btn btn-sm btn-danger" onclick="deleteAthlete('+a.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
    +'</div></div></div></div>';
}

function setAthleteView(m){
  athleteViewMode=m;
  document.getElementById('tabGrid').className='tab'+(m==='grid'?' active':'');
  document.getElementById('tabList').className='tab'+(m==='lista'?' active':'');
  renderAthletes();
}

function deleteAthlete(id){
  var a=state.atletas.find(function(x){return x.id===id});
  var nombre=a?(a.nombre+' '+a.apellido):'este atleta';
  showConfirm({
    title:'Eliminar atleta',
    message:'¿Seguro que quieres eliminar a '+nombre+'? Se perderán también sus rutinas, métricas, pagos y sesiones asociadas. Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.atletas=state.atletas.filter(function(x){return x.id!==id});
      saveState();
      toast('Atleta eliminado','warn');renderAthletes();buildSidebar();
    }
  });
}

function showAthleteDetail(id){
  _athVolFrontRoot=null; _athVolBackRoot=null;
  var a=state.atletas.find(function(x){return x.id===id});if(!a) return;
  var rt=routinesForAthlete(id);
  var mt=state.logsRendimiento.filter(function(m){return m.atletaId===id});
  var py=state.pagos.filter(function(p){return p.atletaId===id});
  var pp=py.filter(function(p){return p.estado==='Pendiente'||p.estado==='Vencido'}).length;
  var sesiones=(state.sesiones||[]).filter(function(s){return s.atletaId===id}).slice().reverse();
  var sesionDias=PLAN_DIAS.filter(function(d){ return sesiones.some(function(s){return s.dia===d}); });
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+esc(a.nombre)+' '+esc(a.apellido)+'</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div style="display:flex;gap:18px;align-items:flex-start;margin-bottom:20px;padding:16px 18px;background:var(--bg3);border-radius:var(--radius);border:1px solid var(--line)">'
    +avatarHtml(a.nombre+' '+a.apellido,60)
    +'<div style="flex:1"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">'
    +'<span class="badge badge-'+statusColor(a.estado)+'">'+a.estado+'</span>'
    +(a.deporte?'<span class="badge badge-white">'+esc(a.deporte)+'</span>':'')
    +(a.posicion?'<span class="badge badge-gray">'+esc(a.posicion)+'</span>':'')
    +'</div><p class="text-sm text-muted">'+esc(a.email)+'</p>'
    +(a.telefono?'<p class="text-sm text-muted">'+esc(a.telefono)+'</p>':'')
    +'<p class="text-xs text-muted mt-4">Ingreso: '+esc(a.fechaIngreso||'—')+'</p></div></div>'
    +'<div class="grid-4" style="margin-bottom:16px">'
    +[['Edad',a.edad||'—','años'],['Peso',a.peso||'—','kg'],['Talla',a.altura||'—','cm'],['IMC',imc(a.peso,a.altura),'']].map(function(x){
      return '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:12px;text-align:center">'
        +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.1em">'+x[0]+'</p>'
        +'<p style="font-family:var(--font-display);font-size:1.4rem;color:var(--text);margin-top:4px">'+x[1]+'</p>'
        +(x[2]?'<p style="font-size:0.62rem;color:var(--text4)">'+x[2]+'</p>':'')
        +'</div>';
    }).join('')
    +'</div>'

    +'<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius);padding:16px 18px;margin-bottom:16px">'
    +'<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px">'
    +'<p class="section-label" style="margin:0"><svg class="icon" style="margin-right:8px"><use href="#i-layer-group"></use></svg>Volumen por Músculo</p>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
    +'<div class="rutinas-tab-switcher"><button class="rtab rtab-active" id="athVolBtnSemana" onclick="switchAthVolPeriod('+a.id+',\'semana\')">Semana</button><button class="rtab" id="athVolBtnMes" onclick="switchAthVolPeriod('+a.id+',\'mes\')">Mes</button><button class="rtab" id="athVolBtnAno" onclick="switchAthVolPeriod('+a.id+',\'año\')">Año</button><button class="rtab" id="athVolBtnTodo" onclick="switchAthVolPeriod('+a.id+',\'todo\')">Todo</button></div>'
    +'<div class="rutinas-tab-switcher"><button class="rtab rtab-active" id="athVolBtnCuerpo" onclick="switchAthVolView('+a.id+',\'cuerpo\')">Cuerpo</button><button class="rtab" id="athVolBtnTarjetas" onclick="switchAthVolView('+a.id+',\'tarjetas\')">Tarjetas</button></div>'
    +'</div>'
    +'</div>'
    +'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px">'
    +'<div style="background:var(--surf2);border-radius:var(--radius-sm);padding:10px 12px;text-align:center">'
    +'<p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.06em">Entrenamientos</p>'
    +'<p id="athVolWorkouts" style="font-family:var(--font-display);font-size:1.4rem;color:var(--text)">0</p></div>'
    +'<div style="background:var(--surf2);border-radius:var(--radius-sm);padding:10px 12px;text-align:center">'
    +'<p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.06em">Tiempo</p>'
    +'<p id="athVolTime" style="font-family:var(--font-display);font-size:1.4rem;color:var(--text)">0 min</p></div>'
    +'<div style="background:var(--surf2);border-radius:var(--radius-sm);padding:10px 12px;text-align:center">'
    +'<p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.06em">Peso Total<span style="opacity:0.6">*</span></p>'
    +'<p id="athVolWeight" style="font-family:var(--font-display);font-size:1.4rem;color:var(--text)">0 kg</p></div>'
    +'</div>'
    +'<div style="display:flex;gap:10px;margin-bottom:14px">'
    +'<div style="flex:1;background:var(--surf2);border-radius:var(--radius-sm);padding:10px 14px;text-align:center">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em">Series totales</p>'
    +'<p id="athVolTotal" style="font-family:var(--font-display);font-size:1.6rem;color:var(--text)">0</p></div>'
    +'<div style="flex:1;background:var(--surf2);border-radius:var(--radius-sm);padding:10px 14px;text-align:center">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em">Músculos trabajados</p>'
    +'<p id="athVolMuscCount" style="font-family:var(--font-display);font-size:1.6rem;color:var(--text)">0</p></div>'
    +'</div>'
    +'<div style="display:flex;justify-content:center;gap:24px;flex-wrap:wrap" id="athVolBodyRow">'
    +'<div style="width:170px;height:260px" id="athVolFront"></div>'
    +'<div style="width:170px;height:260px" id="athVolBack"></div>'
    +'</div>'
    +'<div style="display:none;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px" id="athVolCardsGrid"></div>'
    +'<div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-top:12px">'
    +'<span class="text-xs text-muted"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+BM_COLOR_VOL_HIGH+';margin-right:5px"></span>Alto (13+)</span>'
    +'<span class="text-xs text-muted"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+BM_COLOR_VOL_MED+';margin-right:5px"></span>Óptimo (6-12)</span>'
    +'<span class="text-xs text-muted"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+BM_COLOR_VOL_LOW+';margin-right:5px"></span>Bajo (1-5)</span>'
    +'</div>'
    +'<p class="text-xs text-muted" style="text-align:center;margin-top:6px">*Peso Total es una estimación: solo suma series donde reps y peso son valores numéricos.</p>'
    +'</div>'

    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:12px 14px">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px">Actividad</p>'
    +'<p class="text-sm"><svg class="icon text-muted" style="margin-right:6px"><use href="#i-clipboard-list"></use></svg>'+rt.length+' rutinas asignadas</p>'
    +'<p class="text-sm mt-4"><svg class="icon text-muted" style="margin-right:6px"><use href="#i-chart-line"></use></svg>'+mt.length+' métricas registradas</p></div>'
    +'<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:12px 14px">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px">Pagos</p>'
    +'<p class="text-sm"><svg class="icon text-muted" style="margin-right:6px"><use href="#i-credit-card"></use></svg>'+py.length+' registros</p>'
    +(pp>0?'<p class="text-sm mt-4" style="color:var(--coral)"><svg class="icon" style="margin-right:6px"><use href="#i-triangle-exclamation"></use></svg>'+pp+' pendiente'+(pp>1?'s':'')+'</p>':'')
    +'</div></div>'
    +(a.objetivo?'<div style="background:var(--coral-pale);border:1px solid var(--danger-border);border-radius:var(--radius-sm);padding:10px 14px;margin-bottom:12px">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--coral2);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px"><svg class="icon" style="margin-right:5px"><use href="#i-bullseye"></use></svg>Objetivo</p>'
    +'<p class="text-sm" style="color:var(--text2)">'+esc(a.objetivo)+'</p></div>':'')
    +(a.notas?'<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:10px 14px;margin-bottom:16px">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px">Notas</p>'
    +'<p class="text-sm" style="color:var(--text2);line-height:1.6">'+esc(a.notas)+'</p></div>':'')

    +'<div style="background:var(--coral-pale);border:1px solid var(--danger-border);border-radius:var(--radius-sm);padding:12px 14px;margin-bottom:16px">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--coral2);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px"><svg class="icon" style="margin-right:5px"><use href="#i-bolt"></use></svg>Rutinas asignadas ('+rt.length+')</p>'
    +(rt.length>0
      ?'<div style="display:flex;flex-direction:column;gap:6px;max-height:200px;overflow-y:auto">'
      +rt.slice().reverse().map(function(r){
        return '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">'
          +'<div><p class="text-sm" style="color:var(--text2)">'+esc(r.nombre)+' '+(r.activa?'<span class="badge badge-green" style="margin-left:4px">Activa</span>':'<span class="badge badge-gray" style="margin-left:4px">Inactiva</span>')+'</p>'
          +'<p class="text-xs text-muted">'+(r.ejercicios||[]).length+' ejercicios · '+esc(r.tipo||'')+(r.fecha?' · '+esc(r.fecha):'')+'</p></div>'
          +'<div class="routine-row-actions" style="display:flex;gap:6px;flex-wrap:wrap">'
          +'<button class="btn btn-sm btn-outline" onclick="closeModalThen(function(){showRoutineDetail('+r.id+')})" aria-label="Ver detalle"><svg class="icon"><use href="#i-eye"></use></svg></button>'
          +'<button class="btn btn-sm btn-outline" onclick="sendRoutineWhatsApp('+r.id+')" title="Enviar por WhatsApp"><svg class="icon"><use href="#i-message"></use></svg></button>'
          +'<button class="btn btn-sm btn-outline" onclick="sendRoutineEmail('+r.id+')" title="Enviar por correo"><svg class="icon"><use href="#i-envelope"></use></svg></button>'
          +'<button class="btn btn-sm btn-primary" onclick="startLiveSession('+a.id+','+r.id+')"><svg class="icon"><use href="#i-play"></use></svg> Iniciar Sesión</button>'
          +'</div></div>';
      }).join('')
      +'</div>'
      :'<p class="text-sm text-muted">No hay rutinas asignadas. Crea una rutina y asígnasela desde el constructor.</p>')
    +'</div>'

    +(sesiones.length>0?'<div style="margin-bottom:16px">'
    +'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap">'
    +'<p class="section-label" style="margin:0"><span><svg class="icon" style="margin-right:7px"><use href="#i-clock-rotate-left"></use></svg>Historial de sesiones ('+sesiones.length+')</span></p>'
    +(sesionDias.length>1?'<select class="form-control" id="athleteSessionDayFilter" style="width:auto;font-size:0.75rem;padding:5px 8px" onchange="renderAthleteSessions('+a.id+')"><option value="">Todos los días</option>'+sesionDias.map(function(d){return '<option>'+d+'</option>'}).join('')+'</select>':'')
    +'</div>'
    +'<div id="athleteSessionsList" style="display:flex;flex-direction:column;gap:6px;max-height:180px;overflow-y:auto"></div>'
    +'</div>':'')

    +'<div class="modal-footer">'
    +'<button class="btn btn-danger btn-md" onclick="deleteAthlete('+a.id+')"><svg class="icon"><use href="#i-trash"></use></svg> Eliminar</button>'
    +'<button class="btn btn-outline btn-md" onclick="closeModalThen(function(){openAthleteModal('+a.id+')})"><svg class="icon"><use href="#i-pen"></use></svg> Editar</button>'
    +'</div></div>');
  renderAthleteSessions(id);
  setTimeout(function(){ renderAthleteVolumeCard(id,'semana'); }, 60);
}

/* Lista de sesiones del alumno, filtrable por día (selector "Todos los días" / día específico).
   Se usa tanto para la carga inicial como para refrescar cuando cambia el filtro. */
function renderAthleteSessions(athleteId){
  var box=document.getElementById('athleteSessionsList');
  if(!box) return;
  var filterDia=(document.getElementById('athleteSessionDayFilter')||{value:''}).value;
  var sesiones=(state.sesiones||[]).filter(function(s){return s.atletaId===athleteId && (!filterDia || s.dia===filterDia)}).slice().reverse();
  box.innerHTML = sesiones.length ? sesiones.map(function(s){
    var r=state.rutinas.find(function(x){return x.id===s.rutinaId});
    var musc=Object.keys(s.musculos||{});
    var completados=musc.filter(function(m){return s.musculos[m].completado}).length;
    return '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;cursor:pointer" onclick="showSessionDetail('+s.id+')">'
      +'<div><p class="text-sm" style="color:var(--text2)">'+esc(s.fecha)+' · '+esc(r?r.nombre:'Rutina')+(s.dia?' · <span style="color:var(--coral2)">'+esc(s.dia)+'</span>':'')+'</p>'
      +'<p class="text-xs text-muted">'+esc(s.horaInicio)+' – '+esc(s.horaFin)+' · '+fmtDuration(s.duracionTotalSeg)+' · '+completados+'/'+musc.length+' músculos completados</p></div>'
      +'<svg class="icon text-muted" style="font-size:0.7rem"><use href="#i-chevron-right"></use></svg></div>';
  }).join('') : '<p class="text-sm text-muted" style="padding:6px 0">Sin sesiones para este filtro.</p>';
}

/* ════════════════════════════
   VOLUMEN SEMANAL POR MÚSCULO
   Cuenta series realmente completadas (largo de ex.log) por
   grupo muscular, agregando las sesiones ya guardadas en
   state.sesiones — mismo dato que ya registra la Sesión en Vivo,
   solo que sumado a nivel semana/mes.
════════════════════════════ */
function _rangeFor(period){
  var d=new Date(today()+'T00:00:00');
  if(period==='mes'){
    var start=new Date(d.getFullYear(),d.getMonth(),1);
    var end=new Date(d.getFullYear(),d.getMonth()+1,0);
    return {start:start.toISOString().split('T')[0], end:end.toISOString().split('T')[0]};
  }
  if(period==='año'){
    return {start:d.getFullYear()+'-01-01', end:d.getFullYear()+'-12-31'};
  }
  if(period==='todo'){
    return {start:'0000-01-01', end:'9999-12-31'};
  }
  var dow=d.getDay();
  var start2=new Date(d.getTime()-dow*86400000);
  var end2=new Date(start2.getTime()+6*86400000);
  return {start:start2.toISOString().split('T')[0], end:end2.toISOString().split('T')[0]};
}
/* Rango equivalente al anterior (semana pasada / mes pasado), para saber
   si un músculo está subiendo o bajando de volumen respecto al período previo.
   Para 'año'/'todo' no hay una comparación previa que tenga sentido — se usa
   el mismo rango, así ningún músculo se marca falsamente "creciendo/bajando". */
function _prevRangeFor(period){
  var cur=_rangeFor(period);
  if(period==='año' || period==='todo') return cur;
  var start=new Date(cur.start+'T00:00:00');
  if(period==='mes'){
    var pStart=new Date(start.getFullYear(),start.getMonth()-1,1);
    var pEnd=new Date(start.getFullYear(),start.getMonth(),0);
    return {start:pStart.toISOString().split('T')[0], end:pEnd.toISOString().split('T')[0]};
  }
  var pStart2=new Date(start.getTime()-7*86400000);
  var pEnd2=new Date(start.getTime()-1*86400000);
  return {start:pStart2.toISOString().split('T')[0], end:pEnd2.toISOString().split('T')[0]};
}
function computeAthleteVolumeInRange(atletaId, range){
  var vol={};
  (state.sesiones||[]).filter(function(s){
    return s.atletaId===atletaId && s.fecha>=range.start && s.fecha<=range.end;
  }).forEach(function(s){
    Object.keys(s.musculos||{}).forEach(function(m){
      var sets=(s.musculos[m].ejercicios||[]).reduce(function(sum,ex){return sum+((ex.log||[]).length)},0);
      vol[m]=(vol[m]||0)+sets;
    });
  });
  return vol;
}
function fmtKg(n){return new Intl.NumberFormat('es-CL').format(n||0)+' kg'}
function computeAthleteVolume(atletaId, period){
  return computeAthleteVolumeInRange(atletaId, _rangeFor(period));
}
/* Entrenamientos / Tiempo / Peso total — mismas sesiones ya guardadas.
   Peso total es aproximado: reps y peso se guardan como texto libre
   (el entrenador puede escribir "60kg", "corporal", etc.), así que se
   toma el primer número que aparezca en cada campo; lo que no sea
   interpretable como número simplemente no suma (no se inventa un valor). */
function computeAthleteSessionStats(atletaId, period){
  var range=_rangeFor(period);
  var sesiones=(state.sesiones||[]).filter(function(s){
    return s.atletaId===atletaId && s.fecha>=range.start && s.fecha<=range.end;
  });
  var totalMin=Math.round(sesiones.reduce(function(s,x){return s+(x.duracionTotalSeg||0)},0)/60);
  var totalWeight=0;
  sesiones.forEach(function(s){
    Object.keys(s.musculos||{}).forEach(function(m){
      (s.musculos[m].ejercicios||[]).forEach(function(ex){
        (ex.log||[]).forEach(function(l){
          var reps=parseFloat(l.reps), peso=parseFloat(l.peso);
          if(!isNaN(reps) && !isNaN(peso)) totalWeight += reps*peso;
        });
      });
    });
  });
  return {workouts:sesiones.length, totalMin:totalMin, totalWeight:Math.round(totalWeight)};
}
/* Tarjetas de estado por músculo — mismo dato que el cuerpo, presentado
   uno por uno con un estado accionable, inspirado en la foto de referencia. */
var MUSCLE_OPT_TARGET = 6; // series/semana consideradas "rango óptimo" mínimo (ver volumeTier)
function computeMuscleStatusCards(atletaId, period){
  var cur=computeAthleteVolume(atletaId, period);
  var prev=computeAthleteVolumeInRange(atletaId, _prevRangeFor(period));
  return Object.keys(MUSCLE_ICONS).map(function(m){
    var c=cur[m]||0, p=prev[m]||0;
    var status, note;
    if(c===0){
      status='idle'; note='Sin series esta '+(period==='mes'?'mes':'semana');
    } else if(c>p){
      status='growing'; note = c<MUSCLE_OPT_TARGET ? 'Subiendo · faltan '+(MUSCLE_OPT_TARGET-c)+' para el óptimo' : 'Progresando bien';
    } else {
      status='focus'; note = c<MUSCLE_OPT_TARGET ? 'Faltan '+(MUSCLE_OPT_TARGET-c)+' series para el óptimo' : 'Mantén el ritmo';
    }
    return {muscle:m, icon:MUSCLE_ICONS[m], sets:c, status:status, note:note};
  }).sort(function(a,b){
    var order={idle:0,focus:1,growing:2};
    return order[a.status]-order[b.status] || a.sets-b.sets;
  });
}
var STATUS_META = {
  idle:   {label:'Inactivo',  color:'#0A84FF', icon:'fa-equals'},
  focus:  {label:'En foco',   color:'#FF9F0A', icon:'fa-fire'},
  growing:{label:'Creciendo', color:'#30D158', icon:'fa-arrow-up'}
};
/* Antes acá vivía otro SVG casero de cuerpo (mismo círculo + rectángulos
   que en miniBodySvg), coloreando solo la zona del músculo en cuestión —
   se veía igual de tosco. Se reemplaza por una insignia circular con el
   ícono del músculo (MUSCLE_ICONS, el mismo catálogo que ya usan la
   Biblioteca de Ejercicios y el Constructor de Rutinas), en el color de
   su estado — consistente con el resto del sistema, sin intentar
   ilustrar un cuerpo completo en un espacio de 34px. */
/* Ícono de respaldo — se muestra al instante mientras carga el modelo
   real (react-muscle-highlighter) o si un músculo no tiene mapeo de
   slug en BM_SLUG_MAP (no debería pasar, pero por las dudas). */
function miniStatusBodySvg(muscleName, color){
  var icon = MUSCLE_ICONS[muscleName] || 'fa-circle-dot';
  return '<div style="width:34px;height:34px;border-radius:50%;background:'+color+'1A;border:1px solid '+color+'40;display:flex;align-items:center;justify-content:center" aria-hidden="true">'
    +'<svg class="icon" style="color:'+color+';font-size:0.95rem"><use href="#i-'+icon.replace('fa-','')+'"></use></svg>'
    +'</div>';
}

/* Ubica el slug + vista (frontal/posterior) de un músculo dentro de
   BM_SLUG_MAP (el mismo mapa que usa el Constructor). Si un músculo
   existe en ambas vistas (ej. Trapecios, Tríceps), se prioriza frontal. */
function _muscleSlugAndSide(muscleName){
  var front = BM_SLUG_MAP.front, back = BM_SLUG_MAP.back;
  var slug = Object.keys(front).filter(function(s){ return front[s] === muscleName; })[0];
  if(slug) return { slug: slug, side: 'front' };
  slug = Object.keys(back).filter(function(s){ return back[s] === muscleName; })[0];
  if(slug) return { slug: slug, side: 'back' };
  return null;
}

/* Roots de React de las miniaturas actualmente montadas — se desmontan
   antes de repintar la grilla (ej. al cambiar de período) para no ir
   acumulando instancias de React sueltas en memoria. */
var _athVolCardRoots = [];
function _unmountAthVolCardRoots(){
  _athVolCardRoots.forEach(function(r){ try{ r.unmount(); }catch(err){} });
  _athVolCardRoots = [];
}

/* Reemplaza el ícono de respaldo de cada tarjeta por el modelo de
   cuerpo real en miniatura — el mismo componente que usan el
   Constructor y la Sesión en Vivo — con SOLO ese músculo coloreado
   (el resto queda en el tono neutro por defecto). Si react-muscle-
   highlighter todavía no cargó, reintenta una vez más tras 250ms
   (mismo patrón que initBodyMuscles); si sigue sin estar disponible,
   se deja el ícono de respaldo, que ya es perfectamente usable. */
function _mountAthVolMiniBodies(cards, attempt){
  if(!window.RMH){
    if((attempt||0) < 4) setTimeout(function(){ _mountAthVolMiniBodies(cards, (attempt||0)+1); }, 250);
    return;
  }
  cards.forEach(function(c, i){
    var info = _muscleSlugAndSide(c.muscle);
    var container = document.getElementById('athVolMiniBody' + i);
    if(!info || !container) return;
    var sm = STATUS_META[c.status];
    container.innerHTML = '';
    var root = window.RMH.createRoot(container);
    root.render(window.RMH.h(window.RMH.Body, {
      data: [{ slug: info.slug, color: sm.color }],
      side: info.side,
      gender: 'male',
      defaultFill: BM_COLOR_DEFAULT,
      border: BM_COLOR_BORDER,
      hiddenParts: BM_HIDDEN_PARTS
    }));
    _athVolCardRoots.push(root);
  });
}

function renderAthVolCards(atletaId, period){
  var box=document.getElementById('athVolCardsGrid'); if(!box) return;
  _unmountAthVolCardRoots();
  var cards=computeMuscleStatusCards(atletaId, period);
  box.innerHTML=cards.map(function(c, i){
    var sm=STATUS_META[c.status];
    return '<div style="background:var(--surf2);border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center">'
      +'<div id="athVolMiniBody'+i+'" style="flex-shrink:0;width:44px;height:72px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:var(--bg3);border-radius:8px" title="'+esc(c.muscle)+'">'+miniStatusBodySvg(c.muscle,sm.color)+'</div>'
      +'<div style="min-width:0;flex:1">'
      +'<p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(c.muscle)+'</p>'
      +'<div style="display:flex;align-items:center;gap:7px;margin-bottom:4px">'
      +'<span style="display:flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:'+sm.color+'22;color:'+sm.color+';font-size:0.56rem;flex-shrink:0"><svg class="icon"><use href="#i-'+sm.icon.replace('fa-','')+'"></use></svg></span>'
      +'<span style="font-size:0.78rem;font-weight:600;color:var(--text)">'+sm.label+'</span>'
      +'</div>'
      +'<p style="font-size:0.68rem;color:var(--text3)">'+esc(c.note)+'</p>'
      +'</div></div>';
  }).join('');
  _mountAthVolMiniBodies(cards);
}
function switchAthVolView(atletaId, view){
  var bodyRow=document.getElementById('athVolBodyRow'), cardsGrid=document.getElementById('athVolCardsGrid');
  var btnBody=document.getElementById('athVolBtnCuerpo'), btnCards=document.getElementById('athVolBtnTarjetas');
  if(bodyRow) bodyRow.style.display = view==='cuerpo'?'flex':'none';
  if(cardsGrid) cardsGrid.style.display = view==='tarjetas'?'grid':'none';
  if(btnBody) btnBody.className='rtab'+(view==='cuerpo'?' rtab-active':'');
  if(btnCards) btnCards.className='rtab'+(view==='tarjetas'?' rtab-active':'');
  if(view==='tarjetas') renderAthVolCards(atletaId, _athVolPeriod);
}
function volumeTier(sets){
  if(sets>=13) return {color:BM_COLOR_VOL_HIGH,label:'Alto'};
  if(sets>=6)  return {color:BM_COLOR_VOL_MED, label:'Óptimo'};
  if(sets>=1)  return {color:BM_COLOR_VOL_LOW, label:'Bajo'};
  return null;
}

var _athVolPeriod='semana', _athVolFrontRoot=null, _athVolBackRoot=null;
function renderAthleteVolumeCard(atletaId, period){
  _athVolPeriod = period = period || _athVolPeriod;
  var vol=computeAthleteVolume(atletaId, period);
  var muscles=Object.keys(vol);
  var totalSets=muscles.reduce(function(s,m){return s+vol[m]},0);

  _athleteVolumeColors={};
  muscles.forEach(function(m){
    var t=volumeTier(vol[m]);
    if(t) _athleteVolumeColors[m]=t.color;
  });

  var btnSem=document.getElementById('athVolBtnSemana'), btnMes=document.getElementById('athVolBtnMes');
  var btnAno=document.getElementById('athVolBtnAno'), btnTodo=document.getElementById('athVolBtnTodo');
  if(btnSem) btnSem.className='rtab'+(period==='semana'?' rtab-active':'');
  if(btnMes) btnMes.className='rtab'+(period==='mes'?' rtab-active':'');
  if(btnAno) btnAno.className='rtab'+(period==='año'?' rtab-active':'');
  if(btnTodo) btnTodo.className='rtab'+(period==='todo'?' rtab-active':'');
  var totalEl=document.getElementById('athVolTotal');
  if(totalEl) totalEl.textContent=totalSets;
  var muscEl=document.getElementById('athVolMuscCount');
  if(muscEl) muscEl.textContent=muscles.length;

  var sstats=computeAthleteSessionStats(atletaId, period);
  var wEl=document.getElementById('athVolWorkouts'); if(wEl) wEl.textContent=sstats.workouts;
  var tEl=document.getElementById('athVolTime'); if(tEl) tEl.textContent=sstats.totalMin+' min';
  var kgEl=document.getElementById('athVolWeight'); if(kgEl) kgEl.textContent=fmtKg(sstats.totalWeight);

  var frontC=document.getElementById('athVolFront'), backC=document.getElementById('athVolBack');
  if(!frontC || !backC) return;
  if(!window.RMH){ setTimeout(function(){ renderAthleteVolumeCard(atletaId, period); }, 200); return; }
  if(!_athVolFrontRoot){
    frontC.innerHTML=''; backC.innerHTML='';
    _athVolFrontRoot=window.RMH.createRoot(frontC);
    _athVolBackRoot=window.RMH.createRoot(backC);
  }
  bmRender(_athVolFrontRoot,'FRONT','volume');
  bmRender(_athVolBackRoot,'BACK','volume');
}
function switchAthVolPeriod(atletaId, period){
  renderAthleteVolumeCard(atletaId, period);
}

function openAthleteModal(id){
  id=id||null;
  editId.athlete=id;
  var a=id?state.atletas.find(function(x){return x.id===id}):{};
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+(id?'Editar Atleta':'Nuevo Atleta')+'</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<p class="section-label"><svg class="icon" style="margin-right:8px"><use href="#i-user"></use></svg>Datos Personales</p>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Nombre *</label><input class="form-control" id="af-nombre" value="'+esc(a.nombre||'')+'" placeholder="Carlos"></div>'
    +'<div class="form-group"><label class="form-label">Apellido *</label><input class="form-control" id="af-apellido" value="'+esc(a.apellido||'')+'" placeholder="Méndez"></div>'
    +'<div class="form-group"><label class="form-label">Email *</label><input class="form-control" type="email" id="af-email" value="'+esc(a.email||'')+'"></div>'
    +'<div class="form-group"><label class="form-label">Teléfono</label><input class="form-control" id="af-telefono" value="'+esc(a.telefono||'')+'" placeholder="+56 9 xxxx xxxx"></div>'
    +'<div class="form-group"><label class="form-label">Fecha Ingreso</label><input class="form-control" type="date" id="af-fechaIngreso" value="'+(a.fechaIngreso||today())+'"></div>'
    +'<div class="form-group"><label class="form-label">Estado</label><select class="form-control" id="af-estado">'
    +['Activo','Inactivo','Lesionado'].map(function(s){return '<option'+(((a.estado||'Activo')===s)?' selected':'')+'>'+s+'</option>'}).join('')
    +'</select></div></div>'
    +'<p class="section-label"><svg class="icon" style="margin-right:8px"><use href="#i-trophy"></use></svg>Deporte</p>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Deporte *</label><select class="form-control" id="af-deporte">'
    +'<option value="">— Seleccionar —</option>'
    +DEPORTES.map(function(d){return '<option value="'+esc(d)+'"'+((a.deporte===d)?' selected':'')+'>'+esc(d)+'</option>'}).join('')
    +'</select></div>'
    +'<div class="form-group"><label class="form-label">Posición</label><input class="form-control" id="af-posicion" value="'+esc(a.posicion||'')+'" placeholder="Delantero, Pivote…"></div></div>'
    +'<p class="section-label"><svg class="icon" style="margin-right:8px"><use href="#i-weight-scale"></use></svg>Composición Corporal</p>'
    +'<div class="grid-4" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Edad</label><input class="form-control" type="number" id="af-edad" value="'+(a.edad||'')+'" placeholder="0"></div>'
    +'<div class="form-group"><label class="form-label">Peso (kg)</label><input class="form-control" type="number" step="0.1" id="af-peso" value="'+(a.peso||'')+'" oninput="updIMC()"></div>'
    +'<div class="form-group"><label class="form-label">Altura (cm)</label><input class="form-control" type="number" id="af-altura" value="'+(a.altura||'')+'" oninput="updIMC()"></div>'
    +'<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:10px 12px">'
    +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.06em">IMC</p>'
    +'<p id="imcPrev" style="font-family:var(--font-display);font-size:1.4rem;margin-top:2px;color:var(--text4)">'+imc(a.peso||0,a.altura||0)+'</p></div></div>'
    +'<p class="section-label"><svg class="icon" style="margin-right:8px"><use href="#i-bullseye"></use></svg>Objetivos</p>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Objetivo Principal</label><input class="form-control" id="af-objetivo" value="'+esc(a.objetivo||'')+'" placeholder="Ej: Mejorar velocidad…"></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Notas</label><textarea class="form-control" id="af-notas" rows="3" placeholder="Lesiones previas, restricciones…">'+esc(a.notas||'')+'</textarea></div>'
    +'<div id="af-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer">'
    +'<button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button>'
    +'<button class="btn btn-primary btn-md" onclick="saveAthlete()">'
    +'<svg class="icon"><use href="#i-'+(id?'floppy-disk':'plus')+'"></use></svg> '+(id?'Guardar Cambios':'Registrar Atleta')
    +'</button></div></div>');
  updIMC();
}

function updIMC(){
  var p=parseFloat((document.getElementById('af-peso')||{value:0}).value)||0;
  var h=parseFloat((document.getElementById('af-altura')||{value:0}).value)||0;
  var el=document.getElementById('imcPrev');if(!el) return;
  var v=imc(p,h); el.textContent=v;
  var n=parseFloat(v);
  el.style.color=isNaN(n)?'var(--text4)':n<18.5||n>30?'var(--coral2)':'var(--green)';
}

function gv(id){var el=document.getElementById(id);return el?el.value.trim():''}

function saveAthlete(){
  var errs=[];
  if(!gv('af-nombre')) errs.push('Nombre requerido');
  if(!gv('af-apellido')) errs.push('Apellido requerido');
  if(!gv('af-email')) errs.push('Email requerido');
  if(!gv('af-deporte')) errs.push('Selecciona un deporte');
  var errEl=document.getElementById('af-err');
  if(errs.length){if(errEl) errEl.textContent=errs.join(' · ');return}
  var data={nombre:gv('af-nombre'),apellido:gv('af-apellido'),email:gv('af-email'),telefono:gv('af-telefono'),deporte:gv('af-deporte'),posicion:gv('af-posicion'),estado:gv('af-estado'),fechaIngreso:gv('af-fechaIngreso'),edad:+(document.getElementById('af-edad')||{value:0}).value||0,peso:+(document.getElementById('af-peso')||{value:0}).value||0,altura:+(document.getElementById('af-altura')||{value:0}).value||0,objetivo:gv('af-objetivo'),notas:gv('af-notas')};
  if(editId.athlete){
    state.atletas=state.atletas.map(function(a){return a.id===editId.athlete?Object.assign({},a,data):a});
    toast('Atleta actualizado ✓');
  } else {
    state.atletas.push(Object.assign({},data,{id:uid()}));
    toast('Atleta registrado ✓');
  }
  closeModal();renderAthletes();buildSidebar();
}

