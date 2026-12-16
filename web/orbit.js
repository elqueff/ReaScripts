const $ = id => document.getElementById(id)
const keys = 'C G D A E B G♭ D♭ A♭ E♭ B♭ F A E B F♯ C♯ G♯ E♭ B♭ F C G D'.split(' ')
const degrees = [1,4,5,1,6,2,5]
const numerals = ['I','ii','iii','IV','V','vi','vii°']
const colors = ['#bdf899','#83d6fa','#ffac80']
const functions = [0,1,2,0,0,1,2]
const natural = [0,2,4,5,7,9,11]
function notes(key) {
  const minor=key>=12
  const root=(key*7+(minor?9:0))%12
  const scale=minor?[0,2,3,5,7,8,10]:natural
  const symbols=minor?['i','ii°','III','iv','V','VI','VII']:numerals
  const letter = 'CDEFGAB'.indexOf(keys[key][0])
  return degrees.map(d => {
    const pc = (root + scale[d-1])%12
    const l = (letter+d-1)%7
    const accidental = (pc-natural[l]+12)%12
    const name = 'CDEFGAB'[l] + (accidental===11?'♭':accidental===1?'♯':'')
    // Keep roots in the bass register, E1 through E♭2.
    const midi = 28+(pc+8)%12
    const symbol=symbols[d-1]
    const quality=symbol.endsWith('°')?'°':symbol===symbol.toLowerCase()?'m':''
    // Inner keys sit beneath the major key with the same signature.
    const node=quality==='°'?24:quality==='m'?12+(pc*7+9)%12:pc*7%12
    return {name,midi,node,symbol,chord:name+quality, pitch:name+(Math.floor(midi/12)-1)}
  })
}
let key=0, bpm=96, audio, voice, origin=0, previous=-1
const beat = () => voice ? (audio.currentTime-origin)*bpm/60 : 0
// Render one complete cycle. Audio hardware handles boundaries independently of UI timers.
function render(target=key) {
  const rate=24000, length=Math.round(rate*120/Number($("tempo").value))
  const buffer=audio.createBuffer(1,length*7,rate)
  const samples=buffer.getChannelData(0)
  notes(target).forEach(({midi},i)=>{
    const omega=2*Math.PI*440*2**((midi-69)/12)/rate
    for(let n=0;n<length;n++){
      const phase=omega*n
      const env=Math.min(1,n/180,(length-n)/900)*(.24+.21*Math.exp(-5*n/rate))
      samples[i*length+n]=env*(Math.sin(phase)+.42*Math.sin(2*phase)+.2*Math.sin(3*phase))
    }
  })
  return buffer
}
function release(now){
  if(!voice)return
  voice.gain.gain.cancelAndHoldAtTime(now)
  voice.gain.gain.linearRampToValueAtTime(0,now+.012)
  voice.source.stop(now+.013)
  voice=null
}
// The meter keeps counting independently of where we enter the seven-note phrase.
let shift=0, arrival=null
const stepAt=position=>(Math.floor(position/2)+shift)%7
const offsetAt=position=>(position/2+shift)%7/7

