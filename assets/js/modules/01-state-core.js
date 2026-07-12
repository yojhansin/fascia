/* ============================================================
   01-state-core.js
   Estado global, constantes, persistencia (localStorage), helpers puros
   (líneas originales 1-133 de script.js)
   ============================================================ */


/* ============================================================
   APEX v3 PREMIUM — Sistema Entrenador
   ============================================================ */

/* ── State ── */
var state = {
  entrenador:{nombre:'Entrenador',deporte:'Multi-deporte',club:'FASCIA Club'},
  atletas:[],
  rutinas:[],
  logsRendimiento:[],
  eventos:[],
  planes:[],
  pagos:[],
  documentos:[],
  sesiones:[],
  anotaciones:[],
  ejercicios:[]
};

/* ── Constantes ── */
var DEPORTES=['Fútbol','Básquetbol','Tenis','Natación','Atletismo','Fitness','Powerlifting','Crossfit','Rugby','Voleibol','Ciclismo','Boxeo','MMA','Golf','General'];
var TIPOS_RUTINA=['Fuerza','Hipertrofia','Resistencia','Velocidad','Técnica','Movilidad','HIIT','Potencia','Rehabilitación','Mixta'];
var DIFICULTADES=['Baja','Media','Alta','Élite'];
var CATEGORIAS_EJERCICIO=['Fuerza','Cardio','Movilidad','Estiramiento','Pliométrico','Calistenia','Rehabilitación','Otro'];
var EQUIPAMIENTO_OPCIONES=['Sin equipo','Mancuernas','Barra','Máquina','Polea','Banda elástica','Kettlebell','Balón medicinal','Banco','Barra de dominadas','Otro'];
var TIPO_EVENTO=['Entrenamiento','Competencia','Evaluacion','Reunion','Descanso'];
var METRICAS=[
  {valor:'Peso Corporal',unidad:'kg',cat:'Antropometría'},
  {valor:'% Grasa Corporal',unidad:'%',cat:'Antropometría'},
  {valor:'IMC',unidad:'',cat:'Antropometría'},
  {valor:'Sprint 100m',unidad:'s',cat:'Velocidad'},
  {valor:'Sprint 30m',unidad:'s',cat:'Velocidad'},
  {valor:'1RM Press Banca',unidad:'kg',cat:'Fuerza'},
  {valor:'1RM Sentadilla',unidad:'kg',cat:'Fuerza'},
  {valor:'1RM Peso Muerto',unidad:'kg',cat:'Fuerza'},
  {valor:'Salto Vertical',unidad:'cm',cat:'Potencia'},
  {valor:'VO2 Max',unidad:'ml/kg/min',cat:'Resistencia'},
  {valor:'Personalizado',unidad:'',cat:'Otro'}
];
var NAV_ITEMS=[
  {id:'dashboard',icon:'fa-gauge-high',label:'Dashboard'},
  {id:'atletas',icon:'fa-users',label:'Atletas'},
  {id:'rutinas',icon:'fa-clipboard-list',label:'Rutinas'},
  {id:'rendimiento',icon:'fa-chart-line',label:'Rendimiento'},
  {id:'calendario',icon:'fa-calendar-days',label:'Calendario'},
  {id:'nutricion',icon:'fa-bowl-food',label:'Nutrición'},
  {id:'pagos',icon:'fa-credit-card',label:'Pagos'},
  {id:'documentos',icon:'fa-folder-open',label:'Documentos'}
];
var MOBILE_NAV=[
  {id:'dashboard',icon:'fa-gauge-high',label:'Inicio'},
  {id:'atletas',icon:'fa-users',label:'Atletas'},
  {id:'rutinas',icon:'fa-clipboard-list',label:'Rutinas'},
  {id:'rendimiento',icon:'fa-chart-line',label:'Métricas'},
  {id:'calendario',icon:'fa-calendar-days',label:'Agenda'},
  {id:'nutricion',icon:'fa-bowl-food',label:'Nutrición'},
  {id:'pagos',icon:'fa-credit-card',label:'Pagos'},
  {id:'documentos',icon:'fa-folder-open',label:'Docs'}
];
/* Antes solo tenía 5 de las 8 secciones — Nutrición, Pagos y Documentos
   no existían en el menú de celular y no había ninguna otra forma de
   llegar a ellas desde el teléfono. Ahora están las 8; la barra se
   hace deslizable horizontalmente (ver CSS) para que quepan todas. */
var EVENT_COLORS={Entrenamiento:'#0A84FF',Competencia:'var(--coral)',Evaluacion:'var(--violet)',Reunion:'var(--green)',Descanso:'#8E8E93'};

