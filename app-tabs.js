(()=>{
const $=id=>document.getElementById(id),P=$('axProfile'),G=$('axGame');
if(!P||!G)return;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const rs=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const sum=(a,k)=>(a||[]).reduce((s,x)=>s+Number(x[k]||0),0);

function profile(){
  const d=get('kv_ultimate',{}),p=d.profile||{},v=d.vouchers||[],today=new Date().toISOString().slice(0,10);
  const stats=[['Aaj ki sale',rs(sum((d.sales||[]).filter(x=>x.date===today),'total'))],['Kul sale',rs(sum(d.sales,'total'))],['Kul purchase',rs(sum(d.purchases,'total'))],['Receipt',rs(sum(v.filter(x=>x.type==='receipt'),'amount'))],['Parties',(d.parties||[]).length],['Items',(d.products||[]).length]];
  const go=[['studio','🗂️','Display & Alter'],['tally','🛠️','Advanced config'],['sales','🧾','Sales bill'],['purchase','📥','Purchase'],['parties','📒','Ledgers'],['products','📦','Stock'],['reports','📊','Reports'],['settings','⚙️','Settings']];
  const act=[['themeToggle','🌙','Theme'],['shareBtn','🔗','Share'],['installBtn','📲','Install'],['signOutBtn','🚪','Sign out']];
  P.innerHTML=`<header class="ax-hero"><div class="ax-avatar">KV</div><div><h3></h3><p></p></div></header>
  <div class="ax-stats">${stats.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
  <h4>Business tools</h4><div class="ax-grid">${go.map(([k,i,t])=>`<button data-go="${k}"><i>${i}</i>${t}</button>`).join('')}</div>
  <h4>App</h4><div class="ax-grid">${act.map(([k,i,t])=>`<button data-proxy="${k}"><i>${i}</i>${t}</button>`).join('')}<button data-backup><i>💾</i>Backup</button></div>`;
  P.querySelector('h3').textContent=p.name||'Kaushal Vastralaya';
  P.querySelector('.ax-hero p').textContent=[p.phone,p.gstin,p.address].filter(Boolean).join(', ')||'Phone aur address Settings mein bharein';
}
P.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.proxy){e.stopPropagation();$(b.dataset.proxy)?.click()}
  if('backup' in b.dataset){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([localStorage.getItem('kv_ultimate')||'{}'],{type:'application/json'}));
    a.download='kv-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
});

let timer,lock;
const rnd=n=>Math.floor(Math.random()*n);
const mix=a=>{for(let i=a.length-1;i;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function menu(){
  clearInterval(timer);clearTimeout(lock);
  G.innerHTML=`<header class="ax-hero"><div class="ax-avatar">🎮</div><div><h3>Game zone</h3><p>Khali time mein dimaag tez kijiye</p></div></header>
  <button class="ax-game" data-play="math"><b>🧮 Hisaab challenge</b><small>30 second mein bill jodiye. Best: ${get('kv_g_math',0)}</small></button>
  <button class="ax-game" data-play="match"><b>👗 Kapda match</b><small>Jodi dhoondhiye. Kam chaal: ${get('kv_g_match','-')}</small></button>`+(window.KVGames||[]).map((g,i)=>`<button class="ax-game" data-extra="${i}"><b>${g.title}</b><small>${g.desc}</small></button>`).join('');
}
const frame=t=>{G.innerHTML=`<div class="ax-bar"><button data-menu>← Back</button><b id="axInfo"></b></div><div id="axPlay"></div>`;return $('axPlay')};
function math(){
  const box=frame();let score=0,left=30,ans;
  const info=()=>$('axInfo').textContent=`${left}s | Score ${score}`;
  const ask=()=>{
    const price=(rnd(18)+2)*50,q=rnd(4)+2;ans=price*q;
    const o=new Set([ans]);while(o.size<4)o.add(ans+(rnd(9)-4)*50);
    box.innerHTML=`<div class="ax-q">${q} saree × ₹${price}</div><div class="ax-opts">${mix([...o]).map(x=>`<button data-a="${x}">₹${x}</button>`).join('')}</div>`;
  };
  box.onclick=e=>{const b=e.target.closest('[data-a]');if(!b||!left)return;score=Math.max(0,score+(+b.dataset.a===ans?1:-1));info();ask()};
  ask();info();
  timer=setInterval(()=>{left--;info();if(!left){clearInterval(timer);put('kv_g_math',Math.max(score,get('kv_g_math',0)));box.innerHTML=`<div class="ax-q">Score ${score}</div><button class="ax-game" data-play="math"><b>Dobara khelein</b></button>`}},1000);
}
function match(){
  const box=frame(),icons=['👗','👕','🧣','👖','🧥','🧵','👔','🩳'];
  const cards=mix([...icons,...icons]);let open=[],moves=0,done=0;
  box.innerHTML=`<div class="ax-cards">${cards.map((c,i)=>`<button data-i="${i}" aria-label="Card ${i+1}">?</button>`).join('')}</div>`;
  $('axInfo').textContent='Chaal 0';
  box.onclick=e=>{
    const b=e.target.closest('[data-i]');if(!b||open.length>1||b.textContent!=='?')return;
    b.textContent=cards[b.dataset.i];open.push(b);if(open.length<2)return;
    $('axInfo').textContent='Chaal '+(++moves);
    if(open[0].textContent===open[1].textContent){open=[];if(++done===icons.length){put('kv_g_match',Math.min(moves,get('kv_g_match',999)));$('axInfo').textContent=`Jeet gaye! ${moves} chaal`}}
    else lock=setTimeout(()=>{open.forEach(x=>x.textContent='?');open=[]},700);
  };
}
G.addEventListener('click',e=>{
  if(e.target.closest('[data-menu]'))return menu();
  const x=e.target.closest('[data-extra]');
  if(x){const box=frame();window.KVGames[x.dataset.extra].start(box,t=>$('axInfo').textContent=t,(f,ms)=>{clearInterval(timer);timer=setInterval(f,ms)});return}
  const b=e.target.closest('[data-play]');if(b){clearInterval(timer);b.dataset.play==='math'?math():match()}
});

// refresh pages when opened and keep the right bottom tab lit
const parent={studio:'profile',tally:'profile',pos:'vouchers',sales:'vouchers',purchase:'vouchers',parties:'profile',products:'profile',reports:'profile',settings:'profile'};
let last;
function sync(){
  const id=document.querySelector('.page.active')?.id.slice(5);if(!id||id===last)return;last=id;
  if(id==='profile')profile();
  menu();
  document.querySelectorAll('.mobile-nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===(parent[id]||id)));
}
const ob=new MutationObserver(sync);
document.querySelectorAll('.page').forEach(x=>ob.observe(x,{attributes:true,attributeFilter:['class']}));
sync();
})();
