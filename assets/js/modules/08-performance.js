/* ============================================================
   08-performance.js
   Rendimiento: métricas y pizarra por atleta
   (líneas originales 2167-2399 de script.js)
   ============================================================ */

/* ══════════════════════════════════════════
   ROUTINES LIST (Ver tab)
══════════════════════════════════════════ */

/* ══════════════════════════════════════════
   RENDIMIENTO — pizarra por atleta
══════════════════════════════════════════ */
var _pizarraAthlete=null;
var _metricReturnTo=null;

function renderMetrics(){
  var search=(document.getElementById('rendSearch')||{value:''}).value.toLowerCase().trim();
  var cf=(document.getElementById('metricCatFilter')||{value:''}).value;
  var cfEl=document.getElementById('metricCatFilter');
  if(cfEl){
    var cats=[].concat(state.logsRendimiento.map(function(m){return m.categoria})).filter(function(v,i,a){return v && a.indexOf(v)===i});
    var cur=cfEl.value;
    cfEl.innerHTML='<option value="">Todas las categorías</option>'+cats.map(function(c){return '<option'+(cur===c?' selected':'')+'>'+esc(c)+'</option>'}).join('');
  }
  var totalMetricas=state.logsRendimiento.length, totalNotas=(state.anotaciones||[]).length;
  var sub=document.getElementById('rendSub'); if(sub) sub.textContent=totalMetricas+' métricas · '+totalNotas+' anotaciones';

  var list=state.atletas.filter(function(a){
    if(search && (a.nombre+' '+a.apellido).toLowerCase().indexOf(search)===-1) return false;
    if(cf){
      var has=state.logsRendimiento.some(function(m){return m.atletaId===a.id && m.categoria===cf});
      if(!has) return false;
    }
    return true;
  });

  var c=document.getElementById('metricsContainer'); if(!c) return;
  if(list.length===0){c.innerHTML='<div class="empty-state"><div class="empty-icon"><svg class="icon"><use href="#i-chart-line"></use></svg></div><p class="empty-msg">Sin atletas que coincidan con la búsqueda.</p></div>';return}
  c.innerHTML='<div class="grid-3 pizarra-grid">'+list.map(pizarraCardHtml).join('')+'</div>';
}

/* Combina métricas + anotaciones de un atleta en una sola línea de tiempo, más reciente primero */
function pizarraEntries(atletaId){
  var entries=[];
  state.logsRendimiento.filter(function(m){return m.atletaId===atletaId}).forEach(function(m){
    entries.push({type:'metrica', ts:m.id, fecha:m.fecha, data:m});
  });
  (state.anotaciones||[]).filter(function(n){return n.atletaId===atletaId}).forEach(function(n){
    entries.push({type:'nota', ts:n.id, fecha:n.fecha, data:n});
  });
  entries.sort(function(x,y){return y.ts-x.ts});
  return entries;
}

function pizarraCardHtml(a){
  var entries=pizarraEntries(a.id);
  var last=entries[0];
  var preview = last
    ? (last.type==='metrica'
        ? '<svg class="icon" style="color:var(--coral2);margin-right:5px"><use href="#i-chart-line"></use></svg>'+esc(last.data.metrica)+': '+last.data.valor+' '+esc(last.data.unidad)
        : '<svg class="icon" style="color:var(--text4);margin-right:5px"><use href="#i-note-sticky"></use></svg>'+esc((last.data.texto||'').slice(0,54))+((last.data.texto||'').length>54?'…':''))
    : 'Sin registros aún';
  var lastDate = last ? last.fecha : '—';

  // Último valor por categoría (vista rápida)
  var cats={};
  state.logsRendimiento.filter(function(m){return m.atletaId===a.id}).forEach(function(m){
    if(!cats[m.categoria] || m.id>cats[m.categoria].id) cats[m.categoria]=m;
  });
  var catKeys=Object.keys(cats).filter(Boolean).slice(0,3);

  return '<div class="athlete-card pizarra-card" onclick="openPizarra('+a.id+')">'
    +'<div class="athlete-card-top"></div>'
    +'<div class="athlete-card-body">'
    +'<div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:10px">'
    +avatarHtml(a.nombre+' '+a.apellido,44)
    +'<div style="flex:1;overflow:hidden">'
    +'<p style="font-weight:700;font-size:0.92rem;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(a.nombre)+' '+esc(a.apellido)+'</p>'
    +'<p class="text-xs text-muted mt-4">'+esc(a.deporte)+'</p>'
    +'</div></div>'
    +(catKeys.length>0
      ?'<div class="athlete-mini-stats" style="grid-template-columns:repeat('+catKeys.length+',1fr)">'+catKeys.map(function(k){
          var m=cats[k];
          return '<div class="mini-stat"><div class="mini-stat-label">'+esc(k)+'</div><div class="mini-stat-val">'+m.valor+'<span style="font-size:0.58rem;color:var(--text4)"> '+esc(m.unidad)+'</span></div></div>';
        }).join('')+'</div>'
      :'<p class="text-xs text-muted" style="padding:4px 0 10px">Sin métricas registradas</p>')
    +'<div class="pizarra-preview">'
    +'<span class="pizarra-preview-text">'+preview+'</span>'
    +'<span class="pizarra-preview-date">'+esc(lastDate)+'</span>'
    +'</div>'
    +'</div></div>';
}

