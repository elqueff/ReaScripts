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
// One note against one. Scale degrees 1 1 7 1 3 4 2, with a raised
// leading tone in minor. Choose the closest register at a live entry.
function upperLine(target,entry=0,previousPitch=62){
  const root=notes(target)[0]
  const intervals=[0,0,-1,0,target>=12?3:4,5,2]
  const letter='CDEFGAB'.indexOf(root.name[0])
  const candidates=[48,60,72].map(base=>base+root.midi%12)
    .filter(n=>n>=54 && n<=76)
  const tonic=candidates.sort((a,b)=>Math.abs(a+intervals[entry]-previousPitch)-Math.abs(b+intervals[entry]-previousPitch))[0]
  return intervals.map((delta,i)=>{
    const midi=tonic+delta
    const l=(letter+[0,0,6,0,2,3,1][i])%7
    const accidental=(midi-natural[l]+12)%12
    const name='CDEFGAB'[l]+({0:'',1:'♯',2:'𝄪',11:'♭'}[accidental])
    return {midi,name}
  })
}

const sectionNames=['Bass','Soprano','Alto','Tenor']
const inks=['#bdf899','#83d6fa','#e3b6ff','#ffbc82']
const enabled=[true,true,true,true]
const order=[1,2,3,0]
let parts
function routeAudio(source,gain){
  if(!parts){
    parts=enabled.map(()=>audio.createGain())
    parts.forEach(part=>part.connect(audio.destination))
    mixParts()
  }
  gain.channelInterpretation='discrete'
  const split=audio.createChannelSplitter(4)
  source.connect(gain).connect(split)
  parts.forEach((part,i)=>split.connect(part,i))
}
function mixParts(){
  enabled.forEach((on,i)=>{
    $('part'+i).setAttribute('aria-pressed',on)
    if(parts)parts[i].gain.setTargetAtTime(on?1:0,audio.currentTime,.008)
  })
}
for(const i of order){
  const column=document.createElement('div')
  column.style.setProperty('--ink',inks[i])
  column.innerHTML='<button id="part'+i+'">'+sectionNames[i]+'</button><button aria-label="Solo '+sectionNames[i]+'">Solo</button>'
  $('mixer').append(column)
  column.firstChild.onclick=()=>{enabled[i]=!enabled[i];mixParts();draw()}
  column.lastChild.onclick=()=>{enabled.fill(false);enabled[i]=true;mixParts();draw()}
}
$('all').onclick=()=>{enabled.fill(true);mixParts();draw()}
mixParts()

