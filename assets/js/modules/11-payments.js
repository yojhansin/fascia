/* ============================================================
   11-payments.js
   Pagos
   (líneas originales 2581-2651 de script.js)
   ============================================================ */

/* ════════════════════════════
   PAGOS
════════════════════════════ */
function renderPayments(){
  var paid=state.pagos.filter(function(p){return p.estado==='Pagado'}).reduce(function(s,p){return s+p.monto},0);
  var pend=state.pagos.filter(function(p){return p.estado==='Pendiente'||p.estado==='Vencido'}).reduce(function(s,p){return s+p.monto},0);
  var sub=document.getElementById('pagosSub');if(sub) sub.textContent=state.pagos.length+' registros · '+fmt(paid)+' cobrado · '+fmt(pend)+' pendiente';
  var c=document.getElementById('paymentsContainer');if(!c) return;
  if(state.pagos.length===0){c.innerHTML='<div class="empty-state"><div class="empty-icon"><svg class="icon"><use href="#i-credit-card"></use></svg></div><p class="empty-msg">Sin registros de pago.</p></div>';return}
  var scs=[{l:'Total Cobrado',v:fmt(paid),col:'var(--green)'},{l:'Por Cobrar',v:fmt(pend),col:'var(--amber)'},{l:'Registros',v:state.pagos.length,col:'var(--text)'},{l:'Vencidos',v:state.pagos.filter(function(p){return p.estado==='Vencido'}).length,col:'var(--coral2)'}];
  c.innerHTML='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px">'
    +scs.map(function(s){return '<div class="stat-card"><div class="stat-label">'+s.l+'</div><div class="stat-value" style="font-size:1.2rem;color:'+s.col+'">'+s.v+'</div></div>'}).join('')
    +'</div>'
    +'<div style="background:var(--surf);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden"><div style="overflow-x:auto"><table class="table">'
    +'<thead><tr>'+['Atleta','Concepto','Monto','Estado','Emisión','Vencimiento','Método',''].map(function(h){return '<th>'+h+'</th>'}).join('')+'</tr></thead>'
    +'<tbody>'+state.pagos.map(function(p){
      return '<tr><td><div style="display:flex;align-items:center;gap:8px">'+avatarHtml(p.atletaNombre,28)+'<span style="font-size:0.83rem;color:var(--text)">'+esc(p.atletaNombre)+'</span></div></td>'
        +'<td>'+esc(p.concepto)+'</td>'
        +'<td style="font-family:var(--font-display);font-size:1rem;color:var(--text)">'+fmt(p.monto)+'</td>'
        +'<td><span class="badge badge-'+statusColor(p.estado)+'">'+p.estado+'</span></td>'
        +'<td class="text-muted">'+p.fechaEmision+'</td>'
        +'<td class="text-muted">'+p.fechaVencimiento+'</td>'
        +'<td class="text-muted text-xs">'+(p.metodoPago||'—')+'</td>'
        +'<td onclick="event.stopPropagation()"><div style="display:flex;gap:6px">'
        +(p.estado!=='Pagado'?'<button class="btn btn-sm btn-secondary" onclick="markPaid('+p.id+')" title="Marcar pagado"><svg class="icon" style="color:var(--green)"><use href="#i-check"></use></svg></button>':'')
        +'<button class="btn btn-sm btn-danger" onclick="deletePayment('+p.id+')" aria-label="Eliminar"><svg class="icon"><use href="#i-xmark"></use></svg></button>'
        +'</div></td></tr>';
    }).join('')+'</tbody></table></div></div>';
}

function markPaid(id){
  state.pagos=state.pagos.map(function(p){return p.id===id?Object.assign({},p,{estado:'Pagado',metodoPago:p.metodoPago||'Transferencia'}):p});
  toast('Marcado como pagado ✓');renderPayments();buildSidebar();
}
function deletePayment(id){
  showConfirm({
    title:'Eliminar registro de pago',
    message:'¿Seguro que quieres eliminar este registro de pago? Esta acción no se puede deshacer.',
    confirmText:'Eliminar', danger:true,
    onConfirm:function(){
      state.pagos=state.pagos.filter(function(p){return p.id!==id});
      saveState();
      toast('Registro eliminado','warn');renderPayments();buildSidebar();
    }
  });
}

function openPaymentModal(){
  showModal('<div class="modal">'
    +'<div class="modal-header"><h2 class="modal-title">Nuevo Cobro</h2><button class="modal-close" onclick="closeModal()" aria-label="Cerrar"><svg class="icon"><use href="#i-xmark"></use></svg></button></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Atleta *</label><select class="form-control" id="pf-atletaId"><option value="">— Seleccionar —</option>'+state.atletas.map(function(a){return '<option value="'+a.id+'">'+esc(a.nombre)+' '+esc(a.apellido)+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Concepto *</label><input class="form-control" id="pf-concepto" placeholder="Mensualidad Junio, Pack 3 meses…"></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Monto (CLP)</label><input class="form-control" type="number" id="pf-monto" value="80000"></div>'
    +'<div class="form-group"><label class="form-label">Estado</label><select class="form-control" id="pf-estado">'+['Pendiente','Pagado','Vencido'].map(function(s){return '<option>'+s+'</option>'}).join('')+'</select></div></div>'
    +'<div class="grid-2" style="margin-bottom:12px">'
    +'<div class="form-group"><label class="form-label">Fecha Emisión</label><input class="form-control" type="date" id="pf-emision" value="'+today()+'"></div>'
    +'<div class="form-group"><label class="form-label">Fecha Vencimiento</label><input class="form-control" type="date" id="pf-vencimiento" value="'+today()+'"></div></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Método</label><select class="form-control" id="pf-metodo"><option value="">—</option>'+['Transferencia','Efectivo','Tarjeta','Otro'].map(function(m){return '<option>'+m+'</option>'}).join('')+'</select></div>'
    +'<div class="form-group" style="margin-bottom:12px"><label class="form-label">Notas</label><input class="form-control" id="pf-notas"></div>'
    +'<div id="pf-err" style="color:var(--coral);font-size:0.78rem;margin-bottom:8px"></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost btn-md" onclick="closeModal()">Cancelar</button><button class="btn btn-primary btn-md" onclick="savePayment()"><svg class="icon"><use href="#i-plus"></use></svg> Registrar</button></div></div>');
}

function savePayment(){
  if(!gv('pf-atletaId')||!gv('pf-concepto')){document.getElementById('pf-err').textContent='Atleta y concepto requeridos';return}
  var ai=+gv('pf-atletaId');var a=state.atletas.find(function(x){return x.id===ai});
  state.pagos.push({id:uid(),atletaId:ai,atletaNombre:a.nombre+' '+a.apellido,concepto:gv('pf-concepto'),monto:+(document.getElementById('pf-monto')||{value:0}).value||0,moneda:'CLP',estado:gv('pf-estado'),fechaEmision:gv('pf-emision'),fechaVencimiento:gv('pf-vencimiento'),metodoPago:gv('pf-metodo'),notas:gv('pf-notas')});
  toast('Pago registrado ✓');closeModal();renderPayments();buildSidebar();
}

