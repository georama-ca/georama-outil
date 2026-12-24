"""python meshopt.py brut1.glb sortie1.glb [brut2 sortie2 …] : équivalent de « gltf-transform meshopt », dans Chrome sans fenêtre."""
import sys,threading,subprocess,tempfile,shutil,time
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
P=sys.argv[1:];E=list(zip(P[::2],P[1::2]));fini=threading.Event()
PAGE='''<script type="module">
const log=m=>fetch('/log',{method:'POST',body:String(m)});
try{const c=await import('https://esm.sh/@gltf-transform/core@4.5.1'),x=await import('https://esm.sh/@gltf-transform/extensions@4.5.1'),f=await import('https://esm.sh/@gltf-transform/functions@4.5.1'),m=await import('https://esm.sh/meshoptimizer@1.0.1');
await m.MeshoptEncoder.ready;await m.MeshoptDecoder.ready;
const io=new c.WebIO().registerExtensions(x.ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':m.MeshoptEncoder,'meshopt.decoder':m.MeshoptDecoder});
for(let i=0;i<%d;i++){const b=new Uint8Array(await(await fetch('/e/'+i)).arrayBuffer());const d=await io.readBinary(b);await d.transform(f.meshopt({encoder:m.MeshoptEncoder,level:'high'}));const o=await io.writeBinary(d);await fetch('/s/'+i,{method:'POST',body:o});await log(i+' '+b.length+' -> '+o.length)}
}catch(e){await log('ERREUR '+e+(e.stack||''))}fetch('/fini',{method:'POST'})</script>'''%len(E)
class H(BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def env(s,b,t):s.send_response(200);s.send_header('Content-Type',t);s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
    def do_GET(s):
        if s.path.startswith('/e/'):s.env(open(E[int(s.path[3:])][0],'rb').read(),'model/gltf-binary')
        else:s.env(PAGE.encode(),'text/html; charset=utf-8')
    def do_POST(s):
        b=s.rfile.read(int(s.headers.get('Content-Length')or 0))
        if s.path.startswith('/s/'):open(E[int(s.path[3:])][1],'wb').write(b)
        elif s.path=='/log':print(b.decode(),flush=True)
        else:fini.set()
        s.env(b'','text/plain')
srv=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();p=tempfile.mkdtemp(prefix='meshopt')
c=subprocess.Popen([r"C:\Program Files\Google\Chrome\Application\chrome.exe","--headless=new","--no-first-run","--user-data-dir="+p,f"http://127.0.0.1:{srv.server_address[1]}/"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
print('fini' if fini.wait(40+30*len(E)) else 'DELAI');c.terminate();time.sleep(1);shutil.rmtree(p,ignore_errors=True)
