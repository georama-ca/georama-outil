import sys,os,io,json,threading,subprocess,tempfile,time,shutil,urllib.parse as u
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image
R='C:/Users/c-d-1/code/georama-outil'; OUT,att,slugs=sys.argv[1],int(sys.argv[2]),sys.argv[3:]; os.makedirs(OUT,exist_ok=True)
E=[e for e in json.load(open(R+'/site/_gabarit/editions.json',encoding='utf-8')) if not slugs or e['slug'] in slugs]
PAGE='''<body><script>const J=%s,A=%d;const w=ms=>new Promise(r=>setTimeout(r,ms));
async function un(j){const f=document.createElement('iframe');f.style.cssText='width:1300px;height:900px';f.src='/index.html?'+j.q;document.body.appendChild(f);let m='';
try{await new Promise(r=>f.onload=r);const W=f.contentWindow,D=f.contentDocument;W.addEventListener('error',e=>m+=' ERR '+e.message);await w(7000);
[...D.querySelectorAll('button')].find(b=>b.textContent.trim()==='Voir en 3D').click();await w(A*1000);
const r=W.eval('(async()=>{try{await window.v3TexturePrete}catch(e){} v3.auto=false;Object.assign(v3.cam,{yaw:-0.785,pitch:0.56,dist:1.75});v3.cible[0]=0;v3.cible[2]=0;v3Dessiner();const d=v3.donnees;return {src:d&&d.source,amin:d&&d.amin,amax:d&&d.amax,exa:document.getElementById("v3exa").options[0].textContent}})()');m+=JSON.stringify(await r);
const c=D.getElementById('v3canvas');const b=await new Promise(k=>c.toBlob(k,'image/png'));await fetch('/sortie/'+j.s,{method:'POST',body:b});}catch(e){m+=' ECHEC '+e}
await fetch('/log',{method:'POST',body:j.s+' '+m});f.remove();}
(async()=>{const q=J.slice();await Promise.all([0,1].map(async()=>{while(q.length)await un(q.shift())}));fetch('/fini',{method:'POST'})})()</script>'''%(json.dumps([{'s':e['slug'],'q':u.urlparse(e['lien']).query.replace('p=chasse','p=pleinair')} for e in E]),att)
fini=threading.Event()
class H(SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=R,**k)
    def log_message(s,*a): pass
    def do_GET(s):
        if s.path.startswith('/pilote'):
            b=PAGE.encode(); s.send_response(200); s.send_header('Content-Type','text/html; charset=utf-8'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
        else: super().do_GET()
    def do_POST(s):
        b=s.rfile.read(int(s.headers.get('Content-Length') or 0))
        if s.path.startswith('/sortie/'): im=Image.open(io.BytesIO(b)).convert('RGBA'); f=Image.new('RGBA',im.size,(243,243,239,255)); f.alpha_composite(im); f.convert('RGB').save(OUT+'/'+s.path[8:]+'.png')
        elif s.path=='/log': print(b.decode(),flush=True)
        elif s.path=='/fini': fini.set()
        s.send_response(200); s.send_header('Content-Length','0'); s.end_headers()
srv=ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); p=tempfile.mkdtemp(prefix='outil')
c=subprocess.Popen([r"C:\Program Files\Google\Chrome\Application\chrome.exe","--headless=new","--no-first-run","--user-data-dir="+p,"--window-size=1400,3000","--enable-gpu","--use-angle=d3d11","--disable-background-timer-throttling","--disable-renderer-backgrounding",f"http://127.0.0.1:{srv.server_address[1]}/pilote"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
print('fini' if fini.wait(len(E)*(att+30)/2+240) else 'DELAI'); c.terminate(); time.sleep(1); shutil.rmtree(p,ignore_errors=True)
