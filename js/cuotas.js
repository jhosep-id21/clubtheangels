'use strict'

const fee={amount:20,recipient:'Tesorería del club',phone:'900 000 000'}
const payments=new Map()
dues.forEach((state,id)=>{
  if(state==='Pagada') payments.set(id,{amount:fee.amount,method:'Registro inicial'})
})
const feeAmount=id=>payments.get(id)?.amount??fee.amount

function configureFee() {
  editDialog('Cuota anual '+year,
    field('Monto en soles','amount',fee.amount,'number','min="0.01" max="99999" step="0.01"')+
    field('Destinatario de ejemplo','recipient',fee.recipient)+
    field('Yape de ejemplo','phone',fee.phone,'tel','pattern="[0-9 ]{9,12}"')+
    '<small>Solo para la demo. El QR no procesa pagos. Los pagos aprobados y en revisión conservan su monto.</small>',
    data=>{
      if(!/^9\d{8}$/.test(data.phone.replaceAll(' ',''))) return 'Escribe 9 dígitos empezando con 9.'
      Object.assign(fee,data,{amount:Number(data.amount)})
    })
}

function feeSummary(p,total) {
  const state=dues[p.id]
  const note={
    'Exonerada':'Sin pago requerido.',
    'En revisión':'Tesorería está revisando tu comprobante.',
    'Pagada':'Tu cuota está al día.',
    'Pendiente':'Envía tu comprobante para que Tesorería lo valide.',
    'Rechazada':'Motivo de rechazo · '+payments.get(p.id)?.reason
  }[state]
  return `<div class="fee-summary"><section class="panel fee-card">
    <div><small>Cuota anual ${year}</small>
    <div class="row-actions"><strong>${state==='Exonerada'?'—':soles(feeAmount(p.id))}</strong>${badge(state)}</div>
    <p>${esc(note)}</p></div>
    ${['Pendiente','Rechazada'].includes(state)?button(state==='Pendiente'?'Pagar cuota':'Corregir comprobante',()=>payFee(p),'gold'):''}
    </section><section class="panel metric"><small>${icon('money')} Total confirmado</small><strong>${soles(total)}</strong></section></div>`
}

function feeAction(p) {
  const state=dues[p.id]
  if(state==='Pagada') return button('Ver recibo',()=>modal('editor',dialogHead('Recibo de demostración',true)+
    `<p>${identity(p)}</p><p>Cuota ${year} · ${soles(feeAmount(p.id))} · DEMO-00${p.id}</p><small>Sin validez como comprobante.</small>`))
  if(state==='En revisión') return button(person?'Ver comprobante':'Revisar',()=>reviewFee(p),person?'':'primary')
  if(state==='Exonerada') return '—'
  if(person) return button('Ver instrucciones',()=>payFee(p))
  return button('Registrar pago',()=>editDialog('Registrar pago',identity(p)+`<p>Cuota anual · ${soles(fee.amount)}</p>`,()=>{
    payments.set(p.id,{amount:fee.amount,method:'Registro manual'})
    dues[p.id]='Pagada'
  },'Confirmar pago'))
}

