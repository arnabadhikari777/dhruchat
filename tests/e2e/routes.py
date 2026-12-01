import asyncio, json, sys
from playwright.async_api import async_playwright
BASE='http://localhost:4173'
ROUTES=['/chats','/chats/c1','/chats/c3','/chats/c3/info','/calls','/people','/people/requests','/people/u1','/people/u6','/updates','/notifications','/settings','/settings/profile','/settings/password','/settings/devices','/settings/privacy','/settings/blocked','/settings/notifications','/settings/storage','/settings/account','/admin','/admin/users','/admin/users/u11','/admin/reports','/admin/moderation','/admin/notifications','/admin/settings','/admin/log','/login','/nope']
async def run(vp,name,lang='en'):
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport=vp, permissions=[])
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m: errs.append(('console',m.text)) if m.type=='error' else None)
        page.on('pageerror',lambda e: errs.append(('pageerror',str(e))))
        await page.goto(BASE+'/login'); await page.fill('input[autocomplete=username]','tester'); await page.fill('input[autocomplete=current-password]','secret12'); await page.click('button.btn')
        await page.wait_for_url('**/chats')
        if lang=='bn':
            await page.goto(BASE+'/settings'); await page.click('text=বাংলা') if await page.locator('text=বাংলা').count() else None
        res=[]
        for r in ROUTES:
            if r=='/login': continue
            await page.goto(BASE+r); await page.wait_for_timeout(500)
            ov=await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
            txt=len((await page.inner_text('body')).strip())
            res.append((r,txt,ov))
            if r in ('/chats/c1','/chats/c3','/updates','/admin','/settings','/people/u6','/calls'):
                await page.screenshot(path=f'/home/claude/shots/{name}{r.replace("/","_")}.png')
        print(name,'errors:',errs[:8])
        for r,t,o in res:
            flag=' <-- overflow' if o>1 else ''; flag+=' <-- EMPTY' if t<20 else ''
            if flag: print(' ',r,t,o,flag)
        await b.close()
asyncio.run(run({'width':390,'height':800},'m'))
asyncio.run(run({'width':1280,'height':800},'d'))
