'use strict'

// Acciones vinculadas a la vista actual.
const actions = []
function button(label, fn, style='') {
  return `<button type="button" class="${style}" data-command="${actions.push(fn)-1}">${esc(label)}</button>`
}
document.addEventListener('click', e => {
  const trigger = e.target.closest('[data-command]')
  if (trigger) actions[trigger.dataset.command](trigger)
})

function heading(description, action='') {
  $('#heading p').textContent = description
  $('#heading .heading').insertAdjacentHTML('beforeend',action)
}
function metrics(items) {
  return `<div class="summary">${items.map(([label,value,symbol])=>`<article class="panel metric">
    <small>${icon(symbol)}${esc(label)}</small><strong>${esc(value)}</strong></article>`).join('')}</div>`
}
function badge(text) {
  const color = /Pendiente|verificar|Tardanza|Vacante/.test(text)?'amber':
    /Rechazada|Falta|Suspendida/.test(text)?'red':/Activa|Registrado|Pagada|Confirmad|Presente|Realizado|Vigente/.test(text)?'green':''
  return `<span class="pill ${color}">${esc(text)}</span>`
}
function identity(p) {
  return `<span class="identity"><span aria-hidden="true">${esc(p.name.split(/\s+/).slice(0,2).map(n=>n[0]).join(''))}</span>${esc(p.name)}</span>`
}
function selectField(label,key,options,value) {
  return `<label>${label}<select name="${key}" required>${options.map(item=>{
    const [id,text]=Array.isArray(item)?item:[item,item]
    return `<option value="${esc(id)}" ${value===id?'selected':''}>${esc(text)}</option>`
  }).join('')}</select></label>`
}
function memberField(group=people,id) {
  return selectField('Integrante','id',group.map(p=>[p.id,p.name]),id)
}
function field(label,key,value='',type='text',attrs='') {
  return `<label>${label}<input type="${type}" name="${key}" value="${esc(value)}" required maxlength="90" ${type==='text'?'pattern=".*\\S.*"':''} ${attrs}></label>`
}
function editDialog(title,fields,save,label='Guardar') {
  const dialog=modal('editor',dialogHead(title)+`<form class="fields">${fields}
    <div role="alert" hidden></div><footer><button type="button" data-close>Cancelar</button><button class="primary">${label}</button></footer></form>`)
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.target))
    for(const key in data) if(typeof data[key]==='string') data[key]=data[key].trim()
    const error=save(data)
    if(error) {
      const alert=dialog.querySelector('[role=alert]')
      alert.hidden=false
      alert.textContent=error
      return
    }
    dialog.close()
    render()
    notify('Cambios guardados en la demo.')
  }
}

// Mantener la búsqueda enfocada al actualizar solo los resultados.
function directory(columns,rows,{intro='',filters=[],hint='Buscar por nombre',size=6,exportable=false,target=content}={}) {
  let current=0
  const normalize=v=>v.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
  const plain=html=>{
    const node=document.createElement('template')
    node.innerHTML=html
    node.content.querySelectorAll('[aria-hidden]').forEach(el=>el.remove())
    return node.content.textContent.trim()
  }
  const data=rows.map(row=>row.map(plain))
  target.innerHTML=intro+`<div class="tools">
    ${filters.length?selectField('Filtrar por','filter',['Todos',...filters]):''}
    <input type="search" aria-label="${hint}" placeholder="${hint}…">
    ${exportable?'<button id="csv">Descargar CSV</button>':''}</div><div id="results-table"></div>`
  const search=$('.tools input'), filter=$('.tools select')
  function show() {
    const query=normalize(search.value.trim())
    const indices=data.flatMap((cells,i)=>(!filter||filter.value==='Todos'||cells.includes(filter.value))&&normalize(cells.join(' ')).includes(query)?[i]:[])
    const count=indices.length
    const start=current*size
    $('#results-table').innerHTML=count?`<div class="sheet"><table aria-label="${esc($('#heading h1').textContent)}">
      <thead><tr>${columns.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
      <tbody>${indices.slice(start,start+size).map(i=>`<tr>${rows[i].map((cell,j)=>j?
        `<td data-label="${columns[j]}"><div>${cell}</div></td>`:`<th scope="row">${cell}</th>`).join('')}</tr>`).join('')}</tbody></table>
      <footer><small role="status">${start+1}–${Math.min(start+size,count)} de ${count}</small>
      ${count>size?`<button id="prev" ${!current?'disabled':''}>Anterior</button><button id="next" ${start+size>=count?'disabled':''}>Siguiente</button>`:''}</footer></div>`:
      '<p class="panel" role="status">Sin resultados para esta selección.</p>'
    if($('#prev')) {
      $('#prev').onclick=()=>{current--;show();$('#next').focus()}
      $('#next').onclick=()=>{current++;show();$('#prev').focus()}
    }
    if(exportable) {
      $('#csv').disabled=!count
      $('#csv').onclick=()=>{
        const csv=[columns,...indices.map(i=>data[i])].map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(';')).join('\r\n')
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv'}))
        a.download='asistencia.csv'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),1000)
      }
    }
  }
  search.oninput=()=>{current=0;show()}
  if(filter) filter.onchange=search.oninput
  show()
}

