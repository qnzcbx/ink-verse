from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch()
 t=b.new_page(viewport=dict(width=390,height=844),device_scale_factor=2)
 t.goto('http://127.0.0.1:5188/scripts/harness.html')
 assert t.evaluate("""async()=>{
   const {ControlledVerse}=await import('/dist/adapter.js')
   const container=document.querySelector('main')
   let events=0,raf=0
   const on=container.addEventListener.bind(container)
   container.addEventListener=(...args)=>{events++;on(...args)}
   const request=window.requestAnimationFrame
   window.requestAnimationFrame=cb=>{raf++;return request(cb)}
   const s=new ControlledVerse({container,motif:'boat',interactive:true})
   s.resize(390,844,2);await s.ready
   if(s.layers.base.width!==605)return false
   s.resize(390,844,1)
   const down=(x,y)=>s.pointer({phase:'down',x,y,dx:0,dy:0})
   const sample=(y,h)=>s.layers.river.getContext('2d').getImageData(0,y,390,h).data
   const changed=(a,b)=>a.some((v,i)=>v!==b[i])
   s.frame(2200)
   const hull=sample(550,85),water=sample(650,70)
   if(!down(200,675))return false
   s.frame(2500)
   const withRing=sample(650,70), stillHull=sample(550,85)
   if(!changed(water,withRing))return false
   await s.setMotif('boat');s.frame(2500)
   if(changed(stillHull,sample(550,85))||!changed(withRing,sample(650,70)))return false
   await s.setMotif("boat");s.frame(2200)
   if(!down(222,638))return false
   s.frame(2500)
   if(!changed(stillHull,sample(550,85)))return false
   await s.setMotif('pine-crane')
   const sky=(x,y)=>s.layers.wind.getContext('2d').getImageData(x,y,74,64).data
   const pine=s.layers.base.toDataURL()
   s.frame(2200)
   // V2.1 places the head at (169.6, 522.7) in 390 × 844 CSS pixels.
   // Keep the 74 × 64 sample on the neck, away from the distant flying crane.
   const headDown=()=>down(170,523)
   const sampleNeck=()=>sky(133,491)
   const neck=sampleNeck(), mist=sky(308,748)
   await s.setMotif('pine-crane')
   s.frame(1100)
   if(down(218,300)||down(302,444))throw Error('Expected empty sky at both mobile controls')
   if(!headDown())throw Error('Mobile crane missed at (170,523)')
   if(!down(340,780))throw Error('Mobile mist missed at (340,780)')
   s.frame(2200)
   if(!changed(neck,sampleNeck()))throw Error('Crane neck unchanged at 2200ms')
   if(!changed(mist,sky(308,748)))throw Error('Mist unchanged at 2200ms')
   if(s.layers.base.toDataURL()!==pine)return false
   s.frame(3200,true)
   if(headDown()||down(302,444)||down(340,780))return false
   s.resize(1672,930)
   s.frame(1000)
   const ash=s.layers.base.toDataURL(), high=sky(1080,557)
   const wing=sky(157,475)
   if(!down(289,490))return false
   s.frame(1460)
   if(!changed(high,sky(1080,557)))return false
   s.frame(3450)
   if(!changed(wing,sky(157,475)))return false
   if(ash!==s.layers.base.toDataURL())return false
   s.resize(1672,940)
   await s.setMotif('forest-deer')
   s.frame(1850)
   const head=sky(318,420), fog=sky(1250,210)
   await s.setMotif('forest-deer')
   s.frame(1000)
   const bank=s.layers.base.toDataURL()
   if(down(810,425)||!down(339,460))return false
   s.frame(1850)
   if(!changed(head,sky(318,420))||changed(fog,sky(1250,210)))return false
   if(!down(460,240))return false
   s.frame(2240)
   if(bank!==s.layers.base.toDataURL())return false
   s.frame(2300,true)
   if(down(339,460))return false
   s.resize(390,844)
   await s.setMotif('mountain')
   if(!s.layers.mask||s.layers.base===s.layers.mask)return false
   const rejected=await s.setMotif('invalid').catch(e=>e.name)
   s.destroy()
   return rejected==='NotSupportedError'&&!events&&!raf&&!container.children.length
 }""")
 t.reload()
 t.route('**/Fish-*.js',lambda route:route.abort())
 assert t.evaluate("""async()=>{
   const {InkVerse}=await import('/dist/index.js')
   const a=new InkVerse({container:document.querySelector('main'),motif:'fish'})
   const error=await a.ready.catch(e=>e.name)
   await a.setMotif('mountain')
   const ok=error==='TypeError'&&!!a.layers.mask
   a.destroy()
   return ok
 }""")
 b.close()
 print('PASS controlled, DPR, hull vs water, crane and mist, deer and pine, unsupported motif, failed chunk recovery')
