/* ============================================================
   10-nutrition.js
   Planes de nutrición
   (líneas originales 2514-2580 de script.js)
   ============================================================ */

/* ════════════════════════════
   NUTRICIÓN
════════════════════════════ */
function renderNutrition(){
  var sub=document.getElementById('nutriSub');if(sub) sub.textContent=state.planes.length+' planes';
  var c=document.getElementById('nutritionContainer');if(!c) return;
  if(state.planes.length===0){c.innerHTML='<div class="empty-state"><div class="empty-icon"><svg class="icon"><use href="#i-bowl-food"></use></svg></div><p class="empty-msg">Sin planes nutricionales.</p></div>';return}
  c.innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px">'
    +state.planes.map(function(p){
      var a=state.atletas.find(function(x){return x.id===p.atletaId});
      var total=p.proteinas*4+p.carbohidratos*4+p.grasas*9||1;
      return '<div class="card">'
        +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">'
        +'<div><p style="font-weight:700;font-size:1rem;color:var(--text)">'+esc(p.nombre)+'</p>'
        +(a?'<p class="text-xs text-muted mt-4"><svg class="icon" style="margin-right:5px"><use href="#i-user"></use></svg>'+esc(a.nombre)+' '+esc(a.apellido)+'</p>':'')+'</div>'
        +'<span style="font-family:var(--font-display);font-size:1.5rem;color:var(--coral2)">'+p.calorias+' <span style="font-size:0.7rem;color:var(--text3)">kcal</span></span></div>'
        +'<div class="macro-bar"><div class="macro-label"><span>Proteínas</span><span>'+p.proteinas+'g · '+Math.round(p.proteinas*4/total*100)+'%</span></div><div class="progress-bar"><div class="progress-fill" style="width:'+Math.round(p.proteinas*4/total*100)+'%;background:var(--blue)"></div></div></div>'
        +'<div class="macro-bar"><div class="macro-label"><span>Carbohidratos</span><span>'+p.carbohidratos+'g · '+Math.round(p.carbohidratos*4/total*100)+'%</span></div><div class="progress-bar"><div class="progress-fill" style="width:'+Math.round(p.carbohidratos*4/total*100)+'%;background:var(--amber)"></div></div></div>'
        +'<div class="macro-bar"><div class="macro-label"><span>Grasas</span><span>'+p.grasas+'g · '+Math.round(p.grasas*9/total*100)+'%</span></div><div class="progress-bar"><div class="progress-fill" style="width:'+Math.round(p.grasas*9/total*100)+'%;background:var(--green)"></div></div></div>'
        +'<p class="section-label" style="margin-top:16px"><svg class="icon" style="margin-right:7px"><use href="#i-utensils"></use></svg>Comidas</p>'
        +p.comidas.map(function(m){
          return '<div style="display:flex;justify-content:space-between;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--line)">'
            +'<div><p style="font-size:0.85rem;font-weight:600;color:var(--text)">'+esc(m.nombre)+'</p><p class="text-xs text-muted mt-4">'+esc(m.descripcion)+'</p></div>'
            +'<span style="font-family:var(--font-display);font-size:0.9rem;color:var(--amber);flex-shrink:0;margin-left:10px">'+m.calorias+' kcal</span></div>';
        }).join('')
        +(p.notas?'<p class="text-xs text-muted" style="margin-top:12px"><svg class="icon" style="margin-right:5px"><use href="#i-circle-info"></use></svg>'+esc(p.notas)+'</p>':'')
        +'<div style="display:flex;gap:8px;margin-top:12px;justify-content:flex-end"><button class="btn btn-sm btn-danger" onclick="deletePlan('+p.id+')"><svg class="icon"><use href="#i-trash"></use></svg> Eliminar</button></div>'
        +'</div>';
    }).join('')+'</div>';
}

function deletePlan(id){
  showConfirm({
    title:'Eliminar plan',
    message:'¿Seguro que quieres eliminar este plan de nutrición? Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.planes=state.planes.filter(function(p){return p.id!==id});
      saveState();
      toast('Plan eliminado','warn');renderNutrition();
    }
  });
}

function openNutritionModal(){
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">Nuevo Plan Nutricional</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Nombre *</label><input class="form-control" id="nf-nombre" placeholder="Plan Masa Muscular"></div>'
    +'<div class="form-group"><label class="form-label">Atleta</label><select class="form-control" id="nf-atletaId"><option value="">General</option>'+state.atletas.map(function(a){return '<option value="'+a.id+'">'+esc(a.nombre)+' '+esc(a.apellido)+'</option>'}).join('')+'</select></div></div>'
    +'<div class="grid-4" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Calorías</label><input class="form-control" type="number" id="nf-cal" value="2500"></div>'
    +'<div class="form-group"><label class="form-label">Proteínas (g)</label><input class="form-control" type="number" id="nf-prot" value="150"></div>'
    +'<div class="form-group"><label class="form-label">Carbos (g)</label><input class="form-control" type="number" id="nf-carb" value="300"></div>'
    +'<div class="form-group"><label class="form-label">Grasas (g)</label><input class="form-control" type="number" id="nf-gras" value="80"></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Notas</label><input class="form-control" id="nf-notas" placeholder="Tomar 3L agua diaria…"></div>'
    +'<div id="nf-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button><button class="btn btn-primary btn-md" onclick="savePlan()"><svg class="icon"><use href="#i-plus"></use></svg> Crear Plan</button></div></div>');
}

function savePlan(){
  if(!gv('nf-nombre')){document.getElementById('nf-err').textContent='Nombre requerido';return}
  var ai=gv('nf-atletaId')?+gv('nf-atletaId'):null;
  state.planes.push({id:uid(),atletaId:ai,nombre:gv('nf-nombre'),calorias:+(document.getElementById('nf-cal').value)||2500,proteinas:+(document.getElementById('nf-prot').value)||150,carbohidratos:+(document.getElementById('nf-carb').value)||300,grasas:+(document.getElementById('nf-gras').value)||80,comidas:[],notas:gv('nf-notas'),fecha:today()});
  toast('Plan creado ✓');closeModal();renderNutrition();
}

