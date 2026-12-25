(()=>{
const rnd=n=>Math.floor(Math.random()*n);
const btns=(a,cls)=>`<div class="${cls}">${a.map((t,i)=>`<button data-i="${i}">${t}</button>`).join('')}</div>`;
const pick=(box,fn)=>box.onclick=e=>{const b=e.target.closest('[data-i]');if(b)fn(+b.dataset.i,b)};
function rps(box,info){
  const o=['✊','✋','✌️'];let me=0,cpu=0;
  box.innerHTML=btns(o,'ax-pay')+'<div class="ax-q">Chuniye</div>';info('0 - 0');
  pick(box,i=>{const c=rnd(3),r=(i-c+3)%3;if(r===1)me++;if(r===2)cpu++;box.querySelector('.ax-q').textContent=`${o[i]} vs ${o[c]} ${['Barabar','Jeet!','Haar'][r]}`;info(`${me} - ${cpu}`)});
}
function ttt(box,info){
  const W=['012','345','678','036','147','258','048','246'];let g,over;
  const win=p=>W.some(l=>[...l].every(i=>g[i]===p));
  const spot=p=>g.findIndex((v,i)=>{if(v)return false;g[i]=p;const w=win(p);g[i]='';return w});
  const start=()=>{g=Array(9).fill('');over=false;box.innerHTML=btns(g,'ax-ttt')+'<button data-i="9">Naya game</button>';info('Aap X hain')};
  const draw=()=>box.querySelectorAll('.ax-ttt button').forEach((b,i)=>b.textContent=g[i]);
  const end=t=>{over=true;info(t)};
  start();
  pick(box,i=>{
    if(i===9)return start();if(over||g[i])return;
    g[i]='X';draw();if(win('X'))return end('Aap jeete!');
    const free=g.map((v,j)=>v?-1:j).filter(j=>j>=0);if(!free.length)return end('Barabar');
    let m=spot('O');if(m<0)m=spot('X');if(m<0)m=g[4]?free[rnd(free.length)]:4;
    g[m]='O';draw();if(win('O'))return end('Computer jeeta');if(g.every(Boolean))end('Barabar');
  });
}
function snake(box,info,every){
  box.innerHTML='<canvas width="320" height="320"></canvas>'+btns(['←','↑','↓','→'],'ax-opts');
  const cv=box.querySelector('canvas'),x=cv.getContext('2d'),D=[[-1,0],[0,-1],[0,1],[1,0]];
  let s=[[8,8]],d=D[3],next=d,food=[12,8],over=false;
  const turn=i=>{const n=D[i];if(n[0]+d[0]||n[1]+d[1])next=n};
  pick(box,i=>{if(over)return snake(box,info,every);turn(i)});
  const key=e=>{if(!cv.isConnected)return removeEventListener('keydown',key);const i=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key);if(i>=0){e.preventDefault();turn(i)}};
  addEventListener('keydown',key);
  let t;cv.onpointerdown=e=>t=[e.clientX,e.clientY];
  cv.onpointerup=e=>{if(!t)return;const a=e.clientX-t[0],b=e.clientY-t[1];turn(Math.abs(a)>Math.abs(b)?(a<0?0:3):(b<0?1:2))};
  info('Score 0');
  every(()=>{
    if(over)return;d=next;const h=[s[0][0]+d[0],s[0][1]+d[1]];
    if(h.some(v=>v<0||v>15)||s.some(p=>p[0]===h[0]&&p[1]===h[1])){over=true;info(`Khatam! Score ${s.length-1}. Arrow dabakar dobara`);return}
    s.unshift(h);
    if(h[0]===food[0]&&h[1]===food[1]){do food=[rnd(16),rnd(16)];while(s.some(p=>p[0]===food[0]&&p[1]===food[1]));info('Score '+(s.length-1))}else s.pop();
    x.clearRect(0,0,320,320);x.fillStyle='#ff6b6b';x.fillRect(food[0]*20+3,food[1]*20+3,14,14);
    x.fillStyle='#ffbf55';s.forEach(p=>x.fillRect(p[0]*20+1,p[1]*20+1,18,18));
  },170);
}
function guess(box,info){
  let n=rnd(100)+1,c=0;
  box.innerHTML='<div class="ax-q">1 se 100</div><input type="number" inputmode="numeric"><button data-i="0">Check</button>';
  pick(box,()=>{const v=+box.querySelector('input').value;if(!v)return;c++;box.querySelector('.ax-q').textContent=v===n?`Sahi! ${c} koshish`:v<n?'Aur bada':'Aur chhota';info('Koshish '+c)});
}
function mole(box,info,every){
  let at=-1,score=0,ms=30000;
  box.innerHTML=btns(Array(9).fill(''),'ax-ttt');info('30s, Score 0');
  const cells=box.querySelectorAll('button');
  pick(box,(i,b)=>{if(i===at&&ms>0){score++;at=-1;b.textContent='✅'}});
  every(()=>{ms-=750;cells.forEach(b=>b.textContent='');if(ms<=0){at=-1;info('Khatam! Score '+score);return}at=rnd(9);cells[at].textContent='🐭';info(`${Math.ceil(ms/1000)}s, Score ${score}`)},750);
}
window.KVGames=[
  {title:'✊ Rock paper scissors',desc:'Computer se muqabla',start:rps},
  {title:'❌ Tic tac toe',desc:'Teen ek line mein',start:ttt},
  {title:'🐍 Snake',desc:'Swipe ya arrow se chalayein',start:snake},
  {title:'🔢 Number guess',desc:'Chhupa number pakdiye',start:guess},
  {title:'🐭 Chooha pakdo',desc:'30 second ki tez race',start:mole}
];
})();
