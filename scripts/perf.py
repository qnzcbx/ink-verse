from playwright.sync_api import sync_playwright
import json
from pathlib import Path
out=Path('test-results/perf.json')
data=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--js-flags=--expose-gc','--disable-accelerated-2d-canvas'])
 for n in range(2):
  for id in 'mountain bamboo plum fish lotus-rain lotus-fish shrimp horse boat pine-crane forest-deer peach-blossom reed-geese chrysanthemum-fence dragonfly-lotus snow-home orchid butterfly'.split():
   t=b.new_page(viewport=dict(width=1024,height=768))
   t.goto('http://127.0.0.1:5188/scripts/harness.html')
   data+=t.evaluate("""async id=>{
    const {InkVerse}=await import('/dist/index.js'), refs=[],tasks=[],rows=[]
    const make=document.createElement.bind(document)
    document.createElement=(...a)=>{let el=make(...a);if(el instanceof HTMLCanvasElement)refs.push(new WeakRef(el));return el}
    new PerformanceObserver(l=>tasks.push(...l.getEntries())).observe({type:'longtask'})
    const wait=()=>new Promise(r=>setTimeout(r,50))
    async function count(){
      await wait();gc();await wait();gc()
      const alive=refs.map(r=>r.deref()).filter(c=>c&&c.width&&c.height)
      return [alive.length,alive.reduce((s,c)=>s+c.width*c.height,0)]
    }
    for(let warm of [false,true]){
     const start=performance.now()
     let s=new InkVerse({container:document.querySelector('main'),motif:id})
     await s.ready
     const ready=performance.now()-start
     const js=performance.getEntriesByType('resource').filter(e=>e.startTime>=start&&e.name.endsWith('.js'))
     while(s.last<({'lotus-fish':2600,'lotus-rain':1450}[id]||820))await new Promise(requestAnimationFrame)
     const full=performance.now()-start
     s.pause()
     const active=await count()
     const long=tasks.filter(e=>e.startTime>=start-1&&e.startTime<start+full).map(e=>Math.round(e.duration))
     await s.setMotif('none')
     const attached=document.querySelectorAll('canvas').length
     s.destroy();s=null
     rows.push({id,warm,ready,full,active,long,attached,cache:await count(),modules:js.map(e=>e.name.split('/').pop()),network:Math.max(0,...js.map(e=>e.responseEnd-start))})
    }
    return rows
   }""",id)
   print(id,flush=True)
   out.write_text(json.dumps(data,indent=2))
   t.close()
 b.close()
