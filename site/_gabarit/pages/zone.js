/* Page de l'outil : un seul cadre, sur la même adresse que le site (plus de cadre dans un cadre). */
(function(){
  var f=document.getElementById('outil'),avis=document.getElementById('avis');
  // L'outil lit p (profil), lat, lon, lots, etc. directement dans l'adresse.
  f.src='/index.html'+location.search;
  if(document.documentElement.lang.indexOf('en')===0&&!/[?&]lang=/.test(f.src))f.src+=(f.src.indexOf('?')<0?'?':'&')+'lang=en';  // page anglaise : l'outil s'ouvre en anglais
  window.addEventListener('message',function(e){
    if(e.origin!==location.origin||!e.data||typeof e.data!=='object')return;
    if(e.data.type==='georama-commander'){
      // Adresse d'essai : la caisse du nouveau site n'est pas encore branchée.
      avis.textContent="Adresse d'essai du nouveau site : la commande n'est pas encore branchée ici. Votre lien de maquette est copié.";
      avis.hidden=false;setTimeout(function(){avis.hidden=true},7000);
    }
  });
})();
