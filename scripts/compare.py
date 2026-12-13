from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops,ImageStat
import json
out=Path('test-results/compare')
out.mkdir(parents=True,exist_ok=True)
(out/'index.html').write_bytes(Path('scripts/comparison.html').read_bytes())
results={}
with sync_playwright() as p:
 b=p.chromium.launch(args=['--disable-accelerated-2d-canvas'])
 t=b.new_page()
 t.goto('http://127.0.0.1:5188/scripts/harness.html')
 t.evaluate("""async()=>{
 window.B=(await import('/test-results/reference/baseline.js')).InkEngine
 window.V=(await import('/dist/adapter.js')).ControlledVerse
 window.render=async(id,theme,ref)=>{
   let seed=1234567
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   const container=document.querySelector('main')
   if(ref){
     window.s=new B({container,theme,renderer:'canvas',autoInk:false})
     s.pause();s.setMotif(id);s.renderer.clear()
     for(let i=0;i<150 && (container.querySelector('[data-ready=false]')|| (id==='lotus-rain'&&i<18));i++)await new Promise(r=>setTimeout(r,25))
     for(const layer of [s[id],s.env.pondScene])layer?.frame?.(3200)
     s.renderer.step(.032,3200)
   }else{
     window.s=new V({container,theme,motif:id})
     s.resize(innerWidth,innerHeight,1);await s.ready;s.frame(3200)
   }
 }
}""")
 for id in ['bamboo','plum','horse','lotus-rain','lotus-fish','shrimp','boat','mountain','fish']:
  for theme in ['light','dark']:
   for w,h in [(1440,900),(1024,768),(768,1024),(390,844),(320,568)]:
    t.set_viewport_size(dict(width=w,height=h))
    key=f'{id}-{theme}-{w}'
    pair=[]
    for side in ['breath','verse']:
     t.evaluate('args=>render(...args)',[id,theme,side=='breath'])
     path=out/f'{key}-{side}.png'
     t.screenshot(path=path)
     t.evaluate('s.destroy()')
     pair.append(Image.open(path).convert('RGB'))
    results[key]=ImageStat.Stat(ImageChops.difference(*pair)).mean
    print(key,results[key],flush=True)
 b.close()
(out/'difference.json').write_text(json.dumps(results,indent=2))
