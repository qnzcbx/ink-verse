"""Check the built mountain mask and transient mist with the local server on port 5188."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport=dict(width=390, height=844), device_scale_factor=2)
    page.goto('http://127.0.0.1:5188/scripts/harness.html', wait_until='networkidle')
    assert page.evaluate("""async()=>{
   const {ControlledVerse}=await import('/dist/adapter.js')
   const container=document.querySelector('main')
   const s=new ControlledVerse({container,motif:'mountain',interactive:true})
   const down=(x,y)=>s.pointer({phase:'down',x,y,dx:0,dy:0})
   const changed=(a,b)=>a.some((v,i)=>v!==b[i])
   await s.ready
   s.resize(1672,944)
   const wings=()=>Array.from(container.querySelectorAll('svg path'),p=>p.getAttribute('d'))
   const glide=wings()
   const original=s.layers.mask.toDataURL()
   s.frame(1100)
   if(glide.length!==2||wings()[0]===glide[0]||wings()[1]!==glide[1])return false
   s.frame(1600)
   if(wings()[1]===glide[1]||s.layers.mask.toDataURL()!==original)return false
   s.frame(1750,true)
   if(changed(glide,wings()))return false
   s.resize(390,844,2)
   s.configure({background:'transparent'})
   if(getComputedStyle(container.firstChild).backgroundColor!=='rgba(0, 0, 0, 0)')return false
   for(const theme of ['light','dark']){
     s.setTheme(theme)
     const {base,mask}=s.layers
     if(base.width!==605||mask.width!==base.width||mask.height!==base.height)return false
     const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
     const ink=pixels(mask),visible=pixels(base)
     let peak=0
     for(let i=3;i<ink.length;i+=4){
       if(Math.abs(visible[i]-ink[i]*(theme==='light' ? .68 : .73))>1)return false
       if(ink[i]>ink[peak+3])peak=i-3
     }
     if(ink[peak+3]<128)return false
     const start=theme==='light'?3200:6300
     s.frame(start)
     if(down(380,30)||!down(peak/4%mask.width/1.55,Math.floor(peak/4/mask.width)/1.55))return false
     s.frame(start+450)
     if(!container.querySelector('.ink-mountain-mist')||changed(ink,pixels(mask)))return false
     s.frame(start+2500)
     if(container.querySelector('.ink-mountain-mist'))return false
   }
   const {mask,base}=s.layers
   s.destroy()
   return !container.children.length && !mask.width && !base.width
 }""")
    browser.close()
    print('PASS mountain mask, fractional DPR, theme, transparency, mist and release')
