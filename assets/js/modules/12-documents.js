/* ============================================================
   12-documents.js
   Documentos
   (líneas originales 2652-2717 de script.js)
   ============================================================ */

/* ════════════════════════════
   DOCUMENTOS
════════════════════════════ */
function renderDocs(){
  var sub=document.getElementById('docsSub');if(sub) sub.textContent=state.documentos.length+' documentos';
  var c=document.getElementById('docsContainer');if(!c) return;
  if(state.documentos.length===0){c.innerHTML='<div class="empty-state"><div class="empty-icon"><svg class="icon"><use href="#i-folder-open"></use></svg></div><p class="empty-msg">Sin documentos.</p></div>';return}
  c.innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px">'
    +state.documentos.map(function(d){
      var a=d.atletaId?state.atletas.find(function(x){return x.id===d.atletaId}):null;
      return '<div class="card card-hover" onclick="showDoc('+d.id+')">'
        +'<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">'
        +'<div style="background:var(--coral-pale);border:1px solid var(--danger-border);border-radius:var(--radius-sm);width:42px;height:42px;display:flex;align-items:center;justify-content:center;color:var(--coral2);font-size:1.1rem;flex-shrink:0"><svg class="icon"><use href="#i-file-lines"></use></svg></div>'
        +'<span class="badge badge-blue">'+esc(d.tipo)+'</span></div>'
        +'<p style="font-weight:700;font-size:0.95rem;color:var(--text);margin-bottom:6px">'+esc(d.nombre)+'</p>'
        +(a?'<p class="text-xs text-muted mb-8"><svg class="icon" style="margin-right:5px"><use href="#i-user"></use></svg>'+esc(a.nombre)+' '+esc(a.apellido)+'</p>':'<p class="text-xs text-muted mb-8"><svg class="icon" style="margin-right:5px"><use href="#i-users"></use></svg>General</p>')
        +'<p class="text-xs text-muted">'+d.fecha+'</p>'
        +(d.etiquetas&&d.etiquetas.length?'<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:8px">'+d.etiquetas.map(function(t){return '<span class="badge badge-gray">'+esc(t)+'</span>'}).join('')+'</div>':'')
        +'<div style="display:flex;gap:8px;margin-top:12px;justify-content:flex-end" onclick="event.stopPropagation()">'
        +'<button class="btn btn-sm btn-danger" onclick="deleteDoc('+d.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div></div>';
    }).join('')+'</div>';
}

function showDoc(id){
  var d=state.documentos.find(function(x){return x.id===id});if(!d) return;
  showModal('<div class="modal modal-wide">'
    +'<div class="modal-header"><h2 class="modal-title">'+esc(d.nombre)+'</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div style="display:flex;gap:8px;margin-bottom:16px"><span class="badge badge-blue">'+esc(d.tipo)+'</span><span class="text-xs text-muted">'+d.fecha+'</span></div>'
    +'<div style="background:var(--bg3);border:1px solid var(--line);border-radius:var(--radius-sm);padding:16px;white-space:pre-wrap;font-family:var(--font-mono);font-size:0.82rem;color:var(--text2);max-height:300px;overflow-y:auto;line-height:1.7">'+esc(d.contenido)+'</div>'
    +'<div class="modal-footer"><button class="btn btn-ghost btn-md" onclick="closeModal()">Cerrar</button></div></div>');
}

function deleteDoc(id){
  showConfirm({
    title:'Eliminar documento',
    message:'¿Seguro que quieres eliminar este documento? Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.documentos=state.documentos.filter(function(d){return d.id!==id});
      saveState();
      toast('Documento eliminado','warn');renderDocs();
    }
  });
}

function openDocModal(){
  showModal('<div class="modal">'
    +'<div class="modal-header"><h2 class="modal-title">Nuevo Documento</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Nombre *</label><input class="form-control" id="df-nombre" placeholder="Contrato Temporada 2025"></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Tipo</label><select class="form-control" id="df-tipo">'+['Contrato','Protocolo','Informe','Evaluación','Otro'].map(function(t){return '<option>'+t+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group"><label class="form-label">Atleta</label><select class="form-control" id="df-atletaId"><option value="">General</option>'+state.atletas.map(function(a){return '<option value="'+a.id+'">'+esc(a.nombre)+' '+esc(a.apellido)+'</option>'}).join('')+'</select></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Contenido</label><textarea class="form-control" id="df-contenido" rows="5" placeholder="Escribe el contenido…"></textarea></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Etiquetas (coma)</label><input class="form-control" id="df-tags" placeholder="contrato, temporada"></div>'
    +'<div id="df-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button><button class="btn btn-primary btn-md" onclick="saveDoc()"><svg class="icon"><use href="#i-plus"></use></svg> Guardar</button></div></div>');
}

function saveDoc(){
  if(!gv('df-nombre')){document.getElementById('df-err').textContent='Nombre requerido';return}
  var ai=gv('df-atletaId')?+gv('df-atletaId'):null;
  var tags=gv('df-tags').split(',').map(function(t){return t.trim()}).filter(Boolean);
  state.documentos.push({id:uid(),atletaId:ai,nombre:gv('df-nombre'),tipo:gv('df-tipo'),contenido:(document.getElementById('df-contenido')||{value:''}).value||'',fecha:today(),etiquetas:tags});
  toast('Documento guardado ✓');closeModal();renderDocs();
}

