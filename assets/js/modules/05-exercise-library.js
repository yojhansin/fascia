/* ============================================================
   05-exercise-library.js
   Catálogo de músculos/ejercicios + Biblioteca de Ejercicios
   (líneas originales 733-968 de script.js)
   ============================================================ */

/* ════════════════════════════
   RUTINAS
════════════════════════════ */

/* ════════════════════════════
   MUSCLE DATA
════════════════════════════ */
var MUSCLE_EXERCISES = {
  'Pectorales':['Press de Banca','Press Inclinado','Aperturas con Mancuernas','Fondos en Paralelas','Crossover en Polea','Push-up'],
  'Dorsales':['Dominadas','Remo con Barra','Jalón al Pecho','Remo en Polea Baja','Remo con Mancuerna','Pull-over','Face Pull','Remo en Polea','Pájaros'],
  'Deltoides':['Press Militar','Elevaciones Laterales','Elevaciones Frontales','Arnold Press','Pájaros','Face Pull'],
  'Deltoides Posterior':['Pájaros','Face Pull','Remo al Mentón','Elevaciones en Polea','Rotación Externa con Banda','Rotación Interna con Banda'],
  'Bíceps':['Curl con Barra','Curl Martillo','Curl Concentrado','Curl en Polea','Chin-up','Curl con Barra EZ'],
  'Tríceps':['Press Francés','Extensión en Polea','Fondos Tríceps','Kickback','Press Cerrado'],
  'Antebrazos':['Curl de Muñeca','Extensión de Muñeca','Agarre de Barra','Dead Hang'],
  'Abdominales':['Crunch','Plancha','Elevación de Piernas','Russian Twist','Cable Crunch','Ab Wheel','Dead Bug','Palof Press','Vacuum'],
  'Oblicuos':['Russian Twist','Crunch Lateral','Plancha Lateral','Woodchop en Polea','Push-up Plus','Pull-over','Plancha con Deslizamiento'],
  'Lumbar':['Hiperextensión','Buenos Días','Superman','Peso Muerto Rumano'],
  'Trapecios':['Encogimientos','Remo al Mentón','Peso Muerto','Face Pull'],
  'Cuádriceps':['Sentadilla','Prensa de Piernas','Extensión de Cuádriceps','Zancada','Hack Squat','Elevación de Rodilla','Dragon Flag','Marcha en el Lugar','Plank con Rodilla','Zancada Lateral','Hip Flexor Stretch'],
  'Isquiotibiales':['Curl de Femoral','Peso Muerto Rumano','Buenos Días','Leg Press pie alto'],
  'Glúteos':['Hip Thrust','Sentadilla Profunda','Zancada','Patada de Glúteo','Peso Muerto Sumo','Abducción de Cadera','Clamshell','Monster Walk','Hip Thrust Unilateral'],
  'Gemelos':['Elevación de Talones de pie','Elevación de Talones sentado','Saltos','Leg Press Talones','Leg Press Talones Lento'],
  'Cuello':['Flexión de Cuello','Extensión de Cuello','Rotación Cervical'],
  'Aductores':['Sumo Squat','Abducción de Cadera','Cable Kick-in'],
  'Tibial Anterior':['Dorsiflexión con Banda','Elevación de Punta de Pie'],
};

var MUSCLE_ICONS = {
  'Pectorales':'fa-person','Dorsales':'fa-person','Deltoides':'fa-dumbbell',
  'Deltoides Posterior':'fa-dumbbell','Bíceps':'fa-hand-fist','Tríceps':'fa-hand-fist',
  'Antebrazos':'fa-hand-fist','Abdominales':'fa-person-running','Oblicuos':'fa-person-running',
  'Lumbar':'fa-person','Trapecios':'fa-person',
  'Cuádriceps':'fa-person-walking','Isquiotibiales':'fa-person-walking',
  'Glúteos':'fa-person-walking','Gemelos':'fa-person-walking',
  'Cuello':'fa-person','Aductores':'fa-person-walking','Tibial Anterior':'fa-person-walking',
};

