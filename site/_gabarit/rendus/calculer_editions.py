import sys,os,json,time,traceback
sys.path.insert(0,sys.argv[1]); os.chdir(sys.argv[1]); sys.stdout.reconfigure(encoding='utf-8')
from georama_prod import config,principal
config.TRANCHER_AUTO=False; config.APERCU_CELLULE_MM=0.3
from georama_prod import apercu3d; apercu3d.PAS_APERCU_MM=0.4
E=json.load(open(r'C:/Users/c-d-1/code/georama-outil/site/_gabarit/editions.json',encoding='utf-8'))
q=sys.argv[2:] 
for e in E:
    if q and e['slug'] not in q: continue
    n='EDITION-'+e['slug']; d='commandes/georama_'+n; os.makedirs(d,exist_ok=True); L=[]; t=time.time()
    f=d+'/parametres.json'
    try: p=json.load(open(f,encoding='utf-8'))
    except Exception: p={}
    p.update(lien=e['lien'],numero=n,mode='rapide',date=time.strftime('%Y-%m-%dT%H:%M:%S'))
    json.dump(p,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
    try:
        c,r=principal.produire(e['lien'],n,os.path.abspath(d),lambda m:L.append(str(m)),commande=p.get('commande'),reglages=p.get('reglages'),couleurs_perso=p.get('couleurs'),perso=p.get('perso'),mode='rapide')
        rl=r['relief']; print(f"{e['slug']}: {time.time()-t:.0f}s {rl['source'][:18]} exa {rl['exageration']:.2f} {rl['surface_min_mm']}-{rl['surface_max_mm']}/{r.get('hauteur_max_mm')} couleurs {len(set(r['couleurs'].values()))} alertes {r['alertes']}",flush=True)
    except Exception as x: print(e['slug'],'ERREUR',x,flush=True); L.append(traceback.format_exc())
    open(d+'/journal_rapide.txt','w',encoding='utf-8').write('\n'.join(L))
    for l in L:
        if any(k in l for k in ('ATTENTION','indisponible','introuvable','impossible','omise','non ajout')): print('    ',l.strip()[:200],flush=True)
