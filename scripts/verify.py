"""Run after pnpm build, with Vite serving port 5187."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
out=Path('test-results')
out.mkdir(exist_ok=True)
url='http://127.0.0.1:5187/'
results={}
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--disable-accelerated-2d-canvas'])
 for id in ['boat','mountain','fish','pine-crane','forest-deer']:
  t=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(url.replace('5187','5188')+'scripts/harness.html')
  data=t.evaluate("""async motif=>{
    window.Engine=(await import('/dist/index.js')).InkVerse
    window.host=document.querySelector('main')
    const orig=document.createElement.bind(document)
    let count=0
    document.createElement=(name,...args)=>{if(name==='canvas')count++;return orig(name,...args)}
    const start=performance.now()
    window.a=new Engine({container:host,motif,interactive:true})
    await a.ready
    return {ms:performance.now()-start,created:count,attached:host.querySelectorAll('canvas').length,
      modules:performance.getEntriesByType('resource').map(r=>r.name.split('/').pop())}
  }""",id)
  print(id,data,flush=True)
  results[id]=data
  assert data['attached']==(2 if id in ('boat','pine-crane','forest-deer') else 1)
  chunk=id.title().replace('-','')+'-'
  assert all(not any(x in name for x in ['Boat-','Mountain-','Fish-','PineCrane-','ForestDeer-'] if x!=chunk) for name in data['modules'])
  t.wait_for_timeout(1050)
  t.evaluate("""()=>{
    window.pix=()=>host.querySelector('canvas:last-of-type').toDataURL()
    window.before=pix()
    window.hits=[]
    const original=a.input.bind(a)
    a.input=e=>{const hit=original(e);if(hit) hits.push(e.phase);return hit}
  }""")
  t.wait_for_timeout(220)
  assert t.evaluate('before!==pix()')==(id!='mountain')
  point=t.evaluate("""id=>{
    if(id==='boat')return [222,638]
    if(id==='pine-crane')return [340,780]
    if(id==='forest-deer')return [160,585]
    const c=a.layers.mask||a.layers.rgba, d=c.getContext('2d').getImageData(0,0,390,844).data
    for(let y=410;y<800;y+=3)for(let x=65;x<325;x+=3){
      if(d[(y*390+x)*4+3]>60 && (id!=='fish'|| a.scene.pointer({phase:'move',x,y,dx:0,dy:0},-5000)))return [x,y]
    }
  }""",id)
  assert point,(id,'hit')
  t.mouse.click(*point)
  assert t.evaluate("hits.includes('down')"),id
  if id=='mountain': assert t.locator('.ink-mountain-mist').count()
  t.evaluate('hits=[]')
  t.touchscreen.tap(*point)
  assert t.evaluate("hits.includes('down')"),id
  t.evaluate('a.pause();before=pix()')
  t.wait_for_timeout(150)
  assert t.evaluate('before===pix()&&!a.raf')
  t.evaluate('a.resume()')
  t.wait_for_timeout(160)
  assert t.evaluate('a.raf>0')
  t.evaluate("a.configure({animated:false});before=pix()")
  t.wait_for_timeout(140)
  assert t.evaluate("before===pix()&&!a.raf && a.root.style.opacity==='1'")
  t.screenshot(path=out/(id+'-still.png'))
  t.emulate_media(reduced_motion='reduce')
  t.wait_for_timeout(100)
  assert t.evaluate("()=>{a.configure({animated:true});return !a.raf}")
  t.emulate_media(reduced_motion='no-preference')
  t.wait_for_timeout(100)
  assert t.evaluate("""async motif=>{
    const el=document.body.appendChild(document.createElement('div'))
    el.style.cssText='width:0;height:0'
    const other=new Engine({container:el,motif,theme:'dark'})
    await other.ready
    if(other.raf||el.querySelector('canvas'))return false
    el.style.cssText='width:320px;height:568px';other.resize()
    if(!other.raf||other.root.style.background===a.root.style.background)return false
    a.destroy();a.destroy()
    if(!other.raf||host.children.length)return false
    other.destroy()
    return !document.querySelector('canvas')&&!other.raf
  }""",id)
  t.close()
 t=b.new_page(viewport=dict(width=320,height=568))
 t.goto(url.replace('5187','5188')+'scripts/harness.html')
 assert t.evaluate("""async()=>{
   const {InkVerse}=await import('/dist/index.js')
   const container=document.querySelector('main')
   const s=new InkVerse({container,motif:'boat'})
   const jobs=[s.ready,...Array.from({length:20},(_,i)=>s.setMotif(['fish','mountain','boat'][i%3]))]
   const done=await Promise.allSettled(jobs)
   if(!done.slice(0,-1).every(x=>x.reason?.name==='AbortError')||s.root.dataset.motif!=='mountain')return false
   for(const m of ['fish','boat','mountain','none']) await s.setMotif(m)
   if(container.querySelector('canvas'))return false
   const pending=s.setMotif('boat');s.destroy()
   return (await Promise.allSettled([pending,s.setMotif('fish')])).every(x=>x.reason?.name==='AbortError')
 }""")
 t.goto(url+'examples/vue-consumer/')
 t.wait_for_selector('.ink-verse canvas',state='attached')
 t.goto(url+'examples/vanilla/')
 t.wait_for_selector('.ink-verse canvas',state='attached')
 for button in ['night','motion','touch','glass','hide']: t.locator('#'+button).click()
 assert not t.locator('nav').is_visible()
 t.keyboard.press('Escape')
 assert t.locator('nav').is_visible()
 assert not errors,errors
 results['browser']=b.version
 b.close()
(out/'metrics.json').write_text(json.dumps(results,indent=2))
print('PASS')
