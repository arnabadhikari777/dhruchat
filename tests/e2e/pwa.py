import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':800}); page=await ctx.new_page()
        errs=[]; page.on('pageerror',lambda e: errs.append(str(e))); page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await page.goto('http://localhost:4173/login'); await page.wait_for_timeout(1500)
        reg=await page.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)"); print('sw active:',reg)
        m=await page.evaluate("fetch('/manifest.webmanifest').then(r=>r.json()).then(j=>j.icons.map(i=>i.sizes+':'+i.purpose))"); print('manifest icons',m)
        for u in ['/icons/icon-192.png','/icons/icon-512.png','/_nope']:
            r=await page.evaluate("(u)=>fetch(u).then(r=>r.status+' '+r.headers.get('content-type'))",u); print(u,r)
        await ctx.set_offline(True); await page.reload(); await page.wait_for_timeout(800)
        print('offline reload shows app:', await page.locator('text=Log in').count()>0 or await page.locator('input').count()>0)
        await ctx.set_offline(False)
        # screenshots
        await page.fill('input[autocomplete=username]','t'); await page.fill('input[autocomplete=current-password]','secret12'); await page.click('button.btn'); await page.wait_for_url('**/chats')
        for path,name in [('/updates','updates'),('/people/u6','private'),('/admin','admin'),('/settings','settings'),('/calls','calls')]:
            await page.evaluate("(p)=>{history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate'))}",path); await page.wait_for_timeout(700)
            await page.screenshot(path=f'/home/claude/shots/m2_{name}.png')
        print('errors',errs)
        await b.close()
asyncio.run(main())