// Both halves of the loop contain a cadence. Enter at the shortest useful
// preparation, using a common chord if the source harmony offers one.
function plan(from,current,to,goal=0){
  const destination=notes(to)
  const same=n=>n.node===current.node && (n.node!==24 || n.midi===current.midi)
  const shared=n=>notes(from).some(old=>old.node===n.node && old.midi===n.midi)
  let entry=goal
  if(goal===0 || goal===3){
    if(same(destination[6]))entry=0
    else if(same(destination[5]) || (same(destination[1]) && !shared(destination[5])))entry=6
    else if(same(destination[4]) || shared(destination[5]))entry=5
    else if(shared(destination[1]))entry=1
    else if(shared(destination[4]))entry=4
    else entry=5
    goal=entry===1?3:0
  }else{
    // Cue an existing chord by playing its lead-in from the written phrase.
    const lead=(goal+6)%7
    if(!same(destination[lead]))entry=lead
  }
  const distance=(goal-entry+7)%7
  const path=Array.from({length:distance+1},(_,i)=>destination[(entry+i)%7].chord)
  return {entry,distance,path:[current.chord,...path].join(' → ')}
}
let pending=null
function settle(){
  if(!pending || audio.currentTime<pending.at)return
  key=pending.target
  shift=pending.shift
  arrival=pending.arrival
  voice.source.stop()
  voice=pending.voice
  pending=null
  $('pending').textContent=''
  draw()
}
function cancel(){
  settle()
  if(!pending)return
  pending.voice.source.stop()
  voice.gain.gain.cancelScheduledValues(pending.at)
  pending=null
  $('pending').textContent=''
}
function choose(target,goal=null){
  cancel()
  $('target').value=target
  const mode=$('when').value
  if(!voice || (mode==='now' && goal===null)){
    arrival=null
    if(goal!==null)shift=goal
    key=target
    start()
    return
  }
  if(target===key && goal===null)return
  const buffer=render(target)
  const position=beat()
  const boundary=2*(Math.floor(position/2)+1)
  const at=origin+boundary*60/bpm
  const route=mode==='lead' || goal!==null
    ? plan(key,notes(key)[stepAt(position)],target,goal??0) : null
  const entry=route?.entry ?? stepAt(boundary)
  const nextShift=(entry+7-boundary/2%7)%7
  const landing=route ? {end:boundary+2*(route.distance+1),path:route.path} : null
  const source=audio.createBufferSource(), gain=audio.createGain()
  source.buffer=buffer
  source.loop=true
  source.connect(gain).connect(audio.destination)
  source.start(at,entry*buffer.duration/7)
  voice.gain.gain.setValueAtTime(0,at)
  pending={target,goal,at,shift:nextShift,arrival:landing,voice:{source,gain}}
  showCue()
}
function showCue(){
  if(arrival && beat()>=arrival.end)arrival=null
  $('pending').textContent=pending
    ? pending.arrival?.path ?? 'Next note → '+$('target').selectedOptions[0].text
    : arrival?.path ?? 'Tap a chord below to lead into it.'
}
$('steps').onclick=e=>{
  const button=e.target.closest('button')
  if(button)choose(key,Number(button.dataset.step))
}
$('target').onchange=()=>choose(+$('target').value)
$('when').onchange=()=>{if(pending)choose(pending.target,pending.goal)}
function start(){
  audio ??= new AudioContext()
  audio.resume()
  const buffer=render()
  const now=audio.currentTime
  const position=voice ? (now-origin)*bpm/60 : 0
  release(now)
  // Derive the visual clock from the exact rounded length of the audio.
  bpm=840/buffer.duration
  origin=now-position*60/bpm
  const source=audio.createBufferSource(), gain=audio.createGain()
  source.buffer=buffer
  source.loop=true
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(1,now+.012)
  source.connect(gain).connect(audio.destination)
  source.start(now,offsetAt(position)*buffer.duration)
  voice={source,gain}
  draw()
}
function point(index){
  if(index===24)return [10,36]
  const radius=index>=12?56:84
  return [radius*Math.sin(index*Math.PI/6), -radius*Math.cos(index*Math.PI/6)]
}
keys.forEach((name,i)=>{
  const button=document.createElement('button')
  const [x,y]=point(i)
  button.style.left=50+x/2+'%'
  button.style.top=50+y/2+'%'
  if(i>=12)button.className='minor'
  button.onclick=()=>choose(i)
  $('target').add(new Option(name+(i>=12?' minor':' major'),i))
  $('keys').append(button)
})
const dim=document.createElement('span')
dim.id='dim'
$('keys').append(dim)
function draw(){
  const time=Math.floor(beat()), step=stepAt(time)
  showCue()
  previous=time
  sequence=notes(key)
  const progression=sequence
  $('key').textContent=keys[key]+(key>=12?' minor':' major')
  $('dim').hidden=key<12
  $('dim').textContent=key>=12?progression[5].chord:''
  $('pitch').textContent=notes(key)[step].pitch
  $('degree').textContent=progression[step].symbol+' · '+(step+1)+'/7'
  $('play').textContent=voice?'■　Stop':'▶　Play loop'
  const spellings=new Map(progression.map(n=>[n.node,n.chord]))
  Array.from($('keys').querySelectorAll('button')).forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===key)
    b.textContent=spellings.get(i) ?? keys[i]+(i>=12?'m':'')
    b.setAttribute('aria-label','Play in '+keys[i]+(i>=12?' minor':' major'))
  })
  Array.from($('beats').children).forEach((b,i)=>b.className=voice && time%4===i?'on':'')
  $('steps').innerHTML=progression.map(({chord,symbol},i)=>
    '<button data-step="'+i+'" style="--tone:'+colors[functions[i]]+'" class="'+(step===i?'on':'')+'">'+symbol+'<b>'+chord+'</b></button>').join('')
  drawMap(step)
  lightBass(beat())
}

