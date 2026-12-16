"""Run with python tests/orbit.py and Playwright plus Chromium installed."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://127.0.0.1:3000/")
    assert page.evaluate("notes(0).map(n=>n.name).join('')") == "CFGCADG"
    assert page.evaluate("notes(6)[1].name") == "C♭"
    assert page.input_value("#when")=="lead"
    assert page.evaluate("plan(0,notes(0)[0],1).path")=="C → Am → D → G"
    assert page.evaluate("plan(0,notes(0)[4],1).path")=="Am → D → G"
    page.select_option("#when","now")
    page.click("#play")
    assert page.evaluate("voice.line.map(n=>n.name).join('')")=="CCBCEFD"
    assert page.evaluate("""Array.from({length:24},(_,i)=>i).every(k=>{
        const top=upperLine(k), bass=notes(k)
        return top.every((n,i)=>{
          const gap=(n.midi-bass[i].midi)%12
          return [0,3,4,7].includes(gap) && n.midi>bass[i].midi &&
            Math.abs(n.midi-top[(i+1)%7].midi)<=4 && !n.name.includes('undefined')
        })
    })""")
    assert page.evaluate("voice.source.buffer.getChannelData(1).some(x=>x>0.08)")
    page.click('[aria-label="Solo Alto"]')
    page.wait_for_function("parts.every((p,i)=>i===2?p.gain.value>.99:p.gain.value<.01)")
    page.click('#part3')
    page.wait_for_function("parts.every((p,i)=>i>=2?p.gain.value>.99:p.gain.value<.01)")
    page.click('#all')
    page.wait_for_function("parts.every(p=>p.gain.value>0.99)")
    assert page.inner_text(".sounding") == "C"
    assert not page.get_attribute("#path", "d")
    page.wait_for_function("beat()>2.4")
    assert "Oblique" in page.inner_text("#lesson")
    assert page.inner_text(".sounding") == "F"
    assert page.get_attribute("#path", "d")
    page.wait_for_function("beat()>3.3")
    assert page.eval_on_selector(".sounding", "b=>parseFloat(b.style.getPropertyValue('--glow'))<40")
    for i in range(12):
        before = page.evaluate("beat()")
        page.locator("#keys button").nth(i).click()
        assert page.evaluate("beat()") >= before
        assert page.evaluate("document.querySelector('.sounding').textContent === document.querySelector('#steps .on b').textContent")
        assert page.evaluate("""i => notes(i).every((n,j) =>
            n.midi%12 === (7*i+[0,5,7,0,9,2,7][j])%12) &&
            voice.source.loop && audio.state==='running' &&
            voice.source.buffer.getChannelData(0).some(x=>x>0.1)""", i)
    page.locator("#tempo").press("End")
    assert abs(page.evaluate("voice.source.buffer.duration")-5)<0.001
    page.wait_for_function("beat()>14.1")
    assert page.inner_text("#degree").startswith("I · 1")
    page.click("#play")
    assert page.evaluate("voice === null")
    assert not page.locator(".sounding").count()
    assert not page.get_attribute("#path", "d")
    for width in [360,1280]:
        page.set_viewport_size(dict(width=width,height=800))
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.select_option("#target","0")
    assert page.locator("#steps b").all_text_contents()==["C","F","G","C","Am","Dm","G"]
    page.wait_for_function("beat()>8.1")
    assert page.inner_text(".sounding")=="Am"
    page.wait_for_function("beat()>10.1")
    assert page.inner_text(".sounding")=="Dm"
    page.select_option("#when","next")
    page.select_option("#target","12")
    assert page.inner_text("#key")=="C major"
    page.wait_for_function("key===12")
    assert page.inner_text("#key")=="A minor"
    assert page.inner_text(".sounding")=="E"
    assert page.locator("#steps b").all_text_contents()==["C","F","G","C","Am","Dm","E"]
    for name in ["Functions","Routes","Map","Fifths"]:
        page.get_by_text(name,exact=True).click()
        if name=="Map":
            assert page.locator("#map circle").count()==7
        assert page.is_visible("#map")== (name!="Fifths")
    page.select_option("#when","now")
    for i in range(12,24):
        page.select_option("#target",str(i))
        assert page.evaluate("sequence.every(n=>document.querySelector('#keys').children[n.node].textContent===n.chord)")
    page.click("#play")
    page.select_option("#when","lead")
    page.select_option("#land","free")
    page.select_option("#target","0")
    page.select_option("#target","1")
    assert page.inner_text("#pending")=="C → Am → D → G"
    for i,name in enumerate(["Am","D","G"],1):
        page.wait_for_function(f"beat()>{2*i+0.12}")
        assert page.inner_text(".sounding")==name
    page.click("#steps button[data-step='4']")
    page.wait_for_function("beat()>8.1")
    assert page.inner_text(".sounding")=="Em"
    assert page.inner_text("#key")=="G major"
    page.click("#play")
    page.select_option("#land","0")
    page.select_option("#target","0")
    page.wait_for_function("beat()>10.1")
    page.select_option("#target","1")
    assert page.inner_text(".sounding")=="Dm"
    assert page.evaluate("pending.arrival.landAt===14")
    assert page.locator("#steps b").all_text_contents()==["C","F","G","C","Am","Dm","D"]
    assert page.locator("#lines g").first.locator("text").all_text_contents()[-1]=="F♯"
    page.wait_for_function("beat()>12.1")
    assert page.inner_text(".sounding")=="D"
    assert page.evaluate("voice.line[6].name==='F♯'")
    page.wait_for_function("beat()>14.1")
    assert page.inner_text(".sounding")=="G"
    assert page.evaluate("stepAt(beat())===0 && voice.line[6].name==='A'")
    page.select_option("#land","3")
    page.select_option("#target","0")
    assert page.evaluate("pending.arrival.landAt===20")
    page.wait_for_function("beat()>20.1")
    assert page.inner_text(".sounding")=="C"
    assert page.evaluate("stepAt(beat())===3")
    assert page.evaluate("""[0,1,2,3,4,5,6].every(shift=>
      Array.from({length:7},(_,i)=>i).every(i=>
        Array.from({length:7},(_,g)=>g).every(g=>{
          const r=fixedRoute(2*i+0.2,shift,0,g)
          const end=r.boundary/2+r.distance
          return (end+shift)%7===g && end>i && end<=i+7
        })))""")
    assert not errors, errors
    browser.close()
