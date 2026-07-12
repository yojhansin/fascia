/* ============================================================
   03-dashboard.js
   Vista Dashboard
   (líneas originales 354-451 de script.js)
   ============================================================ */

/* ════════════════════════════
   DASHBOARD
════════════════════════════ */
function renderDashboard(){
  var today_=today();
  var todayEvents=state.eventos.filter(function(e){return e.fecha===today_});
  var paid=state.pagos.filter(function(p){return p.estado==='Pagado'}).reduce(function(s,p){return s+p.monto},0);
  var pending=state.pagos.filter(function(p){return p.estado==='Pendiente'||p.estado==='Vencido'}).length;
  var active=state.atletas.filter(function(a){return a.estado==='Activo'}).length;
  var injured=state.atletas.filter(function(a){return a.estado==='Lesionado'}).length;
  var uniqueSports=[...new Set(state.atletas.map(function(a){return a.deporte}))].filter(Boolean);

  var dEl=document.getElementById('dashDate');
  if(dEl) dEl.innerHTML=new Date().toLocaleDateString('es-CL',{weekday:'long',year:'numeric',month:'long',day:'numeric'})
    +(todayEvents.length?' &nbsp;<span style="color:var(--coral2)">· '+todayEvents.length+' sesión'+(todayEvents.length>1?'es':'')+' hoy</span>':'');

  renderDashHero(today_);

  var stats=[
    {l:'Atletas Activos',v:active,s:injured?injured+' lesionados':'Sin lesiones',i:'fa-users',accent:true},
    {l:'Rutinas Activas',v:state.rutinas.filter(function(r){return r.activa}).length,s:state.rutinas.length+' en total',i:'fa-clipboard-list'},
    {l:'Sesiones Hoy',v:todayEvents.length,s:'en agenda',i:'fa-calendar-days',accent:true},
    {l:'Cobrado',v:fmt(paid),s:pending+' por cobrar',i:'fa-credit-card'},
    {l:'Métricas',v:state.logsRendimiento.length,s:'registros totales',i:'fa-chart-line'},
    {l:'Deportes',v:uniqueSports.length,s:'disciplinas',i:'fa-medal'}
  ];
  var sEl=document.getElementById('dashStats');
  if(sEl) sEl.innerHTML=stats.map(function(s){
    return '<div class="dash-stat-card'+(s.accent?' accent':'')+'">'
      +(s.i?'<div class="dash-stat-top"><span class="dash-stat-icon"><svg class="icon"><use href="#i-'+s.i.replace('fa-','')+'"></use></svg></span><span class="dash-stat-label">'+s.l+'</span></div>':'<div class="dash-stat-top"><span class="dash-stat-label">'+s.l+'</span></div>')
      +'<div class="dash-stat-value">'+esc(String(s.v))+'</div>'
      +(s.s?'<div class="dash-stat-sub">'+esc(s.s)+'</div>':'')
      +'</div>';
  }).join('');

  // Sports
  var sportData=uniqueSports.map(function(d){return{d:d,n:state.atletas.filter(function(a){return a.deporte===d}).length}}).sort(function(a,b){return b.n-a.n});
  var maxN=Math.max.apply(null,sportData.map(function(x){return x.n}).concat([1]));
  var spEl=document.getElementById('dashSports');
  if(spEl) spEl.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">'
    +'<p style="font-family:var(--font-display);font-size:1rem;color:var(--text);letter-spacing:0.06em;text-transform:uppercase">Distribución por Deporte</p>'
    +'<button class="btn btn-ghost btn-sm" onclick="navigate(\'atletas\')" style="color:var(--coral2)">Ver →</button>'
    +'</div>'
    +(sportData.length===0?'<p class="text-muted text-sm">Sin atletas registrados.</p>':'')
    +sportData.map(function(x){
      return '<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;margin-bottom:6px">'
        +'<span class="text-sm" style="color:var(--text2)">'+esc(x.d)+'</span>'
        +'<span style="font-family:var(--font-display);font-size:0.9rem;color:var(--coral2)">'+x.n+'</span></div>'
        +'<div class="progress-bar"><div class="progress-fill" style="width:'+Math.round(x.n/maxN*100)+'%"></div></div></div>';
    }).join('');

  // Schedule
  var upcoming=state.eventos.filter(function(e){return e.fecha>=today_}).sort(function(a,b){return a.fecha.localeCompare(b.fecha)}).slice(0,5);
  var schEl=document.getElementById('dashSchedule');
  if(schEl) schEl.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">'
    +'<p style="font-family:var(--font-display);font-size:1rem;color:var(--text);letter-spacing:0.06em;text-transform:uppercase">Agenda Próxima</p>'
    +'<button class="btn btn-ghost btn-sm" onclick="navigate(\'calendario\')" style="color:var(--coral2)">Ver →</button>'
    +'</div>'
    +(upcoming.length===0?'<p class="text-muted text-sm">Sin eventos próximos.</p>':'')
    +upcoming.map(function(e){
      var bc=EVENT_COLORS[e.tipo]||'var(--coral)';
      return '<div style="display:flex;gap:12px;padding:10px 12px;background:var(--bg3);border-radius:10px;border-left:3px solid '+bc+';margin-bottom:8px">'
        +'<div style="flex:1"><p style="font-weight:600;font-size:0.85rem;color:var(--text)">'+esc(e.titulo)+'</p>'
        +'<p class="text-xs text-muted mt-4">'+(e.fecha===today_?'Hoy':e.fecha)+' · '+e.hora+' · '+e.duracion+'min</p>'
        +(e.lugar?'<p class="text-xs text-muted"><svg class="icon" style="margin-right:4px"><use href="#i-location-dot"></use></svg>'+esc(e.lugar)+'</p>':'')
        +'</div><span class="badge badge-'+eventColor(e.tipo)+'">'+e.tipo+'</span></div>';
    }).join('');

  // Roster
  var rEl=document.getElementById('dashRoster');
  if(rEl) rEl.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">'
    +'<p style="font-family:var(--font-display);font-size:1rem;color:var(--text);letter-spacing:0.06em;text-transform:uppercase">Plantel</p>'
    +'<button class="btn btn-ghost btn-sm" onclick="navigate(\'atletas\')" style="color:var(--coral2)">Gestionar →</button>'
    +'</div>'
    +state.atletas.slice(0,6).map(function(a,i){
      return '<div style="display:flex;align-items:center;gap:12px;padding:10px 0;'+(i<Math.min(state.atletas.length,6)-1?'border-bottom:1px solid var(--line)':'')+'">'
        +avatarHtml(a.nombre+' '+a.apellido,34)
        +'<div style="flex:1"><p style="font-weight:600;font-size:0.85rem;color:var(--text)">'+esc(a.nombre)+' '+esc(a.apellido)+'</p>'
        +'<p class="text-xs text-muted">'+esc(a.deporte)+(a.posicion?' · '+esc(a.posicion):'')+'</p></div>'
        +'<span class="badge badge-'+statusColor(a.estado)+'">'+a.estado+'</span></div>';
    }).join('');

  // Metrics
  var last=[].concat(state.logsRendimiento).reverse().slice(0,5);
  var mEl=document.getElementById('dashMetrics');
  if(mEl) mEl.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">'
    +'<p style="font-family:var(--font-display);font-size:1rem;color:var(--text);letter-spacing:0.06em;text-transform:uppercase">Últimas Métricas</p>'
    +'<button class="btn btn-ghost btn-sm" onclick="navigate(\'rendimiento\')" style="color:var(--coral2)">Ver →</button>'
    +'</div>'
    +(last.length===0?'<p class="text-muted text-sm">Sin registros.</p>':'')
    +last.map(function(m,i){
      return '<div style="padding:10px 0;'+(i<last.length-1?'border-bottom:1px solid var(--line)':'')+'">'
        +'<div style="display:flex;justify-content:space-between;align-items:center">'
        +'<span style="font-size:0.83rem;color:var(--text);font-weight:600">'+esc(m.metrica)+'</span>'
        +'<span style="font-family:var(--font-display);font-size:1rem;color:var(--coral2)">'+m.valor+'<span style="font-size:0.7rem;color:var(--text3);margin-left:3px">'+esc(m.unidad)+'</span></span>'
        +'</div><p class="text-xs text-muted">'+esc(m.atletaNombre)+' · '+m.fecha+'</p></div>';
    }).join('');
}

