const $=s=>document.querySelector(s), dialog=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(n,s=19)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]}</svg>`
const iso=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
const day=(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);return iso(d)}
const month=(offset=0)=>{let d=new Date();return new Date(d.getFullYear(),d.getMonth()+offset,1)}
const fmt=(v,year=true)=>new Date(v+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',...(year?{year:'numeric'}:{})})
const uid=()=>crypto.randomUUID(), key='shopflow.market1'
const statusList=['In Progress','Completed','On Hold','Planning'], colors=['#3367f5','#13b68a','#ffab38','#8961ed']
const names={Projects:'Project',Tasks:'Task',Team:'Member',Inventory:'Product',Orders:'Order',Expenses:'Expense',Purchases:'Purchase',Cash:'Entry'}
const titles={Team:'HRM & Team',Shop:'Shop',Purchases:'Supply Chain',Cash:'Cash Management',Reports:'Finance Reports',Accounting:'Balance Sheet'}
const nav={Dashboard:'LayoutDashboard',Projects:'FolderKanban',Tasks:'SquareCheckBig',Calendar:'CalendarDays',Team:'Users',Shop:'Store',Inventory:'Package',Orders:'ShoppingCart',Delivery:'Truck',Purchases:'Boxes',Cash:'Wallet',Expenses:'CircleDollarSign',Reports:'ChartNoAxesCombined',Accounting:'ClipboardList',Chatbot:'CircleHelp',Settings:'Settings','Help Center':'CircleHelp'}
function seed(){
let data={user:'Alex Morgan',shop:'Main Store',currency:'USD',Projects:[],Tasks:[],Orders:[],Expenses:[],Team:[],Inventory:[],Purchases:[],Cash:[]}
;['Sarah Chen','James Wilson','Nora Ali','Daniel Park','Olivia Reed','Alex Morgan'].forEach((name,i)=>data.Team.push({id:'m'+i,name,salary:650+i*50,employment:'Active',role:['Designer','Developer','Operations','Inventory lead','Marketing','Manager'][i],email:name.split(' ')[0].toLowerCase()+'@example.com'}))
;['Online Store Redesign','Summer Campaign','Inventory Restock','Store Renovation','Supplier Onboarding','Packaging Refresh','Customer Rewards','Product Photography','Checkout Upgrade','Holiday Collection','Window Display','Staff Training','New Store Launch','Brand Guidelines','Stock Audit','Spring Promotion','Mobile Catalog','Delivery Expansion','Warehouse Setup','Loyalty App'].forEach((name,i)=>{
let status=statusList[i<8?0:i<14?1:i<17?2:3]
data.Projects.push({id:'p'+i,name,status,due:day(i<8?i*4+5:i<14?-i:i+12),budget:1500+i*250,team:['m'+(i%6),'m'+((i+1)%6),'m'+((i+3)%6)],notes:''})
if(i<8) ['Define requirements','Approve budget','Prepare materials','Review progress','Run quality checks','Final approval'].forEach((label,j)=>data.Tasks.push({id:uid(),name:label,project:'p'+i,member:'m'+((i+[0,1,3][j%3])%6),due:day(i*4+j),priority:['High','Medium','Low'][j%3],status:j<[4,3,5,2,4,2,3,1][i]?'Done':j%2?'To Do':'In Progress',notes:''}))
})
;['Basmati Rice · 5 kg','Wheat Flour · 2 kg','Sunflower Oil · 1 L','White Sugar · 1 kg','Bar Soap · 4 pack','Household Buckets · 3 pcs'].forEach((name,i)=>data.Inventory.push({id:'s'+i,name,sku:'SF-10'+i,category:i<4?'Groceries':'Household',photo:['Rice','Flour','Oil','Sugar','Soap','Buckets'][i],price:[12,4,3,2,5,9][i],stock:[82,32,49,22,8,75][i],minimum:10}))
;[3400,5200,4250,7100,6250,6800,4700,6900,5420,8900,7360,9890,8390].forEach((amount,i)=>{
let date=iso(month(i-12))
;['Emma Jones','Liam Smith','Sophia Lee','Omar Ali','Sam Lee','Mary Hill'].slice(0,[3,4,3,5,3,4,3,5,4,6,5,6,4][i]).forEach((name,j)=>data.Orders.push({id:uid(),name,product:'s'+(i+j)%6,qty:100,price:Math.round(amount/[3,4,3,5,3,4,3,5,4,6,5,6,4][i])/100,date,payment:i===12&&j===0?'Unpaid':'Paid',address:i===12&&j===0?'Market Street, Unit 6':'',driver:'',phone:'',status:i===12&&j===0?'Processing':'Delivered'}))
data.Expenses.push({id:uid(),name:'Shop supplies',date,amount:[1500,2200,1680,3200,2820,3800,2100,3600,2540,4230,3150,4850,3900][i],project:'',category:'Supplies'})
})
return data
}
let db=JSON.parse(localStorage.getItem(key)||'null')||seed()
let page='Dashboard',period=6,filter='',query='',cal=0,board=false,timer
function save(next=db){
try{localStorage.setItem(key,JSON.stringify(next));db=next;return true}catch{alert('Storage unavailable. Check browser storage permissions and space.');return false}
}
save()
const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:db.currency,minimumFractionDigits:0,maximumFractionDigits:2})
const sum=(rows,f)=>rows.reduce((n,r)=>n+f(r),0), total=r=>r.price*r.qty
const get=(k,id)=>db[k].find(x=>x.id===id), label=(k,id)=>esc(get(k,id)?.name||'Unassigned')
const tasks=id=>db.Tasks.filter(t=>t.project===id)
const progress=p=>{let ts=tasks(p.id);return p.status==='Completed'?100:ts.length?Math.round(ts.filter(t=>t.status==='Done').length*100/ts.length):0}
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3000)}
function modal(title,html){dialog.innerHTML=`<div class="between"><h2>${esc(title)}</h2><button aria-label="Close" onclick="dialog.close()">${icon('X')}</button></div>`+html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function sidebar(){document.body.classList.toggle('toggle')}
function go(p,f=''){page=p;filter=f;query='';cal=0;dialog.close();if(innerWidth<=900)document.body.classList.remove('toggle');render();window.scrollTo(0,0)}
function avatar(name,i=0){return `<span class="avatar a${i%6}">${esc(name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase())}</span>`}
const alerts=()=>[...db.Tasks.filter(t=>t.status!=='Done'&&t.due<=day(2)).map(t=>['Tasks',t,'Due '+fmt(t.due)]),...db.Inventory.filter(x=>x.stock<=x.minimum).map(x=>['Inventory',x,'Low stock · '+x.stock+' left'])]
let signedIn=false
function signOut(){
  signedIn=false
  dialog.replaceChildren()
  document.body.classList.remove('toggle')
  go('Dashboard')
}
function login(){
  document.body.classList.add('login')
  document.title='Admin Login | ShopFlow'
  $('aside').replaceChildren()
  $('header').replaceChildren()
  $('main').innerHTML=`<section class="loginBox">
    <div class="brand"><span>${icon('Store',24)}</span>ShopFlow</div>
    <h1>Admin Login</h1>
    <p>Enter your password to access the dashboard.</p>
    <form>
      <label for="password">Password</label>
      <input id="password" type="password" autocomplete="current-password" placeholder="Enter password" required aria-describedby="loginError">
      <div id="loginError" role="alert"></div>
      <button class="primary">Log in ${icon('ArrowRight',17)}</button>
    </form>
    <a href="#store">${icon('ShoppingBag',17)} Visit storefront</a>
  </section>`
  const input=$('#password')
  input.focus()
  input.oninput=()=>$('#loginError').textContent=''
  $('.loginBox form').onsubmit=async e=>{
    e.preventDefault()
    const enc=new TextEncoder()
    const material=await crypto.subtle.importKey('raw',enc.encode(input.value),'PBKDF2',false,['deriveBits'])
    const result=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode('839588e5edadeb7cf9c749dc9a4f0f58'),iterations:310000,hash:'SHA-256'},material,256)
    if(!input.isConnected||location.hash==='#store')return
    if(Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('')!=='2595b09108dd6a65bdf1797288fc67675f7423a6c00157e8a8c599832b8b23bf'){
      $('#loginError').textContent='Incorrect password. Please try again.'
      input.select()
      return
    }
    signedIn=true
    go('Dashboard')
  }
}
function render(){
document.body.classList.remove('login','retail')
if(location.hash==='#store'){
  signedIn=false
  $('aside').replaceChildren()
  dialog.replaceChildren()
  return storefront()
}
if(!signedIn)return login()
document.title=page+' | ShopFlow'
$('aside').innerHTML=`<div class="brand"><span>${icon('Store',24)}</span>ShopFlow</div><nav>`+Object.entries(nav).map(([p,i])=>(p==='Dashboard'?'<small>Workspace</small>':p==='Shop'?'<small>Shop management</small>':p==='Cash'?'<small>Finance</small>':p==='Settings'?'</nav><footer>':'')+`<button class="${p===page?'selected':''}" onclick="go('${p}')">${icon(i)}${titles[p]||p}${p==='Tasks'?'<b>'+db.Tasks.filter(t=>t.status!=='Done').length+'</b>':''}</button>`).join('')+'</footer>'
$('header').innerHTML=`<button class="menu" aria-label="Menu" onclick="sidebar()">${icon('PanelLeft')}</button><button class="search" onclick="searchAll()">${icon('Search',18)}<span>Search anything...</span><kbd>Ctrl K</kbd></button><button class="visit" onclick="location.hash='store'">${icon('Store',17)} Storefront</button><button class="bell" aria-label="Notifications" onclick="notifications()">${icon('Bell',21)}${alerts().length?'<i></i>':''}</button><button class="profile" onclick="go('Settings')">${avatar(db.user,1)}<div>${esc(db.user)}<sub>${esc(db.shop)}</sub></div>${icon('ChevronDown',16)}</button>`
$('footer').insertAdjacentHTML('beforeend',`<button class="mobileStore" onclick="location.hash='store'">${icon('Store')} Storefront</button><button onclick="signOut()">${icon('ArrowRight')} Log out</button>`)
let home=page==='Dashboard',rep=page==='Reports',k=home?'Projects':page==='Calendar'?'Tasks':page
$('main').innerHTML=`<div class="heading between"><div><h1>${titles[page]||page}</h1><p>${home?'Welcome back, '+esc(db.user.split(' ')[0])+"! Here’s your shop overview.":rep?'Sales, expenses and profit by month.':page==='Calendar'?'Project and task deadlines.':page==='Settings'?'Manage your workspace and local data.':page==='Help Center'?'Learn how to manage your shop.':intro()}</p></div><div class="row">${home||rep?`<label class="range">${icon('CalendarDays',16)}<select aria-label="Reporting period" onchange="period=+this.value;render()">${[3,6,12].map(n=>`<option value="${n}" ${n===period?'selected':''}>Last ${n} months</option>`).join('')}</select>${icon('ChevronDown',15)}</label>`:''}${names[k]?`<button class="primary" onclick="edit('${k}')">${icon('Plus',17)} New ${names[k]}</button>`:rep?'<button class="primary" onclick="csv()">Export CSV</button>':extraActions()}</div></div><div id="content"></div>`
$('#content').innerHTML=home?dashboard():rep?reports():page==='Settings'?settings():page==='Calendar'?calendar():page==='Help Center'?help():special()
}
function series(){
return Array.from({length:period*2},(_,i)=>{
let d=month(i-period*2+1),key=iso(d).slice(0,7),match=x=>x.date.startsWith(key)
let orders=db.Orders.filter(x=>match(x)&&x.status!=='Cancelled'),sales=sum(orders,total),cost=sum(costs().filter(match),x=>x.amount)
return {month:d.toLocaleDateString('en-US',{month:'short',year:'numeric'}),sales,cost,profit:sales-cost,orders:new Set(orders.map(o=>o.group||o.id)).size}
})
}
function curve(values,w,h,max){
let a=values.map((v,i)=>[i*w/(values.length-1),h-v*h/max])
return a.map(([x,y],i)=>{if(!i)return 'M0 '+y;let [px,py]=a[i-1],dx=(x-px)*.43;return `C${px+dx} ${py} ${x-dx} ${y} ${x} ${y}`}).join(' ')
}
function line(values,color,id,w,h,max,stroke,dash=false){
let path=curve(values,w,h,max)
return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="lines"><defs><linearGradient id="g${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".21"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${dash?'':`<path d="${path} L${w} ${h} H0Z" fill="url(#g${id})"/>`}<path d="${path}" fill="none" stroke="${color}" stroke-width="${stroke}" vector-effect="non-scaling-stroke" stroke-linecap="round" ${dash?'stroke-dasharray="6 6"':''}/></svg>`
}
function chart(rows){
let peak=Math.max(1,...rows.flatMap(x=>[x.sales,x.cost])),step=Math.pow(10,Math.floor(Math.log10(peak/4))),max=Math.ceil(peak/4/step)*step*4
return `<section class="chart"><div class="between"><h2>Revenue Overview</h2><div class="row legend"><span>Revenue</span><span>Expenses</span></div></div><div class="plot">${[0,1,2,3,4].map(i=>{let v=max*(4-i)/4;return `<div class="gridline" style="top:${i*25}%"><span>${v>=1000?money(v/1000)+'k':money(v)}</span></div>`}).join('')}${line(rows.map(x=>x.sales),colors[0],'r',500,200,max,3)}${line(rows.map(x=>x.cost),colors[3],'e',500,200,max,2.5,true)}${rows.map((r,i)=>`<div tabindex="0" class="point" style="left:${i*100/(period-1)}%;width:${88/period}%"><em>${period===12&&i%2?'':r.month.slice(0,3)}</em><div>${r.month}<br>Revenue ${money(r.sales)}<br>Expenses ${money(r.cost)}</div></div>`).join('')}</div></section>`
}
function ring(){
let count=db.Projects.length,pos=0
let items=statusList.map((s,i)=>{let n=db.Projects.filter(p=>p.status===s).length,len=n*100/(count||1),offset=pos;pos+=len;return {n,s,c:colors[i],len,offset}})
return `<section class="status"><div class="between"><h2>Project Status</h2><button aria-label="View projects" onclick="go('Projects')">${icon('Ellipsis')}</button></div><div class="distribution"><div class="ring"><svg viewBox="0 0 120 120">${items.map(x=>x.n?`<circle cx="60" cy="60" r="51" fill="none" stroke="${x.c}" stroke-width="15" pathLength="100" stroke-dasharray="${x.len===100?100:Math.max(.1,x.len-.7)} 100" stroke-dashoffset="-${x.offset}" />`:'').join('')}</svg><strong>${count}</strong>Total Projects</div><div class="keys">${items.map(x=>`<button onclick="go('Projects','${x.s}')"><i style="background:${x.c}"></i>${x.s}<b>${x.n}</b></button>`).join('')}</div></div></section>`
}
function dashboard(){
let all=series(),rows=all.slice(period),prev=all.slice(0,period)
let stats=['sales','orders','profit','cost'].map(k=>sum(rows,x=>x[k]))
return `<div class="stats">${['Total Revenue','Total Orders','Net Profit','Total Expenses'].map((title,i)=>{
let k=['sales','orders','profit','cost'][i],old=sum(prev,x=>x[k]),diff=old?(stats[i]-old)*100/Math.abs(old):0,c=[colors[0],colors[3],colors[1],'#fa9035'][i],vals=all.slice(-Math.min(all.length,10)).map(x=>x[k]),min=Math.min(...vals),range=Math.max(...vals)-min||1
return `<section onclick="go('${['Reports','Orders','Reports','Expenses'][i]}')" class="metric" style="--c:${c}"><div class="row"><span class="tile">${icon(['CircleDollarSign','ShoppingBag','ChartNoAxesCombined','Wallet'][i],20)}</span>${title}</div><strong>${i===1?stats[i]:money(stats[i])}</strong><div class="spark">${line(vals.map(v=>v-min+range*.22),c,i,100,40,range*1.3,2)}</div><sub><b class="${diff<0?'red':''}">${old?icon(diff<0?'ArrowDownRight':'ArrowUpRight',14)+Math.abs(diff).toFixed(1)+'%':'—'}</b> vs previous period</sub></section>`
}).join('')}</div><div class="charts">${chart(rows)}${ring()}</div><section><div class="between pad"><h2>Active Projects</h2><button class="link" onclick="go('Projects','In Progress')">View all ${icon('ArrowRight',15)}</button></div>${table('Projects',db.Projects.filter(p=>p.status==='In Progress').slice(0,5))}</section>`
}
const schemas={
Projects:{name:'Project name',status:statusList,due:'Due date',budget:'Budget',team:'Team members',notes:'Description'},
Tasks:{name:'Task name',project:'Project',member:'Assigned to',priority:['Medium','High','Low'],status:['To Do','In Progress','Done'],due:'Due date',notes:'Notes'},
Team:{name:'Full name',role:'Role',email:'Email',salary:'Monthly salary',employment:['Active','On Leave','Inactive']},
Inventory:{name:'Product name',sku:'SKU',category:['Groceries','Household','Other'],photo:['None','Rice','Flour','Oil','Sugar','Soap','Buckets'],price:'Selling price',stock:'Available stock',minimum:'Low stock threshold'},
Orders:{name:'Customer',product:'Product',qty:'Quantity',price:'Unit price',date:'Order date',status:['Processing','Out for Delivery','Delivered','Cancelled'],payment:['Paid','Unpaid'],phone:'Phone',address:'Delivery address',driver:'Driver'},
Purchases:{name:'Supplier',product:'Product',qty:'Quantity',amount:'Total cost',date:'Date',status:['Ordered','Received','Cancelled']},
Cash:{name:'Reference',category:['Capital deposit','Owner withdrawal','Loan received','Loan repayment'],amount:'Amount',date:'Date'},
Expenses:{name:'Expense name',amount:'Amount',category:['Supplies','Rent','Payroll','Marketing','Shipping','Other'],date:'Date',project:'Project'}
}
const cols={Projects:['Project Name','Team','Progress','Due Date','Status'],Tasks:['Task','Project','Assigned to','Priority','Due Date','Status'],Team:['Name','Role','Email','Salary','Employment','Open Tasks'],Cash:['Reference','Type','Amount','Date'],Purchases:['Supplier','Product','Quantity','Total cost','Date','Status'],Inventory:['Product','SKU','Price','Available','Stock Status'],Orders:['Customer','Product','Quantity','Total','Date','Status','Payment'],Expenses:['Expense','Category','Project','Date','Amount']}
const badge=s=>`<span class="badge ${['Delivered','Completed','Done','In Stock','Low'].includes(s)?'green':['High','Cancelled','Low Stock'].includes(s)?'red':['On Hold','Medium','Processing'].includes(s)?'orange':['Planning','To Do'].includes(s)?'purple':''}">${esc(s)}</span>`
function cells(k,x){
let i=db[k].indexOf(x),n=esc(x.name)
switch(k){
case 'Projects':return [`<div class="row"><span class="tile a${i%6}">${icon(['Monitor','Megaphone','Package','Paintbrush','Truck','ShoppingBag'][i%6],17)}</span>${n}</div>`,`<div class="faces">${x.team.slice(0,3).map(id=>avatar(get('Team',id).name,db.Team.indexOf(get('Team',id)))).join('')||'—'}${x.team.length>3?'+'+(x.team.length-3):''}</div>`,`<div class="row"><progress max="100" value="${progress(x)}"></progress>${progress(x)}%</div>`,fmt(x.due),badge(x.status)]
case 'Tasks':return [n,label('Projects',x.project),label('Team',x.member),badge(x.priority),fmt(x.due),badge(x.status)]
case 'Team':return [`<div class="row">${avatar(x.name,i)}${n}</div>`,esc(x.role),esc(x.email),money(x.salary),esc(x.employment),db.Tasks.filter(t=>t.member===x.id&&t.status!=='Done').length]
case 'Cash':return [n,esc(x.category),money(x.amount),fmt(x.date)]
case 'Purchases':return [n,label('Inventory',x.product),x.qty,money(x.amount),fmt(x.date),badge(x.status)]
case 'Inventory':return ['<div class="row">'+photo(x)+n+'</div>',esc(x.sku),money(x.price),x.stock,badge(x.stock<=x.minimum?'Low Stock':'In Stock')]
case 'Orders':return [n,label('Inventory',x.product),x.qty,money(total(x)),fmt(x.date),badge(x.status),esc(x.payment)]
case 'Expenses':return [n,esc(x.category),label('Projects',x.project),fmt(x.date),money(x.amount)]
}}
function table(k,rows){
return `<div class="scroll"><table><thead><tr>${cols[k].map(c=>'<th>'+c+'</th>').join('')}<th></th></tr></thead><tbody>${rows.map(x=>`<tr onclick="edit('${k}','${x.id}')">${cells(k,x).map(c=>'<td>'+c+'</td>').join('')}<td><button aria-label="Edit ${esc(x.name)}">${icon('Ellipsis',18)}</button></td></tr>`).join('')}</tbody></table>${rows.length?'':'<p class="empty">No records to show.</p>'}</div>`
}
function listing(){
let choices=schemas[page].status||({Inventory:['In Stock','Low Stock'],Expenses:schemas.Expenses.category}[page])
return `<section><div class="row pad tools"><input type="search" placeholder="Search ${page.toLowerCase()}..." value="${esc(query)}" oninput="query=this.value;refresh()">${choices?`<select aria-label="Filter" onchange="filter=this.value;refresh()"><option value="">All ${page.toLowerCase()}</option>${options(choices,filter)}</select>`:''}${page==='Tasks'?`<button class="outline" onclick="board=!board;render()">${icon(board?'List':'Columns3')}${board?'List':'Board'}</button>`:''}<button class="outline" onclick="csv()">${icon('Download',16)} CSV</button></div><div id="records">${records()}</div></section>`
}
function filtered(){
return db[page].filter(x=>(!filter||filter===(x.status||x.category||(x.stock<=x.minimum?'Low Stock':'In Stock')))&&cells(page,x).join(' ').replace(/<[^>]*>/g,'').toLowerCase().includes(esc(query).toLowerCase()))
}
function refresh(){$('#records').innerHTML=records()}
function records(){
let rows=filtered()
if(page==='Tasks'&&board)return '<div class="board">'+schemas.Tasks.status.filter(s=>!filter||filter===s).map(s=>`<article><h3>${s}</h3>${rows.filter(x=>x.status===s).map(x=>`<section><button onclick="edit('Tasks','${x.id}')">${esc(x.name)}</button><p>${label('Projects',x.project)} · ${fmt(x.due,false)}</p>${badge(x.priority)} <select aria-label="Task status" onchange="moveTask('${x.id}',this.value)">${options(schemas.Tasks.status,s)}</select></section>`).join('')}</article>`).join('')+'</div>'
return table(page,rows)
}
function moveTask(id,status){let next=structuredClone(db);next.Tasks.find(x=>x.id===id).status=status;save(next);render()}
function options(values,selected){return values.map(v=>`<option ${v===selected?'selected':''}>${esc(v)}</option>`).join('')}
const refs={project:'Projects',member:'Team',product:'Inventory'},numeric=['salary','budget','stock','minimum','qty','price','amount']
function field(f,title,v,k){
let input='',label=Array.isArray(title)?f[0].toUpperCase()+f.slice(1):title
if(f==='team')return '<fieldset class="wide"><legend>Team members</legend>'+db.Team.map(m=>`<label><input type="checkbox" name="team" value="${m.id}" ${v?.includes(m.id)?'checked':''}>${esc(m.name)}</label>`).join('')+'</fieldset>'
if(Array.isArray(title))input=`<select name="${f}">${options(title,v)}</select>`
else if(refs[f])input=`<select name="${f}" ${f==='product'&&k==='Purchases'?'required':f==='product'?'required onchange="this.form.elements.price.value=get(\'Inventory\',this.value)?.price??0"':''}><option value="">${f==='product'?'Select product':'Unassigned'}</option>${db[refs[f]].map(x=>`<option value="${x.id}" ${v===x.id?'selected':''}>${esc(x.name)}${f==='product'?' ('+x.stock+' left)':''}</option>`).join('')}</select>`
else if(f==='notes')input=`<textarea name="notes" maxlength="3000">${esc(v)}</textarea>`
else{
let type=numeric.includes(f)?'number':['due','date'].includes(f)?'date':f==='email'?'email':'text'
input=`<input name="${f}" type="${type}" ${['phone','driver','address'].includes(f)?'':'required'} ${type==='number'?`min="${f==='qty'?1:0}" max="999999999" step="${['stock','minimum','qty'].includes(f)?1:0.01}"`:type==='text'?'maxlength="100" pattern=".*\\S.*"':''} value="${esc(v??(type==='date'?day():f==='qty'?1:type==='number'?0:''))}">`
}
return `<label class="${['name','notes'].includes(f)?'wide':''}">${label}${input}</label>`
}
function edit(k,id){
if(['Orders','Purchases'].includes(k)&&!db.Inventory.length)return modal('Add a product first','<button class="primary" onclick="edit(\'Inventory\')">New Product</button>')
let x=get(k,id)||{},ts=tasks(id)
modal((id?'Edit ':'New ')+names[k],`<form><div class="fields">${Object.entries(schemas[k]).map(([f,t])=>field(f,t,x[f],k)).join('')}</div>${k==='Projects'&&id?`<p>${progress(x)}% complete · ${ts.length} tasks · ${money(sum(db.Expenses.filter(e=>e.project===id),e=>e.amount))} spent</p><button type="button" class="link" onclick="projectTasks('${id}')">View tasks →</button>`:''}<div class="actions row">${id?`<button type="button" class="danger" onclick="removeRecord('${k}','${id}')">${icon('Trash2',16)}Delete</button>`:''}<button type="button" class="outline" onclick="dialog.close()">Cancel</button><button class="primary">Save ${names[k]}</button></div></form>`)
$('dialog form').onsubmit=e=>{
e.preventDefault()
let fd=new FormData(e.target),row={...x,id:id||uid()}
for(let f in schemas[k])row[f]=f==='team'?fd.getAll(f):numeric.includes(f)?Number(fd.get(f)):fd.get(f).trim()
if(k==='Inventory'&&db.Inventory.some(p=>p.id!==id&&p.sku.toLowerCase()===row.sku.toLowerCase()))return alert('SKU already exists.')
commit(k,x,row)
}
}
function projectTasks(id){modal('Project tasks',table('Tasks',tasks(id))+`<button class="primary" onclick="edit('Tasks');document.querySelector('dialog select[name=project]').value='${id}'">New Task</button>`)}
function removeRecord(k,id){
if(k==='Projects'&&[...db.Tasks,...db.Expenses].some(t=>t.project===id)||k==='Inventory'&&[...db.Orders,...db.Purchases].some(o=>o.product===id)||k==='Team'&&(db.Tasks.some(t=>t.member===id)||db.Projects.some(p=>p.team.includes(id))))return alert('This record is in use. Reassign or remove linked records first.')
if(confirm('Delete this '+names[k].toLowerCase()+'?'))commit(k,get(k,id))
}
function commit(k,old,row){
let next=structuredClone(db)
if(k==='Orders'||k==='Purchases'){
for(let [o,sign] of [[old,1],[row,-1]])if(o?.product&&(k==='Orders'?o.status!=='Cancelled':o.status==='Received')){
let p=next.Inventory.find(x=>x.id===o.product)
p.stock+=o.qty*sign*(k==='Orders'?1:-1)
}
if(next.Inventory.some(p=>p.stock<0))return alert('Insufficient stock for this change.')
}
let index=next[k].findIndex(x=>x.id===old.id)
if(!row)next[k].splice(index,1)
else if(index<0)next[k].unshift(row)
else next[k][index]=row
if(k==='Cash'&&accounts(next).loan<-.001)return alert('Repayments exceed loans received.')
if(save(next)){filter=query='';category='All';dialog.close();render();toast(names[k]+(row?' saved':' deleted'))}
}
function notifications(){modal('Notifications',alerts().map(([k,x,t])=>result(k,x,t)).join('')||'<p>You’re all caught up.</p>')}
function result(k,x,t){return `<button class="result" onclick="edit('${k}','${x.id}')">${icon(nav[k])}${esc(x.name)}<sub>${esc(t)}</sub></button>`}
function searchAll(){
modal('Search workspace','<input type="search" placeholder="Search anything..." oninput="matches(this.value)"><div id="matches"></div>')
$('dialog input').focus();matches('')
}
function matches(q){$('#matches').innerHTML=Object.keys(names).flatMap(k=>db[k].filter(x=>Object.values(x).join(' ').toLowerCase().includes(q.toLowerCase())).map(x=>result(k,x,k))).slice(0,60).join('')||'<p>No results.</p>'}
document.addEventListener('keydown',e=>{if(signedIn&&location.hash!=='#store'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchAll()}})
function calendar(){
let d=month(cal)
return `<section class="scroll"><div class="between pad"><button aria-label="Previous month" onclick="cal--;render()">${icon('ChevronLeft')}</button><h2>${d.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h2><button aria-label="Next month" onclick="cal++;render()">${icon('ChevronRight')}</button></div><div class="calendar">${'Sun Mon Tue Wed Thu Fri Sat'.split(' ').map(x=>'<b>'+x+'</b>').join('')}${'<div></div>'.repeat(d.getDay())}${Array.from({length:new Date(d.getFullYear(),d.getMonth()+1,0).getDate()},(_,i)=>{d.setDate(i+1);return `<div class="${day()===iso(d)?'today':''}">${i+1}${['Projects','Tasks'].map(k=>db[k].filter(x=>x.due===iso(d)).map(x=>`<button class="${k}" onclick="edit('${k}','${x.id}')">${esc(x.name)}</button>`).join('')).join('')}</div>`}).join('')}</div></section>`
}
function reportData(){return [['Month','Orders','Revenue','Expenses','Net Profit'],...series().slice(period).map(x=>[x.month,x.orders,x.sales,x.cost,x.profit])]}
function reports(){return chart(series().slice(period))+`<section class="scroll"><table>${reportData().map((r,i)=>'<tr>'+r.map((v,j)=>i?'<td>'+(j>1?money(v):v)+'</td>':'<th>'+v+'</th>').join('')+'</tr>').join('')}</table></section>`}
function download(file,type,data){
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function csv(){
let rows=page==='Reports'?reportData():[['id',...Object.keys(schemas[page])],...filtered().map(x=>['id',...Object.keys(schemas[page])].map(f=>x[f]))]
download(page+'.csv','text/csv',rows.map(r=>r.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'))
}
function settings(){
return `<section class="pad"><form class="fields" onsubmit="event.preventDefault();if(save({...db,...Object.fromEntries(new FormData(this))})){render();toast('Settings saved')}">${field('user','Your name',db.user)}${field('shop','Shop name',db.shop)}${field('currency',['USD','SOS','EUR','GBP','KES','AED'],db.currency)}<button class="primary">Save Settings</button></form><p>Currency changes labels only. Amounts are not converted.</p></section><section class="pad"><h2>Local data</h2><p>Data is stored only in this browser. Save a backup before clearing browser data or switching devices.</p><div class="row tools"><button class="outline" onclick="download('ShopFlow.json','application/json',JSON.stringify(db))">Backup JSON</button><button class="outline" onclick="$('#restore').click()">Restore JSON</button><input hidden type="file" id="restore" accept=".json" onchange="restore(this.files[0])"><button class="danger" onclick="resetData(false)">Clear records</button><button class="outline" onclick="resetData(true)">Load sample data</button></div></section>`
}
function resetData(sample){
if(!confirm('Replace all current records? Back up your data first.'))return
let next=sample?seed():{...db,...Object.fromEntries(Object.keys(names).map(k=>[k,[]]))}
if(save(next)){cart={};category='All';go('Dashboard')}
}
async function restore(file){
if(!file)return
try{
let data=JSON.parse(await file.text())
if(!['USD','SOS','EUR','GBP','KES','AED'].includes(data.currency)||!data.user.trim()||!data.shop.trim())throw Error()
for(let k in names){
let rows=data[k]
if(!Array.isArray(rows)||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error()
for(let row of rows){
if(typeof row.id!=='string'||!/^[-\w]+$/.test(row.id))throw Error()
for(let [f,t] of Object.entries(schemas[k])){
let v=row[f]
if(f==='team'? !Array.isArray(v)||v.some(id=>!data.Team.some(m=>m.id===id)):numeric.includes(f)?!Number.isFinite(v)||v<0:typeof v!=='string'||Array.isArray(t)&&!t.includes(v)||refs[f]&&(v||f==='product')&&!data[refs[f]].some(x=>x.id===v)||['date','due'].includes(f)&&isNaN(Date.parse(v)))throw Error()
}}}
if(confirm('Replace current data with this backup?')&&save(data)){cart={};category='All';go('Dashboard')}
}catch{alert('Invalid ShopFlow backup.')}
}
function help(){return '<section class="pad">'+[
['Getting started','ShopFlow starts with sample records. Use Settings → Clear records to start fresh. Set your shop name and currency there.'],
['Projects and tasks','Add people in Team, then choose them in a project. Open a project and choose View tasks to add work. Progress is the share of tasks marked Done. Setting the project to Completed shows 100%.'],
['Orders and stock','Add products in Inventory. Processing and delivered orders reduce available stock immediately. Cancelling or deleting an order restores stock. The bell shows low stock and tasks due within two days or overdue.'],
['Reports','Revenue includes all non-cancelled orders. Net profit subtracts recorded expenses. Received purchases are immediately expensed and treated as paid. Do not enter them twice. Salaries are reference amounts. Record actual payroll under Expenses. Dashboard totals compare the selected calendar months, including this month, with the preceding period.'],
['Editing and backups','Click any record to edit or delete it. Ctrl K opens search. Team members are local records with no sign-in or shared access. Use Settings to back up and restore all records.']].map(([h,t])=>'<h3>'+h+'</h3><p>'+t+'</p>').join('')+'</section>'}
