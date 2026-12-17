/* Photo annotée : un point ou une ligne de la légende allume les deux */
(function(){
  var pins=document.querySelectorAll('.pin'),items=document.querySelectorAll('.legende-annotee li');
  function allumer(i){
    pins.forEach(function(p){var on=p.dataset.i===i;p.classList.toggle('actif',on);p.setAttribute('aria-pressed',on)});
    items.forEach(function(l){l.classList.toggle('actif',l.dataset.i===i)});
    document.querySelector('.photo-annotee').classList.add('touchee');
  }
  pins.forEach(function(p){p.addEventListener('click',function(){allumer(p.dataset.i)});p.addEventListener('mouseenter',function(){allumer(p.dataset.i)})});
  items.forEach(function(l){l.addEventListener('mouseenter',function(){allumer(l.dataset.i)});l.addEventListener('focus',function(){allumer(l.dataset.i)});l.addEventListener('click',function(){allumer(l.dataset.i)})});
})();
