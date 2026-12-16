"""Run against Orbit on port 3000 with Playwright and Chromium."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:3000/')
    assert page.evaluate("""() => {
      for(let k=0;k<24;k++){
        const roots=notes(k)
        for(const [i,p] of lead(k).line.entries()){
          const voices=[p.low,p.tenor.midi,p.alto.midi,p.midi]
          if(voices.some((n,j)=>j && n<=voices[j-1]))return false
          const pcs=new Set(voices.map(n=>(n-p.low)%12))
          const chord=roots[i].chord
          const dim=chord.endsWith('°')
          if(!pcs.has(dim||chord.endsWith('m')?3:4)||!pcs.has(dim?6:7))return false
        }
      }
      return true
    }""")
    page.get_by_text("Map",exact=True).click()
    page.click('#play')
    for mask in range(16):
        for i in range(4):
            button = page.locator(f'#part{i}')
            if (button.get_attribute('aria-pressed')=='true') != bool(mask & (1<<i)):
                button.click()
        page.wait_for_function('m=>parts.every((p,i)=>Math.abs(p.gain.value-((m>>i)&1))<.01)',arg=mask)
    page.click('#all')
    page.locator('[data-slot="5"]').click()
    assert page.evaluate("key===0 && pending.goal===5")
    page.click('#play')
    page.select_option('#target','12')
    assert page.locator('#map .chord').all_text_contents()==['Am','Dm','E','F','B°','C','G♯°']
    assert not errors,errors
    browser.close()
