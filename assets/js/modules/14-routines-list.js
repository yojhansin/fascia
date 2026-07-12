/* ============================================================
   14-routines-list.js
   Listado de rutinas (tab Ver) + modal crear/editar rutina
   (líneas originales 2831-3079 de script.js)
   ============================================================ */

/* ════════════════════════════
   ROUTINES — VER TAB
════════════════════════════ */

var _routineViewFilter='todas';
function setRoutineViewFilter(v){
  _routineViewFilter=v;
  ['Todas','Plantillas','Asignadas'].forEach(function(k){
    var btn=document.getElementById('rvf'+k);
    if(btn) btn.classList.toggle('rtab-active', k.toLowerCase()===v);
  });
  renderRoutines();
}

function renderRoutines(){
  var q  = (document.getElementById('routineSearch')||{value:''}).value.toLowerCase();
  var sf = (document.getElementById('routineSportFilter')||{value:''}).value;
  var tf = (document.getElementById('routineTagFilter')||{value:''}).value;
  var sportSel = document.getElementById('routineSportFilter');
  if(sportSel){
    var sports=[...new Set(state.rutinas.map(function(r){return r.deporte}))].filter(Boolean);
    var cur=sportSel.value;
    sportSel.innerHTML='<option value="">Todos los deportes</option>'+sports.map(function(s){return '<option value="'+esc(s)+'"'+(cur===s?' selected':'')+'>'+esc(s)+'</option>'}).join('');
  }
  var tagSel = document.getElementById('routineTagFilter');
  if(tagSel){
    var allTags=[...new Set([].concat.apply([],state.rutinas.map(function(r){return r.etiquetas||[]})))].sort();
    var curT=tagSel.value;
    tagSel.innerHTML='<option value="">Todas las etiquetas</option>'+allTags.map(function(t){return '<option value="'+esc(t)+'"'+(curT===t?' selected':'')+'>'+esc(t)+'</option>'}).join('');
  }
  var sub=document.getElementById('rutinasSub');
  if(sub) sub.textContent=state.rutinas.length+' rutinas · '+state.rutinas.filter(function(r){return r.activa}).length+' activas';
  var list=state.rutinas;
  if(q) list=list.filter(function(r){return (r.nombre+' '+r.deporte+' '+r.tipo+' '+(r.etiquetas||[]).join(' ')).toLowerCase().includes(q)});
  if(sf) list=list.filter(function(r){return r.deporte===sf});
  if(tf) list=list.filter(function(r){return (r.etiquetas||[]).indexOf(tf)!==-1});
  if(_routineViewFilter==='plantillas') list=list.filter(function(r){return !r.atletaId && (!r.asignaciones||r.asignaciones.length===0)});
  if(_routineViewFilter==='asignadas') list=list.filter(function(r){return r.atletaId || (r.asignaciones && r.asignaciones.length>0)});
  var c=document.getElementById('routinesContainer'); if(!c) return;
  if(list.length===0){
    c.innerHTML='<div class="empty-state">'
      +'<div class="empty-icon"><svg class="icon"><use href="#i-clipboard-list"></use></svg></div>'
      +'<p class="empty-msg">Sin rutinas aún</p>'
      +'<button class="btn btn-primary btn-md" style="margin-top:14px" onclick="switchRutinaTab(\'crear\')">'
      +'<svg class="icon"><use href="#i-fire-flame-curved"></use></svg> Ir al Constructor</button></div>';
    return;
  }
  c.innerHTML='<div class="routine-grid stagger">'+list.map(function(r){return routineCardHtml(r)}).join('')+'</div>';
}

/* Devuelve nombres de los alumnos asignados a una rutina (compatibilidad con atletaId único + asignaciones múltiples) */
function assignedAthleteIds(r){
  var ids = (r.asignaciones && r.asignaciones.length) ? r.asignaciones.slice() : (r.atletaId?[r.atletaId]:[]);
  return ids.filter(function(id,i){return ids.indexOf(id)===i});
}

