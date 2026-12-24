import sys,base64,subprocess,time
from playwright.sync_api import sync_playwright
q=sys.argv[1]; apercu=len(sys.argv)>2; IPS=24
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(); g.on('pageerror',lambda e:print('ERREUR',e)); g.on('console',lambda m:m.type=='error' and print(m.text[:200]))
    g.goto(f'http://localhost:8855/film.html?q={q}'); g.wait_for_function('window.PRET',timeout=90000); D=g.evaluate('DUREE'); t0=time.time()
    im=lambda t:base64.b64decode(g.evaluate(f'IMAGE({t})').split(',')[1])
    if apercu:
        from PIL import Image; import io
        T=[D*(k+.5)/9 for k in range(9)]; o=Image.new('RGB',(1440,1080))
        for k,t in enumerate(T): o.paste(Image.open(io.BytesIO(im(t))).resize((480,360)),(k%3*480,k//3*360))
        o.save(f'ap-{q}.jpg',quality=88)
    else:
        f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',str(IPS),'-i','-','-c:v','libx264','-preset','slow','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',f'{q}.mp4'],stdin=subprocess.PIPE)
        for k in range(int(D*IPS)): f.stdin.write(im(k/IPS))
        f.stdin.close(); f.wait()
    print(q,D,'s ; calcul',round(time.time()-t0,1),'s')
