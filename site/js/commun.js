/* Georama, site officiel : provenance des visites et suivi des clics.
   1. Garde la provenance (utm_*, fbclid, gclid) de la première page de la visite (sessionStorage)
      et la recopie sur les liens et formulaires vers l'outil (zone/) et le panier Wix,
      pour que le compteur Entonnoir et Meta sachent d'où vient la vente, même si la personne a navigué entre-temps.
   2. georamaSuivi(nom) : un seul point d'entrée pour les événements (data-suivi="..." sur un lien, un bouton ou un formulaire).
      Envoie à dataLayer (Google) et au pixel Meta s'ils sont présents et consentis ; sinon ne fait rien. */
var GEORAMA_EN=document.documentElement.lang.indexOf('en')===0;  /* version anglaise (/en/…) */
(function(){
  var CLES=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'];
  var prov={};
  try{prov=JSON.parse(sessionStorage.getItem('georama-utm')||'{}')}catch(e){}
  var u=new URLSearchParams(location.search),neuf=false;
  CLES.forEach(function(k){var v=u.get(k);if(v&&!prov[k]){prov[k]=v;neuf=true}});
  if(!prov.atterrissage){prov.atterrissage=location.pathname;neuf=true}
  if(neuf){try{sessionStorage.setItem('georama-utm',JSON.stringify(prov))}catch(e){}}
  function ajoute(url){
    try{var x=new URL(url,location.href);CLES.forEach(function(k){if(prov[k]&&!x.searchParams.get(k))x.searchParams.set(k,prov[k])});return x.toString()}catch(e){return url}
  }
  var cible=/\/(?:zone|en\/create)(\/|\?|#|$)|georama\.ca\/(cart-page|gift-card|en\/cart)/;
  document.querySelectorAll('a[href]').forEach(function(a){if(cible.test(a.href))a.href=ajoute(a.href)});
  document.querySelectorAll('form[action]').forEach(function(f){if(!cible.test(f.action))return;
    CLES.forEach(function(k){if(prov[k]&&!f.querySelector('[name="'+k+'"]')){var i=document.createElement('input');i.type='hidden';i.name=k;i.value=prov[k];f.appendChild(i)}})});
  window.georamaSuivi=function(nom,d){
    d=d||{};d.page=location.pathname;
    try{(window.dataLayer=window.dataLayer||[]).push({event:'georama_'+nom.replace(/-/g,'_'),georama:d})}catch(e){}
    try{if(window.fbq)fbq('trackCustom','georama_'+nom.replace(/-/g,'_'),d)}catch(e){}
  };
  /* Bouton FR / EN : garde la recherche et l'ancre de la page (ex. /zone?p=peche → /en/create?p=peche) */
  document.querySelectorAll('a.langue,.menu-langue a').forEach(function(a){if(location.search||location.hash){try{var x=new URL(a.href,location.href);if(location.search)x.search=location.search;if(location.hash)x.hash=location.hash;a.href=x.toString()}catch(e){}}});
  document.addEventListener('click',function(e){var el=e.target.closest('[data-suivi]');if(el&&el.tagName!=='FORM')georamaSuivi(el.getAttribute('data-suivi'))});
  document.addEventListener('submit',function(e){var f=e.target;if(f.getAttribute('data-suivi')){var q=f.querySelector('[name=q]');georamaSuivi(f.getAttribute('data-suivi'),{q:q?q.value.slice(0,80):''})}},true);
})();
/* Barre d'action collante : apparaît quand le héros (et son champ de recherche) n'est plus à l'écran, disparaît au-dessus du dernier appel. */
(function(){var b=document.querySelector('.barre-cta'),h=document.querySelector('.heros'),f=document.querySelector('.fin-c');if(!b||!h||!('IntersectionObserver' in window))return;
var vh=true,vf=false;function maj(){var on=!vh&&!vf;document.body.classList.toggle('barre-visible',on);b.setAttribute('aria-hidden',on?'false':'true');var a=b.querySelector('a');if(a)a.tabIndex=on?0:-1}
new IntersectionObserver(function(e){vh=e[0].isIntersecting;maj()}).observe(h);if(f)new IntersectionObserver(function(e){vf=e[0].isIntersecting;maj()}).observe(f);})();

/* Promo datée (Boxing Day) : la mention n'apparaît que pendant la promo (décision d'Anne-Marie, 21 déc. 2026 :
   du 26 déc. 0 h au 31 déc. 23 h 59, heure de l'Est), puis disparaît toute seule. Rien n'est annoncé avant. */
(function(){
  var n=Date.now();
  [].forEach.call(document.querySelectorAll('[data-promo-fin]'),function(e){
    var fin=Date.parse(e.getAttribute('data-promo-fin')),deb=Date.parse(e.getAttribute('data-promo-debut'));
    if(!(n>=deb&&n<fin))return;
    var d=e.querySelector('[data-promo-dates]');
    if(d)d.textContent=GEORAMA_EN?' · until Dec. 31':' · jusqu\u2019au 31 déc.';
    e.hidden=false;
  });
})();

/* Infolettre du pied de page (v0.69) : envoyée au formulaire Wix « Infolettre Georama » par /api/infolettre (site officiel) */
(function(){
  var EN_INF={'Entrez une adresse courriel valide.':'Enter a valid email address.',
    'Cochez la case pour accepter de recevoir l\'infolettre.':'Check the box to agree to receive the newsletter.',
    'Inscription en cours…':'Signing you up…',
    'Merci ! Vous êtes inscrit à l\'infolettre Georama.':'Thank you! You\'re subscribed to the Georama newsletter.',
    'L\'inscription n\'a pas fonctionné. Écrivez-nous à info@georama.ca et nous vous ajouterons.':'Sign-up didn\'t work. Email us at info@georama.ca and we\'ll add you.'};
  document.querySelectorAll('.form-infolettre').forEach(function(f){
  var msg=f.querySelector('.pied-infolettre-msg');
  function dire(t,cls){if(GEORAMA_EN)t=EN_INF[t]||t;msg.textContent=t;msg.className='pied-infolettre-msg '+(cls||'');}
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var courriel=f.courriel.value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(courriel)){dire('Entrez une adresse courriel valide.','erreur');f.courriel.focus();return;}
    if(!f.accord.checked){dire('Cochez la case pour accepter de recevoir l\'infolettre.','erreur');return;}
    var bouton=f.querySelector('button'); bouton.disabled=true; dire('Inscription en cours…');
    var base=(document.querySelector('.pied .logo')||{}).getAttribute?document.querySelector('link[rel=stylesheet][href*="css/"]').getAttribute('href').split('css/')[0]:'/';
    fetch(base+'api/infolettre',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({courriel:courriel,accord:true})})
      .then(function(r){return r.ok?r.json():Promise.reject(r.status);})
      .then(function(d){if(!d||!d.ok)throw 0;dire('Merci ! Vous êtes inscrit à l\'infolettre Georama.','ok');f.reset();if(window.georamaSuivi)georamaSuivi('infolettre-inscription');})
      .catch(function(){dire('L\'inscription n\'a pas fonctionné. Écrivez-nous à info@georama.ca et nous vous ajouterons.','erreur');})
      .then(function(){bouton.disabled=false;});
  });
  });
})();