function routineCardHtml(r){
  var athIds=assignedAthleteIds(r);
  var diasUsados=[...new Set((r.ejercicios||[]).map(function(e){return e.dia}).filter(Boolean))];
  var DIAS_ORDEN=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  diasUsados.sort(function(a,b){return DIAS_ORDEN.indexOf(a)-DIAS_ORDEN.indexOf(b)});
  return '<div class="routine-card" onclick="showRoutineDetail('+r.id+')">'
    +'<div class="routine-card-accent"></div>'
    +'<div style="padding:16px 18px 14px">'
    +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'
    +'<span class="badge badge-'+diffColor(r.dificultad)+'">'+esc(r.dificultad)+'</span>'
    +'<span class="badge badge-white">'+esc(r.tipo)+'</span>'
    +(r.deporte?'<span class="badge badge-gray">'+esc(r.deporte)+'</span>':'')
    +'<span class="badge badge-'+(r.activa?'green':'gray')+'">'+(r.activa?'Activa':'Inactiva')+'</span>'
    +(athIds.length===0?'<span class="badge badge-blue"><svg class="icon" style="margin-right:3px;font-size:0.55rem"><use href="#i-copy"></use></svg>Plantilla</span>':'')+'</div>'
    +'<p style="font-weight:700;font-size:1rem;color:var(--text);margin-bottom:8px">'+esc(r.nombre)+'</p>'
    +(athIds.length===1?'<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:7px 10px;background:var(--bg3);border-radius:8px;border:1px solid var(--line)">'+avatarHtml(athleteName(athIds[0]),22)+'<span class="text-xs text-muted">'+esc(athleteName(athIds[0]))+'</span></div>':'')
    +(athIds.length>1?'<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:7px 10px;background:var(--bg3);border-radius:8px;border:1px solid var(--line)"><svg class="icon" style="color:var(--coral2);font-size:0.8rem"><use href="#i-users"></use></svg><span class="text-xs text-muted">'+athIds.length+' alumnos asignados</span></div>':'')
    +(r.etiquetas&&r.etiquetas.length?'<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px">'+r.etiquetas.map(function(t){return '<span class="badge badge-gray" style="font-size:0.6rem"><svg class="icon" style="margin-right:3px;font-size:0.5rem"><use href="#i-tag"></use></svg>'+esc(t)+'</span>'}).join('')+'</div>':'')
    +(diasUsados.length>0?'<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px">'+diasUsados.map(function(d){return '<span class="badge badge-gray" style="font-size:0.6rem"><svg class="icon" style="margin-right:3px;font-size:0.55rem"><use href="#i-calendar-day"></use></svg>'+esc(d.slice(0,3))+'</span>'}).join('')+'</div>':'')
    +'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px">'
    +[['⏱',r.duracion+'min'],['💪',r.ejercicios.length+' ejerc.'],['📅',r.fecha]].map(function(x){
      return '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:8px;padding:7px;text-align:center"><div style="font-size:0.85rem">'+x[0]+'</div><div class="text-xs text-muted mt-4">'+esc(x[1])+'</div></div>';
    }).join('')+'</div>'
    +(r.descripcion?'<p class="text-xs text-muted" style="border-top:1px solid var(--line);padding-top:8px">'+esc(r.descripcion)+'</p>':'')
    +'<div style="display:flex;gap:8px;margin-top:10px;justify-content:flex-end" onclick="event.stopPropagation()">'
    +'<button class="btn btn-sm btn-outline" onclick="exportRoutineToExcel('+r.id+')" title="Exportar a Excel"><svg class="icon"><use href="#i-file-excel"></use></svg></button>'
    +'<button class="btn btn-sm btn-outline" onclick="sendRoutineWhatsApp('+r.id+')" title="Enviar por WhatsApp"><svg class="icon"><use href="#i-message"></use></svg></button>'
    +'<button class="btn btn-sm btn-outline" onclick="sendRoutineEmail('+r.id+')" title="Enviar por correo"><svg class="icon"><use href="#i-envelope"></use></svg></button>'
    +'<button class="btn btn-sm btn-outline" onclick="duplicateRoutine('+r.id+')" title="Duplicar"><svg class="icon"><use href="#i-copy"></use></svg></button>'
    +'<button class="btn btn-sm btn-outline" onclick="openRoutineModal('+r.id+')"><svg class="icon"><use href="#i-pen"></use></svg> Editar</button>'
    +'<button class="btn btn-sm btn-danger" onclick="deleteRoutine('+r.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
    +'</div></div></div>';
}

function duplicateRoutine(id){
  var r=state.rutinas.find(function(x){return x.id===id}); if(!r) return;
  var copia=JSON.parse(JSON.stringify(r));
  copia.id=uid();
  copia.nombre=r.nombre+' (copia)';
  copia.atletaId=null;
  copia.asignaciones=[];
  copia.fecha=today();
  copia.ejercicios=(copia.ejercicios||[]).map(function(e){return Object.assign({},e,{id:uid()})});
  state.rutinas.push(copia);
  saveState();
  toast('Rutina duplicada como plantilla ✓','success');
  renderRoutines();
}

