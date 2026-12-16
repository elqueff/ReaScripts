"""Compare every key/step pair with the original nearest-octave melody."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    page.goto("http://127.0.0.1:3000/")
    result = page.evaluate("""() => {
      const report={cases:0,oldUpper:0,newUpper:0,oldBass:0,newBass:0,parallels:0}
      const keys=Array.from({length:24},(_,i)=>i)
      for(const src of keys){
        for(const a of lead(src).line){
          for(const dst of keys){
            const roots=notes(dst)
            for(let i=0;i<7;i++){
              const old=upperLine(dst,i,a.midi)[i]
              const b=lead(dst,i,a).line[i]
              if((b.low-roots[i].midi)%12 || b.low>=b.midi || b.name.includes('undefined'))
                throw Error('Invalid pair')
              report.cases++
              report.oldUpper+=Math.abs(old.midi-a.midi)
              report.oldBass+=Math.abs(roots[i].midi-a.low)
              report.newUpper+=Math.abs(b.midi-a.midi)
              report.newBass+=Math.abs(b.low-a.low)
              if(a.interval===b.interval && [0,7].includes(b.interval)
                  && (a.low-b.low)*(a.midi-b.midi)>0)report.parallels++
            }
            const cadence=lead(dst,6,a,true)
            if(cadence.line[0].midi!==cadence.approach.midi+1)
              report.unresolved=(report.unresolved||0)+1
          }
        }
      }
      return report
    }""")
    print(result)
    assert result["newUpper"] < result["oldUpper"]
    assert result["newBass"] <= result["oldBass"]
    assert result["parallels"] == 0
    assert not result.get("unresolved")
    browser.close()