function openPizarra(atletaId){
  _pizarraAthlete=atletaId;
  var a=state.atletas.find(function(x){return x.id===atletaId}); if(!a) return;
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+esc(a.nombre)+' '+esc(a.apellido)+' · Pizarra</h2><button class="modal-close" onclick="_pizarraAthlete=null;closeModal();renderMetrics()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div class="pizarra-actions">'
    +'<button class="btn btn-sm btn-outline" onclick="openMetricModal('+a.id+')"><svg class="icon"><use href="#i-chart-line"></use></svg> Registrar Métrica</button>'
    +'<button class="btn btn-sm btn-primary" onclick="showAnotacionForm()"><svg class="icon"><use href="#i-note-sticky"></use></svg> Agregar Anotación</button>'
    +'</div>'
    +'<div id="anotacionFormArea"></div>'
    +'<div id="pizarraTimeline"></div>'
    +'</div>');
  renderPizarraTimeline();
}

function renderPizarraTimeline(){
  var box=document.getElementById('pizarraTimeline'); if(!box || _pizarraAthlete==null) return;
  var entries=pizarraEntries(_pizarraAthlete);
  if(entries.length===0){
    box.innerHTML='<div class="empty-state" style="padding:24px 0"><div class="empty-icon"><svg class="icon"><use href="#i-clipboard"></use></svg></div><p class="empty-msg">Sin registros aún. Agrega una métrica o una anotación.</p></div>';
    return;
  }
  box.innerHTML='<div class="timeline">'+entries.map(function(e){
    if(e.type==='metrica'){
      var m=e.data;
      return '<div class="timeline-item">'
        +'<div class="timeline-icon timeline-icon-metric"><svg class="icon"><use href="#i-chart-line"></use></svg></div>'
        +'<div class="timeline-body">'
        +'<div class="timeline-head"><span class="timeline-title">'+esc(m.metrica)+'</span>'+(m.categoria?'<span class="badge badge-blue">'+esc(m.categoria)+'</span>':'')+'</div>'
        +'<p class="timeline-value">'+m.valor+' <span style="font-size:0.7rem;color:var(--text3)">'+esc(m.unidad)+'</span></p>'
        +(m.notas?'<p class="timeline-notes">'+esc(m.notas)+'</p>':'')
        +'<div class="timeline-foot"><span class="timeline-date"><svg class="icon" style="margin-right:4px"><use href="#i-calendar"></use></svg>'+esc(m.fecha)+'</span><button class="timeline-del" onclick="deleteMetric('+m.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"></use></svg></button></div>'
        +'</div></div>';
    } else {
      var n=e.data;
      return '<div class="timeline-item">'
        +'<div class="timeline-icon timeline-icon-note"><svg class="icon"><use href="#i-note-sticky"></use></svg></div>'
        +'<div class="timeline-body">'
        +'<div class="timeline-head"><span class="timeline-title">Anotación</span></div>'
        +'<p class="timeline-notes" style="color:var(--text2)">'+esc(n.texto).replace(/\n/g,'<br>')+'</p>'
        +'<div class="timeline-foot"><span class="timeline-date"><svg class="icon" style="margin-right:4px"><use href="#i-clock"></use></svg>'+esc(n.fecha)+' · '+esc(n.hora)+'</span><button class="timeline-del" onclick="deleteAnotacion('+n.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"></use></svg></button></div>'
        +'</div></div>';
    }
  }).join('')+'</div>';
}

function showAnotacionForm(){
  var area=document.getElementById('anotacionFormArea'); if(!area) return;
  if(area.innerHTML.trim()){ area.innerHTML=''; return; }
  area.innerHTML='<div class="anotacion-form">'
    +'<textarea class="form-control" id="anotacionTexto" rows="3" placeholder="Escribe una anotación: técnica, ánimo, molestias, observaciones del entrenamiento…"></textarea>'
    +'<div class="mc-form-actions">'
    +'<button class="mc-form-save" onclick="saveAnotacion()"><svg class="icon" style="margin-right:5px"><use href="#i-check"></use></svg>Guardar</button>'
    +'<button class="mc-form-cancel" onclick="showAnotacionForm()">Cancelar</button>'
    +'</div></div>';
  setTimeout(function(){ var ta=document.getElementById('anotacionTexto'); if(ta) ta.focus(); },50);
}

