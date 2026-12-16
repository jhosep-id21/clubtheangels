'use strict'

function searchPeople(text) {
  const normalize = value => value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
  const words = normalize(text).split(/\s+/)
  return people.filter(p => words.every(word => normalize(p.name).includes(word)))
}

function commissions() {
  const visible = teams.filter(t => !person || t.ids.includes(person.id))
  heading(person?'Equipo y tareas asignadas':'Equipos de trabajo por evento')
  content.innerHTML = `${person?'':`<details class="panel"><summary>Crear comisión</summary>
    <form class="fields">
      <label>Evento<select name="event">${events.map(e => `<option>${esc(e.title)}</option>`).join('')}</select></label>
      <label>Comisión<input name="name" maxlength="40" required pattern=".*\\S.*"></label>
      <label>Cupos<input type="number" name="limit" value="4" min="1" required></label>
      <div><label>Responsable<input type="search" autocomplete="off" name="lead" placeholder="Buscar por nombre o apellido" required></label>
        <div id="results"></div></div>
      <div class="row-actions"><button type="button" id="add" aria-haspopup="dialog">Agregar Integrantes</button>
        <small id="count"></small></div>
      <div class="row-actions" id="chosen"></div>
      <div role="alert"></div><button class="primary">Guardar comisión</button>
    </form></details>`}
    <div class="teams-grid">${visible.map(t => `<article class="panel"><h2>${esc(t.name)} · ${esc(t.event)}</h2>
      <p>Responsable: ${people[t.lead].name} · ${t.ids.length} de ${t.limit} cupos</p>
      <div class="team-names">${t.ids.map(id => esc(people[id].name)).join(', ')}</div>
      ${person?(t===teams[0]?'<div id="music"></div>':''):button('Editar integrantes',()=>pickTeam(people[t.lead],new Set(t.ids.filter(id=>id!==t.lead)),t.limit,draft=>{
        t.ids=[t.lead,...draft]
        render()
      }))}</article>`).join('') || '<p>Sin comisiones asignadas.</p>'}</div>`
  if (person) {
    if(!$('#music')) return
    const done=completedTasks.get(person.id)||new Set()
    completedTasks.set(person.id,done)
    $('#music').innerHTML='<h3>Mis tareas</h3><progress aria-label="Progreso"></progress>'+musicTasks.map((task,i)=>`<label class="check"><input type="checkbox" value="${i}" ${done.has(i)?'checked':''}>${task}</label>`).join('')
    const progress=$('#music progress')
    progress.max=musicTasks.length
    progress.value=done.size
    $('#music').onchange=e=>{
      done[e.target.checked?'add':'delete'](+e.target.value)
      progress.value=done.size
    }
    return
  }
  const form = content.querySelector('form')
  const {lead,limit} = form.elements
  let responsible = null
  let selected = new Set()
  const error = form.querySelector('[role=alert]')
  function refresh() {
    $('#add').disabled = !limit.validity.valid
    $('#count').textContent = selected.size+' adicionales · El responsable ocupa un cupo'
    $('#chosen').innerHTML = [...selected].map(id =>
      `<button type="button" data-id="${id}" aria-label="Quitar a ${people[id].name}">${people[id].name} ×</button>`).join('')
    error.textContent = selected.size+1 > limit.valueAsNumber ? 'Revisa los cupos disponibles.' : ''
  }
  $('#chosen').onclick = e => {
    if (e.target.matches('button')) selected.delete(Number(e.target.dataset.id))
    refresh()
  }
  limit.oninput = refresh
  function choose(p) {
    responsible = p
    selected.delete(p.id)
    lead.value = p.name
    $('#results').innerHTML = `<small>${p.category} · Responsable seleccionado</small>`
    refresh()
  }
  lead.oninput = () => {
    responsible = null
    const results = searchPeople(lead.value)
    $('#results').innerHTML = !lead.value.trim() ? '' : `<div class="people-results">${results.map(p =>
      `<button type="button" data-id="${p.id}">${p.name}<small>${p.category}</small></button>`).join('') || 'Sin coincidencias.'}</div>`
  }
  lead.onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const found = searchPeople(lead.value)
      if (found.length === 1) choose(found[0])
    }
  }
  $('#results').onclick = e => {
    const button = e.target.closest('button')
    if (button) choose(people[button.dataset.id])
  }
  $('#add').onclick = () => pickTeam(responsible, selected, limit.valueAsNumber, draft => {
    selected = draft
    refresh()
  })
  refresh()
  form.onsubmit = e => {
    e.preventDefault()
    if (!responsible) return error.textContent = 'Selecciona un responsable de los resultados.'
    if (selected.size+1 > limit.valueAsNumber) return error.textContent = 'Revisa los cupos disponibles.'
    const data = new FormData(form)
    teams.push({name:data.get('name').trim(),event:data.get('event'),limit:limit.valueAsNumber,
      lead:responsible.id,ids:[responsible.id,...selected]})
    render()
    notify('Comisión creada.')
  }
}

function pickTeam(lead, selected, limit, confirmSelection) {
  const draft = new Set(selected)
  const dialog = modal('team-picker',dialogHead('Agregar integrantes')+`
    <label>Buscar integrante<input type="search" autofocus placeholder="Nombre o apellido"></label>
    <p role="status"></p><div class="people-results"></div>
    <footer><button type="button" data-close>Cancelar</button><button class="primary">Confirmar selección</button></footer>`)
  const search = dialog.querySelector('[type=search]')
  const results = dialog.querySelector('.people-results')
  const confirmButton = dialog.querySelector('.primary')
  function refresh() {
    const count = draft.size+1
    dialog.querySelector('[role=status]').textContent = `${count} de ${limit} cupos · ${lead?'Responsable: '+lead.name:'Un cupo reservado para el responsable'}`
    results.querySelectorAll('input').forEach(input => {
      const id = Number(input.value)
      input.checked = lead?.id===id || draft.has(id)
      input.disabled = lead?.id===id || (!input.checked && count>=limit)
    })
    confirmButton.disabled = count>limit
  }
  search.oninput = () => {
    results.innerHTML = searchPeople(search.value).map(p => `<label class="check"><input type="checkbox" value="${p.id}">
      ${p.name}<small>${lead?.id===p.id?'Responsable':p.category}</small></label>`).join('') || 'Sin coincidencias.'
    refresh()
  }
  results.onchange = e => {
    const id = Number(e.target.value)
    if (e.target.checked) draft.add(id)
    else draft.delete(id)
    refresh()
  }
  confirmButton.onclick = () => { confirmSelection(draft); dialog.close() }
  search.oninput()
}

