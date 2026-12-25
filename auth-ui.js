(()=>{
 const $=id=>document.getElementById(id);
 const gate=$('authGate'), msg=$('authMessage'), btn=$('googleSignInBtn');

 // Dismiss splash screen
 const splash=$('splash');
 const dismissSplash=()=>{
   if(splash){
     splash.classList.add('hide');
     window.setTimeout(()=>splash.remove(),800);
   }
 };

 window.setTimeout(dismissSplash,1600);
 window.addEventListener('load',()=>window.setTimeout(dismissSplash,250));

 let deferredInstall=null;
 const ADMIN_EMAIL='harshitkaushal9129@gmail.com';

 function setAccess(user){
   const adminBtn=$('accountManagementBtn');

   if(adminBtn){
     adminBtn.style.display=
       (user?.email||'').toLowerCase()===ADMIN_EMAIL
       ?'block':'none';
   }

   document.body.classList.toggle('auth-locked',!user);

   if(gate) gate.style.display=user?'none':'flex';

   if(msg){
     msg.textContent=user
       ?'Signed in. Opening your workspace…'
       :'Please sign in with Google to continue.';
   }
 }

 // Firebase authentication
 if(!window.KVCloud?.available){
   setAccess(null);

   if(msg){
     msg.textContent='Firebase load nahi hua. Internet connection, Firebase SDK access aur configuration check karein; phir page refresh karein.';
   }
 } else {
   window.KVCloud.onAuthStateChanged(
     user=>setAccess(user),
     err=>{
       setAccess(null);
       if(msg){
         msg.textContent='Authentication status error: '+
           (err?.message||'Please refresh and try again.');
       }
     }
   );
 }

 // Google Sign In
 btn?.addEventListener('click',async()=>{
   btn.disabled=true;

   if(msg) msg.textContent='Connecting securely to Google…';

   try{
     await window.KVCloud.googleLogin();

     if(msg) msg.textContent='Sign-in successful.';
   }
   catch(e){
     if(msg){
       msg.textContent=
         e.code==='auth/popup-closed-by-user'
         ?'Sign-in was cancelled. Please try again.'
         :(e.message||'Google sign-in failed.');
     }
   }
   finally{
     btn.disabled=false;
   }
 });

 // Install app
 window.addEventListener('beforeinstallprompt',e=>{
   e.preventDefault();
   deferredInstall=e;

   const b=$('installBtn');
   if(b) b.classList.add('install-ready');
 });

 $('installBtn')?.addEventListener('click',async()=>{
   if(deferredInstall){
     deferredInstall.prompt();
     await deferredInstall.userChoice;
     deferredInstall=null;
   }else{
     alert('Install option browser ke menu mein available ho sakta hai: Add to Home screen / Install app.');
   }
 });

 // Share app
 $('shareBtn')?.addEventListener('click',async()=>{
   const shareData={
     title:'Kaushal Vastralaya',
     text:'Kaushal Vastralaya — Ultimate Business Suite',
     url:location.href
   };

   try{
     if(navigator.share){
       await navigator.share(shareData);
     }else if(navigator.clipboard){
       await navigator.clipboard.writeText(location.href);
       alert('App link copied.');
     }
   }
   catch(e){
     if(e.name!=='AbortError'){
       alert('Share is not available in this browser.');
     }
   }
 });

 // Account management
 $('accountManagementBtn')?.addEventListener(
   'click',
   ()=>location.href='account-management.html'
 );

 // Menu
 const menu=$('appMenu');
 const trigger=$('menuTrigger');

 trigger?.addEventListener('click',e=>{
   e.stopPropagation();

   menu?.classList.toggle('open');

   trigger.setAttribute(
     'aria-expanded',
     menu?.classList.contains('open')?'true':'false'
   );
 });

 document.addEventListener('click',e=>{
   if(menu&&!menu.contains(e.target)&&e.target!==trigger){
     menu.classList.remove('open');
     trigger?.setAttribute('aria-expanded','false');
   }
 });

 // App information
 $('appInfoBtn')?.addEventListener('click',()=>{
   $('appInfoModal')?.classList.add('open');
   menu?.classList.remove('open');
 });

 $('appInfoClose')?.addEventListener('click',()=>{
   $('appInfoModal')?.classList.remove('open');
 });

 $('appInfoModal')?.addEventListener('click',e=>{
   if(e.target===$('appInfoModal')){
     $('appInfoModal').classList.remove('open');
   }
 });

 // Sign out
 $('signOutBtn')?.addEventListener('click',()=>{
   menu?.classList.remove('open');
   window.KVCloud?.logout();
 });

})();
