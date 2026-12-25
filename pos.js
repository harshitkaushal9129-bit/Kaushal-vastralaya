(()=>{
const R=document.getElementById('axPos'),app=window.KVApp;
if(!R||!app)return;
const $=s=>R.querySelector(s),r2=n=>Math.round(n*100)/100,rs=n=>'₹'+r2(n).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cart=[],last=null;
const lines=x=>x.items||[{item:x.item,qty:x.qty}];
function stockOf(p){
  const d=app.getData(),n=p.name.toLowerCase();
  const tot=a=>a.reduce((s,x)=>s+lines(x).reduce((t,l)=>t+(String(l.item||'').toLowerCase()===n?Number(l.qty)||0:0),0),0);
  return Number(p.opening||0)+tot(d.purchases)-tot(d.sales);
}
R.innerHTML=`<input id="pq" placeholder="Item ka naam ya SKU / barcode"><div id="plist"></div><h4>Bill</h4><div id="pcart"></div>
<input id="pdisc" type="number" min="0" inputmode="decimal" placeholder="Discount ₹"><h4 id="ptotal"></h4>
<input id="pname" placeholder="Customer ka naam (udhaar ke liye zaroori)">
<h4>Multimode payment</h4><div class="ax-pay">${['cash','upi','card'].map(m=>`<label>${m.toUpperCase()}<input id="p_${m}" type="number" min="0" inputmode="decimal" placeholder="0"><button data-full="${m}">Baaki yahan</button></label>`).join('')}</div>
<h4 id="pdue"></h4><div class="ax-pay"><button class="btn primary" data-act="save">Bill save</button><button data-act="hold">Hold / Wapas</button><button data-act="print">Print</button></div>`;
const val=id=>Math.max(0,Number($(id).value)||0);
const gross=()=>r2(cart.reduce((s,l)=>s+l.qty*l.rate,0));
const total=()=>{const t=r2(Math.max(0,gross()-val('#pdisc')));return app.getData().config?.round?Math.round(t):t};
const given=()=>r2(val('#p_cash')+val('#p_upi')+val('#p_card'));
function money(){
  $('#ptotal').textContent=`Total: ${rs(total())}`;
  const d=r2(total()-given());
  $('#pdue').textContent=d>0?`Udhaar / baaki: ${rs(d)}`:d<0?`Customer ko wapas: ${rs(-d)}`:'Poora payment';
}
function list(){
  const q=$('#pq').value.trim().toLowerCase();
  $('#plist').innerHTML=app.getData().products.filter(p=>(p.name+' '+(p.sku||'')).toLowerCase().includes(q)).slice(0,8).map(p=>`<div class="ax-row"><span>${esc(p.name)}<br><small>${rs(p.rate||0)}, stock ${stockOf(p)}</small></span><button data-add="${esc(p.id)}" aria-label="Jodein">+</button></div>`).join('')||'<p>Item nahi mila. Pehle Stock mein jodein.</p>';
}
function draw(){
  $('#pcart').innerHTML=cart.map((l,i)=>`<div class="ax-row"><span>${esc(l.item)}<br><small>${l.qty} × ${rs(l.rate)}</small></span><button data-q="${i}:-1">−</button><button data-q="${i}:1">+</button></div>`).join('')||'<p>Bill khali hai</p>';
  money();
}
function add(id){
  const p=app.getData().products.find(x=>String(x.id)===id);if(!p)return;
  let l=cart.find(x=>x.id===p.id);
  if((l?l.qty:0)+1>stockOf(p)&&!app.getData().config?.negStock)return alert('Stock kam hai: '+p.name);
  if(l)l.qty++;else cart.push({id:p.id,item:p.name,qty:1,rate:Number(p.rate)||0,gstRate:Number(p.gst)||0,hsn:p.hsn||''});
  draw();
}
function save(){
  if(!cart.length)return alert('Bill mein item jodein.');
  const d=app.getData(),t=total(),g=gross(),got=given(),name=$('#pname').value.trim();
  if(val('#pdisc')>g)return alert('Discount bill se zyada hai.');
  const change=r2(Math.max(0,got-t));
  if(change>val('#p_cash'))return alert('UPI/Card ki rakam total se zyada hai.');
  if(got<t&&!name)return alert('Udhaar ke liye customer ka naam likhein.');
  for(const l of cart){const p=d.products.find(x=>x.id===l.id);if(!p||!d.config?.negStock&&l.qty>stockOf(p))return alert('Stock kam hai: '+l.item)}
  const pname=name||'Cash Customer',rules=window.KVRules;
  const er=rules?.date()||rules?.sale({total:t,paid:Math.min(got,t),lines:cart.map(l=>({...l,discount:g?l.qty*l.rate*val('#pdisc')/g:0,product:d.products.find(p=>p.id===l.id)}))})||rules?.credit(pname,t-got);if(er)return alert(er);
  if(rules&&!rules.ok())return;
  let party=d.parties.find(x=>x.type==='Customer'&&x.name.toLowerCase()===pname.toLowerCase());
  if(!party){party={id:'CUS-'+Date.now(),name:pname,type:'Customer',state:d.profile?.state||'Uttar Pradesh',gstin:'',mobile:'',opening:0};d.parties.push(party)}
  // Rates are treated as GST inclusive
  const items=cart.map(({id,...l})=>{const amt=r2(l.qty*l.rate*(g?t/g:0)),taxable=r2(amt*100/(100+l.gstRate));return{...l,taxable,gst:r2(amt-taxable),total:amt}});
  const norm=v=>String(v||'').trim().toLowerCase(),a=norm(party.state),b=norm(d.profile?.state),intra=!a||!b||a===b,mode=intra?'INTRA-STATE':'INTER-STATE';
  items.forEach(x=>{x.cgst=intra?r2(x.gst/2):0;x.sgst=intra?r2(x.gst-x.cgst):0;x.igst=intra?0:x.gst;x.gstMode=mode});
  const sumK=k=>r2(items.reduce((s,x)=>s+x[k],0)),gst=sumK('gst'),now=new Date();
  const date=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
  last={no:'POS-'+Date.now().toString().slice(-8),date,party:party.name,partyId:party.id,items,item:items.map(x=>`${x.item} (${x.qty})`).join(', '),qty:items.reduce((s,x)=>s+x.qty,0),rate:items[0].rate,taxable:sumK('taxable'),gst,cgst:sumK('cgst'),sgst:sumK('sgst'),igst:sumK('igst'),gstMode:mode,gstRate:items[0].gstRate,total:t,discount:val('#pdisc'),paid:r2(Math.min(got,t)),payments:{cash:r2(val('#p_cash')-change),upi:val('#p_upi'),card:val('#p_card')}};
  d.sales.push(last);app.save();
  cart=[];R.querySelectorAll('input').forEach(i=>i.value='');draw();list();
  alert(`Bill ${last.no} save ho gaya`+(change?`. Wapas dein: ${rs(change)}`:''));
}
function print(){
  if(!last)return alert('Pehle bill save karein.');
  const w=window.open('','_blank');if(!w)return alert('Popup allow karein.');
  const s=last,pay=Object.entries(s.payments).filter(x=>x[1]).map(([k,v])=>`${k.toUpperCase()}: ${rs(v)}`).join('<br>');
  w.document.write(`<body style="font:13px monospace;max-width:280px"><h3>${esc(app.getData().profile?.name||'Kaushal Vastralaya')}</h3>${s.no}<br>${s.date}<br>${esc(s.party)}<hr>${s.items.map(l=>`${esc(l.item)}<br>${l.qty} × ${rs(l.rate)}`).join('<br>')}<hr>Discount: ${rs(s.discount)}<br><b>Total: ${rs(s.total)}</b><br>GST (shamil): ${rs(s.gst)}<br>${pay}<br>Baaki: ${rs(s.total-s.paid)}`);
  w.document.close();w.print();
}
function hold(){
  try{
    if(cart.length){if(localStorage.getItem('kv_pos_hold'))return alert('Ek bill pehle se hold par hai.');localStorage.setItem('kv_pos_hold',JSON.stringify(cart));cart=[]}
    else{cart=JSON.parse(localStorage.getItem('kv_pos_hold'))||[];localStorage.removeItem('kv_pos_hold')}
    draw();
  }catch{alert('Hold nahi ho paya.')}
}
R.addEventListener('input',e=>e.target.id==='pq'?list():money());
R.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const k=b.dataset;
  if(k.add)add(k.add);
  if(k.q){const[i,n]=k.q.split(':').map(Number);if(n>0)add(String(cart[i].id));else{if(!--cart[i].qty)cart.splice(i,1);draw()}}
  if(k.full){e.preventDefault();const f=$('#p_'+k.full);f.value='';f.value=r2(Math.max(0,total()-given()))||'';money()}
  if(k.act)({save,hold,print})[k.act]();
});
new MutationObserver(()=>{if(R.parentElement.classList.contains('active')){list();draw()}}).observe(R.parentElement,{attributes:true,attributeFilter:['class']});
list();draw();
})();
