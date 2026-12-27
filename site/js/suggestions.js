/* Georama, site officiel : suggestions de lieux sous les barres de recherche (v0.28).
   Mêmes sources que l'outil client : toponymie officielle du Canada (geogratis, province de Québec) et Photon (OpenStreetMap).
   Le classement dépend du type de maquette choisi (lac d'abord en pêche, sommet d'abord en plein air, ville d'abord en terre à bois…).
   Un lieu choisi ouvre l'outil directement dessus (lat, lon et largeur), sans repasser par la recherche. */
(function(){
  /* Version anglaise (/en/…) : tout le Canada, noms et libellés en anglais. */
  var EN=document.documentElement.lang.indexOf('en')===0;
  var GEONAMES='https://geogratis.gc.ca/services/geoname/'+(EN?'en':'fr')+'/geonames.json',PHOTON='https://photon.komoot.io/api/',QC=EN?[-141.1,41.6,-52.5,83.2]:[-79.8,44.95,-57.1,62.6];
  var LIB_EN={'Sommet':'Summit','Colline':'Hill','Falaise':'Cliff','Vallée':'Valley','Lac':'Lake','Réservoir':'Reservoir','Étang':'Pond','Rivière':'River','Ruisseau':'Stream','Rapides':'Rapids','Chute':'Falls','Baie':'Bay','Chenal':'Channel','Île':'Island','Péninsule':'Peninsula','Cap':'Cape','Plage':'Beach','Parc':'Park','Forêt':'Forest','Ville':'City','Village':'Village','Hameau':'Hamlet','Lieu-dit':'Locality','Municipalité':'Municipality','Localité':'Locality','Réserve autochtone':'First Nations reserve','Crête':'Ridge','Plan d’eau':'Body of water','Réserve':'Reserve','Aire protégée':'Protected area','Belvédère':'Lookout','Quartier':'Neighbourhood','Golf':'Golf course','Station de ski':'Ski resort','Carrière':'Quarry','Barrage':'Dam','Rue':'Street','Lieu':'Place'};
  function lib(x){return EN?(LIB_EN[x]||x):x}
  var CONCISE={MTN:['Sommet','sommet'],HILL:['Colline','sommet'],PEAK:['Sommet','sommet'],CLF:['Falaise','sommet'],VALL:['Vallée','lieu'],LAKE:['Lac','eau'],RES:['Réservoir','eau'],POND:['Étang','eau'],RIV:['Rivière','eau'],RIVF:['Rivière','eau'],STRM:['Ruisseau','eau'],RAP:['Rapides','eau'],FALL:['Chute','eau'],BAY:['Baie','eau'],CHAN:['Chenal','eau'],ISL:['Île','lieu'],PEN:['Péninsule','lieu'],CAPE:['Cap','lieu'],BCH:['Plage','lieu'],PARK:['Parc','parc'],FOR:['Forêt','parc'],CITY:['Ville','ville'],TOWN:['Ville','ville'],VILG:['Village','ville'],HAM:['Hameau','ville'],UNP:['Lieu-dit','lieu'],MUN1:['Municipalité','ville'],MUN2:['Municipalité','ville'],LOCL:['Localité','ville'],IR:['Réserve autochtone','ville']};
  var OSM={peak:['Sommet','sommet'],hill:['Colline','sommet'],ridge:['Crête','sommet'],cliff:['Falaise','sommet'],water:['Plan d’eau','eau'],lake:['Lac','eau'],reservoir:['Réservoir','eau'],pond:['Étang','eau'],river:['Rivière','eau'],stream:['Ruisseau','eau'],waterfall:['Chute','eau'],bay:['Baie','eau'],national_park:['Parc','parc'],nature_reserve:['Réserve','parc'],park:['Parc','parc'],protected_area:['Aire protégée','parc'],viewpoint:['Belvédère','sommet'],city:['Ville','ville'],town:['Ville','ville'],village:['Village','ville'],hamlet:['Hameau','ville'],suburb:['Quartier','ville'],neighbourhood:['Quartier','ville'],locality:['Lieu-dit','lieu'],island:['Île','lieu'],golf_course:['Golf','parc'],winter_sports:['Station de ski','parc'],quarry:['Carrière','lieu'],dam:['Barrage','eau']};
  var PRIO={pleinair:{sommet:0,parc:1,eau:2,lieu:3,ville:3,rue:4},peche:{eau:0,lieu:2,ville:2,parc:2,sommet:3,rue:4},chasse:{eau:1,sommet:1,lieu:1,parc:1,ville:2,rue:3},proprio:{ville:0,rue:0,eau:1,lieu:1,sommet:2,parc:2},ferme:{ville:0,rue:0,lieu:1,eau:1,sommet:2,parc:2},ville:{ville:0,rue:0,parc:1,lieu:1,eau:2,sommet:3},entreprise:{parc:0,ville:0,lieu:1,eau:1,sommet:1,rue:2}};
  var GEN={mont:1,monts:1,montagne:1,lac:1,lacs:1,riviere:1,ruisseau:1,des:1,du:1,de:1,la:1,le:1,les:1,au:1,aux:1,et:1,petit:1,grand:1,petite:1,grande:1,saint:1,sainte:1,st:1,ste:1,baie:1,ile:1,parc:1,chemin:1,rue:1};
  var cache={};
  function sa(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
  function cle(s){return sa(s).replace(/[^a-z0-9]/g,'')}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function json(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})}
  function geonames(q){return json(GEONAMES+'?q='+encodeURIComponent(q)+''+(EN?'':'&province=24')+'&num=12').then(function(d){return(d.items||[]).map(function(t){var c=CONCISE[t.concise&&t.concise.code]||['Lieu','lieu'];return{nom:t.name,lat:t.latitude,lon:t.longitude,bb:t.bbox||null,lib:c[0],cat:c[1],ou:t.location||'',off:1}})}).catch(function(){return[]})}
  function photon(q){return json(PHOTON+'?q='+encodeURIComponent(q)+'&lang='+(EN?'en':'fr')+'&limit=8&bbox='+QC.join(',')).then(function(d){return(d.features||[]).filter(function(o){return o.properties&&o.properties.name}).map(function(o){var r=o.properties,i=o.geometry.coordinates,c=OSM[r.osm_value]||(r.osm_key==='highway'?['Rue','rue']:r.osm_key==='place'?['Lieu','ville']:['Lieu','lieu']),x=r.extent;return{nom:r.name,lat:i[1],lon:i[0],bb:x?[x[0],x[3],x[2],x[1]]:null,lib:c[0],cat:c[1],ou:[r.city,r.county].filter(function(v,k,a){return v&&v!==r.name&&a.indexOf(v)===k}).join(', ')}})}).catch(function(){return[]})}
  function mots(q){return sa(q).split(/[^a-z0-9]+/).filter(function(m){return m.length>=3&&!GEN[m]})}
  function sim(nom,ms){if(!ms.length)return 1;var a=sa(nom).split(/[^a-z0-9]+/);return ms.filter(function(t,o){return a.some(function(r){return r===t||(o===ms.length-1&&r.indexOf(t)===0)})}).length/ms.length}
  function classer(l,q,profil){var p=PRIO[profil]||PRIO.chasse,t=cle(q),vus={},ms=mots(q),r=[];
    l.forEach(function(s){var k=cle(s.nom)+'|'+Math.round(s.lat*5)+'|'+Math.round(s.lon*5);if(!vus[k]&&isFinite(s.lat)&&isFinite(s.lon)&&s.lat>=QC[1]-1&&s.lat<=QC[3]&&s.lon>=QC[0]-1&&s.lon<=QC[2]+1){vus[k]=1;s.sim=sim(s.nom,ms);if(s.sim>0||!ms.length)r.push(s)}});
    function note(s){var c=p[s.cat];return(1-s.sim)*40+(c==null?3:c)*10-(cle(s.nom)===t?6:cle(s.nom).indexOf(t)===0?3:0)-(s.off?1:0)}
    return r.sort(function(a,b){return note(a)-note(b)}).slice(0,6)}
  function chercher(q,profil){var k=profil+'|'+sa(q);if(cache[k])return Promise.resolve(cache[k]);var m=q.trim().split(/\s+/),etoile=m[m.length-1].length>=3?q.trim()+'*':null;
    return Promise.all([geonames(q),etoile?geonames(etoile):[],photon(q)]).then(function(x){return cache[k]=classer([].concat(x[0],x[1],x[2]),q,profil)})}
  function largeur(s){if(!s.bb||(s.cat!=='eau'&&s.cat!=='parc'))return null;var kLat=110.574,kLon=111.32*Math.cos(s.lat*Math.PI/180),dx=(s.bb[2]-s.bb[0])*kLon,dy=(s.bb[3]-s.bb[1])*kLat;if(!(dx>0.05&&dy>0.05))return null;return Math.min(80,Math.max(0.5,Math.max(dx,dy/1.2)*1.15))}

  function brancher(form){
    var q=form.querySelector('input[name=q]');if(!q||!/\/(zone|en\/create)\/?(\?|$)/.test(form.getAttribute('action')||''))return;
    var ligne=q.closest('.ligne-recherche')||q.parentNode,boite=document.createElement('div'),liste=[],actif=-1,jeton=0,minuterie=null,id='sugg-'+(q.id||Math.random().toString(36).slice(2));
    boite.className='sugg';boite.id=id;boite.hidden=true;boite.setAttribute('role','listbox');ligne.classList.add('sugg-hote');ligne.appendChild(boite);
    q.setAttribute('role','combobox');q.setAttribute('aria-controls',id);q.setAttribute('aria-expanded','false');q.setAttribute('aria-autocomplete','list');
    function profil(){var r=form.querySelector('input[name=p]:checked')||form.querySelector('input[name=p]');return r?r.value:'proprio'}
    function fermer(){boite.hidden=true;liste=[];actif=-1;q.setAttribute('aria-expanded','false');q.removeAttribute('aria-activedescendant')}
    function note(t){boite.hidden=false;boite.innerHTML='<div class="sugg-note">'+t+'</div>'}
    function afficher(l){liste=l;actif=-1;if(!l.length){note(EN?'No place found yet. "See in 3D" will still run the search.':'Aucun lieu trouvé pour l\'instant. « Voir en 3D » lance quand même la recherche.');return}
      boite.innerHTML=l.map(function(a,i){return'<button type="button" role="option" class="sugg-item" id="'+id+'-'+i+'" data-i="'+i+'"><b>'+esc(a.nom)+'</b><span>'+esc(lib(a.lib)+(a.ou?' · '+a.ou:''))+'</span></button>'}).join('');
      boite.hidden=false;q.setAttribute('aria-expanded','true')}
    function surligner(i){actif=Math.max(-1,Math.min(liste.length-1,i));[].forEach.call(boite.querySelectorAll('.sugg-item'),function(b,k){b.classList.toggle('actif',k===actif)});if(actif>=0)q.setAttribute('aria-activedescendant',id+'-'+actif);else q.removeAttribute('aria-activedescendant')}
    function choisir(s){if(!s)return;var u=new URL(form.getAttribute('action'),location.href);u.searchParams.set('p',profil());u.searchParams.set('lat',(+s.lat).toFixed(5));u.searchParams.set('lon',(+s.lon).toFixed(5));var l=largeur(s);if(l)u.searchParams.set('l',l.toFixed(2));
      [].forEach.call(form.querySelectorAll('input[type=hidden]'),function(h){if(h.name&&h.name!=='p'&&h.value)u.searchParams.set(h.name,h.value)});
      q.value=s.nom;fermer();try{if(window.georamaSuivi)georamaSuivi('suggestion-choisie',{q:s.nom.slice(0,80),type:s.lib})}catch(e){}
      location.href=u.toString()}
    function planifier(){clearTimeout(minuterie);var v=q.value.trim();
      if(v.length<3||/^[\d\s]{6,}$/.test(v)||/^\s*-?\d+([.,]\d+)?\s*[,; ]\s*-?\d/.test(v)){fermer();return}
      minuterie=setTimeout(function(){var j=++jeton;note('Recherche…');chercher(v,profil()).then(function(l){if(j!==jeton||q.value.trim()!==v)return;afficher(l)})},300)}
    q.addEventListener('input',planifier);
    q.addEventListener('focus',function(){if(q.value.trim().length>=3&&boite.hidden)planifier()});
    q.addEventListener('keydown',function(e){if(boite.hidden||!liste.length)return;
      if(e.key==='ArrowDown'){e.preventDefault();surligner(actif+1)}else if(e.key==='ArrowUp'){e.preventDefault();surligner(actif-1)}
      else if(e.key==='Enter'&&actif>=0){e.preventDefault();choisir(liste[actif])}else if(e.key==='Escape'){fermer()}});
    boite.addEventListener('mousedown',function(e){e.preventDefault()});
    boite.addEventListener('click',function(e){var b=e.target.closest('.sugg-item');if(b)choisir(liste[+b.dataset.i])});
    q.addEventListener('blur',function(){setTimeout(fermer,150)});
    [].forEach.call(form.querySelectorAll('input[name=p]'),function(r){r.addEventListener('change',function(){if(q.value.trim().length>=3)planifier()})});
  }
  [].forEach.call(document.querySelectorAll('form[role=search]'),brancher);
})();
