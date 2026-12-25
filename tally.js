(()=>{
const R=document.getElementById('axTally'),app=window.KVApp;
if(!R||!app)return;
const D=()=>app.getData(),cfg=()=>D().config||{};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
window.KVRules={
  sale(t){
    const c=cfg(),max=Number(c.maxDisc)||0;
    if(c.noCredit&&t.total-t.paid>.01)return 'Udhaar band hai. Poora payment lein.';
    if(max&&t.lines.some(l=>l.discount>l.qty*l.rate*max/100+.01))return `Discount ${max}% se zyada nahi ho sakta.`;
    const loss=c.costWarn&&t.lines.filter(l=>l.product&&l.qty&&l.rate-l.discount/l.qty<l.product.rate);
    if(loss&&loss.length&&!confirm('Kharid rate se kam par bik raha hai: '+loss.map(l=>l.item).join(', ')+'. Phir bhi save karein?'))return 'Bill save nahi kiya gaya.';
    return '';
  },
  unlock(){const p=cfg().pin;return !p||prompt('Admin PIN')===p||(alert('PIN galat hai.'),false)},
  date(v=today()){if(cfg().noFuture&&v>today())return 'Aage ki date ki entry band hai.';const l=cfg().lockDate;return l&&v<=l?`${l} tak ki entries lock hain.`:''},
  ok:()=>!cfg().confirm||confirm('Entry save karein?'),
  credit(name,due){
    if(cfg().creditOff||due<=0)return '';
    const p=app.balances().find(x=>x.type==='Customer'&&x.name.toLowerCase()===String(name).trim().toLowerCase());
    const lim=Number(p&&(D().creditLimits||{})[p.id])||0;
    return lim&&p.balance+due>lim?`Credit limit paar ho rahi hai. ${p.name}: limit ₹${lim}, pehle se baaki ₹${Math.round(p.balance)}, naya udhaar ₹${Math.round(due)}`:'';
  }
};
// har form entry par date lock aur confirmation
document.querySelector('main, .main')?.addEventListener('submit',e=>{
  const bad=[...e.target.querySelectorAll('input[type=date]')].map(i=>i.value&&KVRules.date(i.value)).find(Boolean);
  if(bad||!KVRules.ok()){e.preventDefault();e.stopPropagation();if(bad)alert(bad)}
},true);
let tab='config';
const opts=(a,l='name')=>a.map(x=>`<option value="${esc(x.id)}">${esc(x[l])}</option>`).join('');
const check=(k,t)=>`<label class="ax-check"><input type="checkbox" data-cfg="${k}" ${cfg()[k]?'checked':''}>${t}</label>`;
const inp=(k,t,y='text')=>`<label>${t}<input type="${y}" data-cfg="${k}" value="${esc(cfg()[k])}"></label>`;
const pick=(k,t,o,def)=>`<label>${t}<select data-cfg="${k}">${o.map(v=>`<option ${String(cfg()[k]||def)===v?'selected':''}>${v}</option>`).join('')}</select></label>`;
const rows=(a,f)=>a.slice(-10).reverse().map(x=>`<div class="ax-row"><span>${f(x)}</span></div>`).join('');
const pname=id=>esc(D().products.find(p=>p.id===id)?.name||'?');
const views={
  config:()=>check('confirm','Har entry save se pehle poochhein')+check('negStock','Stock khatam hone par bhi sale hone dein')+check('round','POS bill round off karein')+check('creditOff','Credit limit check band karein')+`<label>Is date tak entries lock<input type="date" data-cfg="lockDate" value="${esc(cfg().lockDate)}"></label>`
    +check('noFuture','Aage ki date ki entry band karein')
    +'<h4>Billing ke niyam</h4>'+check('noCredit','Udhaar bikri band karein')+check('costWarn','Kharid rate se kam par bechne se pehle chetavni')+inp('maxDisc','Adhiktam discount % (0 = koi limit nahi)','number')+inp('lowStock','Kam stock ki seema (qty)','number')+check('autoPrint','Sales bill save hote hi print kholein')
    +'<h4>Number aur default</h4>'+check('seq','Bill number 0001, 0002 ke kram mein')+['SI','PI','RV','PV','PR','SR','PO','SO'].map((p,i)=>inp('pre_'+p,['Sales','Purchase','Receipt','Payment','Purchase return','Sales return','Purchase order','Sales order'][i]+' prefix (khali = '+p+'-)')).join('')
    +pick('defGst','Default GST %',['0','5','12','18','28'],'18')+pick('defMode','Default payment mode',['Cash','UPI','Bank transfer','Cheque','Other'],'Cash')
    +'<h4>Party aur invoice print</h4>'+check('needMobile','Naye ledger mein mobile zaroori')+check('gstinCheck','GSTIN format jaanchein')+inp('terms','Terms and conditions')+inp('bankInfo','Invoice par bank details')+inp('thanks','Dhanyavaad message')
    +'<h4>Suraksha</h4>'+check('noDelete','Display & Alter mein delete band karein')+inp('pin','Edit, delete aur settings ke liye PIN','password'),
  credit:()=>`<select id="tc">${opts(D().parties.filter(p=>p.type==='Customer'))}</select><input id="tl" type="number" min="0" placeholder="Credit limit ₹ (0 = koi limit nahi)"><button class="btn primary ax-go" data-do="limit">Limit save</button>`+rows(Object.entries(D().creditLimits||{}),([id,v])=>`${esc(D().parties.find(p=>p.id===id)?.name||id)}: ₹${Number(v)}`),
  bom:()=>`<h4>Naya BOM</h4><label>Taiyar item<select id="bf">${opts(D().products)}</select></label><label>Kachcha maal<select id="br">${opts(D().products)}</select></label><input id="bq" type="number" min="0" step="any" placeholder="1 taiyar item mein kitna lagega"><button class="ax-go" data-do="bom">Is maal ko BOM mein jodein</button><h4>Production</h4><select id="pb">${(D().boms||[]).map(b=>`<option value="${esc(b.id)}">${pname(b.id)}: ${b.comps.map(c=>pname(c.id)+' × '+c.qty).join(', ')}</option>`).join('')}</select><input id="pn" type="number" min="1" placeholder="Kitne banaye"><button class="btn primary ax-go" data-do="make">Production save</button>`+rows(D().productions||[],x=>`${esc(x.date)}: ${pname(x.id)} × ${x.qty}`),
  contra:()=>`<select id="cm"><option>Cash se Bank</option><option>Bank se Cash</option><option>Bank se Bank</option></select><input id="ca" type="number" min="0" placeholder="Amount ₹"><input id="cd" type="date" value="${today()}"><input id="cn" placeholder="Narration / bank ka naam"><button class="btn primary ax-go" data-do="contra">Contra save</button>`+rows(D().contras||[],x=>`${esc(x.date)}: ${esc(x.mode)} ₹${x.amount}<br><small>${esc(x.note)}</small>`)
};
function draw(){
  R.innerHTML=`<div class="ax-grid">${[['config','Configuration'],['credit','Credit limit'],['bom','BOM'],['contra','Contra']].map(([k,t])=>`<button data-t="${k}" class="${k===tab?'btn primary':''}">${t}</button>`).join('')}</div><div>${views[tab]()}</div>`;
}
const $=id=>R.querySelector('#'+id);
const actions={
  limit(d){if(!$('tc').value)return 'Pehle customer banayein.';(d.creditLimits||={})[$('tc').value]=Math.max(0,+$('tl').value||0)},
  bom(d){
    const f=$('bf').value,r=$('br').value,q=+$('bq').value;
    if(!f||f===r||!(q>0))return 'Alag kachcha maal aur sahi quantity chuniye.';
    let b=(d.boms||=[]).find(x=>x.id===f);if(!b)d.boms.push(b={id:f,comps:[]});
    b.comps=b.comps.filter(c=>c.id!==r).concat({id:r,qty:q});
  },
  make(d){
    const b=(d.boms||[]).find(x=>x.id===$('pb').value),n=+$('pn').value;
    if(!b||!(n>0))return 'BOM aur quantity chuniye.';
    const lock=KVRules.date();if(lock)return lock;
    const have=app.stock(),find=id=>d.products.find(p=>p.id===id);
    if(!find(b.id)||b.comps.some(c=>!find(c.id)))return 'BOM ka koi item ab stock mein nahi hai.';
    const short=b.comps.find(c=>(have.find(p=>p.id===c.id)?.qty||0)<c.qty*n);
    if(short&&!cfg().negStock)return 'Kachcha maal kam hai: '+find(short.id).name;
    // stock opening se adjust hota hai
    b.comps.forEach(c=>{const p=find(c.id);p.opening=Number(p.opening||0)-c.qty*n});
    const p=find(b.id);p.opening=Number(p.opening||0)+n;
    (d.productions||=[]).push({date:today(),id:b.id,qty:n});
  },
  contra(d){
    const amount=+$('ca').value,date=$('cd').value;
    if(!(amount>0)||!date)return 'Amount aur date bharein.';
    const lock=KVRules.date(date);if(lock)return lock;
    (d.contras||=[]).push({no:'CON-'+Date.now(),date,mode:$('cm').value,amount,note:$('cn').value});
  }
};
R.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.t){tab=b.dataset.t;return draw()}
  const act=actions[b.dataset.do];if(!act||!KVRules.ok())return;
  const er=act(D());if(er)return alert(er);
  app.save();draw();alert('Save ho gaya');
});
R.addEventListener('change',e=>{const k=e.target.dataset.cfg;if(!k)return;if(!KVRules.unlock())return draw();(D().config||={})[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;app.save();if(k==='seq'||k.startsWith('pre_')||k.startsWith('def'))app.renumber()});
new MutationObserver(()=>{if(R.parentElement.classList.contains('active'))draw()}).observe(R.parentElement,{attributes:true,attributeFilter:['class']});
})();
