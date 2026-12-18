"""Pour chaque Édition donnée : 4 GLB (gammes) puis 3 rendus isométriques par gamme -> site/img/editions/<slug>-<gamme>-<k>-800.webp"""
import json, sys, subprocess, numpy as np, base64
E={e["slug"]:e for e in json.load(open("/home/claude/rendus/editions/editions.json"))}
SRC="/mnt/user-data/uploads/05_Georama-production/georama-production/commandes/georama_EDITION-{}/apercu3d.json"
OUT="/home/claude/georama-outil/site/img/editions/"
GAM=["boreal","sapiniere","arctique","terre"]
ANG="32,-45;32,45;32,135"
jobs=[]
for s in sys.argv[1:]:
    e=E[s]; src=SRC.format(s)
    d=json.load(open(src)); cles=d["cles"]; C=np.frombuffer(base64.b64decode(d["terrain"]["c"]),dtype=np.uint8)
    extra=[]
    if e["p"]=="peche" and not any(cles[i] in ("peu_profond","mi_profond","profond") for i in np.unique(C)): extra=["--profondeurs"]
    for g in GAM:
        subprocess.run(["python3","/home/claude/rendus/prod2glb.py",src,f"/home/claude/rendus/glb/ed-{s}-{g}.glb","--gamme",g,"--profil",e["p"],"--sans-textes"]+extra,check=True,capture_output=True)
        jobs.append({"m":f"ed-{s}-{g}","angles":ANG,"sorties":[f"{OUT}{s}-{g}-{k}-800.webp" for k in (1,2,3)]})
json.dump(jobs,open("/tmp/jobs-ed.json","w"))
import time
srv=subprocess.Popen(["python3","-m","http.server","8822"],cwd="/home/claude/rendus",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try: r=subprocess.run(["python3","/home/claude/rendus/rendre_multi.py","/tmp/jobs-ed.json"],capture_output=True,text=True)
finally: srv.kill()
print("\n".join(l for l in r.stdout.splitlines()))
