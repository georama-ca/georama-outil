"""Rendu de plusieurs angles par GLB en une seule ouverture de page ; écrit des webp 800 × 600."""
import asyncio, sys, json, base64, io
from PIL import Image
from playwright.async_api import async_playwright
jobs=json.loads(open(sys.argv[1]).read())   # [{"m":..., "angles":"32,-45;32,45;32,135", "sorties":[...]}]
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg=await b.new_page(viewport={"width":1200,"height":900})
        for j in jobs:
            try:
                await pg.goto("http://localhost:8822/rendu.html?m="+j["m"]+"&w=1200&h=900&marge=1.12&angles="+j["angles"])
                await pg.wait_for_function("window.FINI===true",timeout=300000)
                imgs=await pg.evaluate("window.IMAGES")
                for data,out in zip(imgs,j["sorties"]):
                    im=Image.open(io.BytesIO(base64.b64decode(data.split(",")[1]))).convert("RGB")
                    im.save(out.replace("-800.webp","-1200.webp"),quality=82); im.resize((800,600),Image.LANCZOS).save(out,quality=80)
                print(j["m"],"ok",flush=True)
            except Exception as ex: print(j["m"],"échec",ex,flush=True)
        await b.close()
asyncio.run(m())
