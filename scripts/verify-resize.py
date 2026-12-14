"""Exercise a packed build. Pass two empty npm projects with ink-verse, vite,
typescript and (in the second only) vue installed, followed by optional old dist."""
import sys, subprocess
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

out = Path('test-results/resize')
out.mkdir(parents=True, exist_ok=True)
html = '<style>body{margin:0}main{position:relative;width:1024px;height:768px}</style><script type="module" src="/main.ts"></script>'
entry = """
import { InkVerse, type Motif } from 'ink-verse'
import { ControlledVerse } from 'ink-verse/adapter'
const motif: Motif = 'plum'
const mount = (container:HTMLElement, controlled:boolean) => {
  const options={container,motif,interactive:true}
  if(controlled){
    const a=new ControlledVerse(options)
    a.resize(1024,768,1)
    return {a,dispose:()=>a.destroy()}
  }
  const a=new InkVerse(options)
  return {a,dispose:()=>a.destroy()}
}
Object.assign(window,{mount})
"""
vue = """
import {createApp,h} from 'vue'
import {InkVerse as Scene} from 'ink-verse/vue'
Object.assign(window,{mount:(container:HTMLElement)=>new Promise(resolve=>{
  const app=createApp({render:()=>h(Scene,{motif,interactive:true,onReady:(a:InkVerse)=>resolve({a,dispose:()=>app.unmount()})})})
  app.mount(container)
})})
"""
clock = """
let now=0, seq=0, jobs=new Map()
performance.now=()=>now
window.requestAnimationFrame=f=>{jobs.set(++seq,f);return seq}
window.cancelAnimationFrame=i=>jobs.delete(i)
window.tick=ms=>{now+=ms;const fs=[...jobs.values()];jobs.clear();fs.forEach(f=>f(now))}
"""
scenario = """async ([controlled,old])=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const make=async()=>{
   const host=document.createElement('main');document.body.append(host)
   const {a,dispose}=await mount(host,controlled);await a.ready
   const base=a.layers.base
   const tints=()=>[...host.querySelectorAll('.ink-plum-tint')]
   function hit(u=657,v=657){
     const r=a.layers.base.getBoundingClientRect(),b=host.getBoundingClientRect()
     const x=r.left+u*r.width/974,y=r.top+(v-88)*r.height/774
     if(controlled)check(a.pointer({phase:'down',x:x-b.left,y:y-b.top,dx:0,dy:0}),'hit')
     else a.layers.base.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,bubbles:true}))
   }
   function size(w,h,d){
     host.style.width=w+'px';host.style.height=h+'px'
     Object.defineProperty(window,'devicePixelRatio',{configurable:true,value:d})
     if(controlled)a.resize(w,h,d);else a.resize()
     if(old)return
     check(base===a.layers.base&&host.querySelectorAll('.ink-plum').length===1,'base')
     check(Math.abs(base.width-base.getBoundingClientRect().width*Math.min(1.55,d))<1,'dpr')
   }
   return {a,host,base,tints,hit,size,dispose}
 }
 const first=await make(),second=await make()
 const {a,host,base,tints,hit,size,dispose}=first
 const advance=ms=>{tick(ms);if(controlled)for(const item of [first,second])item.a.frame(performance.now())}
 advance(2000);hit();second.hit();advance(400)
 const flower=tints()[0],other=second.tints()[0]
 check(flower&&other,'initial touch')
 const ink=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.reduce((s,v,i)=>i%4===3?s+v:s,0)
 const initial=ink(flower)
 size(768,1024,1.5)
 window.cleanup=()=>{dispose();second.dispose()}
 window.continueTest = async () => {
 if(old)return tints().length
 const aligned=()=>{
  const r=base.getBoundingClientRect(),f=flower.getBoundingClientRect()
  check(flower.isConnected&&Math.abs(f.left+f.width/2-r.left-657*r.width/974)<1&&
    Math.abs(f.top+f.height/2-r.top-569*r.height/774)<1,'position')
 }
 aligned();check(initial===ink(flower)&&other===second.tints()[0],'spread')
 second.size(650,490,2);advance(700)
 check(ink(flower)>initial&&ink(flower)===ink(other),'spread complete')
 hit(95,290);advance(900)
 const pair=tints()
 check(pair.length===2,'two flowers')
 for(const [w,h,d] of [[1024,768,1],[390,844,2],[844,390,1.5],[768,1024,2]]){
   size(w,h,d);aligned();check(pair.every((el,i)=>el===tints()[i]),'hold')
 }
 a.pause();const alpha=flower.style.opacity
 size(1024,768,1);advance(0);aligned();check(alpha===flower.style.opacity,'pause')
 a.resume();advance(6000)
 const fading=Number(flower.style.opacity)
 check(fading>0&&fading<1,'fade')
 size(768,1024,2);aligned();check(Number(flower.style.opacity)===fading,'fade retained')
 hit();advance(450);size(1024,768,1.5)
 check(Number(flower.style.opacity)>fading&&Number(flower.style.opacity)<1,'re-touch')
 advance(2150);check(!second.tints().length&&flower.isConnected,'original deadline')
 advance(8000);check(!tints().length,'expiry')
 a.configure({animated:false});hit();size(768,1024,1)
 check(tints().length===1&&ink(tints()[0])>0,'static')
 for(const id of ['mountain','bamboo','fish','lotus-rain','lotus-fish','shrimp','horse','boat','pine-crane','forest-deer','plum']){
   await a.setMotif(id);check(Object.values(a.layers).length&&!tints().length,'switch '+id)
 }
 check(base!==a.layers.base&&!base.isConnected,'stale base')
 return 1
 }
 if(old)await new Promise(r=>setTimeout(r,250))
}"""
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

with sync_playwright() as p:
 b=p.chromium.launch(args=['--disable-accelerated-2d-canvas'])
 for i,arg in enumerate(sys.argv[1:]):
  d=Path(arg).resolve()
  if i<2:
   (d/'index.html').write_text(html)
   (d/'main.ts').write_text(entry+(vue if i else ''))
   for tool,args in [('tsc',['--noEmit','--strict','--target','ES2022','--moduleResolution','Bundler','--module','ESNext','main.ts']),('vite',['build'])]:
    subprocess.run([str(d/'node_modules/.bin'/(tool+('.cmd' if sys.platform=='win32' else ''))),*args],cwd=d,check=True)
   d=d/'dist'
  with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=d)) as s:
   Thread(target=s.serve_forever,daemon=True).start()
   for mode in [['controlled','vanilla'],['vue'],['old']][i]:
    t=b.new_page(viewport={'width':1024,'height':1024})
    t.add_init_script(clock)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(f'http://127.0.0.1:{s.server_port}/',wait_until='networkidle')
    if i==2:
     t.evaluate("""async()=>{document.body.innerHTML='<style>body{margin:0}main{position:relative;width:1024px;height:768px}</style>'
       const {ControlledVerse}=await import('/adapter.js')
       window.mount=container=>{const a=new ControlledVerse({container,motif:'plum',interactive:true});a.resize(1024,768);return {a,dispose:()=>a.destroy()}}}""")
    t.evaluate(scenario,[mode in ['controlled','old'],i==2])
    t.screenshot(path=out/(mode+'.png'))
    count=t.evaluate('continueTest()')
    assert count==(0 if i==2 else 1),(mode,count)
    t.evaluate('cleanup()')
    assert not t.locator('canvas').count() and not errors,errors
    print(mode,'PASS',flush=True)
    t.close()
   s.shutdown()
 b.close()
