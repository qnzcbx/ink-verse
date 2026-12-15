"""Run after pnpm build with the project served at 127.0.0.1:5188."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path("test-results/crane-hits")
OUT.mkdir(parents=True, exist_ok=True)
# Independent CSS-pixel expectations from the approved V2.2 composition.
CASES = [
    (390, 844, 170, 523),
    (320, 568, 137, 330),
    (430, 932, 187, 577),
    (768, 1024, 298, 564),
    (1024, 1366, 398, 753),
    (1440, 900, 306, 407),
    (844, 390, 133, 176),
]
# Drive only the standalone RAF clock. The controlled path receives elapsed ms.
CLOCK = """
let now=0, seq=0, jobs=new Map()
performance.now=()=>now
window.requestAnimationFrame=f=>{jobs.set(++seq,f);return seq}
window.cancelAnimationFrame=i=>jobs.delete(i)
window.stepTo=ms=>{
  now=ms
  const work=[...jobs.values()]
  jobs.clear()
  work.forEach(f=>f(ms))
}
"""
SETUP = """
async ([controlled,hx,hy])=>{
  const {ControlledVerse}=await import('/dist/adapter.js')
  const {InkVerse}=await import('/dist/index.js')
  const w=innerWidth,h=innerHeight,container=document.querySelector('main')
  const mount=async()=>{
    const Scene=controlled?ControlledVerse:InkVerse
    const a=new Scene({container,motif:'pine-crane',interactive:true})
    if(controlled)a.resize(w,h,devicePixelRatio)
    await a.ready
    return a
  }
  const frame=(a,ms)=>controlled?a.frame(ms):stepTo(ms)
  const get=(a,x,y)=> {
    const c=a.layers.wind,r=c.width/w,s=c.height/h
    return c.getContext('2d').getImageData(Math.round(x*r)-32,Math.round(y*s)-32,64,64).data
  }
  const base=await mount()
  const c=base.layers.wind,ctx=c.getContext('2d'),rotate=ctx.rotate
  // Needle sprites rotate around their actual anchor, before the cloud passes.
  const points=[]
  ctx.rotate=function(angle){
    const {e,f}=this.getTransform(),x=e*w/c.width,y=f*h/c.height
    if(x>30&&x<w-30&&y>30&&y<h*.34)points.push([Math.round(x),Math.round(y)])
    return rotate.call(this,angle)
  }
  frame(base,1100)
  ctx.rotate=rotate
  if(!points.length)throw Error('No visible needle anchors')
  const needle=points[Math.floor(points.length/2)]
  const first=get(base,...needle)
  frame(base,1380)
  const calm=get(base,...needle)
  frame(base,2200)
  const neck=get(base,hx,hy)
  base.destroy()
  stepTo(0)
  const a=await mount()
  frame(a,1100)
  const still=a.layers.base.toDataURL()
  const down=(x,y)=>a.pointer({phase:'down',x,y,dx:0,dy:0})
  const diff=(a,b)=>a.reduce((n,x,i)=>n+(x!==b[i]),0)
  window.press=down
  window.verify=()=>{
    frame(a,1380)
    const wind=diff(calm,get(a,...needle))
    frame(a,2200)
    return {natural:diff(first,calm),wind,neck:diff(neck,get(a,hx,hy)),
      stable:still===a.layers.base.toDataURL()}
  }
  window.mark=()=>{
    // Probe only after motion comparisons. Query the actual public pointer API.
    a.frame(1100) // show the pose at contact, before the neck turns
    const map=document.createElement('canvas')
    map.width=w;map.height=h
    map.style='position:fixed;inset:0;pointer-events:none;z-index:10'
    document.body.append(map)
    const g=map.getContext('2d')
    for(let y=1;y<h;y+=3)for(let x=1;x<w;x+=3){
      if(!down(x,y))continue
      g.fillStyle='#00898c40'
      g.fillRect(x-1,y-1,3,3)
    }
    function pin(x,y,text,color,dy){
      g.beginPath();g.arc(x,y,6,0,2*Math.PI)
      g.fillStyle=color;g.fill();g.lineWidth=2;g.strokeStyle='white';g.stroke()
      g.font='bold 13px sans-serif'
      const width=g.measureText(text).width+12,left=Math.min(w-width-3,Math.max(3,x-width/2))
      g.fillRect(left,y+dy,width,21)
      g.fillStyle='white';g.fillText(text,left+6,y+dy+15)
    }
    pin(...needle,'松针 '+needle,'#00663e',-30)
    pin(hx,hy,'立鹤 '+hx+','+hy,'#005293',36)
    if(w===390){
      pin(302,444,'旧点 302,444','#ab3020',-36)
      pin(218,300,'空白 218,300','#484848',10)
      pin(340,780,'雾 340,780','#67418a',10)
      g.lineWidth=1.5;g.strokeStyle='#ab3020';g.setLineDash([4,3]);g.strokeRect(272,411,74,64)
      g.strokeStyle='#005293';g.setLineDash([]);g.strokeRect(133,491,74,64)
    }
  }
  window.dispose=()=>a.destroy()
  return needle
}
"""

results = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--disable-accelerated-2d-canvas"])
    for controlled in (True, False):
        mode = "controlled" if controlled else "standalone"
        for w, h, x, y in CASES:
            page = browser.new_page(viewport=dict(width=w, height=h),
                                    device_scale_factor=2 if w<=430 else 1, has_touch=True)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.add_init_script(CLOCK)
            page.goto("http://127.0.0.1:5188/scripts/harness.html")
            needle = page.evaluate(SETUP, [controlled, x, y])
            for point in (needle, [x, y]):
                if controlled:
                    assert page.evaluate("p=>press(...p)", point), (mode, w, point)
                else:
                    page.touchscreen.tap(*point)
            result = page.evaluate("verify()")
            assert all(result.values()), (mode, w, result)
            if controlled:
                if w == 390:
                    assert page.evaluate("[press(218,300),press(302,444),press(340,780)]")==[False,False,True]
                page.evaluate("mark()")
            page.screenshot(path=OUT / f"{mode}-{w}.png", scale="css")
            page.evaluate("dispose()")
            assert not page.locator("main canvas").count() and not errors, errors
            results.append(dict(mode=mode, width=w, height=h, head=[x,y], needle=needle, **result))
            print(results[-1], flush=True)
            page.close()
    browser.close()
(OUT/"results.json").write_text(json.dumps(results,indent=2),encoding="utf8")