/* ══════════════════════════════════════════════════════════════════
   BIBLIOTECA DE EJERCICIOS
   Catálogo reutilizable de ejercicios. El Constructor de rutinas
   consume esta biblioteca (libraryExercisesForMuscle) en vez de la
   lista plana MUSCLE_EXERCISES. Los ejercicios agregados a una rutina
   guardan una copia (nombre/series/reps/etc.) más una referencia
   opcional `ejercicioId` — así, si se edita o borra un ejercicio de
   la biblioteca, las rutinas ya guardadas no se ven afectadas.
══════════════════════════════════════════════════════════════════ */

/* Siembra inicial: convierte el catálogo plano MUSCLE_EXERCISES en ejercicios
   completos de la biblioteca, una sola vez (si el usuario ya tiene ejercicios
   guardados, esto no se vuelve a ejecutar ni pisa nada). */
function seedExerciseLibrary(){
  if(state.ejercicios && state.ejercicios.length>0) return;
  var seeded=[];
  Object.keys(MUSCLE_EXERCISES).forEach(function(muscle){
    MUSCLE_EXERCISES[muscle].forEach(function(nombre){
      // Evitar duplicar el mismo nombre+músculo si aparece en más de un grupo
      if(seeded.some(function(e){return e.nombre===nombre && e.grupoMuscular===muscle})) return;
      seeded.push({
        id:uid(), nombre:nombre, grupoMuscular:muscle, gruposSecundarios:[],
        categoria:'Fuerza', tipo:'', equipamiento:'', dificultad:'Media',
        descripcion:'', instrucciones:'', consejos:'', advertencias:'', erroresComunes:'',
        imagen:'', video:'', activo:true
      });
    });
  });
  state.ejercicios=seeded;
  saveState();
}

/* Ejercicios activos de la biblioteca para un músculo dado (usado por el Constructor) */
function libraryExercisesForMuscle(muscle){
  return (state.ejercicios||[]).filter(function(e){return e.grupoMuscular===muscle && e.activo!==false});
}