const year=Number(day(0).slice(0,4))
const minors=p=>['Junior','Kids'].includes(p.category)
const guardians=new Map([[1,['Elena Río','Madre']],[2,['Elena Río','Madre']],[5,['Celia Valle','Madre']],[6,['Pedro Luna','Padre']]])
const renewed=new Set([0,1,2,3])
const board=[['Presidencia',4,'Coordinación general'],['Secretaría',null,'Actas y padrón'],['Tesorería',3,'Control de aportes']]
const recordsFor=p=>list.filter(m=>m.date<=day(0)).map(m=>m.records[p.id]).filter(r=>r?.status)
const accounts=people.map(p=>({id:p.id,role:'Integrante',active:true}))
const contact=p=>p.email||'demo'+p.id+'@example.org'

function otherPages() {
  switch(view) {
    case 'members': {
      heading('Integrantes del club y su historial',button('+ Nuevo integrante',()=>editDialog('Nuevo integrante',
        field('Nombre completo','name')+selectField('Categoría','category',categories),({name,category})=>{
          if(!/^[\p{L} ]+$/u.test(name)) return 'Escribe el nombre solo con letras y espacios.'
          const p={id:people.length,name,category,joined:day(0)}
          people.push(p)
          dues.push(category==='Kids'?'Exonerada':'Pendiente')
          files.push(...memberFiles(p))
        }),'gold'))
      const young=people.filter(minors).length
      return directory(['Integrante','Categoría','Cuota anual','Ficha'],people.map(p=>[identity(p),badge(p.category),badge(dues[p.id]),button('Abrir ficha',()=>showHistory(p))]),
        {filters:categories,intro:metrics([['Integrantes',people.length,'people'],['Adultos y Senior',people.length-young,'user'],['Junior y Kids',young,'star']])})
    }
    case 'renew':
      heading('Renovación de membresía para '+(year+1))
      return directory(['Integrante','Categoría','Reinscripción','Acción'],people.map(p=>{
        const yes=renewed.has(p.id)
        return [identity(p),p.category,badge(yes?'Confirmada':'Pendiente'),button(yes?'Modificar':'Confirmar',()=>editDialog('Reinscripción '+(year+1),
          identity(p)+selectField('Estado','state',['Confirmada','Pendiente']),d=>{if(d.state==='Confirmada') renewed.add(p.id);else renewed.delete(p.id)}))]
      }),{filters:['Confirmada','Pendiente'],intro:metrics([['Confirmadas',renewed.size,'check'],['Pendientes',people.length-renewed.size,'renew']])})
    case 'guardians': {
      const kids=people.filter(minors)
      function link(p) {
        const [name,relation]=guardians.get(p?.id)||[]
        editDialog('Vincular apoderado',memberField(p?[p]:kids)+field('Apoderado','name',name)+selectField('Parentesco','relation',['Madre','Padre','Tutor'],relation),d=>{
          guardians.set(+d.id,[d.name,d.relation])
        })
      }
      heading('Familias de Junior y Kids',button('+ Vincular apoderado',()=>link(),'gold'))
      return directory(['Representado','Apoderado','Parentesco','Autorización','Acción'],kids.map(p=>{
        const [name,relation]=guardians.get(p.id)||[]
        return [identity(p),esc(name||'Sin vincular'),relation||'—',badge(files.find(f=>f.id===p.id&&f.index===3).ok?'Registrado':'Pendiente'),button(name?'Editar':'Vincular',()=>link(p))]
      }),{hint:'Buscar apoderado o integrante'})
    }
    case 'board':
      heading('Responsabilidades de la gestión '+year)
      return directory(['Cargo','Integrante','Responsabilidad','Acción'],board.map(row=>{
        const [role,id,task]=row
        return [role,id===null?badge('Vacante'):identity(people[id]),esc(task),button('Gestionar',()=>editDialog(role,selectField('Integrante','id',[['','Selecciona integrante'],...people.map(p=>[p.id,p.name]),['none','Vacante']],id)+field('Responsabilidad','task',task),d=>{
          row[1]=d.id==='none'?null:+d.id
          row[2]=d.task
        }))]
      }),{hint:'Buscar cargo o integrante'})
    case 'users': {
      function manage(a) {
        const available=people.filter(p=>!accounts.some(c=>c.id===p.id))
        editDialog(a?'Gestionar cuenta':'Crear cuenta', (a?identity(people[a.id]):memberField(available))+
          selectField('Rol','role',['Integrante','Directiva','Administrador'],a?.role)+selectField('Estado','state',['Activa','Suspendida'],a&&!a.active?'Suspendida':'Activa'),d=>{
            const account={id:a?a.id:+d.id,role:d.role,active:d.state==='Activa'}
            if(a) Object.assign(a,account)
            else accounts.push(account)
          })
      }
      heading('Roles simulados para integrantes del padrón',accounts.length<people.length?button('+ Crear cuenta',()=>manage(),'gold'):'')
      return directory(['Usuario','Correo','Rol','Estado','Acción'],accounts.map(a=>[identity(people[a.id]),esc(contact(people[a.id])),a.role,badge(a.active?'Activa':'Suspendida'),button('Gestionar',()=>manage(a))]),{filters:['Activa','Suspendida'],hint:'Buscar nombre, correo o rol'})
    }
    case 'reports': {
      const records=people.flatMap(recordsFor)
      heading('Asistencia a reuniones · Las tardanzas cuentan como asistencia')
      return directory(['Integrante','Categoría','Asistencia','Presentes','Tardanzas','Faltas','Justificadas'],people.map(p=>{
        const items=recordsFor(p)
        return [identity(p),p.category,percent(items),...['Presente','Tardanza','Falta','Justificada'].map(s=>String(items.filter(r=>r.status===s).length))]
      }),{exportable:true,filters:categories,intro:metrics([['Asistencia general',percent(records),'chart'],['Registros',records.length,'check'],['Faltas',records.filter(r=>r.status==='Falta').length,'date']])})
    }
    case 'profile':
      heading('Datos de contacto y participación',button('Editar contacto',()=>editDialog('Editar contacto',field('Correo','email',contact(person),'email')+field('Teléfono','phone',person.phone,'tel'),d=>{Object.assign(person,d)}),'gold'))
      content.innerHTML=`<section class="panel profile-line">${identity(person)} ${badge('Ángeles '+person.category)}
        <p>${esc(contact(person))} · ${esc(person.phone||'Sin teléfono registrado')}</p></section>`+
        metrics([['Asistencia',percent(recordsFor(person)),'check'],['Cuota anual',dues[person.id],'money'],['Comisiones',teams.filter(t=>t.ids.includes(person.id)).length,'teams']])+
        '<div class="row-actions"><button data-go="docs">Ver documentos</button><button data-go="teams">Mis comisiones</button></div>'
      return
    case 'events': return eventPage()
    case 'docs': return documentPage()
    case 'money': return finance()
    case 'alerts': return messagesPage()
  }
}