/* ════════════════════════════
   DASHBOARD HERO
   Card de gráfico (sesiones de la semana) + card de plan,
   al estilo del panel de referencia (naranja/violeta, cifra
   grande + variación, tarjeta de acciones rápidas).
════════════════════════════ */
var _dashChartInstance=null;
function renderDashHero(today_){
  var DAY_MS=86400000;
  var baseDate=new Date(today_+'T00:00:00');
  var labels=[],counts=[];
  for(var i=6;i>=0;i--){
    var d=new Date(baseDate.getTime()-i*DAY_MS);
    var iso=d.toISOString().split('T')[0];
    var n=state.eventos.filter(function(e){return e.fecha===iso}).length;
    labels.push(d.toLocaleDateString('es-CL',{weekday:'short'}).replace('.','').slice(0,3));
    counts.push(n);
  }
  var thisWeek=counts.reduce(function(a,b){return a+b},0);
  var prevCounts=[];
  for(var j=13;j>=7;j--){
    var d2=new Date(baseDate.getTime()-j*DAY_MS);
    var iso2=d2.toISOString().split('T')[0];
    prevCounts.push(state.eventos.filter(function(e){return e.fecha===iso2}).length);
  }
  var prevWeek=prevCounts.reduce(function(a,b){return a+b},0);
  var change=prevWeek===0?(thisWeek>0?100:0):Math.round((thisWeek-prevWeek)/prevWeek*100);
  var isUp=change>=0;

  var hEl=document.getElementById('dashHeroChartHeader');
  if(hEl) hEl.innerHTML=
    '<div class="hero-chart-title">Sesiones · últimos 7 días</div>'
    +'<div class="hero-chart-value-row">'
    +'<span class="hero-chart-value">'+thisWeek+'</span>'
    +'<span class="hero-chart-badge'+(isUp?'':' down')+'"><svg class="icon" style="font-size:0.6rem"><use href="#i-arrow-'+(isUp?'up':'down')+'"></use></svg> '+Math.abs(change)+'%</span>'
    +'</div>';

  var canvas=document.getElementById('dashActivityChart');
  if(canvas && window.Chart){
    var ctx=canvas.getContext('2d');
    var gradient=ctx.createLinearGradient(0,0,0,canvas.clientHeight||200);
    gradient.addColorStop(0,'rgba(255,106,61,0.95)');
    gradient.addColorStop(1,'rgba(139,92,246,0.55)');
    if(_dashChartInstance){_dashChartInstance.destroy();}
    _dashChartInstance=new Chart(ctx,{
      type:'bar',
      data:{labels:labels,datasets:[{
        data:counts,
        backgroundColor:gradient,
        borderRadius:8,
        borderSkipped:false,
        maxBarThickness:34
      }]},
      options:{
        responsive:true,
        maintainAspectRatio:false,
        plugins:{legend:{display:false},tooltip:{
          backgroundColor:'#1C1715',
          borderColor:'rgba(255,106,61,0.3)',
          borderWidth:1,
          titleFont:{family:'DM Sans'},
          bodyFont:{family:'DM Sans'},
          padding:10,
          callbacks:{label:function(c){return c.parsed.y+' sesión'+(c.parsed.y===1?'':'es');}}
        }},
        scales:{
          x:{grid:{display:false},ticks:{color:'#94948C',font:{size:11}}},
          y:{display:false,beginAtZero:true}
        }
      }
    });
  }

  var pEl=document.getElementById('dashHeroPlan');
  if(pEl) pEl.innerHTML=
    '<div class="hero-plan-top"><span class="hero-plan-eyebrow">'+esc(state.entrenador.club||'FASCIA')+'</span><span class="hero-plan-logo">FASCIA</span></div>'
    +'<div><div class="hero-plan-name">'+esc(state.entrenador.nombre)+'</div>'
    +'<div class="hero-plan-sub">'+esc(state.entrenador.deporte)+'</div>'
    +'<div class="hero-plan-actions">'
    +'<button class="hero-plan-action" onclick="navigate(\'atletas\')"><svg class="icon" aria-hidden="true"><use href="#i-users"></use></svg>Plantel</button>'
    +'<button class="hero-plan-action" onclick="navigate(\'rutinas\')"><svg class="icon" aria-hidden="true"><use href="#i-clipboard-list"></use></svg>Rutinas</button>'
    +'<button class="hero-plan-action" onclick="navigate(\'calendario\')"><svg class="icon" aria-hidden="true"><use href="#i-calendar-days"></use></svg>Agenda</button>'
    +'<button class="hero-plan-action" onclick="navigate(\'pagos\')"><svg class="icon" aria-hidden="true"><use href="#i-credit-card"></use></svg>Pagos</button>'
    +'</div></div>';
}

