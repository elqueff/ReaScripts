"""Check the pitch of both live audio channels across two key changes."""
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which("chromium"))
 p=b.new_page()
 p.goto('http://127.0.0.1:3000/')
 p.locator('#tempo').press('End')
 p.click('#play')
 p.evaluate("""() => {
 window.probes=parts.map(part=>{
 const a=audio.createAnalyser();a.fftSize=8192;part.connect(a);return a})
 window.measured=()=>probes.map(a=>{
 const data=new Float32Array(a.fftSize)
 a.getFloatTimeDomainData(data)
 const crosses=[]
 for(let i=1;i<data.length;i++) if(data[i-1]<0&&data[i]>=0) crosses.push(i)
 const hz=(crosses.length-1)*audio.sampleRate/(crosses.at(-1)-crosses[0])
 return Math.round(69+12*Math.log2(hz/440))
 })
 }""")
 for i in range(38):
  p.wait_for_function(f'beat()>{2*i+0.88}')
  heard,expected,step,wheel=p.evaluate("""()=>[
    measured(), [sequence[stepAt(beat())].midi,voice.line[stepAt(beat())].midi,voice.line[stepAt(beat())].alto.midi,voice.line[stepAt(beat())].tenor.midi],
    document.querySelector('#steps .on b').textContent,
    document.querySelector('#keys .sounding').textContent
  ]""")
  assert heard==expected and step==wheel,(i,heard,expected,step,wheel)
  print(i,step,heard,flush=True)
  if i==5:p.select_option('#target','1')
  if 7<=i<28:
   # Independently check three full G major loops, including the first
   # note after each wrap, against the written music and visible step.
   j=i%7
   assert step==["G","C","D","G","Em","Am","D"][j]
   assert heard[:2]==[[43,67],[36,67],[38,66],[31,67],[28,71],[33,72],[38,69]][j]
   assert p.get_attribute("#steps .on","data-step")==str(j)
  if i==6:
   assert p.evaluate("""voice.source.buffer.length===7*voice.approach.buffer.length
       && voice.source.loop && !voice.approach.loop && voice.source.loopStart===0""")
  if i==29:
   # A second control can queue a change before a slider drag commits.
   p.evaluate("document.getElementById('tempo').value=96")
   p.dispatch_event('#tempo','input')
   p.select_option('#when','next')
   p.select_option('#target','0')
 b.close()
