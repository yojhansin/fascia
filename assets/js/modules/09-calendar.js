/* ============================================================
   09-calendar.js
   Calendario de eventos — módulo rediseñado (SaaS premium):
   calendario mensual + agenda lateral del día seleccionado +
   dashboard de estadísticas. Reutiliza state.eventos, TIPO_EVENTO,
   EVENT_COLORS, calDate, uid(), gv(), showModal()/showConfirm()
   y el resto de la lógica original — no se cambia el modelo de datos.
   ============================================================ */

/* ════════════════════════════
   ESTADO LOCAL DEL CALENDARIO
   (solo UI: día seleccionado y filtros — no toca state.eventos)
════════════════════════════ */
var calSelectedDay=null;
var calFilterTipo='';
var calFilterQuery='';

function calEventsFiltered(){
  return state.eventos.filter(function(e){
    if(calFilterTipo && e.tipo!==calFilterTipo) return false;
    if(calFilterQuery){
      var q=calFilterQuery.toLowerCase();
      var hay=(e.titulo||'').toLowerCase().indexOf(q)>-1
        ||(e.lugar||'').toLowerCase().indexOf(q)>-1
        ||(e.notas||'').toLowerCase().indexOf(q)>-1;
      if(!hay) return false;
    }
    return true;
  });
}

