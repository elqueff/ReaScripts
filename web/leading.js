// Each state is one playable pair. The bass keeps the written root.
// Spell the upper chord tone by its diatonic letter, including raised sevenths.
function choices(chord){
  const third=chord.chord.endsWith('m') || chord.chord.endsWith('°') ? 3 : 4
  const tones=chord.chord.endsWith('°') ? [0,third] : [0,third,7]
  const pairs=[]
  for(const low of [chord.midi,chord.midi-12,chord.midi+12]){
    if(low<28 || low>43)continue
    for(const interval of tones){
      const letter=('CDEFGAB'.indexOf(chord.name[0])+(interval===7?4:interval?2:0))%7
      for(let midi=low+interval;midi<=76;midi+=12){
        if(midi<54 || midi-low<12)continue
        const alt=(midi-natural[letter]+12)%12
        const name='CDEFGAB'[letter]+({0:'',1:'♯',2:'𝄪',11:'♭',10:'𝄫'}[alt])
        pairs.push({low,midi,name,interval})
      }
    }
  }
  return pairs
}

function motion(a,b){
  const high=b.midi-a.midi, low=b.low-a.low
  const leap=Math.abs(high), jump=Math.abs(low)
  const similar=high*low>0
  const perfect=b.interval===0 || b.interval===7
  let cost=leap+Math.max(0,leap-2)**2*2+Math.max(0,jump-5)**2
  if(jump===12)cost+=40
  if(similar && perfect && a.interval===b.interval)cost+=500
  if(similar && perfect && leap>2)cost+=6
  if(similar)cost+=2
  if(high*low<0)cost-=1
  if(high===0 && low===0)cost+=2
  // A major dominant's third normally resolves up a semitone to the tonic.
  if(a.interval===4 && (low+24)%12===5 && high!==1)cost+=32
  return cost
}

const cycles=new Map()
function alternatives(target,entry){
  const id=target*7+entry
  if(cycles.has(id))return cycles.get(id)
  const bass=notes(target)
  const sets=bass.map(choices)
  const theme=upperLine(target)
  function preference(pair,i){
    const same=(pair.midi-theme[i].midi)%12===0
    return (same?0:8)+(pair.interval===0 && bass[i].symbol!=='I' && bass[i].symbol!=='i'?8:0)+(pair.low===bass[i].midi?0:3)+Math.abs(pair.midi-63)*.15
  }
  // For each opening pair, keep the cheapest path to each next pair.
  // Closing the cycle here also checks the seam when entry is mid-phrase.
  const paths=sets[entry].map(first=>{
    let states=[{last:first,cost:preference(first,entry),path:[first]}]
    for(let n=1;n<7;n++){
      const i=(entry+n)%7
      states=sets[i].map(next=>{
        let best,score=Infinity
        for(const state of states){
          const cost=state.cost+motion(state.last,next)
          if(cost<score){score=cost;best=state}
        }
        return {last:next,cost:score+preference(next,i),path:best.path.concat(next)}
      })
    }
    for(const state of states)state.cost+=motion(state.last,first)
    const best=states.sort((a,b)=>a.cost-b.cost)[0]
    const line=[]
    best.path.forEach((note,n)=>line[(entry+n)%7]=note)
    return {line,cost:best.cost}
  })
  cycles.set(id,paths)
  return paths
}

function lead(target,entry=0,from=null,pickup=false){
  const start=pickup?0:entry
  const approaches=pickup?choices(notes(target)[6]).filter(p=>p.interval===4):[null]
  let best,score=Infinity
  for(const {line,cost} of alternatives(target,start)){
    for(const approach of approaches){
      if(approach && line[start].midi!==approach.midi+1)continue
      const first=approach??line[start]
      const join=from?motion(from,first):0
      const resolution=approach?motion(approach,line[start]):0
      const total=cost+4*join+resolution
      if(total<score){score=total;best={line,approach}}
    }
  }
  return best
}

function rootAt(chord,pair){
  return {...chord,midi:pair.low,pitch:chord.name+(Math.floor(pair.low/12)-1)}
}

// Search a one-time bridge with both ends fixed. The destination line is
// the same one heard on a fresh start in that key, including its octaves.
function bridge(target,entry,count,from,amount){
  const line=lead(target).line
  if(!count || !amount)return {line,temporary:line}
  const roots=notes(target)
  const goal=(entry+count)%7
  const destination=line[goal]
  let paths=[{last:from,cost:0,steps:[]}]
  for(let n=0;n<count;n++){
    const i=(entry+n)%7
    const reference=line[i]
    const cadence=n===count-1 && (goal===0 || goal===3)
    const candidates=choices(roots[i]).filter(p=>
      !cadence || amount<0.75 || p.midi===destination.midi-1)
    paths=candidates.map(pair=>{
      const deviation=Math.abs(pair.midi-reference.midi)+Math.abs(pair.low-reference.low)
      let best,score=Infinity
      for(const path of paths){
        const travel=motion(path.last,pair)+Math.abs(pair.low-path.last.low)*0.45
        const cost=path.cost+amount*travel+(1-amount)*deviation*3
        if(cost<score){score=cost;best=path}
      }
      return {last:pair,cost:score,steps:best.steps.concat(pair)}
    })
  }
  for(const path of paths){
    path.cost+=amount*(motion(path.last,destination)+Math.abs(path.last.low-destination.low)*0.45)
  }
  const temporary=line.slice()
  paths.sort((a,b)=>a.cost-b.cost)[0].steps.forEach((pair,n)=>temporary[(entry+n)%7]=pair)
  return {line,temporary}
}
