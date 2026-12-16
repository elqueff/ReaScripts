"""Check timed and direct arrivals against the exact standalone phrase."""
from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://127.0.0.1:3000/")
    assert page.evaluate("""() => {
      for(let k=0;k<24;k++)for(let goal=0;goal<7;goal++){
        const original=lead(k).line
        for(const amount of [0,.15,.5,.75,1])for(let i=0;i<7;i++){
          const r=fixedRoute(i*2+.3,0,k,goal,amount)
          const b=bridge(k,r.entry,r.distance,lead((k+1)%24).line[i],amount)
          if(b.line!==original || b.temporary[goal]!==original[goal]) return false
          if(!amount && r.distance!==0)return false
          if((r.boundary/2+r.distance)%7!==goal)return false
          if(amount===1 && goal===0 && r.distance && b.temporary[6].midi+1!==original[0].midi)return false
        }
      }
      return true
    }""")
    page.locator('#tempo').press('End')
    page.click('#play')
    page.select_option('#target','1')
    for amount,slots in [(0,0),(.5,2),(1,3)]:
        page.locator('#smooth').fill(str(amount))
        assert page.evaluate('pending.arrival.landAt')==14
        assert page.evaluate('(pending.voice.approach?.buffer.length ?? 0)*7')==page.evaluate(f'{slots}*pending.voice.source.buffer.length'),amount
    page.wait_for_function('beat()>8.3')
    assert page.evaluate('voice.normal!==null')
    page.locator('#tempo').press('ArrowLeft')
    page.wait_for_function('beat()>14.3')
    assert page.evaluate('voice.line===lead(1).line && stepAt(beat())===0')
    page.locator('#smooth').fill('0')
    page.select_option('#land','3')
    page.select_option('#target','12')
    page.wait_for_function('beat()>20.3')
    assert page.evaluate('key===12 && voice.line===lead(12).line && stepAt(beat())===3')
    assert not errors,errors
    browser.close()