/* ════════════════════════════
   CALENDARIO — render principal
════════════════════════════ */
function renderCalendar(){
  var c=document.getElementById('calendarContainer');if(!c) return;
  var today_=today();
  if(!calSelectedDay) calSelectedDay=today_;
  var yr=calDate.getFullYear(),mn=calDate.getMonth();
  var monthStr=new Date(yr,mn,1).toLocaleDateString('es-CL',{month:'long',year:'numeric'});
  var firstDay=new Date(yr,mn,1).getDay();
  var daysInMonth=new Date(yr,mn+1,0).getDate();
  var days=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
  var evsAll=calEventsFiltered();

  var toolbar='<div class="card cal-toolbar">'
    +'<div class="cal-toolbar-nav">'
    +'<button class="btn btn-secondary btn-sm" onclick="prevMonth()" aria-label="Mes anterior"><svg class="icon" aria-hidden="true"><use href="#i-chevron-left"></use></svg></button>'
    +'<span class="cal-month">'+monthStr+'</span>'
    +'<button class="btn btn-secondary btn-sm" onclick="nextMonth()" aria-label="Mes siguiente"><svg class="icon" aria-hidden="true"><use href="#i-chevron-right"></use></svg></button>'
    +'<button class="btn btn-ghost btn-sm" onclick="calGoToday()">Hoy</button>'
    +'</div>'
    +'<div class="cal-toolbar-filters">'
    +'<div class="search-wrap" style="min-width:190px"><svg class="icon si"><use href="#i-magnifying-glass"></use></svg><input type="text" class="form-control" placeholder="Buscar eventos…" value="'+esc(calFilterQuery)+'" oninput="calSetQuery(this.value)"></div>'
    +'<select class="form-control" onchange="calSetTipo(this.value)">'
    +'<option value=""'+(calFilterTipo===''?' selected':'')+'>Todas las categorías</option>'
    +TIPO_EVENTO.map(function(t){return '<option value="'+t+'"'+(calFilterTipo===t?' selected':'')+'>'+t+'</option>'}).join('')
    +'</select>'
    +'</div></div>';

  var monthCard='<div class="card cal-month-card"><div class="cal-grid">'
    +days.map(function(d){return '<div class="cal-day-name">'+d+'</div>'}).join('')
    +Array(firstDay).fill('').map(function(){return '<div class="cal-day empty"></div>'}).join('');
  for(var d=1;d<=daysInMonth;d++){
    var ds=yr+'-'+String(mn+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    var evs=evsAll.filter(function(e){return e.fecha===ds});
    var isToday=ds===today_;
    var isSel=ds===calSelectedDay;
    monthCard+='<div class="cal-day'+(isToday?' today':'')+(isSel?' selected':'')+'" onclick="selectCalDay(\''+ds+'\')" role="button" tabindex="0" aria-label="'+ds+', '+evs.length+' eventos">'
      +'<div class="cal-day-num">'+d+'</div>';
    if(evs.length){
      monthCard+=evs.slice(0,2).map(function(e){
        var bc=EVENT_COLORS[e.tipo]||'var(--coral)';
        return '<div class="cal-event" style="background:'+bc+'20;color:'+bc+'">'+esc(e.titulo)+'</div>';
      }).join('');
      if(evs.length>2) monthCard+='<div class="cal-event" style="color:var(--text3)">+'+(evs.length-2)+' más</div>';
    }
    monthCard+='</div>';
  }
  monthCard+='</div></div>';

  var layout='<div class="cal-layout">'
    +'<div class="cal-main-col">'+toolbar+monthCard+'</div>'
    +'<aside class="cal-agenda-col"><div class="card cal-agenda-card" id="calAgendaPanel"></div></aside>'
    +'</div>';

  c.innerHTML=layout;
  renderCalAgenda();
}

/* ════════════════════════════
   PANEL LATERAL — agenda del día seleccionado
════════════════════════════ */
function selectCalDay(ds){
  calSelectedDay=ds;
  document.querySelectorAll('.cal-day').forEach(function(el){el.classList.remove('selected')});
  renderCalendar();
}
function calGoToday(){calDate=new Date();calSelectedDay=today();renderCalendar()}
function calSetQuery(v){calFilterQuery=v;renderCalendar()}
function calSetTipo(v){calFilterTipo=v;renderCalendar()}

function renderCalAgenda(){
  var p=document.getElementById('calAgendaPanel');if(!p) return;
  var ds=calSelectedDay;
  var evs=calEventsFiltered().filter(function(e){return e.fecha===ds}).sort(function(a,b){return (a.hora||'').localeCompare(b.hora||'')});
  var dateLabel=new Date(ds+'T00:00').toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'});
  var html='<div><p class="cal-agenda-date">'+dateLabel+'</p>'
    +'<p class="cal-agenda-count">'+evs.length+' actividad'+(evs.length===1?'':'es')+'</p></div>';
  if(evs.length===0){
    html+='<div class="cal-agenda-empty"><svg class="icon" aria-hidden="true"><use href="#i-calendar-day"></use></svg>Sin actividades para este día.</div>';
  }else{
    html+=evs.map(function(e){
      var bc=EVENT_COLORS[e.tipo]||'var(--coral)';
      return '<div class="cal-agenda-item" style="border-left-color:'+bc+'" onclick="openEventDetail('+e.id+')">'
        +'<div class="cal-agenda-item-top"><span class="cal-agenda-time">'+e.hora+'</span><span class="badge badge-'+eventColor(e.tipo)+'">'+e.tipo+'</span></div>'
        +'<p class="cal-agenda-title">'+esc(e.titulo)+'</p>'
        +'<div class="cal-agenda-meta"><svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg> '+e.duracion+' min'
        +(e.lugar?' &nbsp;·&nbsp; <svg class="icon" aria-hidden="true"><use href="#i-location-dot"></use></svg> '+esc(e.lugar):'')+'</div>'
        +'</div>';
    }).join('');
  }
  html+='<button class="btn btn-primary btn-md" style="width:100%;justify-content:center;margin-top:4px" onclick="openEventModal(\''+ds+'\')"><svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg> Nuevo evento este día</button>';
  p.innerHTML=html;
}

/* ════════════════════════════
   NAVEGACIÓN DE MES
════════════════════════════ */
function prevMonth(){calDate.setMonth(calDate.getMonth()-1);renderCalendar()}
function nextMonth(){calDate.setMonth(calDate.getMonth()+1);renderCalendar()}

/* ════════════════════════════
   ELIMINAR EVENTO (lógica original, intacta)
════════════════════════════ */
function deleteEvent(id){
  showConfirm({
    title:'Eliminar evento',
    message:'¿Seguro que quieres eliminar este evento del calendario? Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.eventos=state.eventos.filter(function(e){return e.id!==id});
      saveState();
      toast('Evento eliminado','warn');closeModal();renderCalendar();
    }
  });
}

/* Listado simple de eventos de un día (fallback accesible, ya no es
   el flujo principal de clic — ahora el clic en un día selecciona
   y muestra la agenda en el panel lateral). Se conserva por si algo
   más del sistema la invoca. */
function openDayEvents(ds){
  selectCalDay(ds);
}