function deleteRoutine(id){
  var r=state.rutinas.find(function(x){return x.id===id});
  var nombre=r?r.nombre:'esta rutina';
  showConfirm({
    title:'Eliminar rutina',
    message:'¿Seguro que quieres eliminar "'+nombre+'"? Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.rutinas=state.rutinas.filter(function(x){return x.id!==id});
      saveState();
      toast('Rutina eliminada','warn'); renderRoutines();
    }
  });
}

function showRoutineDetail(id){
  var r=state.rutinas.find(function(x){return x.id===id}); if(!r) return;
  var athIds=assignedAthleteIds(r);
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+esc(r.nombre)+'</h2>'
    +'<button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div style="display:flex;gap:7px;margin-bottom:16px;flex-wrap:wrap">'
    +'<span class="badge badge-'+diffColor(r.dificultad)+'">'+esc(r.dificultad)+'</span>'
    +'<span class="badge badge-white">'+esc(r.tipo)+'</span>'
    +(r.deporte?'<span class="badge badge-gray">'+esc(r.deporte)+'</span>':'')
    +'<span class="badge badge-'+(r.activa?'green':'gray')+'">'+(r.activa?'Activa':'Inactiva')+'</span>'
    +(athIds.length===0?'<span class="badge badge-blue"><svg class="icon" style="margin-right:3px;font-size:0.55rem"><use href="#i-copy"></use></svg>Plantilla</span>':'')+'</div>'
    +(r.etiquetas&&r.etiquetas.length?'<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px">'+r.etiquetas.map(function(t){return '<span class="badge badge-gray"><svg class="icon" style="margin-right:4px;font-size:0.55rem"><use href="#i-tag"></use></svg>'+esc(t)+'</span>'}).join('')+'</div>':'')
    +(athIds.length>0?'<div style="margin-bottom:12px"><p class="text-sm" style="margin-bottom:6px"><svg class="icon text-muted" style="margin-right:6px"><use href="#i-users"></use></svg><strong>'+athIds.length+' alumno'+(athIds.length>1?'s':'')+' asignado'+(athIds.length>1?'s':'')+'</strong></p>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px">'+athIds.map(function(aid){return '<span class="badge badge-white">'+esc(athleteName(aid))+'</span>';}).join('')+'</div></div>':'')
    +'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">'
    +[['Duración',r.duracion+' min'],['Ejercicios',r.ejercicios.length],['Fecha',r.fecha]].map(function(x){
      return '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:12px;text-align:center">'
        +'<p style="font-size:0.62rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.1em">'+x[0]+'</p>'
        +'<p style="font-family:var(--font-display);font-size:1.2rem;color:var(--text);margin-top:4px">'+x[1]+'</p></div>';
    }).join('')+'</div>'
    +(r.ejercicios.length>0?'<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;margin-bottom:16px">'
    +'<p class="section-label" style="margin-bottom:10px"><svg class="icon" style="margin-right:8px"><use href="#i-person-rays"></use></svg>Zonas que trabaja esta rutina</p>'
    +'<div style="display:flex;justify-content:center;gap:20px;flex-wrap:wrap">'
    +'<div style="width:120px;height:180px" id="routinePrevFront"></div>'
    +'<div style="width:120px;height:180px" id="routinePrevBack"></div>'
    +'</div></div>':'')
    +(r.descripcion?'<p class="text-sm" style="color:var(--text2);margin-bottom:16px">'+esc(r.descripcion)+'</p>':'')
    +(r.ejercicios.length>0?'<p class="section-label"><svg class="icon" style="margin-right:8px"><use href="#i-dumbbell"></use></svg>Ejercicios ('+r.ejercicios.length+')</p>'
    +'<div style="overflow-x:auto"><table class="table"><thead><tr>'
    +['#','Ejercicio','Series','Reps','Carga','RPE','RIR','Descanso','Día','Notas'].map(function(h){return '<th>'+h+'</th>'}).join('')
    +'</tr></thead><tbody>'
    +r.ejercicios.map(function(e,i){
      return '<tr><td style="color:var(--coral2);font-family:var(--font-display)">'+(i+1)+'</td>'
        +'<td style="font-weight:600">'+esc(e.nombre)+'</td><td>'+e.series+'</td>'
        +'<td>'+esc(e.reps)+'</td><td>'+(esc(e.peso)||'—')+'</td>'
        +'<td>'+(esc(e.rpe)||'—')+'</td><td>'+(esc(e.rir)||'—')+'</td>'
        +'<td>'+esc(e.descanso)+'</td>'
        +'<td>'+(e.dia?'<span class="badge badge-gray" style="font-size:0.6rem">'+esc(e.dia.slice(0,3))+'</span>':'—')+'</td>'
        +'<td class="text-muted">'+(esc(e.notas)||'—')+'</td></tr>';
    }).join('')+'</tbody></table></div>':'')
    +'<div class="modal-footer" style="flex-wrap:wrap">'
    +'<button class="btn btn-danger btn-md" onclick="deleteRoutine('+r.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"></use></svg></button>'
    +'<button class="btn btn-outline btn-md" onclick="duplicateRoutine('+r.id+')"><svg class="icon"><use href="#i-copy"></use></svg> Duplicar</button>'
    +'<button class="btn btn-outline btn-md" onclick="closeModalThen(function(){openRoutineModal('+r.id+')})"><svg class="icon"><use href="#i-pen"></use></svg> Editar</button>'
    +'<button class="btn btn-outline btn-md" onclick="exportRoutineToExcel('+r.id+')"><svg class="icon"><use href="#i-file-excel"></use></svg> Excel</button>'
    +'<button class="btn btn-outline btn-md" onclick="sendRoutineEmail('+r.id+')"><svg class="icon"><use href="#i-envelope"></use></svg> Correo</button>'
    +'<button class="btn btn-primary btn-md" onclick="sendRoutineWhatsApp('+r.id+')"><svg class="icon"><use href="#i-message"></use></svg> Enviar por WhatsApp</button>'
    +'</div></div>');
  renderRoutineBodyPreview(id);
}