let view=0
const wheelHint=$('hint').textContent
document.querySelectorAll('nav button').forEach((button,i)=>{
  button.onclick=()=>{
    view=i
    document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    for(const el of document.querySelectorAll('#wheel > :not(#map)'))el.style.display=i?'none':''
    $('map').hidden=!i
    $('hint').textContent=[wheelHint,'Read left to right. Home leads to preparation, then tension pulls back home. Colours show each chord’s role here.','Follow two ways home. The upper phrase goes straight to IV or iv. The lower phrase takes a longer way through the sixth degree.'][i]
    draw()
  }
})
function drawMap(step){
  if(!view)return
  const role=view===1
  const coords=role?[[34,76],[100,76],[166,100],[34,76],[34,126],[100,126],[166,100]]:
    [[23,96],[89,46],[161,46],[23,96],[62,146],[116,146],[170,146]]
  const edges=role?['M34 76H100L166 100','M34 76V126H100L166 100','M166 100Q100 202 34 76']:
    ['M23 96L89 46H161Q170 95 23 96','M23 96L62 146H116H170Q160 96 23 96']
  let svg='<svg viewBox="0 0 200 200">'
  edges.forEach((d,i)=>svg+='<path d="'+d+'" stroke="'+(voice && (i===(step<3?0:1))?'#96ada9':'#435556')+'" fill="none"/>')
  if(role)['Home','Prepare','Tension'].forEach((name,i)=>svg+='<text x="'+(34+i*66)+'" y="40" fill="'+colors[i]+'">'+name+'</text>')
  else svg+='<text x="100" y="15">Short route</text><text x="100" y="181">Long route</text>'
  coords.forEach(([x,y],i)=>{
    if(i===3 || (role && i===6))return
    const lit=coords[step][0]===x && coords[step][1]===y
    const color=colors[functions[i]]
    svg+='<g transform="translate('+x+' '+y+')" class="'+(lit?'playing':'')+'"><circle r="19" stroke="'+color+'" fill="'+(lit?color:'#182428')+'"/><text y="-4">'+sequence[i].symbol+'</text><text class="chord" y="8">'+sequence[i].chord+'</text></g>'
  })
  $('map').innerHTML=svg+'</svg>'
}
const trail = $('path')
let sequence, active = null, onset = 0, lastStep = -1
function connect(from,to){
  if(from===24 && $('dim').hidden){trail.removeAttribute('d');return}
  const [x,y]=point(from), [u,v]=point(to)
  // Bend wider leaps around the pitch display.
  const length=Math.hypot(u-x,v-y)
  const side=Math.sign(x*v-y*u)||1
  const bend=length>140?105:24
  const cx=(x+u)/2+side*(v-y)*bend/length
  const cy=(y+v)/2-side*(u-x)*bend/length
  trail.setAttribute('d','M '+x+' '+y+' Q '+cx+' '+cy+' '+u+' '+v)
}
function lightBass(position){
  if(!voice){
    active?.classList.remove('sounding')
    active=null
    lastStep=-1
    trail.removeAttribute('d')
    return
  }
  const count=Math.floor(position/2), step=stepAt(position)
  const index=sequence[step].node
  const buttons=$('keys').children
  const next=buttons[index]
  if(active!==next || lastStep!==count){
    onset=count===lastStep ? position : count*2
    if(active && active!==next && count-lastStep<=1) connect(Array.from(buttons).indexOf(active),index)
    else trail.removeAttribute('d')
    active?.classList.remove('sounding')
    active=next
    active.classList.add('sounding')
    const tone=colors[functions[step]]
    active.style.setProperty('--tone',tone)
    trail.style.stroke=trail.style.color=tone
    lastStep=count
  }
  const phase=(position-onset)/(2*count+2-onset)
  active.style.setProperty('--light', (100-48*phase)+'%')
  active.style.setProperty('--glow', (85-80*phase)+'%')
  trail.style.strokeDashoffset=Math.max(0,1-phase*8)
  trail.style.opacity=1-phase
}
$('play').onclick=()=>{if(voice){cancel();release(audio.currentTime);shift=0;arrival=null;$('target').value=key;draw()}else start()}
$('tempo').oninput=()=>{ $('speed').textContent=$('tempo').value+' BPM' }
$('tempo').onchange=()=>{if(voice){settle();const queued=pending;cancel();start();if(queued)choose(queued.target,queued.goal)}}
function tick(){
  settle()
  const position=beat()
  if(previous!==Math.floor(position))draw()
  else if(voice)lightBass(position)
  requestAnimationFrame(tick)
}
draw()
tick()
