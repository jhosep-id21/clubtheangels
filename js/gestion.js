'use strict'

function tabs(options,draw) {
  content.innerHTML=`<div class="switches">${options.map(label=>`<button>${label}</button>`).join('')}</div><div id="section-body"></div>`
  const buttons=content.querySelectorAll('.switches button')
  const start=actions.length
  buttons.forEach((b,i)=>b.onclick=()=>{
    actions.length=start
    buttons.forEach(other=>other.setAttribute('aria-pressed',String(other===b)))
    $('#section-body').innerHTML=draw(i)||'<p class="panel">Sin registros en este apartado.</p>'
  })
  buttons[0].click()
}

const participants=new Map([[events[0],new Set([0,1,3])]])
function eventPage() {
  function editorFor(event) {
    editDialog(event?'Editar evento':'Nuevo evento',field('Nombre','title',event?.title)+field('Fecha','date',event?.date||day(0),'date')+
      field('Lugar','place',event?.place||'Contumazá')+field('Actividad','detail',event?.detail),data=>{
      if(events.some(e=>e!==event&&e.title===data.title)) return 'Ya existe un evento con ese nombre.'
      if(!event) events.push(data)
      else {
        teams.filter(t=>t.event===event.title).forEach(t=>t.event=data.title)
        Object.assign(event,data)
      }
    })
  }
  heading(person?'Participación en las actividades del club':'Calendario y voluntariado',person?'':button('+ Nuevo evento',()=>editorFor(),'gold'))
  tabs(['Próximos','Anteriores',...(person?['Mis inscripciones']:[])],i=>events.filter(e=>i===2?participants.get(e)?.has(person.id):(e.date<day(0))===Boolean(i))
    .sort((a,b)=>a.date.localeCompare(b.date)*(i===1?-1:1)).map(e=>{
      if(!participants.has(e)) participants.set(e,new Set())
      const ids=participants.get(e), joined=ids.has(person?.id), pastEvent=e.date<day(0)
      return `<article class="panel item"><div><small>${dateText(e.date)} · ${esc(e.place||'Contumazá')}</small>
        <h2>${esc(e.title)}</h2>${esc(e.detail)} ${badge(pastEvent?'Realizado':joined?'Inscripción confirmada':'Programado')}</div>
        <div class="row-actions">${person?pastEvent?'':button(joined?'Cancelar inscripción':'Inscribirme',()=>{
          if(joined) ids.delete(person.id)
          else ids.add(person.id)
          render()
          $('.switches').children[i].click()
        }):button('Voluntarios ('+ids.size+')',()=>modal('editor',dialogHead('Voluntarios')+([...ids].map(id=>`<p>${identity(people[id])}</p>`).join('')||'Aún sin inscripciones.')))+button('Editar',()=>editorFor(e))}</div></article>`
    }).join(''))
}

function memberFiles(p) {
  return [...documents,...(minors(p)?['Autorización del apoderado']:[])].map((name,index)=>({
    id:p.id,name,index,ok:!p.joined&&(index===3||!pendingDoc(p.id,index))
  }))
}
const files=people.flatMap(memberFiles)
function documentPage() {
  const group=files.filter(f=>!person||f.id===person.id)
  const pending=group.filter(f=>!f.ok).length
  function openFile(f) {
    const dialog=modal('editor preview-file',dialogHead(f.name)+`<p>${identity(people[f.id])} · ${badge(f.ok?'Registrado':'Por verificar')}</p>
      ${f.url?`<iframe title="Documento PDF" src="${f.url}"></iframe><a href="${f.url}" download="${esc(f.name)}.pdf">Descargar PDF</a>`:'<p>Registro de ejemplo sin archivo adjunto.</p>'}
      <footer><button data-close>Cerrar</button>${!person&&!f.ok?'<button class="primary">Validar registro</button>':''}</footer>`)
    const approve=dialog.querySelector('.primary')
    if(approve) approve.onclick=()=>{f.ok=true;dialog.close();render()}
  }
  heading('Compromisos y autorizaciones',button('Subir documento',()=>editDialog('Subir documento',
    selectField('Registro','fileId',group.map((f,i)=>[i,(person?'':people[f.id].name+' · ')+f.name]))+
    '<label>Archivo PDF<input type="file" name="pdf" accept="application/pdf" required></label><small>Usa solo archivos de prueba. El PDF reemplazará al anterior en esta sesión y quedará por verificar.</small>',d=>{
      if(d.pdf.type!=='application/pdf') return 'Selecciona un PDF.'
      const f=group[d.fileId]
      if(f.url) URL.revokeObjectURL(f.url)
      Object.assign(f,{url:URL.createObjectURL(d.pdf),ok:false})
    }),'gold'))
  directory([...(person?[]:['Integrante']),'Documento','Estado','Acción'],group.map(f=>[
    ...(person?[]:[identity(people[f.id])]),f.name,badge(f.ok?'Registrado':'Por verificar'),button(!person&&!f.ok?'Revisar':f.url?'Ver PDF':'Ver detalle',()=>openFile(f))
  ]),{filters:['Por verificar','Registrado'],hint:'Buscar documento o nombre',intro:metrics([['Registrados',group.length-pending,'file'],['Por verificar',pending,'check']])})
}

