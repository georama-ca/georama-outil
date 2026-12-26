"""python studio.py <production> <dossier sortie> <gammes a,b> <slugs…> : photos des Éditions (webp 1200 et 800)."""
import sys,os,re,io,json,threading,subprocess,tempfile,shutil,time
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image
PROD,OUT,GAM,slugs=sys.argv[1],sys.argv[2],sys.argv[3].split(','),sys.argv[4:]
sys.path.insert(0,PROD); from georama_prod import config
ICI=os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT,exist_ok=True)
E={e['slug']:e for e in json.load(open('C:/Users/c-d-1/code/georama-outil/site/_gabarit/editions.json',encoding='utf-8'))}
PRINC={"boreal":"#009639","sapiniere":"#034638","arctique":"#FFFFFF","terre":"#DBC8B6"}   # cotes : demande d'Anne-Marie du 17 dec.
def gamme(g,p):
    from georama_prod import monuments
    C=dict(config.GAMMES[g]); C["rivieres"]=config.RIVIERES_GAMMES[g]
    if p=='ville': C.update(config.VILLE_COULEURS.get(g,{})); C["rivieres"]=C["eau"]
    return {"nom":g,"couleurs":C,"socle":PRINC[g]}
E.update({s:E[s[:-2]] for s in slugs if s.endswith('_H')})
jobs=[{"nom":s,"src":s,"gammes":[gamme(g,E[s]['p']) for g in GAM]} for s in (slugs or E)]
fini=threading.Event(); n=[0]
class H(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        p=self.path.strip('/')
        if p.startswith('src/'): b=re.sub(rb'\[\s*140,\s*200,\s*236\s*\]',b'[0,134,214]',open(f'{PROD}/commandes/georama_EDITION-{p[4:]}/apercu3d.json','rb').read()); t='application/json'   # anciens aperçus : le bleu pâle est devenu le Navy Blue (v5.72)
        elif p=='jobs.json': b=json.dumps(jobs).encode(); t='application/json'
        elif p=='rendu.html': b=open(ICI+'/studio_local.html','rb').read(); t='text/html'
        else: self.send_error(404); return
        self.send_response(200); self.send_header('Content-Type',t); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        b=self.rfile.read(int(self.headers.get('Content-Length') or 0)); p=self.path.strip('/')
        if p.startswith('sortie/'):
            im=Image.open(io.BytesIO(b)).convert('RGB'); f=OUT+'/'+p[7:]; im.save(f+'-1200.webp',quality=84); im.resize((800,600),Image.LANCZOS).save(f+'-800.webp',quality=82); n[0]+=1
        elif p=='log': print(b.decode(),flush=True)
        elif p=='fini': fini.set()
        self.send_response(200); self.send_header('Content-Length','0'); self.end_headers()
srv=ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
prof=tempfile.mkdtemp(prefix='studio'); t=time.time()
c=subprocess.Popen([r"C:\Program Files\Google\Chrome\Application\chrome.exe","--headless=new","--no-first-run","--user-data-dir="+prof,"--window-size=1300,1000","--ignore-gpu-blocklist","--enable-gpu","--use-angle=d3d11",f"http://127.0.0.1:{srv.server_address[1]}/rendu.html"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
fini.wait(60+90*len(jobs)*len(GAM)); c.terminate(); print(n[0],'images en',round(time.time()-t),'s','fini' if fini.is_set() else 'DELAI'); time.sleep(1); shutil.rmtree(prof,ignore_errors=True)
