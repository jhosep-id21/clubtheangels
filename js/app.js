'use strict'

const $ = selector => document.querySelector(selector)
const content = $('#content')
const teams = [{ name:'Música', event:events[0].title, ids:[0,1,3], lead:3, limit:5 }]
let view = 'home'
let person = null
let list = []
let past = false
let page = 0
let noticeTimer

// Escapar todo texto escrito por quien usa la demo antes de insertarlo en HTML.
function esc(value) {
  const chars = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}
  return String(value ?? '').replace(/[&<>"']/g, c => chars[c])
}
function icon(name) {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
function notify(message) {
  clearTimeout(noticeTimer)
  $('#notice').textContent = message
  noticeTimer = setTimeout(() => $('#notice').textContent = '', 3200)
}
function modal(style, html) {
  const dialog = document.createElement('dialog')
  dialog.className = style
  dialog.setAttribute('aria-labelledby','dialog-title')
  dialog.innerHTML = html
  dialog.onclick = e => { if (e.target.closest('[data-close]')) dialog.close() }
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
function dialogHead(title, brand=false) {
  return `<div class="dialog-head">${brand ? '<img class="brand-logo" src="media/logo.jpg" alt="">' : ''}
    <div style="flex:1">${brand ? '<small>Club Los Ángeles · Contumazá</small>' : ''}
    <h2 id="dialog-title">${esc(title)}</h2></div>
    <button type="button" data-close aria-label="Cerrar">×</button></div>`
}
function go(next) {
  view = next
  page = 0
  past = false
  notify('')
  render()
  window.scrollTo(0,0)
}
function render() {
  actions.length = 0
  const role = $('#role').value
  $('#family').hidden = role !== 'Apoderado'
  person = role === 'Administrador' ? null : people[role === 'Integrante' ? 0 : Number($('#child').value)]
  const displayName = role === 'Apoderado' ? 'Elena Río' : person?.name || 'Administrador'
  $('#account-name').textContent = displayName
  $('#avatar').textContent = displayName.split(' ').map(word => word[0]).join('')
  $('#account-role').textContent = person ? role + ' · Ángeles ' + person.category : 'Vista de demostración'
  $('#sidebar-place').textContent = 'Contumazá, Perú · ' + day(0).slice(0,4)
  list = meetings.filter(m => !person || m.categories.includes(person.category))
    .sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time))
  const links = person ? personal : admin
  const title = view === 'review' ? 'Justificaciones por revisar' : links.find(([key]) => key === view)[1]
  $('#menu').classList.remove('expanded')
  $('.menu-toggle').setAttribute('aria-expanded','false')
  $('.menu-toggle').textContent = '☰ Menú · '+title
  $('#menu').innerHTML = links.map(([key,label,symbol,group]) =>
    `${group ? '<small>'+group+'</small>' : ''}<button data-go="${key}" ${view === key ? 'aria-current="page"' : ''}>${icon(symbol)}${label}</button>`).join('')
  $('#heading').innerHTML = person && view === 'home' ? '' : `<div class="heading"><div><h1>${title}</h1>
    <p>${person ? person.name : view === 'home' ? 'Bienvenido, administrador' : 'Club Los Ángeles de Contumazá'}</p></div>
    ${view === 'home' ? '<button class="gold" data-go="meet">Ver reuniones →</button>' : ''}</div>`
  switch (view) {
    case 'home': return dashboard()
    case 'meet': return showMeetings()
    case 'teams': return commissions()
    case 'roll': return showHistory(person)
    case 'review': return reviewReasons()
    default: return otherPages()
  }
}
document.addEventListener('click', e => {
  const link = e.target.closest('[data-go]')
  if (link) go(link.dataset.go)
})
$('.menu-toggle').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('#menu').classList.toggle('expanded'))
$('#role').onchange = () => go('home')
$('#child').onchange = () => { page = 0; render() }
$('#reset').onclick = () => { if (confirm('¿Reiniciar y descartar los cambios?')) location.reload() }
render()
