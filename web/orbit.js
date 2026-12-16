const $ = id => document.getElementById(id)
const keys = 'C G D A E B G♭ D♭ A♭ E♭ B♭ F'.split(' ')
const degrees = [1,4,5,1,6,2,5]
const numerals = ['I','ii','iii','IV','V','vi','vii°']
const colors = ['#bdf899','#83d6fa','#ffac80']
const functions = [0,1,2,0,0,1,2]
const natural = [0,2,4,5,7,9,11]
function notes(key) {
  const root = key*7%12
  const letter = 'CDEFGAB'.indexOf(keys[key][0])
  return degrees.map(d => {
    const pc = (root + natural[d-1])%12
    const l = (letter+d-1)%7
    const accidental = (pc-natural[l]+12)%12
    const name = 'CDEFGAB'[l] + (accidental===11?'♭':accidental===1?'♯':'')
    // Keep roots in the bass register, E1 through E♭2.
    const midi = 28+(pc+8)%12
    return {name,midi, pitch:name+(Math.floor(midi/12)-1)}
  })
}
let key=0, bpm=96, audio, voice, origin=0, previous=-1
const beat = () => voice ? (audio.currentTime-origin)*bpm/60 : 0
// Render one complete cycle. Audio hardware handles boundaries independently of UI timers.
function render() {
  const rate=24000, length=Math.round(rate*120/Number($("tempo").value))
  const buffer=audio.createBuffer(1,length*7,rate)
  const samples=buffer.getChannelData(0)
  notes(key).forEach(({midi},i)=>{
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
  source.start(now,position%14*buffer.duration/14)
  voice={source,gain}
  draw()
}
keys.forEach((name,i)=>{
  const button=document.createElement('button')
  button.textContent=name
  button.style.left=50+42*Math.sin(i*Math.PI/6)+'%'
  button.style.top=50-42*Math.cos(i*Math.PI/6)+'%'
  button.onclick=()=>{ key=i; start() }
  $('keys').append(button)
})
function draw(){
  const time=Math.floor(beat()), step=Math.floor(time/2)%7
  previous=time
  $('key').textContent=keys[key]+' major'
  $('pitch').textContent=notes(key)[step].pitch
  $('degree').textContent=numerals[degrees[step]-1]+' · '+(step+1)+'/7'
  $('play').textContent=voice?'■　Stop':'▶　Play loop'
  Array.from($('keys').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===key))
  Array.from($('beats').children).forEach((b,i)=>b.className=voice && time%4===i?'on':'')
  $('steps').innerHTML=notes(key).map(({name},i)=>
    '<div style="--tone:'+colors[functions[i]]+'" class="'+(step===i?'on':'')+'">'+numerals[degrees[i]-1]+'<b>'+name+'</b></div>').join('')
  $('path').innerHTML='<circle r="51" fill="none" stroke="#526462"/>'+degrees.map((d,i)=>{
    const c=colors[functions[i]],active=step===i
    return '<g transform="translate('+51*Math.sin(i*2*Math.PI/7)+' '+(-51*Math.cos(i*2*Math.PI/7))+')"><circle r="9" stroke="'+c+'" fill="'+(active?c:'#101618')+'"/><text y="2.5" font-size="7" text-anchor="middle" fill="'+(active?'#101618':c)+'">'+numerals[d-1]+'</text></g>'
  }).join('')
}
$('play').onclick=()=>{if(voice){release(audio.currentTime);draw()}else start()}
$('tempo').oninput=()=>{ $('speed').textContent=$('tempo').value+' BPM' }
$('tempo').onchange=()=>{if(voice)start()}
function tick(){
  if(previous!==Math.floor(beat()))draw()
  requestAnimationFrame(tick)
}
draw()
tick()
