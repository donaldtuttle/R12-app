// Exercise the actual token observer in each browser without model calls or files.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const pw = require('playwright')
const fixture = require('./meter.json')
const [, , suitePath, ...targets] = process.argv
const source = fs.readFileSync(suitePath,'utf8')
const views = JSON.parse(source.match(/id="views">(.*?)<\/script>/s)[1])
const pageCode = views.recall.html.split('</script>')[0] // Original observer, independent of the later Batch module.
const start = pageCode.lastIndexOf(' * QOSMOS workbench v1 engine')
const stop = pageCode.indexOf('const $=id=>document.getElementById',start)
assert(start > 0 && stop > start)
const engine = pageCode.slice(pageCode.lastIndexOf('/**',start),stop)
const simulation = pageCode.slice(pageCode.indexOf('function simulate(a,cut)'),pageCode.indexOf('function load(a,name)'))
for (const name of ['syntheticMeter','xiStep','tokenInput']) {
  const offset = engine.indexOf('function '+name+'(')
  const fn = engine.slice(offset,engine.indexOf('\n}',offset)+2)
  assert(offset>=0 && fn.length>60 && views.meter.html.includes(fn), name+' differs between Recall and Meter')
}

async function run(name) {
  const browser = await pw[name].launch({executablePath: process.env[name.toUpperCase()+'_PATH'] || pw[name].executablePath()})
  try {
    const page=await browser.newPage()
    await page.route('**/*',r=>r.abort())
    await page.addScriptTag({content:engine+'\n'+simulation+'\nwindow.anchor={initCtx,initPsi,warmStartSelfModel,xiStep,syntheticMeter,simulate};'})
    const result=await page.evaluate(f=>{
      const {initCtx,initPsi,warmStartSelfModel,xiStep,syntheticMeter,simulate}=window.anchor
      const rows=syntheticMeter().runs[0].rows
      function path(seed,cut) {
        const c=initCtx('local',seed)
        let state=initPsi('token',c.seed)
        warmStartSelfModel(state,c)
        return rows.map((r,i)=>{
          if(i>cut) c.config.ablations.memory=false
          c.extra=r.stimulus.slice()
          const y=xiStep(state,c)
          state=y.psi_next
          return y.frame.rho
        })
      }
      const same=(a,b,where)=>{
        const i=a.findIndex((v,j)=>v!==b[j])
        if(i>=0)throw Error(where+' first differing step '+i+' expected '+a[i]+' found '+b[i])
      }
      same(rows.map(r=>r.frame.rho),path(120202,Infinity),'demo baseline')
      same(simulate(rows,f.recallOffAfterStep).map(r=>r.rho),path(120202,f.recallOffAfterStep),'demo intervention')
      const deltas=[]
      const [a,b]=f.window
      for(let seed=f.observerSeeds[0];seed<=f.observerSeeds[1];seed++){
        const base=path(seed,Infinity), alt=path(seed,f.recallOffAfterStep)
        same(base.slice(0,f.recallOffAfterStep+1),alt,'prefix at seed '+seed)
        let total=0
        for(let i=a;i<=b;i++)total+=alt[i]-base[i]
        deltas.push(total/(b-a+1))
      }
      return {tokens:rows.length,n:deltas.length,negative:deltas.filter(x=>x<0).length,mean:deltas.reduce((a,b)=>a+b,0)/deltas.length}
    },fixture)
    console.log(name,browser.version(),result,'bootstrap seed',fixture.bootstrapSeed)
    assert.equal(result.tokens,160)
    assert.equal(result.n,fixture.nSeeds)
    assert.equal(result.negative,fixture.negative)
    assert.equal(result.mean.toFixed(6),fixture.meanDelta6)
  } finally { await browser.close() }
}
;(async()=>{for(const name of targets.length?targets:['chromium','firefox','webkit']) await run(name)})().catch(e=>{console.error(e);process.exitCode=1})