/* ── Vista de biblioteca (pestaña dentro de Rutinas) ── */
function renderExerciseLibrary(){
  var q=(document.getElementById('exerciseSearch')||{value:''}).value.toLowerCase().trim();
  var mf=(document.getElementById('exerciseMuscleFilter')||{value:''}).value;
  var ef=(document.getElementById('exerciseEquipFilter')||{value:''}).value;
  var df=(document.getElementById('exerciseDiffFilter')||{value:''}).value;
  var cf=(document.getElementById('exerciseCatFilter')||{value:''}).value;

  // Poblar selects de filtro dinámicamente (una vez, preservando selección actual)
  var mfEl=document.getElementById('exerciseMuscleFilter');
  if(mfEl && mfEl.options.length<=1){
    var muscles=Object.keys(MUSCLE_ICONS).sort();
    mfEl.innerHTML='<option value="">Grupo muscular</option>'+muscles.map(function(m){return '<option value="'+esc(m)+'">'+esc(m)+'</option>'}).join('');
  }
  var efEl=document.getElementById('exerciseEquipFilter');
  if(efEl && efEl.options.length<=1){
    efEl.innerHTML='<option value="">Equipamiento</option>'+EQUIPAMIENTO_OPCIONES.map(function(x){return '<option value="'+esc(x)+'">'+esc(x)+'</option>'}).join('');
  }
  var dfEl=document.getElementById('exerciseDiffFilter');
  if(dfEl && dfEl.options.length<=1){
    dfEl.innerHTML='<option value="">Dificultad</option>'+DIFICULTADES.map(function(x){return '<option value="'+esc(x)+'">'+esc(x)+'</option>'}).join('');
  }
  var cfEl=document.getElementById('exerciseCatFilter');
  if(cfEl && cfEl.options.length<=1){
    cfEl.innerHTML='<option value="">Categoría</option>'+CATEGORIAS_EJERCICIO.map(function(x){return '<option value="'+esc(x)+'">'+esc(x)+'</option>'}).join('');
  }

  var list=(state.ejercicios||[]).slice();
  if(q) list=list.filter(function(e){return (e.nombre+' '+e.grupoMuscular+' '+(e.equipamiento||'')).toLowerCase().indexOf(q)!==-1});
  if(mf) list=list.filter(function(e){return e.grupoMuscular===mf});
  if(ef) list=list.filter(function(e){return e.equipamiento===ef});
  if(df) list=list.filter(function(e){return e.dificultad===df});
  if(cf) list=list.filter(function(e){return e.categoria===cf});
  list.sort(function(a,b){return a.nombre.localeCompare(b.nombre)});

  var sub=document.getElementById('exerciseLibSub');
  if(sub) sub.textContent=(state.ejercicios||[]).length+' ejercicios en la biblioteca · '+(state.ejercicios||[]).filter(function(e){return e.activo!==false}).length+' activos';

  var c=document.getElementById('exerciseLibraryContainer'); if(!c) return;
  if(list.length===0){
    c.innerHTML='<div class="empty-state">'
      +'<div class="empty-icon"><svg class="icon"><use href="#i-dumbbell"></use></svg></div>'
      +'<p class="empty-msg">Sin ejercicios que coincidan.</p>'
      +'<button class="btn btn-primary btn-md" style="margin-top:14px" onclick="openExerciseModal()"><svg class="icon"><use href="#i-plus"></use></svg> Nuevo Ejercicio</button></div>';
    return;
  }
  c.innerHTML='<div class="routine-grid stagger">'+list.map(function(e){return exerciseCardHtml(e)}).join('')+'</div>';
}

function miniMuscleZoneSvg(muscleName){
  var zone=MUSCLE_ZONE[muscleName]||null;
  var neutral='#3A3742', hi='#FF6A3D';
  var cu=zone==='upper'?hi:neutral, cc=zone==='core'?hi:neutral, cl=zone==='lower'?hi:neutral;
  return '<svg viewBox="0 0 40 76" width="24" height="45" style="display:block" aria-hidden="true">'
    +'<circle cx="20" cy="8" r="6" fill="'+neutral+'"/>'
    +'<rect x="9" y="16" width="22" height="22" rx="8" fill="'+cu+'"/>'
    +'<rect x="12" y="39" width="16" height="12" rx="5" fill="'+cc+'"/>'
    +'<rect x="10" y="52" width="8" height="22" rx="4" fill="'+cl+'"/>'
    +'<rect x="22" y="52" width="8" height="22" rx="4" fill="'+cl+'"/>'
    +'</svg>';
}
function exerciseCardHtml(e){
  return '<div class="routine-card" onclick="openExerciseModal('+e.id+')" style="cursor:pointer'+(e.activo===false?';opacity:0.55':'')+'">'
    +'<div class="routine-card-accent"></div>'
    +'<div style="padding:16px 18px 14px">'
    +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'
    +'<span class="badge badge-'+diffColor(e.dificultad)+'">'+esc(e.dificultad||'Media')+'</span>'
    +(e.categoria?'<span class="badge badge-white">'+esc(e.categoria)+'</span>':'')
    +'<span class="badge badge-'+(e.activo===false?'gray':'green')+'">'+(e.activo===false?'Inactivo':'Activo')+'</span></div>'
    +'<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">'
    +'<div style="flex-shrink:0;overflow:hidden;width:32px;height:53px;display:flex;align-items:center;justify-content:center;background:var(--bg3);border-radius:8px;padding:3px" title="'+esc(e.grupoMuscular)+'">'+miniMuscleZoneSvg(e.grupoMuscular)+'</div>'
    +'<p style="font-weight:700;font-size:1rem;color:var(--text)">'+esc(e.nombre)+'</p></div>'
    +'<p class="text-xs text-muted" style="margin-bottom:10px"><svg class="icon" style="margin-right:5px"><use href="#i-hand-fist"></use></svg>'+esc(e.grupoMuscular)+(e.equipamiento?' · '+esc(e.equipamiento):'')+'</p>'
    +(e.descripcion?'<p class="text-xs text-muted" style="border-top:1px solid var(--line);padding-top:8px">'+esc(e.descripcion.slice(0,90))+(e.descripcion.length>90?'…':'')+'</p>':'')
    +'<div style="display:flex;gap:8px;margin-top:10px;justify-content:flex-end;flex-wrap:wrap" onclick="event.stopPropagation()">'
    +'<button class="btn btn-sm btn-outline" onclick="toggleExerciseActive('+e.id+')" title="'+(e.activo===false?'Activar':'Desactivar')+'"><svg class="icon"><use href="#i-'+(e.activo===false?'eye':'eye-slash')+'"></use></svg></button>'
    +'<button class="btn btn-sm btn-outline" onclick="openExerciseModal('+e.id+')" aria-label="Editar"><svg class="icon"><use href="#i-pen"></use></svg></button>'
    +'<button class="btn btn-sm btn-danger" onclick="deleteExercise('+e.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
    +'</div></div></div>';
}