const ledger=[{type:'Donación',amount:campaign.raised,note:'Campaña solidaria'},{type:'Egreso',amount:60,note:'Insumos'}]
const soles=n=>'S/ '+n.toFixed(2)
function finance() {
  const paid=dues.filter(d=>d==='Pagada').length*20
  const expenses=ledger.filter(m=>m.type==='Egreso').reduce((sum,m)=>sum+m.amount,0)
  const extras=ledger.filter(m=>m.id===person?.id&&m.type==='Aporte')
  const receipt=p=>button('Ver recibo',()=>modal('editor',dialogHead('Recibo de demostración',true)+`<p>${identity(p)}</p>Cuota ${year} · S/ 20.00 · DEMO-00${p.id}<p>Sin validez como comprobante.</p>`))
  function movement() {
    editDialog(person?'Informar aporte':'Registrar movimiento',(person?'':selectField('Tipo','type',['Donación','Egreso']))+
      field('Concepto','note')+field('Monto en soles','amount','','number','min="0.01" step="0.01" max="999999"')+
      (person?'<small>Aporte extraordinario sujeto a revisión de Tesorería. Aquí no se realizan pagos.</small>':''),d=>{
        const amount=+d.amount
        ledger.unshift({type:person?'Aporte':d.type,note:d.note,amount,id:person?.id,pending:Boolean(person)})
        if(d.type==='Donación') campaign.raised+=amount
      })
  }
  if(person) {
    const state=dues[person.id]
    const total=extras.reduce((sum,m)=>sum+(m.pending?0:m.amount),state==='Pagada'?20:0)
    heading('Cuota anual y aportes a la campaña',button('+ Informar aporte',movement,'gold'))
    return directory(['Concepto','Monto','Estado','Recibo'],[
      ['Cuota anual '+year,state==='Exonerada'?'—':'S/ 20.00',badge(state),state==='Pagada'?receipt(person):'—'],
      ...extras.map(m=>[esc(m.note),soles(m.amount),badge(m.pending?'Por verificar':'Confirmado'),'—'])
    ],{hint:'Buscar concepto',intro:metrics([['Total confirmado',soles(total),'money'],['Cuota anual',state,'check']])})
  }
  heading('Cuota anual y caja de la campaña',button('+ Registrar movimiento',movement,'gold'))
  const intro=metrics([['Saldo',soles(paid+campaign.raised-expenses),'money'],['Cuotas',soles(paid),'check'],['Campaña',soles(campaign.raised),'star'],['Egresos',soles(expenses),'chart']])
  tabs(['Cuotas','Movimientos de campaña'],i=>{
    if(i) return ledger.map(m=>`<article class="panel item"><div>${m.type} · ${esc(m.note)}
      ${m.type==='Aporte'?identity(people[m.id]):''}</div><strong>${m.type==='Egreso'?'−':''}${soles(m.amount)}</strong>
      ${m.pending?button('Confirmar aporte',()=>{
        if(m.pending) { m.pending=false;campaign.raised+=m.amount }
        render()
        $('.switches').children[1].click()
      }):badge('Registrado')}</article>`).join('')
    return '<div id="quota-table"></div>'
  })
  content.insertAdjacentHTML('afterbegin',intro)
  function quotas() {
    directory(['Integrante','Categoría','Cuota anual','Estado','Acción'],people.map(p=>{
      const status=dues[p.id]
      return [identity(p),p.category,status==='Exonerada'?'—':'S/ 20.00',badge(status),
        status==='Pagada'?receipt(p):status==='Pendiente'?button('Registrar pago',()=>editDialog('Registrar pago',identity(p)+'<p>Cuota anual · S/ 20.00</p>',()=>{dues[p.id]='Pagada'},'Confirmar pago')):'—']
    }),{filters:['Pendiente','Pagada','Exonerada'],target:$('#quota-table')})
  }
  $('.switches button').addEventListener('click',quotas)
  quotas()
}

const posts=[]
const readBy=new Map()
function messagesPage() {
  const items=[
    ...posts.filter(a=>!person||a.category==='Todos'||a.category===person.category),
    ...list.filter(m=>m.date>=day(0)).map(m=>({title:m.title,category:'Convocatoria · '+dateText(m.date),to:'meet'})),
    ...teams.filter(t=>!person||t.ids.includes(person.id)).map(t=>({title:t.name+' · '+t.event,category:'Comisión',to:'teams'})),
    {title:'Revisa tus documentos antes de la reunión.',category:'Recordatorio',to:'docs'}
  ]
  if(person&&dues[person.id]==='Pendiente') items.unshift({title:'Cuota anual pendiente',category:'Tesorería',to:'money'})
  if(!readBy.has(person?.id)) readBy.set(person?.id,new Set())
  const read=readBy.get(person?.id)
  const key=a=>a.id??a.category+a.title
  const unread=items.filter(a=>!read.has(key(a)))
  heading(person?unread.length+' avisos sin leer':'Avisos internos de la demo',person?
    (unread.length?button('Marcar todas como leídas',()=>{items.forEach(a=>read.add(key(a)));render()}):''):
    button('+ Nuevo comunicado',()=>editDialog('Nuevo comunicado',selectField('Destinatarios','category',['Todos',...categories])+
      '<label>Mensaje<textarea name="title" required maxlength="350"></textarea></label>',d=>{
        if(!d.title) return 'Escribe un mensaje.'
        posts.unshift({...d,id:posts.length})
      },'Publicar en la demo'),'gold'))
  tabs(person?['Todas','Sin leer']:['Todos','Comunicados'],i=>(i?person?unread:posts:items).map(a=>`<article class="panel item ${person&&!read.has(key(a))?'unread':''}">
    <div><small>${esc(a.category)}</small><h3>${esc(a.title)}</h3></div>
    <div class="row-actions">${person&&!read.has(key(a))?button('Marcar como leída',()=>{read.add(key(a));render();$('.switches').children[i].click()}):''}
    ${a.to?button('Ver '+(person?personal:admin).find(([id])=>id===a.to)[1].toLowerCase(),()=>{read.add(key(a));go(a.to)}):''}</div></article>`).join(''))
}
