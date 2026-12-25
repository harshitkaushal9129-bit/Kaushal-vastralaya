(function(){
 const cfg=window.KV_FIREBASE_CONFIG;if(!cfg||!window.firebase){window.KVCloud={available:false};return}
 try{
  if(!firebase.apps.length)firebase.initializeApp(cfg);
  const auth=firebase.auth(),db=firebase.database();let uid=null,ref=null,applying=false,ordersRef=null,orderChildRefs={};
  const ADMIN_EMAIL='harshitkaushal9129@gmail.com';
  const status=(s,msg)=>{let a=document.getElementById('cloudBadge'),b=document.getElementById('cloudMessage'),c=document.getElementById('syncStatus');if(a)a.textContent=s;if(b&&msg)b.textContent=msg;if(c)c.textContent=s};
  function catalogFrom(data,existing={}){return (data.products||[]).map(p=>{const old=existing[p.id]||{};let qty=Number(p.opening)||0;(data.purchases||[]).flatMap(x=>x.items?.length?x.items:[x]).forEach(x=>{if(String(x.item||'').toLowerCase()===String(p.name||'').toLowerCase())qty+=Number(x.qty)||0});(data.sales||[]).flatMap(x=>x.items?.length?x.items:[x]).forEach(x=>{if(String(x.item||'').toLowerCase()===String(p.name||'').toLowerCase())qty-=Number(x.qty)||0});return{id:p.id,sku:p.sku||'',name:p.name,category:p.category||'Clothing',description:p.description||'',price:Number(p.rate)||0,mrp:Number(p.mrp)||Number(p.rate)||0,gst:Number(p.gst)||0,stock:Math.max(0,qty),image:p.image||old.image||'',sizes:p.sizes||['S','M','L','XL','XXL'],colors:p.colors||[],active:p.online!==false&&qty>0,updatedAt:Date.now()}}); }
  async function publishCatalog(data){if(auth.currentUser?.email?.toLowerCase()!==ADMIN_EMAIL)return;const existing=(await db.ref('storefront/products').once('value')).val()||{};const rows=catalogFrom(data,existing);await db.ref('storefront/products').set(Object.fromEntries(rows.map(x=>[x.id,x])));await db.ref('storefront/meta').update({storeName:data.profile?.name||'Kaushal Vastralaya',upi:'mandavikaushal913@okaxis',upiName:'Kaushal Vastralaya',updatedAt:Date.now()});}
  async function start(user){uid=user.uid;ref=db.ref('kvUsers/'+uid+'/businessData');await db.ref('kvUsers/'+uid+'/accountInfo').update({uid:user.uid,email:user.email||'',displayName:user.displayName||'',photoURL:user.photoURL||'',provider:user.providerData?.[0]?.providerId||'unknown',lastSeen:Date.now()});status('CONNECTED','Signed in as '+user.email+'. Cloud sync is active.');let snap=await ref.once('value'),remote=snap.val(),local=window.KVApp?.getData?.();if(remote&&local){let rt=remote.updatedAt||0,lt=local.updatedAt||0;if(rt>lt){applying=true;window.KVApp.replaceData(remote.data);applying=false;status('SYNCED','Latest cloud backup restored.')}else await push();}else if(local)await push();ref.on('value',s=>{let v=s.val(),l=window.KVApp?.getData?.();if(!applying&&v&&l&&(v.updatedAt||0)>(l.updatedAt||0)+1000){applying=true;window.KVApp.replaceData(v.data);applying=false;status('SYNCED','Newer data received from Firebase.')}});
   if(user.email?.toLowerCase()===ADMIN_EMAIL){
    ordersRef=db.ref('storeOrders');
    ordersRef.on('child_added',userSnap=>{
      const customerUid=userSnap.key;
      const childRef=userSnap.ref;
      if(orderChildRefs[customerUid])return;
      orderChildRefs[customerUid]=childRef;
      childRef.on('child_added',async orderSnap=>{
        const o=orderSnap.val();if(!o||o.erpImportedAt)return;
        const ok=window.KVApp?.importOnlineOrder?.({...o,id:o.id||orderSnap.key,customerUid});
        if(ok){
          const saved=(window.KVApp?.getData?.().onlineOrders||[]).find(x=>x.id===(o.id||orderSnap.key));
          await orderSnap.ref.update({erpImportedAt:Date.now(),erpInvoice:saved?.erpInvoice||''});
        }
      });
    });
    // Attach listeners to customer branches that already existed before this session.
    const existing=await ordersRef.once('value');
    existing.forEach(userSnap=>{
      const customerUid=userSnap.key;if(orderChildRefs[customerUid])return;
      const childRef=userSnap.ref;orderChildRefs[customerUid]=childRef;
      childRef.on('child_added',async orderSnap=>{
        const o=orderSnap.val();if(!o||o.erpImportedAt)return;
        const ok=window.KVApp?.importOnlineOrder?.({...o,id:o.id||orderSnap.key,customerUid});
        if(ok){const saved=(window.KVApp?.getData?.().onlineOrders||[]).find(x=>x.id===(o.id||orderSnap.key));await orderSnap.ref.update({erpImportedAt:Date.now(),erpInvoice:saved?.erpInvoice||''});}
      });
    });
  }
  }
  async function push(){if(!uid||applying)return;let data=window.KVApp?.getData?.();if(!data)return;try{await ref.set({updatedAt:Date.now(),data});if(auth.currentUser?.email?.toLowerCase()===ADMIN_EMAIL)await publishCatalog(data);status('SYNCED','Business data saved. Store catalogue published to Firebase.')}catch(e){status('OFFLINE','Local save is safe. Cloud sync failed: '+e.message)}}
  auth.onAuthStateChanged(u=>{if(u)start(u).catch(e=>status('ERROR',e.message));else{uid=null;ref=null;if(ordersRef)ordersRef.off();Object.values(orderChildRefs).forEach(r=>r.off());orderChildRefs={};ordersRef=null;status('NOT CONNECTED','Sign in to enable cloud sync.')}});
  window.KVCloud={available:true,login:(email,password)=>auth.signInWithEmailAndPassword(email,password),googleLogin:()=>auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()),onAuthStateChanged:(fn,err)=>auth.onAuthStateChanged(fn,err),auth,create:(email,password)=>auth.createUserWithEmailAndPassword(email,password),logout:()=>auth.signOut(),push,getUser:()=>auth.currentUser,isApplying:()=>applying,db};
 }catch(e){window.KVCloud={available:false};console.error(e)}
})();