/* ── App state ── */
var currentView='dashboard';
var sidebarCollapsed=false;
var athleteViewMode='grid';
var editId={athlete:null,routine:null};
var calDate=new Date();
var _exercises=[];
var _statusFilter='Todos';
var liveSession=null; // { atletaId, rutinaId, dia, startedAt, muscles:{...}, timerId }

/* ── Persistencia (localStorage) ── */
var STORAGE_KEY='fasciaState_v1';
function saveState(){
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }catch(e){
    // Antes esto fallaba en silencio: si el almacenamiento del navegador
    // está lleno (o en modo incógnito con espacio agotado), los cambios
    // se perdían sin ningún aviso. Ahora, al menos, se le avisa al
    // entrenador para que no siga trabajando sobre datos que no se
    // están guardando de verdad.
    if(typeof toast === 'function') toast('No se pudo guardar — revisa el espacio de almacenamiento del navegador', 'error');
  }
}
function loadState(){
  try{
    var raw=localStorage.getItem(STORAGE_KEY);
    if(!raw) return;
    var saved=JSON.parse(raw);
    if(saved && typeof saved==='object'){
      Object.keys(saved).forEach(function(k){ state[k]=saved[k]; });
      if(!state.sesiones) state.sesiones=[];
      if(!state.anotaciones) state.anotaciones=[];
      if(!state.ejercicios) state.ejercicios=[];
      // Limpiar datos huérfanos: métricas/pagos/planes/sesiones de atletas que ya no existen
      var atletaIds = state.atletas.map(function(a){return a.id});
      state.logsRendimiento = state.logsRendimiento.filter(function(m){return atletaIds.indexOf(m.atletaId)!==-1});
      state.pagos = state.pagos.filter(function(p){return atletaIds.indexOf(p.atletaId)!==-1});
      state.planes = state.planes.filter(function(p){return !p.atletaId || atletaIds.indexOf(p.atletaId)!==-1});
      state.sesiones = state.sesiones.filter(function(s){return atletaIds.indexOf(s.atletaId)!==-1});
      state.anotaciones = state.anotaciones.filter(function(n){return atletaIds.indexOf(n.atletaId)!==-1});
      state.rutinas = state.rutinas.filter(function(r){
        var validPrimary = !r.atletaId || atletaIds.indexOf(r.atletaId)!==-1;
        var validAsignacion = (r.asignaciones||[]).some(function(id){return atletaIds.indexOf(id)!==-1});
        return validPrimary || validAsignacion;
      });
      state.rutinas.forEach(function(r){
        if(r.atletaId && atletaIds.indexOf(r.atletaId)===-1) r.atletaId = null;
        if(r.asignaciones) r.asignaciones = r.asignaciones.filter(function(id){return atletaIds.indexOf(id)!==-1});
      });
    }
  }catch(e){}
}

/* ── Helpers ── */
function uid(){return Date.now()+Math.floor(Math.random()*1000)}
function fmt(n){return new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',minimumFractionDigits:0}).format(n)}
function imc(p,h){return(h>0)?((p/((h/100)*(h/100))).toFixed(1)):'—'}
function today(){return new Date().toISOString().split('T')[0]}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function statusColor(s){return s==='Activo'||s==='Pagado'?'green':s==='Lesionado'||s==='Vencido'?'red':s==='Pendiente'?'amber':'gray'}
function diffColor(d){return d==='Baja'?'green':d==='Media'?'amber':d==='Alta'||d==='Élite'?'red':'gray'}
/* Una rutina "pertenece" a un atleta si es su asignación principal (atletaId, compatibilidad)
   o si está en su lista de asignaciones múltiples (plantilla asignada a varios alumnos). */
function routineHasAthlete(r, atletaId){
  return r.atletaId===atletaId || (r.asignaciones||[]).indexOf(atletaId)!==-1;
}
function routinesForAthlete(atletaId){
  return state.rutinas.filter(function(r){return routineHasAthlete(r, atletaId)});
}
function eventColor(t){return {Entrenamiento:'blue',Competencia:'red',Evaluacion:'violet',Reunion:'green',Descanso:'gray'}[t]||'gray'}
function athleteName(id){var a=state.atletas.find(function(x){return x.id===id});return a?(a.nombre+' '+a.apellido):'—'}

function avatarHtml(name,size){
  size=size||36;
  var parts=name.trim().split(' ');
  var init=(parts[0]?parts[0][0]:'')+(parts[1]?parts[1][0]:'');
  init=init.toUpperCase().slice(0,2);
  var colors=['#FF6A3D','#FF8552','#E85A2A','var(--coral2)','#9CA306'];
  var color=colors[name.charCodeAt(0)%colors.length];
  return '<div class="avatar" style="width:'+size+'px;height:'+size+'px;font-size:'+(size*0.35).toFixed(0)+'px;background:'+color+'">'+esc(init)+'</div>';
}

