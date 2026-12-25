(()=>{
const R=document.getElementById('axStudio'),app=window.KVApp;
if(!R||!app)return;
const D=()=>app.getData(),num=v=>Number(v)||0,r2=n=>Math.round(n*100)/100,low=s=>String(s??'').trim().toLowerCase();
const rs=n=>'₹'+r2(num(n)).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum=(a,f)=>a.reduce((s,x)=>s+num(f(x)),0);
const linesOf=x=>Array.isArray(x.items)&&x.items.length?x.items:[{item:x.item,qty:num(x.qty),rate:num(x.rate),discount:num(x.discount),gstRate:num(x.gstRate),taxable:num(x.taxable),gst:num(x.gst),total:num(x.total)}];
const isPOS=x=>!!x.payments;
const MODES=['Cash','UPI','Bank transfer','Cheque','Other'];

// field = [key,label,kind,options]
const F=(k,l,t='text',o)=>[k,l,t,o];
const doc=[F('date','Date','date'),F('no','Number'),F('party','Party','party'),F('paid','Paid / received ₹','number')];
const ret=[F('date','Date','date'),F('no','Number'),F('party','Party','party'),F('amount','Amount ₹','number'),F('note','Reason')];
const order=[F('date','Date','date'),F('no','Number'),F('party','Party','party'),F('item','Item'),F('qty','Qty','number'),F('rate','Rate ₹','number'),F('note','Remarks')];
const T={
 sales:{t:'Sales bills',p:'Customer',f:doc},
 purchases:{t:'Purchase bills',p:'Supplier',f:doc},
 vouchers:{t:'Receipt / Payment',f:[F('date','Date','date'),F('no','Number'),F('party','Party','party'),F('amount','Amount ₹','number'),F('mode','Mode','select',MODES),F('note','Reference')]},
 salesReturns:{t:'Sales returns',p:'Customer',f:ret},
 purchaseReturns:{t:'Purchase returns',p:'Supplier',f:ret},
 salesOrders:{t:'Sales orders',p:'Customer',f:order},
 purchaseOrders:{t:'Purchase orders',p:'Supplier',f:order},
 parties:{t:'Party ledgers',f:[F('name','Ledger name'),F('type','Type','select',['Customer','Supplier']),F('state','State'),F('gstin','GSTIN'),F('mobile','Mobile'),F('opening','Opening balance ₹','number')]},
 products:{t:'Stock items',f:[F('name','Item name'),F('sku','SKU'),F('hsn','HSN'),F('gst','GST %','number'),F('opening','Opening stock','number'),F('rate','Rate ₹','number'),F('mrp','MRP ₹','number'),F('category','Category'),F('description','Description'),F('online','Online listing','check')]},
 contras:{t:'Contra',f:[F('date','Date','date'),F('mode','Mode','select',['Cash se Bank','Bank se Cash','Bank se Bank']),F('amount','Amount ₹','number'),F('note','Narration')]},
 productions:{t:'Production',f:[F('date','Date','date'),F('qty','Quantity','number')]},
 boms:{t:'BOM',f:[]},
 creditLimits:{t:'Credit limits',f:[F('limit','Limit ₹','number')]},
 banks:{t:'Bank accounts',f:[F('name','Bank name'),F('last4','A/c ke aakhri 4 ank'),F('opening','Opening balance ₹','number')]},
 bankTxns:{t:'Bank entries',f:[F('date','Date','date'),F('type','Type','select',['Jama','Nikasi']),F('amount','Amount ₹','number'),F('note','Narration')]},
 expenses:{t:'Expenses'},employees:{t:'Employees'},onlineOrders:{t:'Online orders'}
};
const pname=id=>D().products.find(p=>p.id===id)?.name||id;
const list=k=>k==='creditLimits'?Object.entries(D().creditLimits||{}).map(([id,limit])=>({id,limit,name:D().parties.find(p=>p.id===id)?.name||id})):(D()[k]||[]);
const title=(k,x)=>k==='boms'?pname(x.id):k==='productions'?pname(x.id)+' × '+x.qty:[x.no||x.erpInvoice||x.name||x.mode||x.type||x.id,x.party].filter(Boolean).join(', ');
const value=x=>x.total??x.amount??x.limit??x.opening??'';

let tab='data',type='sales',q='',from='',to='',edit=null,openParty=null,by='day',lastTable=[];
const inRange=x=>(!from||(x.date||'')>=from)&&(!to||(x.date||'')<=to);
const table=(head,rows,acts)=>{
 lastTable=[head,...rows];
 return rows.length?`<div class="ds-scroll"><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}${acts?'<th></th>':''}</tr></thead><tbody>${rows.map((r,i)=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}${acts?`<td>${acts(i)}</td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p>Is filter mein koi data nahi hai.</p>';
};
const cards=a=>`<div class="ax-stats">${a.map(([l,v])=>`<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>`;
const bars=(h,a,fmt=rs)=>{const max=Math.max(1,...a.map(x=>Math.abs(x[1])));return `<h4>${h}</h4>`+(a.length?a.map(([l,v,c])=>`<div class="ds-bar"><span>${esc(l)}</span><i><u style="width:${Math.abs(v)/max*100}%;background:${c||'#ffbf55'}"></u></i><b>${fmt(v)}</b></div>`).join(''):'<p>Data nahi hai.</p>')};

/* ---------- money book: cash + bank ---------- */
function money(){
 const d=D(),out=[],add=(src,date,label,inn,outv,cash)=>{if(inn||outv)out.push({src,date,label,in:num(inn),out:num(outv),cash})};
 d.vouchers.forEach(x=>add(x,x.date,`${x.no}, ${x.party}, ${x.mode||'Cash'}`,x.type==='receipt'?x.amount:0,x.type==='payment'?x.amount:0,(x.mode||'Cash')==='Cash'));
 d.sales.forEach(x=>{if(isPOS(x)){add(x,x.date,`${x.no}, ${x.party}, UPI/Card`,num(x.payments.upi)+num(x.payments.card),0,false);add({},x.date,`${x.no}, ${x.party}, Cash`,x.payments.cash,0,true)}else add({},x.date,`${x.no}, ${x.party}`,x.paid,0,true)});
 d.purchases.forEach(x=>add({},x.date,`${x.no}, ${x.party}`,0,x.paid,true));
 (d.contras||[]).forEach(x=>{if(x.mode==='Bank se Bank')return;const toBank=x.mode==='Cash se Bank';const start=out.length;add(x,x.date,`${x.mode} ${x.note||''}`,toBank?x.amount:0,toBank?0:x.amount,false);add({},x.date,x.mode,toBank?0:x.amount,toBank?x.amount:0,true);out.slice(start).forEach(e=>e.transfer=true)});
 (d.bankTxns||[]).forEach(x=>add(x,x.date,x.note||x.type,x.type==='Jama'?x.amount:0,x.type==='Nikasi'?x.amount:0,false));
 return out.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
}
let bankSel='',bankRows=[];
function banking(){
 const banks=D().banks||[],all=money(),first=banks[0]?.id||'';
 const idOf=e=>banks.some(b=>b.id===e.src.bankId)?e.src.bankId:first;
 const mine=all.filter(e=>!e.cash&&(!bankSel||idOf(e)===bankSel));
 const opening=sum(banks.filter(b=>!bankSel||b.id===bankSel),b=>b.opening);
 let bal=opening+sum(mine.filter(e=>from&&e.date<from),e=>e.in-e.out);
 bankRows=mine.filter(inRange);
 const rows=bankRows.map(e=>[e.date,e.label,e.in?rs(e.in):'',e.out?rs(e.out):'',rs(bal+=e.in-e.out),e.src.cleared?'Haan':'Nahi']);
 const cash=all.filter(e=>e.cash&&(!to||e.date<=to));
 const opts=sel=>banks.map(b=>`<option value="${esc(b.id)}" ${b.id===sel?'selected':''}>${esc(b.name)} ${esc(b.last4?'••'+b.last4:'')}</option>`).join('');
 return cards([['Bank balance',rs(opening+sum(mine.filter(e=>!to||e.date<=to),e=>e.in-e.out))],['Cash balance',rs(sum(cash,e=>e.in-e.out))],['Clear hona baaki',rs(sum(bankRows.filter(e=>!e.src.cleared),e=>e.in-e.out))],['Accounts',banks.length]])
 +`<div class="ds-row"><button data-new="banks">＋ Bank account</button><button data-new="bankTxns">＋ Jama / Nikasi</button></div>
 <select data-set="bankSel"><option value="">Sabhi bank</option>${opts(bankSel)}</select><h4>Bank book</h4>`
 +table(['Date','Vivaran','Jama','Nikasi','Balance','Clear'],rows,i=>`<button data-clear="${i}">${bankRows[i].src.cleared?'Unclear':'Clear'}</button>${banks.length>1?`<select data-move="${i}">${opts(idOf(bankRows[i]))}</select>`:''}`)
 +'<p><small>Invoice aur Purchase form ke "paid" mein payment mode nahi hota, isliye woh cash maana gaya hai.</small></p>';
}

/* ---------- reports ---------- */
function stockView(){
 const d=D(),tot=(a,n,f)=>sum(a.filter(inRange).flatMap(linesOf).filter(l=>low(l.item)===low(n)),f);
 const rows=app.stock().filter(p=>low(p.name).includes(low(q))).map(p=>[p.name,p.opening||0,tot(d.purchases,p.name,l=>l.qty),tot(d.sales,p.name,l=>l.qty),r2(p.qty),rs(p.qty*p.rate),rs(tot(d.sales,p.name,l=>l.total)),p.qty<=0?'Khatam':p.qty<=num(d.config?.lowStock)?'Kam':'Theek']);
 return cards([['Stock value',rs(sum(app.stock(),p=>p.qty*p.rate))],['Khatam items',app.stock().filter(p=>p.qty<=0).length]])+table(['Item','Opening','Kharid','Bikri','Closing (aaj)','Stock value','Sale ₹','Status'],rows);
}
function ledgerView(){
 const ps=app.balances().filter(p=>low(p.name).includes(low(q))),p=ps.find(x=>x.id===openParty);
 if(p){
  let dr=0,cr=0;
  const rows=p.rows.slice().sort((a,b)=>a.date.localeCompare(b.date)).filter(inRange).map(x=>{dr+=num(x.debit);cr+=num(x.credit);return[x.date,x.ref,x.type,rs(x.debit),rs(x.credit)]});
  return `<button data-back>← Sabhi ledger</button><h4>${esc(p.name)} (${p.type})</h4>`+cards([['Total debit',rs(dr)],['Total credit',rs(cr)],['Opening',rs(p.opening)],['Balance (aaj)',rs(p.balance)]])+table(['Date','Ref','Type','Debit','Credit'],rows);
 }
 return table(['Ledger','Type','Debit','Credit','Balance'],ps.map(p=>[p.name,p.type,rs(sum(p.rows.filter(inRange),x=>x.debit)),rs(sum(p.rows.filter(inRange),x=>x.credit)),rs(p.balance)]),i=>`<button data-party="${esc(ps[i].id)}">Khata</button>`);
}
function periods(n){
 const d=D(),m={};
 const add=(a,col,f)=>a.filter(inRange).forEach(x=>{const k=String(x.date||'').slice(0,n);(m[k]||=[0,0,0,0])[col]+=num(f(x))});
 add(d.sales,0,x=>x.total);add(d.purchases,1,x=>x.total);
 const m2=money().filter(e=>!e.transfer);add(m2,2,e=>e.in);add(m2,3,e=>e.out);
 return Object.entries(m).sort((a,b)=>a[0].localeCompare(b[0]));
}
function dateView(){
 const n={day:10,month:7,year:4}[by];
 return `<select data-set="by">${[['day','Din wise'],['month','Mahina wise'],['year','Saal wise']].map(([v,t])=>`<option value="${v}" ${by===v?'selected':''}>${t}</option>`).join('')}</select>`
 +table(['Date','Sales','Purchase','Paisa aaya','Paisa gaya'],periods(n).reverse().map(([k,v])=>[k,...v.map(rs)]));
}
function chartView(){
 const d=D(),s=d.sales.filter(inRange),group=(a,key,val)=>Object.entries(a.reduce((m,x)=>(m[key(x)]=(m[key(x)]||0)+num(val(x)),m),{})).sort((a,b)=>b[1]-a[1]).slice(0,8);
 const lines=s.flatMap(linesOf),m=money().filter(e=>!e.transfer&&inRange(e));
 lastTable=[['Mahina','Sales','Purchase','Paisa aaya','Paisa gaya'],...periods(7).map(([k,v])=>[k,...v])];
 return bars('Mahina wise sales aur purchase',periods(7).flatMap(([k,v])=>[[k+' sale',v[0]],[k+' kharid',v[1],'#6ea8ff']]))
 +bars('Sabse zyada bikne wale item (qty)',group(lines,l=>l.item,l=>l.qty),v=>r2(v))
 +bars('Top customer',group(s,x=>x.party,x=>x.total))
 +bars('Top supplier',group(d.purchases.filter(inRange),x=>x.party,x=>x.total))
 +bars('Paisa aaya: cash vs bank',[['Cash',sum(m.filter(e=>e.cash),e=>e.in)],['Bank',sum(m.filter(e=>!e.cash),e=>e.in),'#6ee7b7']])
 +bars('Stock value item wise',app.stock().map(p=>[p.name,p.qty*p.rate]).sort((a,b)=>b[1]-a[1]).slice(0,8));
}

/* ---------- display & alter ---------- */
let shown=[];
function dataView(){
 shown=list(type).filter(x=>(!x.date||inRange(x))&&low(JSON.stringify(x)+title(type,x)).includes(low(q))).reverse();
 const bin=D().recycle||[];
 return `<select data-set="type">${Object.entries(T).map(([k,v])=>`<option value="${k}" ${k===type?'selected':''}>${v.t} (${list(k).length})</option>`).join('')}</select>`
 +(['banks','bankTxns'].includes(type)?`<button data-new="${type}">＋ Naya</button>`:'')
 +table(['Date','Vivaran','Value'],shown.map(x=>[x.date||'',title(type,x),value(x)]),i=>`<button data-view="${i}">Dekhein</button><button data-edit="${i}">Edit</button><button data-del="${i}">Delete</button>`)
 +`<h4>Recycle bin (${bin.length})</h4>`+(bin.slice(-10).reverse().map((b,i)=>`<div class="ax-row"><span>${esc(T[b.key]?.t)}: ${esc(b.label)}</span><button data-restore="${bin.length-1-i}">Wapas laayein</button></div>`).join('')||'<p>Khali hai.</p>');
}
function show(v){
 if(v&&typeof v==='object')return '<div class="ds-nest">'+Object.entries(v).map(([k,x])=>`<div><small>${esc(k)}</small> ${show(x)}</div>`).join('')+'</div>';
 return esc(v);
}
const input=([k,l,t,o],v,x)=>{
 if(t==='party')o=D().parties.filter(p=>p.type===(T[edit.key].p||x.partyType)).map(p=>p.name),t='select';
 if(t==='select')return `<label>${l}<select data-f="${k}">${[...new Set([v,...o].filter(Boolean))].map(n=>`<option ${n===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
 if(t==='check')return `<label class="ax-check"><input type="checkbox" data-f="${k}" ${v!==false?'checked':''}>${l}</label>`;
 return `<label>${l}<input data-f="${k}" type="${t}" ${t==='number'?'step="any"':''} value="${esc(v)}"></label>`;
};
const lineRow=l=>`<div class="ds-line" data-line data-old="${esc(JSON.stringify(l))}">${[['item','Item','text'],['qty','Qty','number'],['rate','Rate','number'],['discount','Disc ₹','number'],['gstRate','GST %','number']].map(([k,t,y])=>`<label>${t}<input data-l="${k}" type="${y}" ${y==='number'?'step="any" min="0"':'list="productOptions"'} value="${esc(l[k]??(y==='number'?0:''))}"></label>`).join('')}<button data-rm>✕</button></div>`;
function editor(){
 const {key,rec:x,isNew}=edit,isDoc=key==='sales'||key==='purchases';
 let fields=T[key].f||Object.keys(x).filter(k=>k!=='id'&&typeof x[k]!=='object').map(k=>F(k,k,typeof x[k]==='number'?'number':'text'));
 if(isDoc&&isPOS(x))fields=fields.filter(f=>f[0]!=='paid').concat([F('discount','Bill discount ₹','number'),F('cash','Cash ₹','number'),F('upi','UPI ₹','number'),F('card','Card ₹','number')]);
 return `<h4>${isNew?'Naya':'Edit'}: ${esc(T[key].t)}</h4>${fields.map(f=>input(f,['cash','upi','card'].includes(f[0])?x.payments[f[0]]:x[f[0]],x)).join('')}`
 +(isDoc?`<h4>Items</h4><div id="dsLines">${linesOf(x).map(lineRow).join('')}</div><button data-addline>＋ Item</button>`:'')
 +(key==='boms'?x.comps.map((c,i)=>`<label>${esc(pname(c.id))} (0 = hatayein)<input type="number" min="0" step="any" data-comp="${i}" value="${c.qty}"></label>`).join(''):'')
 +`<div class="ds-row"><button class="btn primary" data-save>Save</button><button data-back>Cancel</button></div>`;
}

/* ---------- save / delete ---------- */
const locked=date=>date&&window.KVRules?.date(date);
const commit=()=>{app.save();draw()};
const allDocs=()=>['sales','purchases','vouchers','purchaseReturns','salesReturns','purchaseOrders','salesOrders'].flatMap(k=>D()[k]||[]);
const partyDocs=p=>(p.type==='Customer'?['sales','salesReturns','salesOrders','vouchers']:['purchases','purchaseReturns','purchaseOrders','vouchers']).flatMap(k=>(D()[k]||[]).filter(x=>low(x.party)===low(p.name)&&(k!=='vouchers'||x.partyType===p.type)));
const itemDocs=n=>['sales','purchases','salesOrders','purchaseOrders'].flatMap(k=>D()[k]||[]).filter(x=>linesOf(x).some(l=>low(l.item)===low(n)));
// production ka asar opening stock par hota hai
function produce(id,qty){
 const b=(D().boms||[]).find(b=>b.id===id),p=i=>D().products.find(p=>p.id===i);if(!b)return;
 b.comps.forEach(c=>{const m=p(c.id);if(m)m.opening=num(m.opening)-c.qty*qty});
 const f=p(id);if(f)f.opening=num(f.opening)+qty;
}
function save(){
 const {key,rec:x,isNew}=edit,n={...x};
 R.querySelectorAll('[data-f]').forEach(e=>{const k=e.dataset.f;n[k]=e.type==='checkbox'?e.checked:e.type==='number'?num(e.value):e.value.trim()});
 if(!isNew&&key!=='creditLimits'&&!list(key).includes(x))return alert('Data cloud se badal gaya hai. Dobara kholiye.');
 const lock=locked(x.date)||locked(n.date);if(lock)return alert(lock);
 if([...R.querySelectorAll('input[type=number]')].some(e=>num(e.value)<0))return alert('Negative value nahi chalegi.');
 if('date'in n&&!n.date)return alert('Date bharein.');
 if('amount'in n&&!(n.amount>0))return alert('Amount 0 se zyada hona chahiye.');
 if('no'in n&&n.no!==x.no&&(!n.no||allDocs().some(o=>o!==x&&low(o.no)===low(n.no))))return alert('Number khali hai ya pehle se use hua hai.');
 if('name'in n&&['parties','products','banks'].includes(key)&&(!n.name||list(key).some(o=>o!==x&&low(o.name)===low(n.name)&&o.type===n.type)))return alert('Naam khali hai ya pehle se hai.');
 if('last4'in n&&n.last4&&!/^\d{4}$/.test(n.last4))return alert('Sirf aakhri 4 ank likhein.');
 if(key==='sales'||key==='purchases'){
  const rows=[...R.querySelectorAll('[data-line]')];if(!rows.length)return alert('Kam se kam ek item chahiye.');
  let changed=rows.length!==linesOf(x).length||n.party!==x.party||num(n.discount)!==num(x.discount);
  const items=rows.map(r=>{
   const old=JSON.parse(r.dataset.old),l={...old};
   r.querySelectorAll('[data-l]').forEach(e=>{const k=e.dataset.l,v=e.type==='number'?num(e.value):e.value.trim();if(v!==(old[k]??(e.type==='number'?0:'')))changed=true;l[k]=v});
   return l;
  });
  if(items.some(l=>!(l.qty>0)||!D().products.some(p=>low(p.name)===low(l.item))&&!linesOf(x).some(o=>o.item===l.item)))return alert('Har row mein sahi item aur quantity bharein.');
  if(changed){
   const party=D().parties.find(p=>p.type===T[key].p&&low(p.name)===low(n.party)),a=low(party?.state),b=low(D().profile.state),intra=isPOS(x)?!a||!b||a===b:!!a&&a===b;
   const gross=sum(items,l=>l.qty*l.rate),net=Math.max(0,gross-num(n.discount));
   items.forEach(l=>{
    if(isPOS(x)){l.total=r2(l.qty*l.rate*(gross?net/gross:0));l.taxable=r2(l.total*100/(100+l.gstRate));l.gst=r2(l.total-l.taxable)}
    else{l.taxable=r2(Math.max(0,l.qty*l.rate-l.discount));l.gst=r2(l.taxable*l.gstRate/100);l.total=r2(l.taxable+l.gst)}
    l.cgst=intra?r2(l.gst/2):0;l.sgst=intra?r2(l.gst-l.cgst):0;l.igst=intra?0:l.gst;l.gstMode=intra?'INTRA-STATE':'INTER-STATE';
   });
   Object.assign(n,{items,item:items.map(l=>`${l.item} (${l.qty})`).join(', '),qty:sum(items,l=>l.qty),rate:items[0].rate,gstRate:items[0].gstRate,gstMode:items[0].gstMode,partyId:party?.id||x.partyId});
   ['taxable','gst','cgst','sgst','igst','total'].forEach(k=>n[k]=r2(sum(items,l=>l[k])));
   if(isPOS(x)&&D().config?.round)n.total=Math.round(net);
  }
  if(isPOS(x)){
   n.payments={cash:n.cash,upi:n.upi,card:n.card};delete n.cash;delete n.upi;delete n.card;
   n.paid=r2(sum(Object.values(n.payments),v=>v));
  }
  if(n.paid>num(n.total)+.01)return alert(`Paid ${rs(n.paid)} total ${rs(n.total)} se zyada hai. Payment theek karein.`);
 }
 if(key==='salesOrders'||key==='purchaseOrders')n.total=r2(n.qty*n.rate);
 if(!window.KVRules?.ok())return;
 if(key==='boms')n.comps=x.comps.map((c,i)=>({...c,qty:num(R.querySelector(`[data-comp="${i}"]`).value)})).filter(c=>c.qty>0);
 if(key==='vouchers'&&n.party!==x.party)n.partyId=D().parties.find(p=>p.name===n.party&&p.type===x.partyType)?.id;
 if(key==='parties'&&!isNew){
  const linked=partyDocs(x);
  if(n.type!==x.type&&linked.length)return alert('Is ledger mein entries hain, type nahi badal sakte.');
  linked.forEach(o=>o.party=n.name);
 }
 if(key==='products'&&n.name!==x.name)itemDocs(x.name).forEach(o=>{
  (o.items||[]).forEach(l=>{if(low(l.item)===low(x.name))l.item=n.name});
  o.item=o.items?o.items.map(l=>`${l.item} (${l.qty})`).join(', '):n.name;
 });
 if(key==='productions')produce(x.id,n.qty-x.qty);
 if(key==='creditLimits')D().creditLimits[x.id]=n.limit;
 else if(isNew)(D()[key]||=[]).push(n);
 else Object.assign(x,n);
 edit=null;commit();
}
function remove(x){
 const lock=locked(x.date);if(lock)return alert(lock);
 const linked=type==='parties'?partyDocs(x).length:type==='products'?itemDocs(x.name).length+(D().boms||[]).filter(b=>b.id===x.id||b.comps.some(c=>c.id===x.id)).length:0;
 if(!confirm(`${title(type,x)} delete karein?`+(linked?`\n\nDhyan dein: ${linked} entries is se judi hain. Woh rahengi, par ledger/stock hisaab mein iska naam nahi dikhega.`:'')))return;
 const d=D();
 (d.recycle||=[]).push({key:type,label:title(type,x),row:x});d.recycle=d.recycle.slice(-100);
 if(type==='productions')produce(x.id,-x.qty);
 if(type==='creditLimits')delete d.creditLimits[x.id];else d[type].splice(d[type].indexOf(x),1);
 commit();
}
function restore(i){
 const d=D(),b=d.recycle[i],x=b.row,lock=locked(x.date);if(lock)return alert(lock);
 if(x.no&&allDocs().some(o=>low(o.no)===low(x.no)))return alert('Yeh number ab kisi aur entry mein hai.');
 if(x.name&&['parties','products'].includes(b.key)&&d[b.key].some(o=>low(o.name)===low(x.name)&&o.type===x.type))return alert('Is naam ka record pehle se hai.');
 if(b.key==='creditLimits')(d.creditLimits||={})[x.id]=x.limit;else(d[b.key]||=[]).push(x);
 if(b.key==='productions')produce(x.id,x.qty);
 d.recycle.splice(i,1);commit();
}
function csv(){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff'+lastTable.map(r=>r.map(c=>{let s=String(c??'');if(/^[=+@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\n')],{type:'text/csv'}));
 a.download=`kv-${tab}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

/* ---------- screen ---------- */
const views={data:['Display & Alter',dataView],stock:['Stock wise',stockView],ledger:['Ledger wise',ledgerView],date:['Date wise',dateView],chart:['Charts',chartView],bank:['Banking',banking]};
function draw(){
 if(edit){R.innerHTML=editor();return}
 const d=D();lastTable=[];
 R.innerHTML=`<div class="ax-grid">${Object.entries(views).map(([k,v])=>`<button data-tab="${k}" class="${k===tab?'btn primary':''}">${v[0]}</button>`).join('')}</div>
 ${cards([['Sales',rs(sum(d.sales.filter(inRange),x=>x.total))],['Purchase',rs(sum(d.purchases.filter(inRange),x=>x.total))]])}
 <div class="ds-row"><label>Se<input type="date" data-set="from" value="${from}"></label><label>Tak<input type="date" data-set="to" value="${to}"></label></div>
 ${['data','stock','ledger'].includes(tab)?`<input data-set="q" placeholder="Search karke Enter dabayein" value="${esc(q)}">`:''}
 ${views[tab][1]()}${tab!=='chart'?'<button data-csv>CSV download</button>':''}`;
}
R.addEventListener('change',e=>{
 const k=e.target.dataset.set;
 if(k){const v=e.target.value;({type:()=>type=v,q:()=>q=v,from:()=>from=v,to:()=>to=v,by:()=>by=v,bankSel:()=>bankSel=v})[k]();draw()}
 if(e.target.dataset.move!==undefined){bankRows[e.target.dataset.move].src.bankId=e.target.value;commit()}
});
R.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const k=b.dataset;
 if(k.tab){tab=k.tab;q='';openParty=null;draw()}
 if(k.view!==undefined){const x=shown[k.view],tr=b.closest('tr'),nx=tr.nextElementSibling;if(nx?.dataset.detail!==undefined)nx.remove();else tr.insertAdjacentHTML('afterend',`<tr data-detail><td colspan="4">${show(x)}</td></tr>`)}
 if((k.edit!==undefined||k.del!==undefined||k.restore!==undefined)&&window.KVRules&&!window.KVRules.unlock())return;
 if(k.del!==undefined&&D().config?.noDelete)return alert('Delete Advanced config mein band hai.');
 if(k.edit!==undefined){const x=shown[k.edit];edit={key:type,rec:x};draw()}
 if(k.del!==undefined)remove(shown[k.del]);
 if(k.restore!==undefined)restore(+k.restore);
 if(k.new){edit={key:k.new,isNew:true,rec:{id:k.new+'-'+Date.now(),...(k.new==='banks'?{name:'',last4:'',opening:0}:{date:new Date().toLocaleDateString('en-CA'),type:'Jama',amount:0,note:'',bankId:bankSel})}};draw()}
 if(k.clear!==undefined){const s=bankRows[k.clear].src;s.cleared=!s.cleared;commit()}
 if(k.party){openParty=k.party;draw()}
 if('back'in k){edit=null;openParty=null;draw()}
 if('save'in k)save();
 if('addline'in k)R.querySelector('#dsLines').insertAdjacentHTML('beforeend',lineRow({item:'',qty:1,rate:0,discount:0,gstRate:18}));
 if('rm'in k)b.closest('[data-line]').remove();
 if('csv'in k)csv();
});
new MutationObserver(()=>{if(R.parentElement.classList.contains('active')){edit=null;draw()}}).observe(R.parentElement,{attributes:true,attributeFilter:['class']});
})();
