'use strict'

function locationText(m) {
  if (m.mode !== 'Virtual') return esc(m.place)
  if (!m.place) return 'Enlace de Meet pendiente'
  return `<a class="meet-link" href="${esc(m.place)}" target="_blank" rel="noreferrer">Abrir Google Meet</a>`
}

function showMeetings() {
  const group = list.filter(m => (m.date < day(0)) === past)
  if (past) group.reverse()
  content.innerHTML = `<div class="meeting-toolbar">
    <div role="tablist" aria-label="Reuniones">
      <button role="tab" id="upcoming-tab" aria-controls="meeting-list" aria-selected="${!past}" tabindex="${past?-1:0}">Próximas</button>
      <button role="tab" id="past-tab" aria-controls="meeting-list" aria-selected="${past}" tabindex="${past?0:-1}">Anteriores</button>
    </div>
    ${person?'':'<button class="primary" id="new">+ Nueva reunión</button>'}
  </div>
  <section id="meeting-list" role="tabpanel" tabindex="0" aria-labelledby="${past?'past':'upcoming'}-tab">
    ${group.map(m => {
      const answers = Object.values(m.responses || {})
      const yes = answers.filter(Boolean).length
      const total = invitees(m).length
      return `<article class="panel" data-id="${m.id}">
        <div class="heading"><div><h3>${esc(m.title)}</h3><p>${dateText(m.date)} · ${m.time} · ${m.mode}${m.image?' · Con afiche':''}</p></div>
        <span class="pill">${m.required?'Obligatoria':'Opcional'}</span></div>
        ${person?'<button class="primary" data-action="view">Ver</button>':`<p>${locationText(m)}</p>
        <div class="row-actions"><button data-action="roll">Ver asistencia</button><button data-action="edit">Editar</button>
        <small>${Object.keys(m.records).length} de ${total} registrados · ${m.categories.join(', ')}</small></div>
        <small class="responses">Respuestas previas · Asistirán ${yes} · No podrán asistir ${answers.length-yes} · Sin respuesta ${total-answers.length}</small>`}
      </article>`
    }).join('') || '<p>Sin reuniones en este apartado.</p>'}
  </section>`
  function tab(value) {
    past = value
    showMeetings()
    $('[aria-selected=true]').focus()
  }
  $('#past-tab').onclick = () => tab(true)
  $('#upcoming-tab').onclick = () => tab(false)
  $('[role=tablist]').onkeydown = e => {
    if (['Home','End','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault()
      tab(e.key==='Home'?false:e.key==='End'?true:!past)
    }
  }
  if (!person) $('#new').onclick = () => editor()
  $('#meeting-list').onclick = e => {
    const button = e.target.closest('button')
    if (!button) return
    const m = meetings.find(item => item.id === Number(button.closest('article').dataset.id))
    if (person) invitation(m)
    else if (button.dataset.action === 'edit') editor(m)
    else rollCall(m)
  }
}

function editor(m={title:'',mode:'Virtual',categories,date:day(0),time:'20:00',records:{}}) {
  const editing = m.id != null
  const dialog = modal('meeting-dialog', dialogHead(editing?'Editar reunión':'Nueva reunión')+`
    <form class="fields">
      <label>Título<input name="title" value="${esc(m.title)}" required pattern=".*\\S.*" maxlength="90"></label>
      <label>Agenda o descripción<textarea name="agenda" rows="3" maxlength="1500">${esc(m.agenda)}</textarea></label>
      <div class="form-grid">
        <label>Fecha<input name="date" type="date" value="${m.date}" ${Object.keys(m.records).length?'max="'+day(0)+'"':''} required></label>
        <label>Hora de Perú<input name="time" type="time" value="${m.time}" required></label>
        <label>Modalidad<select name="mode"><option>Virtual</option><option ${m.mode==='Presencial'?'selected':''}>Presencial</option></select></label>
      </div>
      <label><span id="place-label"></span><input name="place"></label>
      <fieldset><legend>Categorías convocadas</legend><div class="row-actions">
        ${categories.map(c => `<label class="check"><input type="checkbox" name="category" value="${c}" ${m.categories.includes(c)?'checked':''}>${c}</label>`).join('')}
      </div></fieldset>
      <label class="check"><input type="checkbox" name="required" ${m.required?'checked':''}>Asistencia obligatoria</label>
      <label>Afiche opcional · JPG, PNG o WebP hasta 5 MB<input type="file" accept="image/jpeg,image/png,image/webp"></label>
      <div id="preview"></div>
      <p role="alert"></p>
      <footer><button type="button" data-close>Cancelar</button><button class="primary">${editing?'Guardar cambios':'Guardar convocatoria'}</button></footer>
    </form>`)
  const form = dialog.querySelector('form')
  const {mode,place} = form.elements
  const error = form.querySelector('[role=alert]')
  function changeMode() {
    const virtual = mode.value === 'Virtual'
    $('#place-label').textContent = virtual?'Enlace de Google Meet (opcional)':'Lugar'
    place.type = virtual?'url':'text'
    place.required = !virtual
    place.pattern = virtual?String.raw`https://meet\.google\.com/[a-zA-Z0-9\-]+`:String.raw`.*\S.*`
    place.value = mode.value === m.mode ? m.place || '' : ''
  }
  mode.onchange = changeMode
  changeMode()
  const picker = form.querySelector('[type=file]')
  let image = m.image
  function preview() {
    $('#preview').innerHTML = image ? `<img class="poster" src="${image}" alt="Vista previa del afiche"><button type="button">Quitar imagen</button>` : ''
  }
  preview()
  $('#preview').onclick = e => {
    if (!e.target.matches('button')) return
    if (image !== m.image) URL.revokeObjectURL(image)
    image = null
    picker.value = ''
    preview()
  }
  dialog.addEventListener('close', () => {
    if (image && image !== m.image) URL.revokeObjectURL(image)
  })
  picker.onchange = async () => {
    const file = picker.files[0]
    if (!file) return
    error.textContent = ''
    picker.disabled = form.querySelector('.primary').disabled = true
    try {
      if (file.size > 5*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error()
      const bitmap = await createImageBitmap(file)
      bitmap.close()
      if (!dialog.open) return
      if (image && image !== m.image) URL.revokeObjectURL(image)
      image = URL.createObjectURL(file)
      preview()
    } catch {
      picker.value = ''
      error.textContent = 'Elige una imagen JPG, PNG o WebP válida de hasta 5 MB.'
    } finally {
      picker.disabled = form.querySelector('.primary').disabled = false
    }
  }
  form.onsubmit = e => {
    e.preventDefault()
    if (picker.disabled) return
    const data = new FormData(form)
    const selected = data.getAll('category')
    if (!selected.length) return error.textContent = 'Elige al menos una categoría.'
    if (invitees(m).some(p => m.records[p.id] && !selected.includes(p.category)))
      return error.textContent = 'Conserva las categorías con asistencia registrada.'
    if (m.image && image !== m.image) URL.revokeObjectURL(m.image)
    Object.assign(m,{title:data.get('title').trim(), agenda:data.get('agenda').trim(), date:data.get('date'),
      time:data.get('time'),mode:mode.value,place:place.value.trim(),required:data.has('required'),categories:selected,image})
    m.responses = Object.fromEntries(invitees(m).filter(p => m.responses?.[p.id] !== undefined).map(p => [p.id,m.responses[p.id]]))
    if (!editing) { m.id = meetings.length; meetings.push(m) }
    past = m.date < day(0)
    dialog.close()
    render()
    notify('Convocatoria guardada.')
  }
}

function invitation(m) {
  const dialog = modal('meeting-dialog invitation',dialogHead(m.title,true)+`<div class="fields">
    <div><strong>${dateText(m.date)} · ${m.time} h (Perú)</strong>
      <div class="invitation-line">${icon(m.mode==='Virtual'?'video':'pin')} ${m.mode} · Asistencia ${m.required?'obligatoria':'opcional'}</div>
      <small>Convocados · ${m.categories.join(', ')}</small></div>
    <div class="invitation-line">${icon(m.mode==='Virtual'?'link':'pin')}${locationText(m)}</div>
    ${m.agenda?`<section><h3>Agenda</h3><div style="white-space:pre-wrap">${esc(m.agenda)}</div></section>`:''}
    ${m.image?`<img class="poster" src="${m.image}" alt="Invitación a ${esc(m.title)}">`:''}
    ${m.date>=day(0) && !m.records[person.id]?`<section class="invitation-response">
      <h3>¿Podrás asistir?</h3><p>Tu respuesta ayuda a organizar la reunión. La Directiva pasará lista por separado. Avisar que faltarás no justifica la falta.</p>
      <div class="row-actions"><button>Asistiré</button><button>No podré asistir</button></div><small role="status"></small></section>`:''}
    </div>`)
  const status = dialog.querySelector('[role=status]')
  if (!status) return
  m.responses ??= {}
  function refreshResponse() {
    const answer = m.responses[person.id]
    status.textContent = answer === undefined?'Sin respuesta':'Respuesta guardada · '+(answer?'Asistiré':'No podré asistir')
    dialog.querySelectorAll('.row-actions button').forEach((button,i) => {
      button.setAttribute('aria-pressed',answer === (i===0))
      button.onclick = () => { m.responses[person.id] = i===0; refreshResponse() }
    })
  }
  refreshResponse()
}