var editId_ejercicio=null;
function openExerciseModal(id){
  id=id||null; editId_ejercicio=id;
  var e=id?state.ejercicios.find(function(x){return x.id===id}):{};
  var musculos=Object.keys(MUSCLE_ICONS).sort();
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+(id?'Editar Ejercicio':'Nuevo Ejercicio')+'</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Nombre *</label><input class="form-control" id="ef2-nombre" value="'+esc(e.nombre||'')+'" placeholder="Ej: Press de Banca"></div>'
    +'<div class="form-group"><label class="form-label">Grupo muscular *</label><select class="form-control" id="ef2-grupo">'
    +'<option value="">— Seleccionar —</option>'+musculos.map(function(m){return '<option'+((e.grupoMuscular===m)?' selected':'')+'>'+esc(m)+'</option>'}).join('')
    +'</select></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Músculos secundarios</label><select class="form-control" id="ef2-secundarios" multiple style="height:80px">'
    +musculos.map(function(m){return '<option value="'+esc(m)+'"'+((e.gruposSecundarios||[]).indexOf(m)!==-1?' selected':'')+'>'+esc(m)+'</option>'}).join('')
    +'</select></div>'
    +'<div class="grid-4" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Categoría</label><select class="form-control" id="ef2-categoria">'+CATEGORIAS_EJERCICIO.map(function(c){return '<option'+((e.categoria||'Fuerza')===c?' selected':'')+'>'+c+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group"><label class="form-label">Tipo de ejercicio</label><input class="form-control" id="ef2-tipo" value="'+esc(e.tipo||'')+'" placeholder="Compuesto, Aislado…"></div>'
    +'<div class="form-group"><label class="form-label">Equipamiento</label><select class="form-control" id="ef2-equipo"><option value="">— Sin definir —</option>'+EQUIPAMIENTO_OPCIONES.map(function(x){return '<option'+(e.equipamiento===x?' selected':'')+'>'+x+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group"><label class="form-label">Dificultad</label><select class="form-control" id="ef2-dificultad">'+DIFICULTADES.map(function(d){return '<option'+((e.dificultad||'Media')===d?' selected':'')+'>'+d+'</option>'}).join('')+'</select></div>'
    +'</div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Descripción</label><textarea class="form-control" id="ef2-descripcion" rows="2">'+esc(e.descripcion||'')+'</textarea></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Instrucciones</label><textarea class="form-control" id="ef2-instrucciones" rows="3">'+esc(e.instrucciones||'')+'</textarea></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Consejos</label><textarea class="form-control" id="ef2-consejos" rows="2">'+esc(e.consejos||'')+'</textarea></div>'
    +'<div class="form-group"><label class="form-label">Errores comunes</label><textarea class="form-control" id="ef2-errores" rows="2">'+esc(e.erroresComunes||'')+'</textarea></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Advertencias</label><textarea class="form-control" id="ef2-advertencias" rows="2">'+esc(e.advertencias||'')+'</textarea></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Imagen (URL, opcional)</label><input class="form-control" id="ef2-imagen" value="'+esc(e.imagen||'')+'" placeholder="https://…"></div>'
    +'<div class="form-group"><label class="form-label">Video (URL de YouTube, Vimeo, etc.)</label><input class="form-control" id="ef2-video" value="'+esc(e.video||'')+'" placeholder="https://youtube.com/…"></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label" style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="ef2-activo" '+(e.activo===false?'':'checked')+' style="width:auto"> Ejercicio activo (visible como sugerencia en el Constructor)</label></div>'
    +'<div id="ef2-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer">'
    +'<button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button>'
    +'<button class="btn btn-primary btn-md" onclick="saveExercise()"><svg class="icon"><use href="#i-'+(id?'floppy-disk':'plus')+'"></use></svg> '+(id?'Guardar Cambios':'Crear Ejercicio')
    +'</button></div></div>');
}

function saveExercise(){
  var nombre=gv('ef2-nombre'), grupo=gv('ef2-grupo');
  var errs=[];
  if(!nombre) errs.push('Nombre requerido');
  if(!grupo) errs.push('Selecciona un grupo muscular');
  var errEl=document.getElementById('ef2-err');
  if(errs.length){ if(errEl) errEl.textContent=errs.join(' · '); return; }
  var secSel=document.getElementById('ef2-secundarios');
  var secundarios=secSel?[].slice.call(secSel.selectedOptions).map(function(o){return o.value}):[];
  var data={
    nombre:nombre, grupoMuscular:grupo, gruposSecundarios:secundarios,
    categoria:gv('ef2-categoria'), tipo:gv('ef2-tipo'), equipamiento:gv('ef2-equipo'), dificultad:gv('ef2-dificultad'),
    descripcion:gv('ef2-descripcion'), instrucciones:gv('ef2-instrucciones'), consejos:gv('ef2-consejos'),
    advertencias:gv('ef2-advertencias'), erroresComunes:gv('ef2-errores'),
    imagen:gv('ef2-imagen'), video:gv('ef2-video'),
    activo:(document.getElementById('ef2-activo')||{checked:true}).checked
  };
  if(editId_ejercicio){
    state.ejercicios=state.ejercicios.map(function(x){return x.id===editId_ejercicio?Object.assign({},x,data):x});
    toast('Ejercicio actualizado ✓');
  } else {
    state.ejercicios.push(Object.assign({},data,{id:uid()}));
    toast('Ejercicio agregado a la biblioteca ✓');
  }
  saveState();
  closeModal();
  renderExerciseLibrary();
}

function toggleExerciseActive(id){
  var e=state.ejercicios.find(function(x){return x.id===id}); if(!e) return;
  e.activo = e.activo===false ? true : false;
  saveState();
  renderExerciseLibrary();
}

function deleteExercise(id){
  var e=state.ejercicios.find(function(x){return x.id===id});
  var nombre=e?e.nombre:'este ejercicio';
  showConfirm({
    title:'Eliminar ejercicio',
    message:'¿Seguro que quieres eliminar "'+nombre+'" de la biblioteca? Las rutinas que ya lo usan no se ven afectadas, solo dejará de aparecer como sugerencia. Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.ejercicios=state.ejercicios.filter(function(x){return x.id!==id});
      saveState();
      toast('Ejercicio eliminado','warn');
      renderExerciseLibrary();
    }
  });
}