/* Cuerpo (frente+espalda) resaltando los músculos que cubre la rutina —
   reutiliza groupRoutineByMuscle (misma agrupación que usa Sesión en Vivo)
   y el motor de mapa muscular en modo 'routine' (solo lectura). */
function renderRoutineBodyPreview(routineId){
  var r=state.rutinas.find(function(x){return x.id===routineId}); if(!r) return;
  var groups=groupRoutineByMuscle(r);
  _routineHighlightMuscles={};
  Object.keys(groups).forEach(function(m){ if(m!=='General') _routineHighlightMuscles[m]=true; });
  var frontC=document.getElementById('routinePrevFront'), backC=document.getElementById('routinePrevBack');
  if(!frontC || !backC) return;
  if(!window.RMH){ setTimeout(function(){ renderRoutineBodyPreview(routineId); }, 200); return; }
  frontC.innerHTML=''; backC.innerHTML='';
  var frontRoot=window.RMH.createRoot(frontC), backRoot=window.RMH.createRoot(backC);
  bmRender(frontRoot,'FRONT','routine');
  bmRender(backRoot,'BACK','routine');
}

function openRoutineModal(id){
  id=id||null; editId.routine=id;
  var r=id?state.rutinas.find(function(x){return x.id===id}):{ejercicios:[]};
  _exercises=JSON.parse(JSON.stringify(r.ejercicios||[]));
  var asignados = (r.asignaciones && r.asignaciones.length) ? r.asignaciones.slice() : (r.atletaId?[r.atletaId]:[]);
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+(id?'Editar Rutina':'Nueva Rutina')+'</h2>'
    +'<button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Nombre *</label><input class="form-control" id="rf-nombre" value="'+esc(r.nombre||'')+'"></div>'
    +'<div class="form-group"><label class="form-label">Tipo</label><select class="form-control" id="rf-tipo">'+TIPOS_RUTINA.map(function(t){return '<option'+(((r.tipo||'Fuerza')===t)?' selected':'')+'>'+t+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group"><label class="form-label">Dificultad</label><select class="form-control" id="rf-dificultad">'+DIFICULTADES.map(function(d){return '<option'+(((r.dificultad||'Media')===d)?' selected':'')+'>'+d+'</option>'}).join('')+'</select></div></div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Deporte</label><select class="form-control" id="rf-deporte"><option value="">General</option>'+DEPORTES.map(function(d){return '<option'+(((r.deporte||'')===d)?' selected':'')+'>'+esc(d)+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group"><label class="form-label">Duración (min)</label><input class="form-control" type="number" id="rf-duracion" value="'+(r.duracion||60)+'"></div>'
    +'<div class="form-group"><label class="form-label">Fecha de inicio</label><input class="form-control" type="date" id="rf-fecha" value="'+(r.fecha||today())+'"></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Semanas que dura este plan</label>'
    +'<input class="form-control" type="number" id="rf-semanas" min="1" max="12" value="'+(r.semanas||1)+'" style="max-width:120px"></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Atletas (déjalo vacío para guardar como plantilla, o elige uno o varios)</label>'
    +'<select class="form-control" id="rf-atletaIds" multiple style="height:90px">'
    +state.atletas.map(function(a){return '<option value="'+a.id+'"'+(asignados.indexOf(a.id)!==-1?' selected':'')+'>'+esc(a.nombre)+' '+esc(a.apellido)+'</option>'}).join('')
    +'</select></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Descripción</label><textarea class="form-control" id="rf-descripcion" rows="2">'+esc(r.descripcion||'')+'</textarea></div>'
    +'<div class="form-group"><label class="form-label">Etiquetas (separadas por coma)</label><textarea class="form-control" id="rf-etiquetas" rows="2">'+esc((r.etiquetas||[]).join(', '))+'</textarea></div></div>'
    +'<div class="section-label"><span><svg class="icon" style="margin-right:8px"><use href="#i-dumbbell"></use></svg>Ejercicios</span><button class="btn btn-sm btn-secondary" onclick="addExercise()">＋ Agregar</button></div>'
    +'<div id="exList" style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;margin-bottom:8px"></div>'
    +'<div id="rf-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button>'
    +'<button class="btn btn-primary btn-md" onclick="saveRoutine()"><svg class="icon"><use href="#i-floppy-disk"></use></svg> Guardar</button></div>'
    +'</div>');
  renderExerciseList();
}

function renderExerciseList(){
  var c=document.getElementById('exList'); if(!c) return;
  if(_exercises.length===0){c.innerHTML='<p style="font-size:0.78rem;color:var(--text4);text-align:center;padding:16px;background:var(--bg3);border-radius:var(--radius-sm);border:1px dashed var(--line2)">Sin ejercicios. Haz clic en "+ Agregar".</p>';return}
  var musculos=Object.keys(MUSCLE_ICONS).sort();
  var DIAS=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  c.innerHTML=_exercises.map(function(e,i){
    return '<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:12px">'
      +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'
      +'<span style="font-size:0.68rem;font-weight:700;color:var(--coral2);letter-spacing:0.1em;text-transform:uppercase">EJERCICIO #'+(i+1)+'</span>'
      +'<button onclick="removeExercise('+i+')" style="background:none;border:none;color:var(--coral);cursor:pointer"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
      +'<div class="ex-row-grid" style="display:grid;grid-template-columns:2fr 1.4fr;gap:8px;margin-bottom:8px">'
      +'<div><p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">Ejercicio</p>'
      +'<input class="form-control" value="'+esc(e.nombre||'')+'" type="text" placeholder="Nombre" oninput="updEx('+i+',0,this.value)" style="font-size:0.8rem;padding:8px 10px"></div>'
      +'<div><p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">Músculo</p>'
      +'<select class="form-control" oninput="updEx('+i+',5,this.value)" style="font-size:0.8rem;padding:8px 10px">'
      +'<option value=""'+(!e.notas||!MUSCLE_ICONS[e.notas]?' selected':'')+'>Sin asignar</option>'
      +musculos.map(function(m){return '<option'+(e.notas===m?' selected':'')+'>'+esc(m)+'</option>'}).join('')
      +'</select></div></div>'
      +'<div class="ex-row-grid" style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin-bottom:8px">'
      +[['Series',e.series,'number',''],['Reps',e.reps,'text',''],['Carga',e.peso,'text','kg'],['Descanso',e.descanso,'text','']].map(function(x,fi){
        return '<div><p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">'+x[0]+'</p>'
          +'<input class="form-control" value="'+esc(x[1]||'')+'" type="'+x[2]+'" placeholder="'+x[3]+'" oninput="updEx('+i+','+(fi+1)+',this.value)" style="font-size:0.8rem;padding:8px 10px"></div>';
      }).join('')+'</div>'
      +'<div class="ex-row-grid" style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:8px;margin-bottom:8px">'
      +[['RPE',e.rpe,'number',7],['RIR',e.rir,'number',8]].map(function(x){
        return '<div><p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">'+x[0]+' <span style="font-weight:400;text-transform:none">(opcional)</span></p>'
          +'<input class="form-control" value="'+esc(x[1]||'')+'" type="'+x[2]+'" placeholder="—" oninput="updEx('+i+','+x[3]+',this.value)" style="font-size:0.8rem;padding:8px 10px"></div>';
      }).join('')
      +'<div><p style="font-size:0.6rem;font-weight:700;color:var(--text4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">Día</p>'
      +'<select class="form-control" oninput="updEx('+i+',6,this.value)" style="font-size:0.8rem;padding:8px 10px">'
      +'<option value=""'+(!e.dia?' selected':'')+'>Sin asignar</option>'
      +DIAS.map(function(d){return '<option'+(e.dia===d?' selected':'')+'>'+d+'</option>'}).join('')
      +'</select></div></div>'
      +'</div>'; // cierra la tarjeta del ejercicio (antes faltaba: cada ejercicio nuevo
                 // quedaba anidado dentro del anterior en vez de uno debajo del otro
  }).join('');
}

function addExercise(){_exercises.push({id:uid(),nombre:'',series:4,reps:'8-12',peso:'',descanso:'90s',dia:'',notas:'',rpe:'',rir:''});renderExerciseList()}
function removeExercise(i){_exercises.splice(i,1);renderExerciseList()}
function updEx(i,fi,v){var fields=['nombre','series','reps','peso','descanso','notas','dia','rpe','rir'];if(_exercises[i]) _exercises[i][fields[fi]]=fi===1?+v:v}

function saveRoutine(){
  if(!gv('rf-nombre')){document.getElementById('rf-err').textContent='Nombre requerido';return}
  var sel=document.getElementById('rf-atletaIds');
  var asignaciones=sel?[].slice.call(sel.selectedOptions).map(function(o){return +o.value}):[];
  var etiquetas=gv('rf-etiquetas').split(',').map(function(t){return t.trim()}).filter(Boolean);
  var data={nombre:gv('rf-nombre'),tipo:gv('rf-tipo'),dificultad:gv('rf-dificultad'),deporte:gv('rf-deporte'),duracion:+(document.getElementById('rf-duracion').value)||60,fecha:gv('rf-fecha'),fechaInicio:gv('rf-fecha'),semanas:+(document.getElementById('rf-semanas')||{value:1}).value||1,descripcion:gv('rf-descripcion'),etiquetas:etiquetas,atletaId:asignaciones.length?asignaciones[0]:null,asignaciones:asignaciones,ejercicios:JSON.parse(JSON.stringify(_exercises)),activa:true};
  if(asignaciones.length===0){
    showConfirm({
      title:'Guardar sin atleta',
      message:'No asignaste esta rutina a ningún atleta: se guardará como plantilla reutilizable (no aparecerá en ningún perfil hasta que la asignes). ¿Guardar igual?',
      confirmText:'Guardar igual', danger:false,
      onConfirm:function(){ _doSaveRoutine(data); }
    });
    return;
  }
  _doSaveRoutine(data);
}
function _doSaveRoutine(data){
  if(editId.routine){state.rutinas=state.rutinas.map(function(r){return r.id===editId.routine?Object.assign({},r,data):r});toast('Rutina actualizada ✓')}
  else{state.rutinas.push(Object.assign({},data,{id:uid()}));toast('Rutina creada ✓')}
  saveState();
  closeModal();renderRoutines();
}

/* ══════════════════════════════════════════
   ENVÍO POR WHATSAPP (manual)
   Genera el texto de la rutina agrupado por día y abre WhatsApp con
   el mensaje ya redactado, listo para revisar y enviar con un toque.
   Si el alumno asignado tiene teléfono cargado, abre directo su chat;
   si no, abre el selector de contactos de WhatsApp.
   (El envío 100% automático programado por fecha requiere un backend
   que "despierte" solo ese día — queda para cuando esté Supabase.)
══════════════════════════════════════════ */
function buildRoutineWhatsAppText(r){
  var DIAS_ORDEN=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  var porDia = {};
  (r.ejercicios||[]).forEach(function(e){
    var d = e.dia || 'Sin día asignado';
    if(!porDia[d]) porDia[d] = [];
    porDia[d].push(e);
  });
  var dias = Object.keys(porDia).sort(function(a,b){
    var ia=DIAS_ORDEN.indexOf(a), ib=DIAS_ORDEN.indexOf(b);
    if(ia===-1) return 1; if(ib===-1) return -1; return ia-ib;
  });
  var txt = '*'+r.nombre+'*\n';
  if(r.descripcion) txt += r.descripcion + '\n';
  if(r.semanas) txt += '_Duración: '+r.semanas+' semana'+(r.semanas>1?'s':'')+'_\n';
  txt += '\n';
  dias.forEach(function(d){
    var ef = (r.planSemanal && r.planSemanal[d] && r.planSemanal[d].enfoque) ? ' — '+r.planSemanal[d].enfoque : '';
    txt += '*'+d+ef+'*\n';
    porDia[d].forEach(function(e,i){
      var meta = e.series+'x'+e.reps + (e.peso?' · '+e.peso:'');
      if(e.rpe) meta += ' · RPE '+e.rpe;
      if(e.rir) meta += ' · RIR '+e.rir;
      txt += (i+1)+'. '+e.nombre+' — '+meta+'\n';
    });
    txt += '\n';
  });
  txt += '¡A entrenar! 💪';
  return txt;
}
function sendRoutineWhatsApp(id){
  var r = state.rutinas.find(function(x){return x.id===id}); if(!r) return;
  if((r.ejercicios||[]).length===0){ toast('Esta rutina no tiene ejercicios para enviar','warn'); return; }
  // Descarga el Excel primero: WhatsApp no permite adjuntar archivos desde
  // un link (wa.me solo lleva texto) — es una restricción de WhatsApp, no
  // del sistema. Esto deja el archivo listo en Descargas para adjuntarlo
  // con un toque extra al abrir el chat.
  exportRoutineToExcel(id, true);
  var text = encodeURIComponent(buildRoutineWhatsAppText(r) + '\n\n📎 Te acabo de descargar la planificación en Excel — la adjunto en el siguiente mensaje.');
  var athIds = assignedAthleteIds(r);
  var phone = '';
  if(athIds.length===1){
    var a = state.atletas.find(function(x){return x.id===athIds[0]});
    if(a && a.telefono) phone = a.telefono.replace(/[^\d]/g,'');
  }
  var url = phone ? 'https://wa.me/'+phone+'?text='+text : 'https://wa.me/?text='+text;
  setTimeout(function(){ window.open(url, '_blank'); }, 300);
}

/* ══════════════════════════════════════════
   ENVÍO POR CORREO (manual)
   Igual que WhatsApp: los links "mailto:" no pueden llevar archivos
   adjuntos por seguridad del navegador — se descarga el Excel y se
   abre el correo ya redactado, listo para adjuntarlo y enviar.
   El envío 100% automático con adjunto (sin tocar nada) sí se puede
   lograr, pero requiere un backend con un servicio de correo (Fase 1).
══════════════════════════════════════════ */
function sendRoutineEmail(id){
  var r = state.rutinas.find(function(x){return x.id===id}); if(!r) return;
  if((r.ejercicios||[]).length===0){ toast('Esta rutina no tiene ejercicios para enviar','warn'); return; }
  var athIds = assignedAthleteIds(r);
  var email = '';
  if(athIds.length===1){
    var a = state.atletas.find(function(x){return x.id===athIds[0]});
    if(a && a.email) email = a.email;
  }
  if(!email){ toast('Este alumno no tiene correo registrado','warn'); return; }
  exportRoutineToExcel(id, true);
  var plainText = buildRoutineWhatsAppText(r).replace(/\*/g,''); // sin asteriscos de WhatsApp
  var subject = encodeURIComponent('Tu planificación: ' + r.nombre);
  var body = encodeURIComponent(plainText + '\n\nAdjunto encontrarás el Excel con el detalle completo (se descargó recién en tu computador — adjúntalo antes de enviar).');
  setTimeout(function(){ window.location.href = 'mailto:'+email+'?subject='+subject+'&body='+body; }, 300);
}

/* ══════════════════════════════════════════
   EXPORTAR A EXCEL (con formato real: colores, encabezados, días)
   Las librerías gratuitas de Excel para navegador (SheetJS Community)
   no pueden escribir colores en un .xlsx real — es una restricción de
   licencia de esa librería, no algo resoluble con más código. La forma
   real de tener colores gratis es este truco: un archivo HTML con
   estilos, guardado con extensión .xls — Excel y Google Sheets lo
   reconocen y lo abren respetando todo el formato.
   Si sendRoutineWhatsApp/sendRoutineEmail invocan esto, silent=true
   evita mostrar el toast de éxito (ya van a mostrar el suyo propio).
══════════════════════════════════════════ */
/* ══════════════════════════════════════════
   EXPORTAR A EXCEL — archivo .xlsx real (binario), no un truco de HTML
   ANTES: se generaba un HTML con estilos guardado con extensión .xls.
   Eso permitía colores, pero varias versiones de Excel (sobre todo la
   app de celular, que es donde WhatsApp suele abrirlo) lo rechazan con
   "el tipo de archivo no es compatible" en vez de solo advertir.
   AHORA: se genera un .xlsx binario real con SheetJS — abre sin
   problemas en cualquier Excel, Google Sheets o Numbers, en cualquier
   dispositivo. El costo: la librería gratuita para generar Excel desde
   el navegador no puede escribir colores de fondo en celdas (esa función
   quedó reservada a la versión paga de la librería, no es algo que se
   pueda resolver con más código gratis desde el navegador). Si más
   adelante el Excel se genera desde un backend (Fase 1), ahí sí se
   puede usar una librería con estilos completos (colores, logo, etc.)
   porque las licencias para generarlo en servidor son distintas.
══════════════════════════════════════════ */
/* ══════════════════════════════════════════
   EXPORTAR A EXCEL — agrupado por día con encabezados combinados
   Sin colores disponibles (ver nota más arriba), la forma de que se
   entienda "todo esto es del Lunes" sin ambigüedad es combinar celdas
   (sí soportado gratis) para un título de día que cruza todo el ancho
   de la tabla, en vez de una columna "Día" repetida con líneas sueltas
   que eran difíciles de seguir sin color de por medio.
══════════════════════════════════════════ */
function exportRoutineToExcel(id, silent){
  var r = state.rutinas.find(function(x){return x.id===id}); if(!r) return;
  if(typeof XLSX === 'undefined'){ toast('No se pudo cargar el generador de Excel (revisa tu conexión)','error'); return; }
  if((r.ejercicios||[]).length===0){ toast('Esta rutina no tiene ejercicios para exportar','warn'); return; }

  var DIAS_ORDEN=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  var porDia = {};
  (r.ejercicios||[]).forEach(function(e){
    var d = e.dia || 'Sin asignar';
    if(!porDia[d]) porDia[d] = [];
    porDia[d].push(e);
  });
  var dias = Object.keys(porDia).sort(function(a,b){
    var ia=DIAS_ORDEN.indexOf(a), ib=DIAS_ORDEN.indexOf(b);
    if(ia===-1) ia=99; if(ib===-1) ib=99;
    return ia-ib;
  });

  var HEADERS = ['Ejercicio','Series','Reps','Carga objetivo','RPE','RIR','Descanso','Notas'];
  var NCOLS = HEADERS.length;
  var rows = [];
  var merges = [];

  rows.push([r.nombre]);
  merges.push({s:{r:0,c:0}, e:{r:0,c:NCOLS-1}});
  if(r.descripcion){
    rows.push([r.descripcion]);
    merges.push({s:{r:rows.length-1,c:0}, e:{r:rows.length-1,c:NCOLS-1}});
  }
  rows.push([]); // fila de aire antes del primer día

  dias.forEach(function(d){
    var ef = (r.planSemanal && r.planSemanal[d] && r.planSemanal[d].enfoque) ? ' — '+r.planSemanal[d].enfoque : '';
    // Título del día: una sola celda combinada a lo ancho de toda la tabla,
    // así queda clarísimo dónde empieza y termina cada bloque sin color.
    rows.push(['» '+d.toUpperCase()+ef]);
    merges.push({s:{r:rows.length-1,c:0}, e:{r:rows.length-1,c:NCOLS-1}});
    rows.push(HEADERS);
    porDia[d].forEach(function(e){
      rows.push([e.nombre||'', e.series||'', e.reps||'', e.peso||'—', e.rpe||'—', e.rir||'—', e.descanso||'—', e.notas||'—']);
    });
    rows.push([]); // separación antes del siguiente día
  });

  var ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{wch:26},{wch:8},{wch:10},{wch:14},{wch:6},{wch:6},{wch:10},{wch:16}];
  ws['!merges'] = merges;
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Planificación');
  var nombreArchivo = (r.nombre || 'rutina').replace(/[^a-z0-9áéíóúñ ]/gi,'').trim().replace(/\s+/g,'_');
  XLSX.writeFile(wb, nombreArchivo + '.xlsx');
  if(!silent) toast('Excel descargado ✓','success');
}

