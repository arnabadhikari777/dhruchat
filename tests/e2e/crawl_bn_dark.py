import asyncio
from playwright.async_api import async_playwright
ROUTES=['/chats','/chats/c1','/chats/c3','/chats/c3/info','/calls','/people','/people/requests','/people/u1','/people/u6','/updates','/notifications','/settings','/settings/profile','/settings/password','/settings/devices','/settings/privacy','/settings/blocked','/settings/notifications','/settings/storage','/settings/account','/admin','/admin/users','/admin/users/u11','/admin/reports','/admin/moderation','/admin/notifications','/admin/settings','/admin/log']
async def run(vp,tag,dark):
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport=vp,color_scheme='dark' if dark else 'light'); page=await ctx.new_page(); errs=[]
        page.on('pageerror',lambda e: errs.append(str(e))); page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await page.goto('http://localhost:4173/login'); await page.fill('input[autocomplete=username]','t'); await page.fill('input[autocomplete=current-password]','secret12'); await page.click('button.btn'); await page.wait_for_url('**/chats')
        go=lambda path: page.evaluate("(p)=>{history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate'))}",path)
        await go('/settings'); await page.wait_for_timeout(300); await page.click('text=বাংলা'); await page.wait_for_timeout(300)
        bad=[]
        for r in ROUTES:
            await go(r); await page.wait_for_timeout(450)
            ov=await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
            # any element wider than viewport (clipped text)?
            wide=await page.evaluate("""()=>{const W=innerWidth;return [...document.querySelectorAll('main *, [role=dialog] *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+2&&getComputedStyle(e).position!=='fixed'&&!e.closest('[class*=rail]')&&!e.closest('[class*=nav]')&&!e.closest('[class*=tabs]')}).length}""")
            txt=len((await page.inner_text('body')).strip())
            if ov>1 or wide>0 or txt<20: bad.append((r,ov,wide,txt))
        if tag=='bn-m': await page.evaluate("(p)=>{history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate'))}",'/chats/c3'); await page.wait_for_timeout(400); await page.screenshot(path='/home/claude/shots/bn_room.png')
        print(tag,'issues:',bad,'errors:',errs[:5]); await b.close()
async def main():
    await run({'width':360,'height':740},'bn-m',False)
    await run({'width':1280,'height':800},'bn-d',False)
    await run({'width':390,'height':800},'dark-m',True)
asyncio.run(main())