function saveAnotacion(){
  if(_pizarraAthlete==null) return;
  var texto=(document.getElementById('anotacionTexto')||{value:''}).value.trim();
  if(!texto){ toast('Escribe algo primero','warn'); return; }
  var a=state.atletas.find(function(x){return x.id===_pizarraAthlete});
  state.anotaciones.push({id:uid(), atletaId:_pizarraAthlete, atletaNombre:a?(a.nombre+' '+a.apellido):'', texto:texto, fecha:today(), hora:new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})});
  saveState();
  var area=document.getElementById('anotacionFormArea'); if(area) area.innerHTML='';
  renderPizarraTimeline();
  toast('Anotación guardada ✓');
}

function deleteAnotacion(id){
  showConfirm({
    title:'Eliminar anotación',
    message:'¿Seguro que quieres eliminar esta anotación? Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.anotaciones=state.anotaciones.filter(function(n){return n.id!==id});
      saveState();
      renderPizarraTimeline();
      toast('Anotación eliminada','warn');
    }
  });
}

function deleteMetric(id){
  showConfirm({
    title:'Eliminar métrica',
    message:'¿Seguro que quieres eliminar este registro de métrica? Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.logsRendimiento=state.logsRendimiento.filter(function(m){return m.id!==id});
      saveState();
      toast('Métrica eliminada','warn');
      if(_pizarraAthlete!=null) renderPizarraTimeline();
    }
  });
}

function openMetricModal(atletaId){
  _metricReturnTo = (atletaId!==undefined && atletaId!==null) ? atletaId : null;
  var closeAction = _metricReturnTo!=null ? ('openPizarra('+_metricReturnTo+')') : 'closeModal()';
  showModal('<div class="modal">'
    +'<div class="modal-header"><h2 class="modal-title">Registrar Métrica</h2><button class="modal-close" onclick="'+closeAction+'" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Atleta *</label><select class="form-control" id="mf-atletaId"'+(_metricReturnTo!=null?' disabled':'')+'>'
    +'<option value="">— Seleccionar —</option>'
    +state.atletas.map(function(a){return '<option value="'+a.id+'"'+(_metricReturnTo===a.id?' selected':'')+'>'+esc(a.nombre)+' '+esc(a.apellido)+'</option>'}).join('')
    +'</select></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Métrica *</label><select class="form-control" id="mf-metrica" onchange="updMetricUnit()">'
    +METRICAS.map(function(m){return '<option value="'+esc(m.valor)+'" data-u="'+esc(m.unidad)+'" data-c="'+esc(m.cat)+'">'+esc(m.valor)+'</option>'}).join('')
    +'</select></div>'
    +'<div class="form-group"><label class="form-label">Nombre personalizado</label><input class="form-control" id="mf-custom" placeholder="Solo si seleccionas Personalizado"></div></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Valor *</label><input class="form-control" type="number" step="0.01" id="mf-valor"></div>'
    +'<div class="form-group"><label class="form-label">Unidad</label><input class="form-control" id="mf-unidad"></div></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Fecha</label><input class="form-control" type="date" id="mf-fecha" value="'+today()+'"></div>'
    +'<div class="form-group"><label class="form-label">Categoría</label><input class="form-control" id="mf-cat" readonly></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Notas</label><input class="form-control" id="mf-notas"></div>'
    +'<div id="mf-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost btn-md" onclick="'+closeAction+'">Cancelar</button><button class="btn btn-primary btn-md" onclick="saveMetric()"><svg class="icon"><use href="#i-plus"></use></svg> Registrar</button></div>'
    +'</div>');
  updMetricUnit();
}

function updMetricUnit(){
  var sel=document.getElementById('mf-metrica');if(!sel) return;
  var opt=sel.selectedOptions[0];
  var u=document.getElementById('mf-unidad');var ct=document.getElementById('mf-cat');
  if(u) u.value=opt?opt.dataset.u||'':'';
  if(ct) ct.value=opt?opt.dataset.c||'':'';
}

function saveMetric(){
  if(!gv('mf-atletaId')){document.getElementById('mf-err').textContent='Selecciona un atleta';return}
  var atletaId=+gv('mf-atletaId');var a=state.atletas.find(function(x){return x.id===atletaId});
  var ms=gv('mf-metrica');var metrica=(ms==='Personalizado'&&gv('mf-custom'))?gv('mf-custom'):ms;
  var valor=parseFloat((document.getElementById('mf-valor')||{value:''}).value);
  if(isNaN(valor)){document.getElementById('mf-err').textContent='Valor requerido';return}
  state.logsRendimiento.push({id:uid(),atletaId:atletaId,atletaNombre:a.nombre+' '+a.apellido,metrica:metrica,valor:valor,unidad:gv('mf-unidad'),fecha:gv('mf-fecha'),notas:gv('mf-notas'),categoria:gv('mf-cat')});
  saveState();
  toast('Métrica registrada ✓');
  if(_metricReturnTo!=null){ openPizarra(_metricReturnTo); } else { closeModal(); renderMetrics(); }
}