/* ════════════════════════════
   PANEL DE EVENTO — detalle elegante (slide-panel), ver/editar/eliminar
════════════════════════════ */
function openEventDetail(id){
  var e=state.eventos.find(function(x){return x.id===id});
  if(!e) return;
  var bc=EVENT_COLORS[e.tipo]||'var(--coral)';
  var atletaNames=(e.atletaIds||[]).map(function(aid){
    var a=state.atletas.find(function(x){return x.id===aid});
    return a?esc(a.nombre)+' '+esc(a.apellido):null;
  }).filter(Boolean);
  showModal('<div class="modal modal-panel">'
    +'<div class="modal-header"><h2 class="modal-title">'+esc(e.titulo)+'</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div style="display:flex;align-items:center;gap:8px;margin-bottom:16px">'
    +'<span class="badge badge-'+eventColor(e.tipo)+'">'+e.tipo+'</span>'
    +'<span class="text-xs text-muted">'+e.fecha+' · '+e.hora+' · '+e.duracion+' min</span></div>'
    +(e.lugar?'<p class="text-sm" style="margin-bottom:10px"><svg class="icon" style="color:'+bc+';margin-right:6px" aria-hidden="true"><use href="#i-location-dot"></use></svg>'+esc(e.lugar)+'</p>':'')
    +(atletaNames.length?'<p class="text-sm" style="margin-bottom:10px"><svg class="icon" style="color:'+bc+';margin-right:6px" aria-hidden="true"><use href="#i-users"></use></svg>'+atletaNames.join(', ')+'</p>':'')
    +(e.notas?'<p class="text-sm text-muted" style="margin-bottom:10px">'+esc(e.notas)+'</p>':'')
    +'<div class="modal-footer">'
    +'<button class="btn btn-danger btn-md" onclick="deleteEvent('+e.id+')"><svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg> Eliminar</button>'
    +'<button class="btn btn-primary btn-md" onclick="closeModal();openEventModal(null,'+e.id+')"><svg class="icon" aria-hidden="true"><use href="#i-pen"></use></svg> Editar</button>'
    +'</div></div>');
}

/* ════════════════════════════
   CREAR / EDITAR EVENTO
   (misma lógica original de creación; se agrega modo edición
   pasando editId, necesario para que el panel de detalle pueda
   editar sin romper el flujo de "Nuevo Evento" existente)
════════════════════════════ */
function openEventModal(preDate,editId){
  preDate=preDate||null;
  var ev=editId?state.eventos.find(function(x){return x.id===editId}):null;
  showModal('<div class="modal modal-panel">'
    +'<div class="modal-header"><h2 class="modal-title">'+(ev?'Editar Evento':'Nuevo Evento')+'</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Título *</label><input class="form-control" id="ef-titulo" placeholder="Ej: Sesión potencia - Diego" value="'+(ev?esc(ev.titulo):'')+'"></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Tipo</label><select class="form-control" id="ef-tipo">'+TIPO_EVENTO.map(function(t){return '<option'+(ev&&ev.tipo===t?' selected':'')+'>'+t+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group"><label class="form-label">Lugar</label><input class="form-control" id="ef-lugar" placeholder="Gimnasio, Cancha…" value="'+(ev&&ev.lugar?esc(ev.lugar):'')+'"></div></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Fecha</label><input class="form-control" type="date" id="ef-fecha" value="'+(ev?ev.fecha:(preDate||today()))+'"></div>'
    +'<div class="form-group"><label class="form-label">Hora</label><input class="form-control" type="time" id="ef-hora" value="'+(ev?ev.hora:'09:00')+'"></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Duración (min)</label><input class="form-control" type="number" id="ef-duracion" value="'+(ev?ev.duracion:60)+'"></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Atletas</label><select class="form-control" id="ef-atletas" multiple style="height:80px">'
    +state.atletas.map(function(a){return '<option value="'+a.id+'"'+(ev&&(ev.atletaIds||[]).indexOf(a.id)>-1?' selected':'')+'>'+esc(a.nombre)+' '+esc(a.apellido)+'</option>'}).join('')
    +'</select></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Notas</label><input class="form-control" id="ef-notas" value="'+(ev&&ev.notas?esc(ev.notas):'')+'"></div>'
    +'<div id="ef-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button><button class="btn btn-primary btn-md" onclick="saveEvent('+(ev?ev.id:'null')+')"><svg class="icon"><use href="#i-'+(ev?'check':'plus')+'"></use></svg> '+(ev?'Guardar':'Agregar')+'</button></div></div>');
}

function saveEvent(editId){
  if(!gv('ef-titulo')){document.getElementById('ef-err').textContent='Título requerido';return}
  var sel=document.getElementById('ef-atletas');
  var ids=sel?[].slice.call(sel.selectedOptions).map(function(o){return +o.value}):[];
  var tipo=gv('ef-tipo');
  var data={titulo:gv('ef-titulo'),tipo:tipo,lugar:gv('ef-lugar'),fecha:gv('ef-fecha'),hora:gv('ef-hora'),duracion:+(document.getElementById('ef-duracion')||{value:60}).value||60,notas:gv('ef-notas'),atletaIds:ids,color:EVENT_COLORS[tipo]||'var(--coral)'};
  if(editId){
    var idx=state.eventos.findIndex(function(x){return x.id===editId});
    if(idx>-1) state.eventos[idx]=Object.assign({},state.eventos[idx],data);
    toast('Evento actualizado ✓');
  }else{
    state.eventos.push(Object.assign({id:uid()},data));
    toast('Evento creado ✓');
  }
  saveState();closeModal();renderCalendar();
}
