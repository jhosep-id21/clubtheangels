const people = [
  ['Lucía Sol', 'Adultos'], ['Mateo Río', 'Junior'], ['Alba Río', 'Kids'],
  ['Juliet', 'Adultos'], ['Anghela', 'Senior'], ['Luz Valle', 'Junior'],
  ['Leo Luna', 'Kids'], ['Ana Nieve', 'Adultos'], ['Tomás Paz', 'Senior'],
].map(([name, category], id) => ({ id, name, category }))

const categories = [...new Set(people.map(p => p.category))]
const day = offset => new Date(Date.now() - 5 * 3600000 + offset * 86400000).toISOString().slice(0,10)
const dateText = date => new Date(date + 'T12:00').toLocaleDateString('es-PE', { day:'numeric', month:'short', year:'numeric' })
const events = [
  { title:'Chocolatada solidaria', date:day(6) },
  { title:'Jornada de voluntariado', date:day(14) },
  { title:'Colecta de juguetes', date:day(-8) },
]
const meetings = ['Bienvenida', 'Plan de trabajo', 'Organización de la colecta', 'Distribución de tareas', 'Revisión de aportes', 'Preparación de materiales', 'Coordinación de la chocolatada', 'Reunión de cierre']
  .map((title, id) => ({
    id, title, date:day([-45,-38,-31,-24,-17,-7,2,10][id]), time:'20:00',
    mode:'Virtual', categories, place:'', required:true,
    records: id >= 6 ? {} : Object.fromEntries(people.map(p => [p.id,
      (p.id + id) % 9 < [5,7,6,8,6,8][id]
        ? { status:'Presente' }
        : { status:'Falta', reason: (p.id + id) % 9 === 8 ? 'Problemas de conexión' : '' }
    ]))
  }))
const invitees = m => people.filter(p => m.categories.includes(p.category) && (!p.joined || p.joined<=m.date))
// Valores de ejemplo para la presentación del club.
const campaign = { event:events[0], raised:100, target:250 }
meetings[6].agenda = 'Revisión de compras e insumos\nEnsayo de villancicos\nLogística de entrega en Contumazá'
const musicTasks = [
  'Preparar el repertorio de villancicos',
  'Confirmar el equipo de sonido para el local',
  'Coordinar el ensayo con el coro infantil'
]
const attended = r => ['Presente','Tardanza'].includes(r?.status)
function percent(records) {
  const marked = records.filter(r => r?.status)
  return marked.length ? Math.round(100 * marked.filter(attended).length / marked.length) + '%' : '—'
}
const dues = people.map(p => p.category === 'Kids' ? 'Exonerada' : [0,1,4,7].includes(p.id) ? 'Pendiente' : 'Pagada')
const documents = ['Compromiso', 'Uso de imagen', 'Tratamiento de datos']
const pendingDoc = (id, index) => (id + index) % 7 === 0


const admin = [
  ['home','Panel de gestión','panel'],
  ['members','Padrón','people','Comunidad'], ['renew','Reinscripción','renew'], ['guardians','Apoderados','user'], ['board','Directiva','star'],
  ['meet','Reuniones','date','Organización'], ['events','Eventos','star'], ['teams','Comisiones','teams'],
  ['money','Tesorería','money','Administración'], ['docs','Documentos','file'], ['alerts','Notificaciones','bell'], ['reports','Reportes','chart'], ['users','Cuentas','key'],
]
const personal = [
  ['home','Mi inicio','panel'], ['meet','Reuniones','date'], ['roll','Mis asistencias','check'], ['teams','Mis comisiones','teams'],
  ['money','Mis aportes','money'], ['events','Actividades','star'], ['docs','Documentos','file'], ['alerts','Notificaciones','bell'], ['profile','Mi perfil','user'],
]

const paths = {
  video:'M2 6h13v12H2z M15 10l7-4v12l-7-4z',
  link:'M9 12h6 M10 7H7a5 5 0 0 0 0 10h3 M14 7h3a5 5 0 0 1 0 10h-3',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  panel:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  people:'M2 20v-2a6 5 0 0 1 12 0v2 M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4a4 4 0 0 1 0 7 M17 14q5 0 5 6',
  date:'M3 5h18v16H3z M7 3v4m10-4v4 M3 10h18 M7 15h3m4 0h3',
  check:'M9 4H4v17h16V4h-5 M9 2h6v5H9z M8 14l3 3 5-6',
  money:'M20 7H4a2 2 0 0 1 0-4h13v4 M2 5v14q0 2 2 2h16V7 M21 11h-6v5h6z',
  file:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6m-6 4h6',
  bell:'M3 18h18l-2-4V9a7 7 0 1 0-14 0v5z M10 21h4',
  chart:'M3 3v18h18 M8 16v-5m5 5V5m5 11V8',
  user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0z',
  renew:'M4 10a8 8 0 0 1 15-2l1 2m0-6v6h-6 M20 14a8 8 0 0 1-15 2l-1-2m0 6v-6h6',
  star:'M12 2l3 7h7l-6 5 2 7-6-4-6 4 2-7-6-5h7z',
  teams:'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4M6 16v-4h12v4',
  key:'M14 13a6 6 0 1 0-3-3l-9 9v3h4v-3h3v-3z M17 7h.1',
}

