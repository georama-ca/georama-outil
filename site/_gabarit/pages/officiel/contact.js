/* Formulaire de contact : prépare un courriel vers info@georama.ca (pas de serveur à entretenir). */
(function(){var f=document.getElementById('formContact');if(!f)return;
f.addEventListener('submit',function(e){e.preventDefault();var d=new FormData(f);
var corps=d.get('message')+'\n\n'+d.get('nom')+' ('+d.get('courriel')+')';
try{var s=sessionStorage.getItem('georama-utm');if(s)corps+='\n\nProvenance : '+s}catch(x){}
location.href='mailto:info@georama.ca?subject='+encodeURIComponent('[Site] '+d.get('sujet'))+'&body='+encodeURIComponent(corps);
if(window.georamaSuivi)georamaSuivi('contact-envoye')});})();
