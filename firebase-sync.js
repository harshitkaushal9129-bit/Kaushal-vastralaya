
(function(){
 const cfg=window.KV_FIREBASE_CONFIG;
 if(!cfg||!window.firebase){window.KVCloud={available:false};return}
 try{
  if(!firebase.apps.length)firebase.initializeApp(cfg);
  const auth=firebase.auth(),db=firebase.database();
  let uid=null,ref=null,applying=false,ordersRef=null,orderChildRefs={};
  let inventoryRef=null,inventoryProductsRef=null,inventoryReady=false;
  let inventoryValue={},inventoryBaseline={};
  const ADMIN_EMAIL='harshitkaushal9129@gmail.com';

  const status=(s,msg)=>{
   let a=document.getElementById('cloudBadge'),b=document.getElementById('cloudMessage'),c=document.getElementById('syncStatus');
   if(a)a.textContent=s;if(b&&msg)b.textContent=msg;if(c)c.textContent=s;
  };
  const app=()=>window.KVApp;

  const productMap=products=>{
   const out={};
   (Array.isArray(products)?products:[]).forEach(p=>{
    if(!p||p.id===undefined||p.id===null||String(p.id)==='')return;
    const id=String(p.id);
    if(/[.#$\[\]\/]/.test(id))return;
    out[id]={...p,id};
   });
   return out;
  };

  const rowsFromInventory=value=>Object.entries(value||{})
   .filter(([id,p])=>p&&typeof p==='object'&&!/[.#$\[\]\/]/.test(id))
   .map(([id,p])=>({...p,id:String(p.id||id)}))
   .sort((a,b)=>String(a.id).localeCompare(String(b.id)));

  const productSignature=p=>{
   const sorted={};
   Object.keys(p||{}).sort().forEach(k=>sorted[k]=p[k]);
   return JSON.stringify(sorted);
  };

  const baselineFor=products=>{
   const map=productMap(products),out={};
   Object.keys(map).forEach(id=>out[id]=productSignature(map[id]));
   return out;
  };

  const sameProducts=(a,b)=>JSON.stringify(baselineFor(a))===JSON.stringify(baselineFor(b));

  function calculatedStock(data,p){
   let qty=Number(p.opening)||0;
   const add=(docs,sign)=>(docs||[]).forEach(doc=>{
    const lines=Array.isArray(doc.items)&&doc.items.length?doc.items:[doc];
    lines.forEach(line=>{
     if(String(line.item||'').trim().toLowerCase()===String(p.name||'').trim().toLowerCase()){
      qty+=sign*(Number(line.qty)||0);
     }
    });
   });
   add(data.purchases,1);
   add(data.sales,-1);
   return qty;
  }

  function inventoryRecord(data,p){
   return {...p,stock:calculatedStock(data,p)};
  }

  function catalogFrom(data,existing={}){
   return (data.products||[]).map(p=>{
    const old=existing[p.id]||{};
    let qty=Number(p.opening)||0;

    (data.purchases||[]).flatMap(x=>x.items?.length?x.items:[x]).forEach(x=>{
     if(String(x.item||'').toLowerCase()===String(p.name||'').toLowerCase())qty+=Number(x.qty)||0;
    });

    (data.sales||[]).flatMap(x=>x.items?.length?x.items:[x]).forEach(x=>{
     if(String(x.item||'').toLowerCase()===String(p.name||'').toLowerCase())qty-=Number(x.qty)||0;
    });

    // ERP sirf apna badlaav (nayi sale/purchase) lagata hai,
    // Store Admin mein set kiya stock overwrite nahi karta.
    const sized=old.sizes&&!Array.isArray(old.sizes);
    let stock=Math.max(0,qty);
    if(old.stock!==undefined){
     const change=sized||old.erpStock===undefined?0:qty-old.erpStock;
     stock=Math.max(0,Number(old.stock)+change);
    }

    return {
     ...old,
     id:p.id,
     sku:p.sku||'',
     name:p.name,
     category:p.category||'Clothing',
     description:p.description||'',
     price:Number(p.rate)||0,
     mrp:Number(p.mrp)||Number(p.rate)||0,
     gst:Number(p.gst)||0,
     stock,
     erpStock:qty,
     image:p.image||old.image||'',
     sizes:old.sizes||p.sizes||['S','M','L','XL','XXL'],
     colors:p.colors||[],
     active:p.online!==false&&stock>0,
     updatedAt:Date.now()
    };
   });
  }

  async function publishCatalog(data){
   if(auth.currentUser?.email?.toLowerCase()!==ADMIN_EMAIL)return;

   const existing=(await db.ref('storefront/products').once('value')).val()||{};
   const rows=catalogFrom(data,existing);

   await db.ref('storefront/products').update(
    Object.fromEntries(rows.map(x=>[x.id,x]))
   );

   await db.ref('storefront/meta').update({
    storeName:data.profile?.name||'Kaushal Vastralaya',
    upi:'mandavikaushal913@okaxis',
    upiName:'Kaushal Vastralaya',
    updatedAt:Date.now()
   });
  }

  function applyInventoryProducts(value,publish=true){
   inventoryValue=value||{};
   const products=rowsFromInventory(inventoryValue);
   inventoryBaseline=baselineFor(products);

   const current=app()?.getData?.();

   if(current&&!sameProducts(current.products||[],products)){
    applying=true;
    app().replaceData({...current,products});
    applying=false;
   }

   if(publish&&auth.currentUser?.email?.toLowerCase()===ADMIN_EMAIL){
    const latest=app()?.getData?.();
    if(latest)publishCatalog({...latest,products}).catch(e=>
     status('OFFLINE','Product catalogue publish failed: '+e.message)
    );
   }
  }

  async function initializeInventory(remoteData,localData){
   inventoryRef=db.ref('kvUsers/'+uid+'/inventory');
   inventoryProductsRef=inventoryRef.child('products');

   const initializedSnap=await inventoryRef.child('meta/initialized').once('value');

   if(initializedSnap.val()!==true){
    const already=(await inventoryProductsRef.once('value')).val()||{};

    const seed={
     ...productMap(localData?.products),
     ...productMap(remoteData?.products)
    };

    const sourceData=app()?.getData?.()||remoteData||localData||{};
    const missing={};

    Object.keys(seed).forEach(id=>{
     if(!Object.prototype.hasOwnProperty.call(already,id)){
      missing[id]=inventoryRecord(sourceData,seed[id]);
     }
    });

    if(Object.keys(missing).length){
     await inventoryProductsRef.update(missing);
    }

    await inventoryRef.child('meta/initialized').set(true);
   }

   const snap=await inventoryProductsRef.once('value');
   applyInventoryProducts(snap.val()||{},false);
   inventoryReady=true;

   inventoryProductsRef.on('value',s=>
    applyInventoryProducts(s.val()||{},true)
   );
  }

  async function syncChangedProducts(data){
   if(!inventoryReady||!inventoryProductsRef)return;

   const current=productMap(data.products);
   const changed={};

   Object.keys(current).forEach(id=>{
    const record=inventoryRecord(data,current[id]);
    const signature=productSignature(record);

    if(inventoryBaseline[id]!==signature){
     changed[id]=record;
    }
   });

   // Update only changed products. Never delete missing Firebase records.
   if(Object.keys(changed).length){
    await inventoryProductsRef.update(changed);
   }

   const snap=await inventoryProductsRef.once('value');
   inventoryValue=snap.val()||{};

   const canonical=rowsFromInventory(inventoryValue);
   inventoryBaseline=baselineFor(canonical);

   if(!sameProducts(data.products||[],canonical)){
    applying=true;
    app().replaceData({...data,products:canonical});
    applying=false;
    data=app().getData();
   }

   return data;
  }

  async function start(user){
   uid=user.uid;
   ref=db.ref('kvUsers/'+uid+'/businessData');

   await db.ref('kvUsers/'+uid+'/accountInfo').update({
    uid:user.uid,
    email:user.email||'',
    displayName:user.displayName||'',
    photoURL:user.photoURL||'',
    provider:user.providerData?.[0]?.providerId||'unknown',
    lastSeen:Date.now()
   });

   const snap=await ref.once('value');
   const remote=snap.val();
   const local=app()?.getData?.();

   if(remote&&remote.data&&local){
    const rt=remote.updatedAt||0;
    const lt=local.updatedAt||0;

    if(rt>lt){
     applying=true;
     app().replaceData(remote.data);
     applying=false;
     status('SYNCED','Latest cloud backup restored.');
    }
   }

   await initializeInventory(remote?.data,local);

   const latest=app()?.getData?.();

   if(latest){
    if(remote&&remote.data&&remote.updatedAt>(local?.updatedAt||0)){
     await ref.child('data/products').set(latest.products||[]);
    }else{
     await push();
    }

    if(user.email?.toLowerCase()===ADMIN_EMAIL){
     await publishCatalog(app().getData());
    }
   }

   status('CONNECTED','Signed in as '+user.email+'. Cloud sync is active.');

   ref.on('value',s=>{
    const v=s.val();
    const l=app()?.getData?.();

    if(!applying&&v?.data&&l&&(v.updatedAt||0)>(l.updatedAt||0)+1000){
     const next={
      ...v.data,
      products:rowsFromInventory(inventoryValue)
     };

     applying=true;
     app().replaceData(next);
     applying=false;

     status('SYNCED','Newer business data received from Firebase.');
    }
   });

   if(user.email?.toLowerCase()===ADMIN_EMAIL){
    ordersRef=db.ref('storeOrders');

    const attachCustomer=userSnap=>{
     const customerUid=userSnap.key;
     const childRef=userSnap.ref;

     if(orderChildRefs[customerUid])return;

     orderChildRefs[customerUid]=childRef;

     childRef.on('child_added',async orderSnap=>{
      const o=orderSnap.val();
      if(!o||o.erpImportedAt)return;

      const ok=app()?.importOnlineOrder?.({
       ...o,
       id:o.id||orderSnap.key,
       customerUid
      });

      if(ok){
       const saved=(app()?.getData?.().onlineOrders||[])
        .find(x=>x.id===(o.id||orderSnap.key));

       await orderSnap.ref.update({
        erpImportedAt:Date.now(),
        erpInvoice:saved?.erpInvoice||''
       });
      }
     });
    };

    ordersRef.on('child_added',attachCustomer);

    const existing=await ordersRef.once('value');
    existing.forEach(attachCustomer);
   }
  }

  async function push(){
   if(!uid||applying)return;

   let data=app()?.getData?.();
   if(!data)return;

   try{
    data=await syncChangedProducts(data)||data;

    await ref.set({
     updatedAt:Date.now(),
     data
    });

    if(auth.currentUser?.email?.toLowerCase()===ADMIN_EMAIL){
     await publishCatalog(data);
    }

    status('SYNCED','Business data saved. Firebase inventory and store catalogue synced.');

   }catch(e){
    status('OFFLINE','Local save is safe. Cloud sync failed: '+e.message);
   }
  }

  auth.onAuthStateChanged(u=>{
   if(u){
    inventoryReady=false;
    inventoryValue={};
    inventoryBaseline={};

    start(u).catch(e=>status('ERROR',e.message));

   }else{
    uid=null;
    ref=null;
    inventoryReady=false;
    inventoryValue={};
    inventoryBaseline={};

    if(inventoryProductsRef)inventoryProductsRef.off();
    inventoryProductsRef=null;
    inventoryRef=null;

    if(ordersRef)ordersRef.off();

    Object.values(orderChildRefs).forEach(r=>r.off());
    orderChildRefs={};
    ordersRef=null;

    status('NOT CONNECTED','Sign in to enable cloud sync.');
   }
  });

  window.KVCloud={
   available:true,
   login:(email,password)=>auth.signInWithEmailAndPassword(email,password),
   googleLogin:()=>auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()),
   onAuthStateChanged:(fn,err)=>auth.onAuthStateChanged(fn,err),
   auth,
   create:(email,password)=>auth.createUserWithEmailAndPassword(email,password),
   logout:()=>auth.signOut(),
   push,
   getUser:()=>auth.currentUser,
   isApplying:()=>applying,
   db
  };

 }catch(e){
  window.KVCloud={available:false};
  console.error(e);
 }
})();
