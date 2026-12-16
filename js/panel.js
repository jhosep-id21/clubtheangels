'use strict'

function dashboard() {
  if (person) return memberHome()
  const previous = list.filter(m => m.date <= day(0) && Object.keys(m.records).length)
  const records = previous.flatMap(m => Object.values(m.records))
  const upcoming = list.filter(m => m.date >= day(0))
  const scheduled = events.filter(e => e.date >= day(0))
  const agenda = [...upcoming,...scheduled].sort((a,b) => a.date.localeCompare(b.date))
  const stats = [
    ['Integrantes activos',people.length,'people'], ['Asistencia promedio',percent(records),'check'],
    ['Cuotas pendientes',dues.filter(d => ['Pendiente','Rechazada'].includes(d)).length,'money'], ['Próximos eventos',scheduled.length,'date']
  ]
  const cards = `<div class="metrics">${stats.map(([label,value,symbol]) =>
    `<article class="panel metric"><small>${icon(symbol)}${label}</small><strong>${esc(value)}</strong></article>`).join('')}</div>`
  content.innerHTML = `${cards}<div class="overview"><section class="panel"><h2>Asistencia a reuniones</h2>
    <div class="bars">${previous.slice(-6).map(m => {
      const score = percent(Object.values(m.records))
      return `<div title="${esc(m.title)}"><strong>${score}</strong><div style="height:${parseInt(score)*0.7}%"></div><small>${m.date.slice(5).split('-').reverse().join('/')}</small></div>`
    }).join('')}</div><small>Presentes y tardanzas sobre registros marcados</small></section>
    <section class="panel"><h2>Próximas actividades</h2>${agenda.slice(0,4).map(a =>
      `<div class="agenda"><strong>${esc(a.title)}</strong><small>${dateText(a.date)} ${a.time || ''}</small></div>`).join('')}</section></div>
    <section class="panel"><h2>Pendientes de gestión</h2>
    <button class="task" data-go="money">Comprobantes por revisar <strong>${dues.filter(d=>d==="En revisión").length}</strong></button>
    <button class="task" data-go="docs">Documentos por verificar <strong>${files.filter(f=>!f.ok).length}</strong></button>
    <button class="task" data-go="review">Justificaciones por revisar <strong>${records.filter(r => r.reason && r.status !== 'Justificada').length}</strong></button></section>`
}