function payFee(p) {
  const methods=['Yape','Plin','Transferencia','Efectivo']
  const dialog=modal('fee-dialog',dialogHead('Pagar cuota anual')+`
    <div class="fee-person">${esc(p.name)} · Gestión ${year}</div>
    <form>
      <div class="fee-body">
        <aside class="fee-info">
          <small>Monto de la cuota</small><strong>${soles(fee.amount)}</strong>
          <img src="media/qr-demo.svg" width="164" height="164" alt="QR de demostración sin valor de pago">
          <b>Yape · ${esc(fee.phone)}</b><span>${esc(fee.recipient)}</span>
          <small>Solo demostración. No envíes dinero.</small>
        </aside>
        <div class="fields">
          ${selectField('Método de pago','method',methods)}
          <label>Número de operación<input name="code" required maxlength="32" pattern=".*\\S.*" placeholder="Ej. 12345678"></label>
          <label>Comprobante<input type="file" name="proof" accept="image/png,image/jpeg,application/pdf" required>
            <small>JPG, PNG o PDF · Máximo 5 MB</small></label>
          <label class="check"><input type="checkbox" name="sample"> Usar comprobante de ejemplo</label>
          <small id="fee-tip">Tesorería revisará el comprobante antes de confirmar el pago.</small>
        </div>
      </div>
      <div role="alert"></div>
      <footer><button type="button" data-close>Cancelar</button><button class="primary">Enviar comprobante</button></footer>
    </form>`)
  const form=dialog.querySelector('form')
  const {method,proof,code,sample}=form.elements
  function update() {
    const cash=method.value==='Efectivo'
    code.disabled=cash||sample.checked
    code.parentElement.hidden=cash
    proof.disabled=sample.checked
    code.value=sample.checked?'DEMO-2026-01':''
    dialog.querySelector('[role=alert]').textContent=''
  }
  sample.onchange=method.onchange=update
  form.onsubmit=e=>{
    e.preventDefault()
    const file=sample.checked?null:proof.files[0]
    if(file&&(!['image/png','image/jpeg','application/pdf'].includes(file.type)||file.size>5*1024*1024||!file.size)){
      dialog.querySelector('[role=alert]').textContent='Selecciona un JPG, PNG o PDF de hasta 5 MB.'
      return
    }
    payments.set(p.id,{amount:fee.amount,method:method.value,code:method.value==='Efectivo'?'':code.value.trim(),
      url:file?URL.createObjectURL(file):null,pdf:file?.type==='application/pdf',recipient:fee.recipient})
    dues[p.id]='En revisión'
    dialog.close()
    render()
    notify('Comprobante enviado a Tesorería en la demo.')
  }
}

function reviewFee(p) {
  const payment=payments.get(p.id)
  const {amount,method,code,url,pdf,recipient}=payment
  const preview=url?(pdf?`<iframe src="${url}" title="Comprobante PDF"></iframe>`:`<img src="${url}" alt="Comprobante adjunto">`):
    `<div class="sample-slip"><small>COMPROBANTE DE EJEMPLO</small><strong>${soles(amount)}</strong>
      ${esc(method)} · ${esc(recipient)}<small>Sin valor de pago</small></div>`
  const dialog=modal('fee-review',dialogHead('Comprobante de cuota')+`
    <div class="heading">${identity(p)}${badge('En revisión')}</div>
    <p>Cuota ${year} · ${soles(amount)} · ${esc(method)}${code?' · Operación '+esc(code):''}</p>
    ${preview}
    ${person?'':`<form><label hidden>Motivo del rechazo<textarea required maxlength="250" placeholder="Indica qué debe corregir el integrante"></textarea></label>
    <footer><button type="button" class="reject">Rechazar</button><button class="primary" type="button">Aprobar pago</button></footer></form>`}`)
  if(person) return
  const reason=dialog.querySelector('textarea')
  function decide(state) {
    if(dues[p.id]!=='En revisión') return
    dues[p.id]=state
    if(url) URL.revokeObjectURL(url)
    payments.set(p.id,state==='Pagada'?{amount,method,code}:{reason:reason.value.trim()})
    dialog.close()
    render()
    notify(state==='Pagada'?'Pago aprobado.':'Comprobante rechazado.')
  }
  const reject=dialog.querySelector('.reject')
  const approve=dialog.querySelector('.primary')
  approve.onclick=()=>decide('Pagada')
  reject.onclick=()=>{
    reason.parentElement.hidden=false
    reason.focus()
    approve.hidden=true
    reject.textContent='Confirmar rechazo'
    reject.onclick=()=>{
      if(!reason.value.trim()) {reason.value='';reason.reportValidity();return}
      decide('Rechazada')
    }
  }
}
