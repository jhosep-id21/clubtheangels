'use strict'

const marks = [
  ['SÍ','Presente','#087452'], ['NO','Falta','#bb303d'],
  ['T','Tardanza','#925300'], ['J','Justificada','#2456ba']
]

function rollCall(m) {
  const future = m.date > day(0)
  const participants = invitees(m)
  const dialog = modal('roll',`<form>
    <header><div><h2 id="dialog-title">Registro de asistencia</h2>
      <div id="roll-meeting">${esc(m.title)} · ${dateText(m.date)} · ${m.time} h</div></div>
      <button type="button" data-close aria-label="Cerrar sin guardar">×</button></header>
    <div class="roll-body">
      ${future ? `<p>Podrás pasar lista desde el ${dateText(m.date)}.</p>` :
        `<div class="roll-key">${marks.map(([code,label,color]) => `<span><b style="color:${color}">${code}</b> ${label}</span>`).join('')}</div>
        <button type="button" class="roll-all"></button>`}
      <div class="roll-list"><div class="roll-heading"><span>Participante</span><span>Estado</span></div>
      ${participants.map(p => {
        const record = m.records[p.id] || {}
        return `<div class="roll-row">
          <div><strong>${p.name}</strong><br><small>Ángeles ${p.category}</small></div>
          ${future ? '<small>Convocado</small>' : `<fieldset>
            <legend class="sr-only">Asistencia de ${p.name}</legend>
            ${marks.map(([code,status,color]) => `<label style="--tone:${color}" title="${status}">
              <input type="radio" name="status-${p.id}" value="${status}" aria-label="${status}" ${record.status===status?'checked':''}>
              <span>${code}</span></label>`).join('')}</fieldset>
            <label class="roll-reason" hidden><span><b></b><small></small></span>
              <input pattern=".*\\S.*" maxlength="250" value="${esc(record.reason)}" placeholder="Escribe la justificación aquí…">
            </label>`}
        </div>`
      }).join('')}</div>
    </div>
    <footer><small role="status"></small><button type="button" data-close>${future?'Cerrar':'Cancelar'}</button>
      ${future?'':'<button class="primary">Guardar asistencia</button>'}</footer></form>`)
  if (future) return
  const rows = [...dialog.querySelectorAll('.roll-row')]
  const all = dialog.querySelector('.roll-all')
  function refresh() {
    let marked = 0, justified = 0
    for (const row of rows) {
      const status = row.querySelector(':checked')?.value
      if (status) marked++
      const required = status === 'Justificada'
      if (required) justified++
      const reason = row.querySelector('.roll-reason')
      const input = reason.querySelector('input')
      reason.hidden = !required && !(input.value && ['Falta','Tardanza'].includes(status))
      input.disabled = reason.hidden
      input.required = required
      reason.querySelector('b').textContent = required ? 'Motivo de justificación' : 'Motivo pendiente de revisión'
      reason.querySelector('small').textContent = input.value.length+' / 250'
    }
    all.disabled = marked === participants.length
    all.textContent = all.disabled?'Lista completa':marked?'Marcar pendientes como presentes':'Marcar todos como presentes'
    dialog.querySelector('[role=status]').textContent = `${marked} de ${rows.length} registrados · ${justified} justificados`
  }
  dialog.oninput = refresh
  all.onclick = () => {
    for (const row of rows) if (!row.querySelector(':checked')) row.querySelector('[value=Presente]').checked = true
    refresh()
  }
  refresh()
  dialog.querySelector('form').onsubmit = e => {
    e.preventDefault()
    rows.forEach((row,i) => {
      const status = row.querySelector(':checked')?.value
      const reason = row.querySelector('.roll-reason input').value.trim()
      if (status) m.records[participants[i].id] = {status,reason:status==='Presente'?'':reason}
    })
    dialog.close()
    render()
    notify('Asistencia guardada para '+m.title+'.')
  }
}

function showHistory(p) {
  const history=list.filter(m=>m.date<=day(0)&&invitees(m).includes(p)).reverse()
  const records=recordsFor(p)
  if(!person) {
    $('#heading').innerHTML=`<div class="heading"><div><h1>${esc(p.name)}</h1><p>Ángeles ${p.category} · Cuota ${dues[p.id].toLowerCase()}</p></div>${button('Volver al padrón',render)}</div>`
  }
  directory(['Reunión','Fecha y hora','Modalidad','Estado','Justificación'],history.map(m=>{
    const r=m.records[p.id]||{}
    const explain=person&&['Falta','Tardanza'].includes(r.status)
    const note=r.reason?(r.status==='Justificada'?'':'En revisión · ')+esc(r.reason):''
    return [esc(m.title),dateText(m.date)+' · '+m.time,m.mode,badge(r.status||'Sin registrar'),
      explain?`${note}<form class="reason" data-meeting="${m.id}"><input aria-label="Justificación de ${esc(m.title)}" name="reason" placeholder="Motivo" value="${esc(r.reason)}" maxlength="250" required pattern=".*\\S.*"><button>Enviar justificación</button></form>`:note||'—']
  }),{intro:(person?'':'<h2>Historial de asistencias</h2>')+metrics([['Asistencia',percent(records),'chart'],['Asistidas',records.filter(attended).length+' de '+records.length,'check'],['Faltas',records.filter(r=>r.status==='Falta').length,'date']]),
    filters:['Presente','Falta','Tardanza','Justificada'],hint:'Buscar reunión'})
  $('#results-table').onsubmit=e=>{
    e.preventDefault()
    const meeting=meetings.find(m=>m.id===Number(e.target.dataset.meeting))
    meeting.records[p.id].reason=e.target.elements.reason.value.trim()
    render()
    notify('Justificación enviada a revisión.')
  }
}

function reviewReasons() {
  content.innerHTML = ''
  for (const m of list) for (const p of invitees(m)) {
    const record = m.records[p.id]
    if (!record?.reason || record.status === 'Justificada') continue
    const form = document.createElement('form')
    form.className = 'fields panel'
    form.innerHTML = `<h2>${esc(m.title)} · ${dateText(m.date)}</h2><strong>${p.name}</strong>
      <label>Estado<select name="status">${marks.map(([,status]) =>
        `<option ${status===record.status?'selected':''}>${status}</option>`).join('')}</select></label>
      <label>Justificación<input name="reason" value="${esc(record.reason)}" pattern=".*\\S.*" maxlength="250"></label>
      <button>Guardar registro</button>`
    const {status,reason} = form.elements
    status.onchange = () => {
      reason.required = status.value==='Justificada'
      reason.disabled = status.value==='Presente'
    }
    form.onsubmit = e => {
      e.preventDefault()
      m.records[p.id] = {status:status.value,reason:reason.disabled?'':reason.value.trim()}
      reviewReasons()
      notify('Asistencia actualizada.')
    }
    content.append(form)
  }
  if (!content.children.length) content.textContent = 'No quedan justificaciones pendientes.'
}

