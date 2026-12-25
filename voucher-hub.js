(()=>{
const hub=document.getElementById('vh'),page=document.getElementById('page-vouchers');
if(!hub||!page)return;
function show(k){
  hub.querySelectorAll('[data-vh]').forEach(b=>b.classList.toggle('on',b.dataset.vh===k));
  hub.querySelectorAll('[data-deck]').forEach(d=>d.hidden=d.dataset.deck!==k);
  page.classList.toggle('vh-reg',k==='register');
}
hub.querySelectorAll('[data-vh]').forEach(b=>b.addEventListener('click',()=>{
  const k=b.dataset.vh;show(k);
  // Trade cards open other pages, so do not auto-open them
  if(k!=='register'&&k!=='trade')hub.querySelector(`[data-deck="${k}"] .vh-card`).click();
  if(k==='trade')page.classList.add('vh-reg','vh-trade');else page.classList.remove('vh-trade');
  hub.scrollIntoView({behavior:'smooth',block:'start'});
}));
// keep section tabs in sync with keyboard shortcuts, menu and party cards
const sync=new MutationObserver(list=>list.forEach(m=>{
  const c=m.target;
  if(c.getAttribute('aria-pressed')==='true'){page.classList.remove('vh-trade');show(c.closest('[data-deck]').dataset.deck)}
}));
hub.querySelectorAll('.vh-card').forEach(c=>sync.observe(c,{attributes:true,attributeFilter:['aria-pressed']}));
})();
