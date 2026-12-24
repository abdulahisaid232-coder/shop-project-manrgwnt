const descriptions={
Shop:'Groceries and household essentials',Delivery:'Manage addresses, drivers and delivery status.',
Purchases:'Receiving a purchase increases stock and records a paid cost.',
Cash:'Deposits, withdrawals and borrowing. Sales and expenses post automatically.',
Accounting:'All recorded transactions · '+fmt(day()),Chatbot:'Offline assistant for your shop records.',
Team:'Employee profiles, salaries, availability and workload.'}
function intro(){return descriptions[page]||db[page].length+' '+page.toLowerCase()}
let cart={},category='All'
function extraActions(){
if(page==='Shop')return `<button class="primary" onclick="basket()">${icon('ShoppingCart')}Cart (${Object.values(cart).reduce((a,b)=>a+b,0)})</button>`
if(page==='Accounting')return '<button class="outline" onclick="window.print()">Print balance sheet</button>'
return ''
}
function special(){
switch(page){
case 'Shop':return shop()
case 'Delivery':return delivery()
case 'Accounting':return balance()
case 'Chatbot':return chat()
case 'Cash':return balanceSummary()+listing()+cashLog()
default:return listing()
}}
function photo(x){
let i=schemas.Inventory.photo.indexOf(x.photo)-1
return i<0?'<span class="product noimage">'+icon('Package',32)+'</span>':`<span role="img" aria-label="${esc(x.photo)}" class="product" style="background-position:${i%3*50}% ${i>=3?100:0}%"></span>`
}
function shop(){
return `<div class="row tools">${['All',...new Set(db.Inventory.map(x=>x.category))].map(s=>`<button class="${s===category?'primary':'outline'}" onclick="category=this.textContent;render()">${esc(s)}</button>`).join('')}</div><div class="catalog">${db.Inventory.filter(x=>category==='All'||x.category===category).map(x=>`<section>${photo(x)}<div class="pad"><div class="between"><sub>${esc(x.sku)}</sub><button class="link" onclick="qrLabel('${x.id}')">QR code</button></div><h3>${esc(x.name)}</h3><p>${x.stock} in stock</p><div class="between"><h2>${money(x.price)}</h2><button class="primary" onclick="addItem('${x.id}')" ${x.stock<1?'disabled':''}>${icon('Plus',16)} Add</button></div></div></section>`).join('')||'<p>Add products in Inventory to display them here.</p>'}</div>`
}
function qrLabel(id){
let x=get('Inventory',id)
qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8']
let qr=qrcode(0,'M')
qr.addData([x.sku,x.name,money(x.price)].join('\n'));qr.make()
let image=qr.createDataURL(7)
modal('Product QR code',`<div class="qr"><img src="${image}" alt="QR code"><h2>${esc(x.name)}</h2><p>${esc(x.sku)} · ${money(x.price)}</p><a href="${image}" download="label.gif">Download QR</a></div>`)
}
function addItem(id){
if((cart[id]||0)>=get('Inventory',id).stock)return toast('Stock limit reached')
cart[id]=(cart[id]||0)+1;render();toast('Added to cart')
}
function cartRows(){return db.Inventory.filter(x=>cart[x.id])}
function basket(){
let rows=cartRows()
if(!rows.length)return modal('Shopping cart','<p>Your cart is empty.</p>')
modal('Shopping cart',`<form>${rows.map(x=>`<div class="between item">${photo(x)}<div>${esc(x.name)}<sub>${money(x.price)} each</sub></div><input aria-label="Quantity" type="number" min="0" required max="${x.stock}" value="${cart[x.id]}" oninput="cart['${x.id}']=+this.value;updateTotal()"></div>`).join('')}<h3 id="subtotal"></h3><div class="fields">${field('name','Customer')}${field('contact','Phone')}${field('destination','Delivery address')}</div><p>Cash on delivery · Saved on this device only. No order is sent externally.</p><button class="primary">Record order</button></form>`)
updateTotal()
$('dialog form').onsubmit=e=>{
e.preventDefault()
let fd=new FormData(e.target),next=structuredClone(db),group=uid()
if(!cartRows().length)return basket()
for(let x of cartRows()){
let qty=cart[x.id]
if(!Number.isInteger(qty)||qty<1||qty>x.stock)return alert('Check product quantities.')
next.Inventory.find(p=>p.id===x.id).stock-=qty
next.Orders.unshift({id:uid(),group,name:fd.get('name').trim(),phone:fd.get('contact'),address:fd.get('destination'),driver:'',product:x.id,price:x.price,qty,date:day(),payment:'Unpaid',status:'Processing'})
}
if(save(next)){cart={};if(location.hash==='#store'){render();modal('Order recorded','<p>Your order is saved on this device. Payment is due on delivery. No request has been sent to a driver.</p>')}else{go('Delivery');toast('Order recorded. Each product has its own delivery row.')}}
}
}
function updateTotal(){$('#subtotal').textContent='Total '+money(sum(cartRows(),x=>x.price*cart[x.id]))}
function delivery(){
let rows=db.Orders.filter(x=>x.address||x.status==='Out for Delivery'||x.status==='Processing')
return `<section class="scroll"><table><tr>${['Customer','Product','Destination','Driver','Status','Payment','Total'].map(s=>'<th>'+s+'</th>').join('')}</tr>${rows.map(x=>`<tr onclick="edit('Orders','${x.id}')"><td>${esc(x.name)}<sub>${esc(x.phone)}</sub></td><td>${x.qty} × ${label('Inventory',x.product)}</td><td>${esc(x.address)||'—'}</td><td>${esc(x.driver)||'Unassigned'}</td><td>${badge(x.status)}</td><td>${esc(x.payment)}</td><td>${money(total(x))}</td></tr>`).join('')}</table>${rows.length?'':'<p class="empty">No deliveries yet.</p>'}</section>`
}
function costs(data=db){return [...data.Expenses,...data.Purchases.filter(x=>x.status==='Received')]}
function accounts(data=db){
let sales=data.Orders.filter(x=>x.status!=='Cancelled'),revenue=sum(sales,total),due=sum(sales.filter(x=>x.payment==='Unpaid'),total)
let value=c=>sum(data.Cash.filter(x=>x.category===c),x=>x.amount)
let capital=value('Capital deposit')-value('Owner withdrawal'),loan=value('Loan received')-value('Loan repayment')
let profit=revenue-sum(costs(data),x=>x.amount),cash=capital+loan+profit-due
return {cash,due,capital,profit,loan,revenue}
}
function balanceSummary(){
let a=accounts()
return '<div class="stats">'+['Cash on hand','Receivables','Loans payable','Net profit'].map((s,i)=>`<section class="pad">${s}<strong>${money([a.cash,a.due,a.loan,a.profit][i])}</strong></section>`).join('')+'</div>'
}
function balance(){
let {cash,due,capital,profit,loan}=accounts()
let panel=(title,items)=>`<section class="pad"><h2>${title}</h2>${Object.entries(items).map(([k,v])=>`<div class="between item">${k}<b>${money(v)}</b></div>`).join('')}</section>`
return balanceSummary()+'<div class="fields balance">'+panel('Assets',{'Cash':cash,'Accounts receivable':due,'Total assets':cash+due})+panel('Liabilities & equity',{'Loans payable':loan,'Owner capital, net':capital,'Retained earnings':profit,'Total liabilities & equity':loan+capital+profit})+'</div><p>Simplified operating statement. Received purchases are expensed immediately. Inventory value, unpaid supplier bills, fixed assets and taxes are excluded.</p>'
}
function cashLog(){
let rows=[...db.Orders.filter(x=>x.payment==='Paid'&&x.status!=='Cancelled').map(x=>[x.date,x.name,'Sale',total(x)]),...costs().map(x=>[x.date,x.name,x.category||'Purchase',-x.amount]),...db.Cash.map(x=>[x.date,x.name,x.category,x.amount*(['Owner withdrawal','Loan repayment'].includes(x.category)?-1:1)])]
return '<section class="scroll"><h2 class="pad">Cash ledger</h2><table><tr><th>Date</th><th>Reference</th><th>Type</th><th>Cash movement</th></tr>'+rows.sort((a,b)=>b[0].localeCompare(a[0])).map(([d,n,c,v])=>`<tr><td>${fmt(d)}</td><td>${esc(n)}</td><td>${esc(c)}</td><td>${money(v)}</td></tr>`).join('')+'</table></section>'
}
function chat(){return `<section class="pad"><div id="thread"><p>Ask about cash, profit, revenue, low stock, deliveries, tasks, or a product name. Totals cover all records.</p></div><form class="row" onsubmit="event.preventDefault();answer(this.elements.question.value);this.reset()"><input required name="question" placeholder="How much cash do we have?"><button class="primary">Send</button></form></section>`}
function answer(q){
let a=accounts(),s=q.trim().toLowerCase(),item=db.Inventory.find(x=>s.includes(x.sku.toLowerCase())||x.name.toLowerCase().split(/\s+/).some(w=>w.length>2&&s.includes(w)))
let reply=/low stock|reorder/.test(s)?db.Inventory.filter(x=>x.stock<=x.minimum).map(x=>x.name+' × '+x.stock).join(', ')||'No products are low.':item?item.name+' · '+money(item.price)+' · '+item.stock+' available':/cash/.test(s)?'Cash on hand is '+money(a.cash):/profit/.test(s)?'Net profit is '+money(a.profit):/revenue|sales/.test(s)?'Revenue is '+money(a.revenue):/deliver|order/.test(s)?db.Orders.filter(x=>['Processing','Out for Delivery'].includes(x.status)).length+' open order lines.':/task/.test(s)?db.Tasks.filter(x=>x.status!=='Done').length+' open tasks.':'Try “low stock”, “cash”, “profit”, “deliveries” or a product SKU.'
$('#thread').insertAdjacentHTML('beforeend','<b>'+esc(q)+'</b><p>'+esc(reply)+'</p>')
$('#thread').scrollTop=$('#thread').scrollHeight
}
render()
function storefront(){
document.body.classList.add('retail')
document.title=db.shop+' | ShopFlow'
page='Shop'
$('header').innerHTML=`<div class="brand"><span>${icon('Store',22)}</span><div>${esc(db.shop)}</div></div><div class="row"><a href="#admin">Admin Login</a>${extraActions()}</div>`
$('main').innerHTML=`<div class="retailIntro"><h1>Groceries & household essentials</h1><p>Choose your products and pay on delivery.</p></div><div id="content">${shop()}</div>`
}
window.addEventListener('hashchange',()=>{
document.body.classList.remove('retail','toggle')
go('Dashboard')
})
window.addEventListener('storage',e=>{
if(e.key===key&&e.newValue){db=JSON.parse(e.newValue);dialog.close();render();toast('Updated from another tab')}
})
