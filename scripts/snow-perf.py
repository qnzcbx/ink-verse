"""Measure the built snow scene with the project root served at 5188."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path('test-results/snow-home')
out.mkdir(parents=True, exist_ok=True)
rows = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--js-flags=--expose-gc'])
    for width, height in [(1920, 945), (390, 844)]:
        for sample in range(3):
            page = browser.new_page(viewport=dict(width=width, height=height))
            page.goto('http://127.0.0.1:5188/scripts/harness.html')
            row = page.evaluate("""async measure => {
              const {InkVerse} = await import('/dist/index.js')
              const container = document.querySelector('main')
              const refs = [], tasks=[]
              let workers=0, terminated=0
              window.Worker=class extends Worker {
                constructor(...args) { super(...args); workers++ }
                terminate() { terminated++; super.terminate() }
              }
              const observer=new PerformanceObserver(list=>{
                for(const e of list.getEntries())tasks.push({at:e.startTime,ms:e.duration})
              })
              observer.observe({entryTypes:['longtask']})
              const make = document.createElement.bind(document)
              document.createElement = (...args) => {
                const el = make(...args)
                if (el instanceof HTMLCanvasElement) refs.push(new WeakRef(el))
                return el
              }
              const now = () => performance.now()
              const wait = ms => new Promise(r => setTimeout(r,ms))
              const alive = async () => {
                await wait(55); gc(); await wait(55); gc()
                return refs.filter(ref=>ref.deref()?.width).length
              }
              const s = new InkVerse({container,motif:'none',interactive:true})
              await s.ready
              async function load() {
                const start = now()
                await s.setMotif('snow-home')
                return now()-start
              }
              const begin=now(),cold = await load(),painted=now()
              await s.setMotif('none')
              const cachedCanvases = await alive()
              const again=now(),warm = await load(),cached=now()
              await wait(100)
              const longs=(a,b)=>tasks.filter(t=>t.at>=a-1 && t.at<b).map(t=>t.ms)
              const result = {width:innerWidth, height:innerHeight, cold, warm, cachedCanvases, coldLong:longs(begin,painted),warmLong:longs(again,cached)}
              if (measure) {
                const scene = s.scene, original = scene.frame.bind(scene)
                let calls = 0, times = []
                scene.frame = (...args) => {
                  const a = now()
                  original(...args)
                  times.push(now()-a)
                  calls++
                }
                async function run(breeze) {
                  let raf=0, hits=0, next=0
                  calls=0; times=[]
                  const start=now(), created=refs.length
                  while (now()-start<5000) {
                    await new Promise(requestAnimationFrame)
                    raf++
                    if (breeze && now()-start>=next) {
                      const x = innerWidth*((innerWidth<500?0.68:0.43)+0.035*((hits*5)%6))
                      const y = innerHeight*(0.79+0.021*((hits*7)%5))
                      if (s.input({phase:'move',x,y,dx:7,dy:-4})) hits++
                      next+=120
                    }
                  }
                  const seconds=(now()-start)/1000
                  times.sort((a,b)=>a-b)
                  return {seconds,hits,rafFps:raf/seconds,sceneFps:calls/seconds,
                    p95Ms:times[Math.floor(times.length*0.95)],newCanvases:refs.length-created}
                }
                await wait(900)
                result.steady=await run(false)
                result.continuous=await run(true)
                await wait(100)
                result.runtimeLong=longs(cached+800,now())
                if (result.continuous.hits<30 || result.continuous.newCanvases) throw Error(JSON.stringify(result))
              }
              const layers=Object.values(s.layers)
              s.destroy()
              result.attached=container.querySelectorAll('canvas').length
              result.released=layers.every(c=>!c.width && !c.height && !c.isConnected)
              result.remaining=await alive()
              Object.assign(result,{workers,terminated})
              if (workers!==1 || workers!==terminated || cachedCanvases)
                throw Error('worker lifecycle '+JSON.stringify(result))
              if (!result.released || result.attached || result.remaining!==cachedCanvases)
                throw Error('release '+JSON.stringify(result))
              observer.disconnect()
              return result
            }""", sample == 2)
            rows.append(row)
            print(row, flush=True)
            (out/'perf.json').write_text(json.dumps(dict(chromium=browser.version, rows=rows), indent=2))
            page.close()
    browser.close()
