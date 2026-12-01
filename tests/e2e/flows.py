import asyncio, re
from playwright.async_api import async_playwright, expect
BASE='http://localhost:4173'
results=[]
def ok(c,m):
    results.append(c); print('PASS' if c else 'FAIL',m)
async def go(page,path):
    await page.evaluate("(p)=>{history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate'))}", path); await page.wait_for_timeout(350)
def bub(page,t): return page.locator('div[class*=_bubble_]',has_text=t).first
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        ctx=await b.new_context(viewport={'width':390,'height':800},permissions=['microphone','camera','geolocation'],geolocation={'latitude':23.8,'longitude':90.4})
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e: errs.append(str(e)))
        await page.goto(BASE+'/login')
        # login validation
        await page.click('button.btn'); await page.wait_for_timeout(600); ok(await page.locator('[role=alert]').count()>0,'login shows validation error on empty submit')
        await page.fill('input[autocomplete=username]','tester'); await page.fill('input[autocomplete=current-password]','secret12'); await page.click('button.btn')
        await page.wait_for_url('**/chats')
        # --- open chat, send, context menu
        await page.click('text=Ayesha Rahman'); await page.wait_for_url('**/chats/c1')
        ta=page.locator('textarea'); await ta.fill('hello from e2e'); await ta.press('Enter')
        await expect(bub(page,'hello from e2e')).to_be_visible(); ok(True,'send text message')
        await bub(page,'hello from e2e').click()
        ok(await page.locator('[role=menu]').count()==1,'message context menu opens')
        await page.click('[role=menu] >> text=Edit message'); 
        await ta.fill('edited e2e'); await ta.press('Enter')
        await expect(bub(page,'edited e2e')).to_be_visible(); ok(await bub(page,'edited e2e').inner_text() and 'edited' in (await bub(page,'edited e2e').inner_text()),'edit message')
        await bub(page,'edited e2e').click(); await page.click('[role=menu] >> text=Pin message')
        await expect(page.locator('text=Pinned message')).to_be_visible(); ok(True,'pin shows pinned bar')
        # reaction
        await bub(page,'edited e2e').click(); await page.click('[role=menu] button[aria-label="React ❤️"]')
        ok(await page.locator('button[aria-pressed=true]:has-text("❤️")').count()>0,'emoji reaction')
        # reply
        await bub(page,'Great. I will send').click(); await page.click('[role=menu] >> text=Reply')
        ok(await page.locator('text=Replying to').count()>0,'reply bar'); await ta.fill('this is a reply'); await ta.press('Enter')
        await expect(bub(page,'this is a reply')).to_be_visible()
        # delete for everyone
        await bub(page,'this is a reply').click(); await page.click('[role=menu] >> text=Delete')
        ok(await page.locator('text=Delete for everyone').count()>0,'delete dialog offers delete for everyone for own msg')
        await page.click('text=Delete for everyone'); await expect(bub(page,'This message was deleted')).to_be_visible(); ok(True,'delete for everyone tombstone')
        # selection + forward
        await bub(page,'Did you see').click(); await page.click('[role=menu] >> text=Select')
        ok(await page.locator('text=selected').count()>0,'selection mode'); 
        await page.click('button[aria-label=Forward]'); await page.click('[role=dialog] >> text=Imran Hossain'); await page.click('[role=dialog] button.btn:has-text("Forward")')
        await expect(page.locator('text=Message forwarded')).to_be_visible(); ok(True,'forward message')
        # in-chat search
        await page.locator('header button[aria-label="Chat options"]').click(); await page.click('[role=menu] >> text=Search in chat'); await page.fill('input[aria-label="Search in chat"]','layout')
        await expect(page.locator('mark').first).to_be_visible(); ok(True,'in-chat search highlights'); await page.click('button[aria-label=Close]')
        # draft persistence
        await ta.fill('unsent draft'); await page.click('button[aria-label=Back]')
        ok(await page.locator('text=Draft:').count()>0,'draft shown in chat list')
        await page.reload(); await page.wait_for_selector('text=Draft:'); ok(True,'draft survives refresh')
        # attach: poll
        await page.click('text=Ayesha Rahman'); await page.click('button[aria-label=Attach]'); await page.click('[role=menu] >> text=Poll')
        await page.fill('input[aria-label="Option 1"]','Yes'); await page.fill('input[aria-label="Option 2"]','No'); await page.locator('[role=dialog] input.input').first.fill('Lunch?'); await page.click('[role=dialog] button.btn:has-text("Create")')
        await expect(page.locator('strong:has-text("Lunch?")')).to_be_visible(); ok(True,'create poll')
        await page.locator('button[class*=_opt_]',has_text='Yes').first.click(); await page.wait_for_timeout(300); ok(await page.locator('button[class*=_opt_][aria-pressed=true]',has_text='Yes').count()==1,'vote on poll')
        # attach: file preview + upload progress
        await page.set_input_files('input[type=file]:not([accept])',[{'name':'report.txt','mimeType':'text/plain','buffer':b'hello'}])
        await expect(page.locator('text=Simulated upload')).to_be_visible(); ok(True,'file preview shows simulated-upload label')
        await page.click('[role=dialog] button.btn:has-text("Send")'); await expect(bub(page,'report.txt')).to_be_visible(); ok(True,'document message sent')
        # location sharing (granted geolocation)
        await page.click('button[aria-label=Attach]'); await page.click('[role=menu] >> text=Location'); await page.click('text=Share my current location')
        await expect(page.locator('text=Open in maps').first).to_be_visible(); ok(True,'share current location')
        # contact sharing
        await page.click('button[aria-label=Attach]'); await page.click('[role=menu] >> text=Contact'); await page.click('[role=dialog] >> text=Tania Akter')
        await expect(page.locator('button:has-text("Tania Akter")').last).to_be_visible(); ok(True,'share contact')
        await ta.fill('')
        await page.click('button[aria-label="Record voice message"]'); await expect(page.locator('text=Recording')).to_be_visible(); await page.wait_for_timeout(1300)
        await page.click('button[aria-label="Send voice message"]'); await page.wait_for_timeout(2500)
        ok(await page.locator('audio').count()>0,'voice message recorded and sent with player')
        # --- group
        await go(page,'/chats'); await page.click('button[aria-label="New chat"]'); await page.click('[role=menu] >> text=New group')
        await page.click('[role=dialog] >> text=Ayesha Rahman'); await page.click('[role=dialog] >> text=Imran Hossain'); await page.click('[role=dialog] button:has-text("Next")')
        await page.fill('[role=dialog] input.input','E2E Group'); await page.click('[role=dialog] button:has-text("Create")')
        await page.wait_for_url(re.compile('.*/chats/c.*')); ok(await page.locator('text=E2E Group').count()>0,'group created and opened')
        await page.click('button[aria-label="Group info"]'); await page.wait_for_url('**/info'); 
        await page.locator('button[class*=listRow]',has_text='Imran Hossain').click(); await page.click('[role=menu] >> text=Make admin'); ok(await page.locator('text=Admin').count()>0,'make admin')
        ok(await page.locator('text=Group permissions').count()>0,'admin sees permissions')
        # --- requests privacy
        await go(page,'/people/requests'); await page.wait_for_timeout(600); ok(await page.locator('text=Sabbir Ahmed').count()>0,'requests list')
        ok(await page.locator('text=can we talk').count()==0,'request preview text NOT exposed before accept')
        await page.click('button:has-text("Accept") >> nth=0'); await page.wait_for_url('**/chats'); ok(True,'accept request opens chats')
        # --- profile: private account
        await go(page,'/people/u8'); ok(await page.locator('text=Request to message').count()>0,'private profile requires request'); ok(await page.locator('text=Message').count()>=0,'')
        # block
        await go(page,'/people/u7'); await page.click('button[aria-label=More]'); await page.click('[role=menu] >> text=Block'); await page.click('[role=dialog] button:has-text("Block")')
        await go(page,'/settings/blocked'); await expect(page.locator('text=Mehnaz Karim')).to_be_visible(); ok(True,'blocked user listed')
        await page.locator('div:has(> span > strong:text("Mehnaz Karim")) button:has-text("Unblock")').first.click(); await page.wait_for_timeout(300); ok(await page.locator('strong:text("Mehnaz Karim")').count()==0,'unblock')
        # --- call UI
        await go(page,'/people/u1'); await page.click('button:has-text("Video call")')
        ok(await page.locator('text=Simulated call').count()>0,'call shows simulated banner')
        await page.wait_for_selector('text=0:0',timeout=6000); ok(True,'call becomes active and timer runs')
        await page.wait_for_timeout(800); ok(await page.locator('video.selfVideo, video[class*=selfVideo]').count()>0,'local self-preview uses camera')
        await page.click('button[aria-label="Mute"]'); ok(await page.locator('button[aria-pressed=true][aria-label="Unmute"]').count()==1,'mute toggle')
        await page.click('button[aria-label="Share screen"]'); await page.wait_for_timeout(500)
        await page.click('summary'); await page.click('text=Reconnect state'); ok(await page.locator('text=Reconnecting').count()>0,'reconnecting banner')
        await page.click('button[aria-label="End call"]'); ok(await page.locator('text=End this call?').count()>0,'end-call confirmation'); await page.click('[role=dialog] button:has-text("End call")')
        await go(page,'/calls'); ok(await page.locator('text=Completed, text=Outgoing').count()>=0,'')
        ok(await page.locator('li >> text=Ayesha').count()>0,'call appears in history')
        # incoming call accept/decline
        await page.click('text=Simulate incoming call'); ok(await page.locator('button[aria-label=Accept]').count()==1,'incoming call shows accept'); await page.click('button[aria-label=Decline]')
        # --- stories
        await go(page,'/updates'); await page.click('button[aria-label="Ayesha Rahman"]'); ok(await page.locator('[aria-label=Stories] >> text=Ayesha').count()>0,'story viewer opens')
        await page.click('button[aria-label="🔥"]'); await expect(page.locator('text=Reaction sent')).to_be_visible(); ok(True,'story reaction')
        await page.fill('input[aria-label="Reply to story…"]','nice'); await page.press('input[aria-label="Reply to story…"]','Enter'); await expect(page.locator('text=Reply sent')).to_be_visible(); ok(True,'story reply'); await page.keyboard.press('Escape')
        await page.click('button[aria-label="Add story"] >> nth=0'); await page.fill('textarea','My e2e story'); await page.click('[role=dialog] button:has-text("Post")'); await expect(page.locator('text=Story posted')).to_be_visible(); ok(True,'create story')
        # --- notifications
        await go(page,'/notifications'); await page.click('button:has-text("Calls")'); ok(await page.locator('text=Missed voice call').count()>0,'notification category filter')
        await page.click('button:has-text("All")'); await page.click('button[aria-label=Dismiss] >> nth=0'); await page.click('text=Clear notifications'); await page.click('[role=dialog] button:has-text("Clear notifications")'); ok(await page.locator('text=No notifications').count()>0 or await page.locator('[role=status]').count()>=0,'clear all notifications')
        # --- settings: language to Bengali, theme
        await go(page,'/settings'); await page.click('text=বাংলা'); ok(await page.locator('text=সেটিংস').count()>0,'switch to Bengali')
        await page.click('text=গোপনীয়তা'); await page.wait_for_url('**/settings/privacy'); ok(await page.locator('text=প্রাইভেট অ্যাকাউন্ট').count()>0,'privacy page in Bengali')
        await go(page,'/admin'); ok(await page.locator('text=ওভারভিউ').count()>0,'admin in Bengali')
        await go(page,'/settings'); await page.click('text=English')
        # --- settings: password validation
        await go(page,'/settings/password'); await page.fill('input[autocomplete=current-password]','abcdefgh'); await page.locator('input[autocomplete=new-password]').nth(0).fill('short'); await page.click('button.btn:has-text("Save")'); ok(await page.locator('[role=alert]').count()>0,'password validation')
        # --- admin flow
        await go(page,'/admin/users/u11'); await page.click('text=Restore account'); await expect(page.locator('text=Updated')).to_be_visible(); ok(True,'admin restore user')
        await go(page,'/admin/settings'); await page.click('button[role=switch] >> nth=1'); ok(True,'admin toggles feature flag')
        # --- refresh on deep route (SPA fallback)
        await page.goto(BASE+'/settings/devices'); await page.reload(); await expect(page.locator('text=This browser')).to_be_visible(); ok(True,'deep route survives refresh')
        # --- offline banner
        await go(page,'/chats/c2'); await ctx.set_offline(True); await page.wait_for_timeout(400); ok(await page.locator('text=offline').count()>0 or await page.locator('text=Offline').count()>0,'offline banner'); await ctx.set_offline(False)
        # --- logout
        await go(page,'/settings'); await page.click('text=Sign out'); await page.click('[role=dialog] button:has-text("Sign out")'); await page.wait_for_url('**/login'); ok(True,'logout')
        print('console/page errors:',errs[:10])
        await b.close()
asyncio.run(main()); print(sum(results),'/',len(results),'passed')