function teach(step,time,line,bass){
  const rows=[bass,line,line.map(p=>p.alto),line.map(p=>p.tenor)]
  const selected=order.filter(i=>enabled[i])
  const pitches=selected.map(i=>rows[i][step].name)
  $('heard').textContent=voice ? sequence[step].chord+' · '+(pitches.join('  ')||'Muted') : 'Ready'
  const count=Math.floor(time/2)
  const current=rows.map(row=>row[step].midi)
  const id=count+'-'+current.join(',')
  if(!voice || !lastFrame || count-lastFrame.count>1)previousFrame=null
  else if(lastFrame.id!==id)previousFrame=lastFrame
  lastFrame=voice?{id,count,current}:null
  let lesson='Try the alto and tenor together, then bring back the outer parts.'
  if(!selected.length)lesson='All voices muted. Tap a voice to hear it.'
  else if(selected.length===1)lesson=sectionNames[selected[0]]+' alone · Follow the shape of this melody.'
  else if(previousFrame){
    const hi=selected[0],lo=selected.at(-1)
    const a=current[hi]-previousFrame.current[hi],b=current[lo]-previousFrame.current[lo]
    const pair=sectionNames[hi]+' + '+sectionNames[lo]
    if(a*b<0)lesson='Contrary motion · '+pair+' move apart or together.'
    else if(!a && !b)lesson=pair+' repeat their notes.'
    else if(!a || !b)lesson='Oblique motion · '+sectionNames[!a?hi:lo]+' stays while '+sectionNames[!a?lo:hi].toLowerCase()+' moves.'
    else lesson=(a===b?'Parallel':'Similar')+' motion · '+pair+' both move '+(a>0?'up.':'down.')
  }
  $('lesson').textContent=lesson
  $('lines').innerHTML=order.map((i,r)=>{
    const row=rows[i],pitches=row.map(n=>n.midi)
    const mid=(Math.max(...pitches)+Math.min(...pitches))/2
    const scale=Math.min(3,19/(Math.max(...pitches)-Math.min(...pitches)))
    const y=n=>r*50+33-(n.midi-mid)*scale
    const points=row.map((n,j)=>(j*60+30)+','+y(n)).join(' ')
    return '<g opacity="'+(enabled[i]?1:.24)+'" fill="'+inks[i]+'"><polyline fill="none" stroke="'+inks[i]+'" opacity=".65" stroke-width="2" points="'+points+'"/>'+row.map((n,j)=>
      '<circle cx="'+(j*60+30)+'" cy="'+y(n)+'" r="'+(j===step?5:3)+'"/><text x="'+(j*60+30)+'" y="'+(r*50+13)+'">'+n.name+'</text>').join('')+'</g>'
  }).join('')
}
let lastFrame,previousFrame
// Render one complete cycle. Audio hardware handles boundaries independently of UI timers.
function render(line,tempo=Number($("tempo").value)) {
  const rate=24000, length=Math.round(rate*120/tempo)
  const bass=line.map(pair=>pair.low)
  const buffer=audio.createBuffer(4,length*bass.length,rate)
  const samples=buffer.getChannelData(0)
  const upper=buffer.getChannelData(1)
  for(const [channel,role] of [[2,'alto'],[3,'tenor']]){
    const data=buffer.getChannelData(channel)
    line.forEach((pair,i)=>{
      const omega=2*Math.PI*440*2**((pair[role].midi-69)/12)/rate
      for(let n=0;n<length;n++){
        const phase=omega*n
        const env=.102*Math.min(1,n/520,(length-n)/1100)
        data[i*length+n]=env*(Math.sin(phase)+(channel===2?.14:.24)*Math.sin(2*phase))
      }
    })
  }
  bass.forEach((midi,i)=>{
    const high=2*Math.PI*440*2**((line[i].midi-69)/12)/rate
    const omega=2*Math.PI*440*2**((midi-69)/12)/rate
    for(let n=0;n<length;n++){
      const t=high*n
      const breath=Math.min(1,n/600,(length-n)/1200)
      upper[i*length+n]=.126*breath*(Math.sin(t)+.16*Math.sin(2*t)+.06*Math.sin(3*t))
      const phase=omega*n
      const env=Math.min(1,n/180,(length-n)/900)*(.18+.14*Math.exp(-5*n/rate))
      samples[i*length+n]=env*(Math.sin(phase)+.42*Math.sin(2*phase)+.2*Math.sin(3*phase))
    }
  })
  return buffer
}
function stopVoice(part,when=0){
  part.source.stop(when)
  part.approach?.stop(when)
}
function release(now){
  if(!voice)return
  voice.gain.gain.cancelAndHoldAtTime(now)
  voice.gain.gain.linearRampToValueAtTime(0,now+.012)
  stopVoice(voice,now+.013)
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
// Fixed targets preserve the phrase clock. A cue for the sounding slot
// means its next occurrence, never an interruption of the current note.
function fixedRoute(position,offset,target,goal,amount=1){
  const count=Math.floor(position/2)
  const current=(count+offset)%7
  const slots=(goal-current+7)%7 || 7
  const distance=Math.min(slots-1,Math.ceil(amount*3))
  const entry=(goal+7-distance)%7
  const destination=notes(target)
  const path=Array.from({length:distance+1},(_,i)=>destination[(entry+i)%7].chord).join(' → ')
  return {entry,distance,goal,path,boundary:2*(count+slots-distance)}
}
function landingOptions(){
  const select=$('land')
  const saved=select.value||'0'
  const minor=Number($('target').value)>=12
  const symbols=minor?['i','iv','V','i','VI','ii°','V']:['I','IV','V','I','vi','ii','V']
  select.replaceChildren()
  symbols.forEach((s,i)=>select.add(new Option((i===0?'Loop start':'Step '+(i+1))+' · '+s,i)))
  select.add(new Option('Free timing','free'))
  select.value=saved
  select.disabled=$('when').value!=='lead'
}
let pending=null
function outputTime(){
  // AudioContext renders ahead of the loudspeakers.
  return audio.currentTime-(audio.outputLatency||0)
}
function visibleBeat(){
  return voice ? Math.max(voice.firstBeat,(outputTime()-origin)*bpm/60) : 0
}
function settle(now=audio?.currentTime){
  if(!pending || now<pending.at)return
  key=pending.target
  shift=pending.shift
  arrival=pending.arrival
  stopVoice(voice)
  voice=pending.voice
  pending=null
  $('pending').textContent=''
  draw()
}
function cancel(){
  settle()
  if(!pending)return
  stopVoice(pending.voice)
  voice.gain.gain.cancelScheduledValues(pending.at)
  pending=null
  $('pending').textContent=''
}
function choose(target,goal=null){
  cancel()
  $('target').value=target
  landingOptions()
  const mode=$('when').value
  if(!voice || (mode==='now' && goal===null)){
    arrival=null
    if(goal!==null)shift=goal
    key=target
    start(true)
    return
  }
  if(target===key && goal===null){draw();return}
  const amount=Number($('smooth').value)
  const position=beat()
  const fixed=mode==='lead' && goal===null && $('land').value!=='free'
    ? fixedRoute(position,shift,target,Number($('land').value),amount) : null
  const boundary=fixed?.boundary ?? 2*(Math.floor(position/2)+1)
  const at=origin+boundary*60/bpm
  const direct=goal??0
  const route=fixed ?? (mode==='lead' || goal!==null
    ? amount===0 ? {entry:direct,distance:0,path:notes(target)[direct].chord}
      : plan(key,notes(key)[stepAt(position)],target,direct)
    : null)
  const entry=route?.entry ?? stepAt(boundary)
  const before=stepAt(boundary-1)
  const outgoing=voice.normal && boundary-1>=voice.restoreAt ? voice.normal : voice.line
  const count=route?.distance ?? Math.min(7-entry,Math.ceil(amount*2))
  const {line,temporary}=bridge(target,entry,count,outgoing[before],amount)
  const buffer=render(line,bpm)
  const nextShift=(entry+7-boundary/2%7)%7
  const landing=route ? {end:boundary+2*(route.distance+1),path:route.path,goal:fixed?.goal,landAt:boundary+2*route.distance} : null
  const source=audio.createBufferSource(), gain=audio.createGain()
  source.buffer=buffer
  source.loop=true
  routeAudio(source,gain)
  const restoreAt=boundary+2*count
  const scheduled=schedule(source,gain,at,boundary,entry,restoreAt,line,temporary)
  voice.gain.gain.setValueAtTime(0,at)
  pending={target,goal,at,shift:nextShift,arrival:landing,voice:scheduled}
  draw()
}
function showCue(){
  if(arrival && beat()>=arrival.end)arrival=null
  const cue=pending ? pending.arrival : arrival
  const marked=cue?.goal
  document.querySelectorAll('#steps button').forEach((b,i)=>b.classList.toggle('destination',i===marked && (!pending || pending.target===Number(b.dataset.owner))))
  if(marked!=null){
    const left=Math.max(0,Math.ceil((cue.landAt-beat())/2))
    $('pending').textContent=(pending?'Queued · ':'')+cue.path+' · Step '+(marked+1)+(left?' in '+left+(left===1?' note':' notes'):' reached')
    return
  }
  $('pending').textContent=pending
    ? pending.arrival?.path ?? 'Next note → '+$('target').selectedOptions[0].text
    : arrival?.path ?? 'Tap a chord below to lead into it.'
}
$('steps').onclick=e=>{
  const button=e.target.closest('button')
  if(button)choose(Number(button.dataset.owner),Number(button.dataset.step))
}
$('target').onchange=()=>choose(+$('target').value)
$('when').onchange=$('land').onchange=()=>{
  landingOptions()
  if(pending)choose(pending.target,pending.goal)
  else showCue()
}
// A bridge is a separate, non-repeating source. Its last sample ends
// exactly where the destination starts, including after a tempo change.
function schedule(source,gain,at,position,entry,restoreAt,line,temporary){
  const slot=source.buffer.duration/7
  const remaining=Math.max(0,restoreAt-position)
  const count=remaining ? Math.round((restoreAt-2*Math.floor(position/2))/2) : 0
  let approach=null
  const loopAt=at+remaining*slot/2
  if(count){
    const pairs=Array.from({length:count},(_,n)=>temporary[(entry+n)%7])
    approach=audio.createBufferSource()
    approach.buffer=render(pairs,120/slot)
    approach.connect(gain)
    approach.start(at,position%2*slot/2+Math.max(0,audio.currentTime-at))
    approach.stop(loopAt)
  }
  const offset=((entry+count)%7+(count?0:position%2/2))*slot
  source.start(loopAt,(offset+Math.max(0,audio.currentTime-loopAt))%source.buffer.duration)
  return {source,approach,gain,firstBeat:position,line:count?temporary:line,
    normal:count?line:null,restoreAt}
}
$('smooth').oninput=()=>{ $('amount').textContent=Number($('smooth').value).toFixed(2) }
$('smooth').onchange=()=>{
  settle()
  if(pending)choose(pending.target,pending.goal)
}
function start(revoice=false){
  audio ??= new AudioContext()
  audio.resume()
  const amount=Number($('smooth').value)
  const line=lead(key).line
  const buffer=render(line)
  const now=audio.currentTime
  const position=beat(),step=stepAt(position)
  let temporary=voice?.line ?? line
  let restoreAt=voice?.normal?voice.restoreAt:position
  if(revoice && voice){
    const count=Math.min(7-step,Math.ceil(amount*2))
    temporary=bridge(key,step,count,voice.line[step],amount).temporary
    restoreAt=2*(Math.floor(position/2)+count)
  }
  release(now)
  bpm=840/buffer.duration
  origin=now-position*60/bpm
  const source=audio.createBufferSource(), gain=audio.createGain()
  source.buffer=buffer
  source.loop=true
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(1,now+.012)
  routeAudio(source,gain)
  voice=schedule(source,gain,now,position,step,restoreAt,line,temporary)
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
landingOptions()
const dim=document.createElement('span')
dim.id='dim'
$('keys').append(dim)
let heardSlots=[], historyPass, historyShift
function draw(position=visibleBeat()){
  const time=Math.floor(position), step=stepAt(time)
  if(voice?.normal && position>=voice.restoreAt){voice.line=voice.normal;voice.normal=null}
  previous=time
  const sounding=voice?.line ?? lead(key).line
  sequence=notes(key).map((chord,i)=>rootAt(chord,sounding[i]))
  // Keep the notes already heard this pass. Preview only scheduled slots
  // that retain their place in the loop. Free jumps start a new phrase.
  const pass=Math.floor((time/2+shift)/7)
  if(!voice || historyPass!==pass || historyShift!==shift)heardSlots=[]
  historyPass=pass
  historyShift=shift
  const progression=sequence.slice()
  const line=sounding.slice()
  const owners=sequence.map(()=>key)
  if(voice)heardSlots[step]={bass:sequence[step],upper:line[step],owner:key}
  for(let i=0;i<step;i++){
    const played=heardSlots[i]
    if(!played)continue
    progression[i]=played.bass
    line[i]=played.upper
    owners[i]=played.owner
  }
  if(pending && pending.shift===shift){
    const future=notes(pending.target)
    for(let i=step+1;i<7;i++){
      const slot=Math.floor(time/2)+i-step
      if(slot*2<pending.voice.firstBeat)continue
      line[i]=slot*2>=pending.voice.restoreAt ? (pending.voice.normal??pending.voice.line)[i] : pending.voice.line[i]
      progression[i]=rootAt(future[i],line[i])
      owners[i]=pending.target
    }
  }
  $('key').textContent=keys[key]+(key>=12?' minor':' major')
  $('dim').hidden=key<12
  $('dim').textContent=key>=12?sequence[5].chord:''
  $('pitch').textContent=sequence[step].pitch
  $('degree').textContent=progression[step].symbol+' · '+(step+1)+'/7'
  $('play').textContent=voice?'■　Stop':'▶　Play loop'
  const spellings=new Map(sequence.map(n=>[n.node,n.chord]))
  Array.from($('keys').querySelectorAll('button')).forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===key)
    b.textContent=spellings.get(i) ?? keys[i]+(i>=12?'m':'')
    b.setAttribute('aria-label','Play in '+keys[i]+(i>=12?' minor':' major'))
  })
  Array.from($('beats').children).forEach((b,i)=>b.className=voice && time%4===i?'on':'')
  $('steps').innerHTML=progression.map(({chord,symbol},i)=>
    '<button data-step="'+i+'" data-owner="'+owners[i]+'" style="--tone:'+colors[functions[i]]+'" class="'+(step===i?'on':'')+'">'+symbol+'<b>'+chord+'</b></button>').join('')
  showCue()
  teach(step,time,line,progression)
  drawMap(step)
  lightBass(position)
}

