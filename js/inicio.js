'use strict'

// Cada perfil conserva sus propias tareas durante la sesión.
const completedTasks = new Map([[0, new Set([0])]])

function memberHome() {
  const { id, name, category } = person
  const today = day(0)
  const year = today.slice(0,4)
  const marked = list.filter(m => m.date <= today && m.records[id]?.status)
  const records = marked.map(m => m.records[id])
  const score = percent(records)
  const upcoming = list.filter(m => m.date >= today && !m.records[id])
  const next = upcoming[0]
  const assigned = teams.filter(t => t.ids.includes(id))
  const team = assigned[0]
  const amount=soles(feeAmount(id))
  const paid = dues[id] === 'Pagada'
  const {event, raised, target} = campaign
  const days = Math.round((Date.parse(event.date)-Date.parse(today))/86400000)
  const tasks = team === teams[0] ? musicTasks : []
  if (!completedTasks.has(id)) completedTasks.set(id,new Set())
  const done = completedTasks.get(id)
  const alerts = posts.filter(a=>a.category==="Todos"||a.category===category).map(a=>["Comunicado",a.title])
  alerts.push(...upcoming.slice(0,2).map(m => [dateText(m.date),m.title+' · '+m.time+' h']))
  if (dues[id] === 'Pendiente') alerts.unshift(['Cuota anual','Tienes un aporte de '+amount+' pendiente.'])
  if (team) alerts.push([team.event,'Comisión asignada · '+team.name])
  alerts.push(['Comunicado','Revisa tus documentos antes de la próxima reunión.'])

  content.innerHTML = `<div class="member-home">
    <section class="welcome">
      <div><h1>¡Hola${id===0?' de nuevo':''}, ${esc(name.split(' ')[0])}!</h1>
        Ángeles ${category}${team?' · Comisión de '+esc(team.name):' · Integrante activo'}</div>
      <div class="campaign">
        <label>${esc(event.title)} ${event.date.slice(0,4)} · S/ ${raised} recaudados (${Math.round(raised/target*100)}%)
          <progress value="${raised}" max="${target}"></progress>
        </label>
        <small>Meta de S/ ${target} · ${days>0?'Faltan '+days+' días para el evento':days===0?'El evento es hoy':'Evento realizado'}</small>
      </div>
    </section>

    <article class="panel summary-card">
      <h2>${icon('check')} Asistencia</h2>
      <strong>${score}</strong>
      <p>${records.filter(attended).length} de ${records.length} reuniones${marked.length?' · Última: '+dateText(marked.at(-1).date):''}</p>
      <button class="text-action" data-go="roll">${score==='100%'?'<span class="positive">Récord perfecto</span>':'Ver mis asistencias →'}</button>
    </article>
    <article class="panel summary-card">
      <h2>${icon('money')} Cuota anual ${year}</h2>
      <strong><span class="${paid?'positive':'pill'}">${paid?'✓ ':''}${dues[id]}</span></strong>
      <p>${dues[id]==='Exonerada'?'Sin pago requerido':amount+' · '+(paid?'Al día':dues[id]==='En revisión'?'En Tesorería':'Por completar')}</p>
      ${paid?'<button class="text-action" id="receipt">Ver recibo</button>':'<button class="text-action" data-go="money">Ver mis aportes →</button>'}
    </article>
    <article class="panel summary-card">
      <h2>${icon('teams')} Mi comisión</h2>
      <strong>${team?'Comisión de '+esc(team.name):'Sin asignar'}</strong>
      <p>${team?team.ids.length+' integrantes · '+(team.lead===id?'Responsable':'Integrante'):'Aún no tienes una comisión.'}</p>
      <button class="text-action" data-go="teams">Ver mis comisiones →</button>
    </article>

    <div class="member-work">
      <section class="panel">
        <div class="meeting-top"><h2>Próxima reunión</h2>${next?`<span class="pill">${next.required?'Obligatoria':'Opcional'}</span>`:''}</div>
        ${next?`<h3>${esc(next.title)}</h3>
          <p>${dateText(next.date)} · ${next.time} h · Modalidad ${next.mode}</p>
          ${next.agenda?`<b>Agenda</b><ul>${next.agenda.split('\n').filter(Boolean).slice(0,3).map(line=>`<li>${esc(line)}</li>`).join('')}</ul>`:''}
          <div class="row-actions">
            ${next.mode==='Virtual' && next.place?`<a class="gold" href="${esc(next.place)}" target="_blank" rel="noreferrer">${icon('video')} Unirse por Meet</a>`:''}
            <button id="next-meeting" class="gold">${icon(next.mode==='Virtual'?'video':'date')} Ver reunión</button>
            <button data-go="meet">Todas las reuniones</button>
          </div>`:'Sin convocatorias pendientes.'}
      </section>
      <section class="panel">
        <h2>Mis tareas${tasks.length?' en Comisión de Música':''}</h2>
        ${tasks.map((task,i)=>`<label class="check"><input type="checkbox" data-task="${i}" ${done.has(i)?'checked':''}>
          <span>${task}</span></label>`).join('') || '<p>Sin tareas asignadas.</p>'}
        <small role="status" id="task-status"></small>
      </section>
    </div>

    <aside class="panel club-news">
      <h2>Avisos y novedades del club</h2>
      ${alerts.slice(0,3).map(([tag,text])=>`<div class="bulletin"><small>${esc(tag)}</small>${esc(text)}</div>`).join('')}
      <button class="text-action" data-go="alerts">Todos los avisos →</button>
      <h3>Últimos movimientos</h3>
      ${ledger.filter(m=>m.id===id).slice(0,2).map(m=>`<div class="movement"><span>${esc(m.note)}</span><b>${soles(m.amount)}</b><small>${m.pending?"Por verificar":"Confirmado"}</small></div>`).join("")}
      ${paid?`<div class="movement"><span>Cuota anual</span><b>${amount}</b><small>DEMO-00${id}</small></div>`:'<p>Sin pago de cuota.</p>'}
    </aside>
  </div>`

  if (next) $('#next-meeting').onclick = () => invitation(next)
  if (paid) $('#receipt').onclick = () => modal('receipt', dialogHead('Recibo de demostración',true)+`
    <p>${esc(name)} · Cuota anual ${year}</p><p>DEMO-00${id} · ${amount} · Pagada</p>
    <small>Ejemplo sin validez como comprobante de pago.</small>`)
  function updateTasks() {
    $('#task-status').textContent = tasks.length ? done.size+' de '+tasks.length+' completadas' : ''
  }
  content.querySelectorAll('[data-task]').forEach(input => {
    input.onchange = () => {
      const index = Number(input.dataset.task)
      if (input.checked) done.add(index)
      else done.delete(index)
      updateTasks()
    }
  })
  updateTasks()
}

