import asyncio, sys, json
from playwright.async_api import async_playwright
jobs=json.loads(sys.argv[1])
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for j in jobs:
            pg=await b.new_page(viewport={"width":1200,"height":1200})
            logs=[]; pg.on("console",lambda c:logs.append(c.text)); pg.on("pageerror",lambda e:logs.append(str(e)))
            await pg.goto("http://localhost:8822/rendu.html?"+j["q"])
            try: await pg.wait_for_function("window.FINI===true",timeout=240000)
            except Exception as ex: print(j["sortie"],"échec",logs[-3:]); await pg.close(); continue
            await pg.locator("canvas").screenshot(path=j["sortie"]); print(j["sortie"],"ok",logs[-2:]); await pg.close()
        await b.close()
asyncio.run(m())
