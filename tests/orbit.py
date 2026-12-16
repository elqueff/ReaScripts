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
    page.click("#play")
    assert page.inner_text(".sounding") == "C"
    assert not page.get_attribute("#path", "d")
    page.wait_for_function("beat()>2.4")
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
    assert not errors, errors
    browser.close()
