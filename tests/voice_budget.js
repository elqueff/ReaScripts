// Run with node tests/voice_budget.js. Synthetic seven-step triad search,
// one fixed departure, all legal spacings, no closing edge or audio rendering.
const chords=[[0,4,7],[5,9,0],[7,11,2],[0,4,7],[9,0,4],[2,5,9],[7,11,2]]
function combinations(count,chord){
  const out=[]
  function append(row){
    const i=row.length
    if(i===count){out.push(row);return}
    const center=36+Math.round(i*44/(count-1))
    for(let n=center-6;n<=center+6;n++){
      if(i && n<=row[i-1])continue
      if(i===0?n%12!==chord[0]:!chord.includes(n%12))continue
      append(row.concat(n))
    }
  }
  append([])
  return out
}
function score(a,b){
  let cost=0
  for(let i=0;i<a.length;i++){
    const d=b[i]-a[i]
    cost+=d*d
    for(let j=0;j<i;j++){
      const gap=(b[i]-b[j])%12
      if((gap===7 || gap===0) && gap===(a[i]-a[j])%12 && d*(b[j]-a[j])>0)cost+=100
    }
  }
  return cost
}
for(const count of [4,6,8]){
  const sets=chords.map(c=>combinations(count,c))
  for(const cap of [64,Infinity]){
    const times=[]
    let edges
    for(let trial=0;trial<7;trial++){
      const start=performance.now()
      let prev=[sets[0][0]],costs=[0]
      edges=0
      for(const set of sets.slice(1)){
        const next=set.slice(0,cap)
        edges+=prev.length*next.length
        costs=next.map(b=>{
          let min=Infinity
          for(let j=0;j<prev.length;j++)min=Math.min(min,costs[j]+score(prev[j],b))
          return min
        })
        prev=next
      }
      times.push(performance.now()-start)
    }
    console.log({count,cap,edges,medianMs:times.sort((a,b)=>a-b)[3]})
  }
}