let view=0
const wheelHint=$('hint').textContent
document.querySelectorAll('nav button').forEach((button,i)=>{
  button.onclick=()=>{
    mapDegree=priorDegree=null
    view=i
    document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    for(const el of document.querySelectorAll('#wheel > :not(#map)'))el.style.display=i?'none':''
    $('map').hidden=!i
    $('hint').textContent=[wheelHint,'Read left to right. Home leads to preparation, then tension pulls back home. Colours show each chord’s role here.','Follow two ways home. The upper phrase goes straight to IV or iv. The lower phrase takes a longer way through the sixth degree.','Tap a bright chord to cue it in this key. Follow preparation to tension and back home. Dim chords are outside the loop.'][i]
    draw()
  }
})
// The map keeps degree positions fixed across keys. The third and
// leading-tone chords provide context even though the loop omits them.
let priorDegree=null, mapDegree=null
function regionMap(step){
  const [home,iv,v,,six,two]=sequence
  const minor=key>=12
  const third=upperLine(key)[4].name
  const seventh=upperLine(key)[2].name
  const nodes=[
    [100,148,home,0,0],[68,47,iv,1,1],[132,47,v,2,2],
    [54,148,six,0,4],[31,84,two,1,5],
    [146,148,{symbol:minor?'III':'iii',chord:third+(minor?'':'m')},0],
    [169,84,{symbol:'vii°',chord:seventh+'°'},2]
  ]
  const index=[0,1,2,0,3,4,2][step]
  if(mapDegree!==index){priorDegree=mapDegree;mapDegree=index}
  if(!voice)priorDegree=null
  let svg='<svg viewBox="0 0 200 200" role="img" aria-label="Preparation, dominant and tonic regions">'
  const regions=[
    ['M6 116H194V180Q194 186 188 186H12Q6 186 6 180Z',100,178,'TONIC · HOME'],
    ['M6 107V14Q6 8 12 8H96V107Z',51,21,'PREDOMINANT'],
    ['M104 107V8H188Q194 8 194 14V107Z',149,21,'DOMINANT']
  ]
  regions.forEach(([d,x,y,title],i)=>{
    svg+='<path d="'+d+'" stroke="'+colors[i]+'" stroke-opacity=".35" fill="'+colors[i]+'" fill-opacity=".06"/><text x="'+x+'" y="'+y+'" fill="'+colors[i]+'" font-weight="700">'+title+'</text>'
  })
  const paths=[[0,1,2,0],[0,3,4,2,0]]
  for(const path of paths){
    const points=path.map(i=>nodes[i].slice(0,2).join(',')).join(' ')
    svg+='<polyline points="'+points+'" fill="none" stroke="#718485" stroke-width=".8" stroke-dasharray="2 2"/>'
  }
  if(priorDegree!==null){
    const [x,y]=nodes[priorDegree],[u,v]=nodes[index]
    svg+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+colors[functions[step]]+'" stroke-width="1.7"/>'
  }
  nodes.forEach(([x,y,n,role,slot],i)=>{
    const color=colors[role],lit=i===index
    const action=slot==null?'opacity=".58"':'data-slot="'+slot+'" style="cursor:pointer"'
    svg+='<g '+action+' transform="translate('+x+' '+y+')" fill="'+(lit?'#101618':color)+'"><circle r="16" stroke="'+color+'" fill="'+(lit?color:'#142023')+'"/><text y="-4">'+n.symbol+'</text><text class="chord" y="7">'+n.chord+'</text></g>'
  })
  $('map').innerHTML=svg+'</svg>'
}
$('map').onclick=e=>{
  const node=e.target.closest('[data-slot]')
  if(node)choose(key,Number(node.dataset.slot))
}
function drawMap(step){
  if(view===3)return regionMap(step)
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
$('play').onclick=()=>{if(voice){cancel();release(audio.currentTime);shift=0;arrival=null;$('target').value=key;landingOptions();draw()}else start()}
$('tempo').oninput=()=>{ $('speed').textContent=$('tempo').value+' BPM' }
$('tempo').onchange=()=>{if(voice){settle();const queued=pending;cancel();start();if(queued)choose(queued.target,queued.goal)}}
function tick(){
  if(voice)settle(outputTime())
  const position=visibleBeat()
  if(previous!==Math.floor(position))draw(position)
  else if(voice)lightBass(position)
  requestAnimationFrame(tick)
}
draw()
tick()
