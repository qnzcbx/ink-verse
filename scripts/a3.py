from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('test-results/a3')
out.mkdir(exist_ok=True)
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--disable-accelerated-2d-canvas'])
 t=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://127.0.0.1:5188/scripts/harness.html')
 print(t.evaluate("""async()=>{
 const {ControlledVerse:C}=await import('/dist/adapter.js')
 const {motifs}=await import('/dist/index.js')
 const container=document.querySelector('main')
 let events=0,raf=0
 const on=container.addEventListener.bind(container)
 container.addEventListener=(...args)=>{events++;on(...args)}
 window.requestAnimationFrame=()=>++raf
 function check(v,label){if(!v)throw Error(label)}
 const make=(motif,theme='light')=>{let s=new C({container,motif,interactive:true,theme});s.resize(390,844);return s}
 const cancel=make('plum')
 await new Promise(r=>setTimeout(r,35))
 const previous=cancel.ready.catch(e=>e.name)
 await cancel.setMotif('none')
 await previous
 check(!cancel.root.children.length,'late paint')
 cancel.destroy()
 const s=make('none')
 await s.ready
 for(const id of [...motifs.map(m=>m.id),'rain','lotus']){
   const job=s.setMotif(id)
   if(['plum','bamboo','horse','lotus-rain'].includes(id)){
     const other=make(id),third=make(id,'dark')
     await Promise.all([job,other.ready,third.ready])
     check(s.layers.base!==other.layers.base&&third.layers.base.width,id)
     other.destroy();third.destroy()
   }
   await job
   s.frame(3200)
   const layers=Object.values(s.layers)
   check(layers.length&&layers.every(c=>c.width),id)
   if(id==='lotus-fish'){
     check(s.layers.rgba.nextSibling===s.layers.front,id)
     const a=s.layers.front.toDataURL(),f=s.layers.rgba.toDataURL()
     s.frame(3700)
     check(a===s.layers.front.toDataURL()&&f!==s.layers.rgba.toDataURL(),'pond order')
   }
   const evt={phase:'down',x:220,y:685,dx:8,dy:9}
   s.pointer(evt);s.pointer({...evt,phase:'cancel'})
   s.frame(4000,true)
   if(id==='plum'){
     for(let y=500;y<844&&!container.querySelector('.ink-plum-tint');y+=3)
       for(let x=0;x<390;x+=3)s.pointer({...evt,x,y})
     check(container.querySelectorAll('.ink-plum-tint').length===1,'plum static')
   }
   s.pause();s.frame(8100);check(s.age===4000,'pause');s.resume()
   s.resize(0,0);check(!container.querySelector('canvas'),'zero')
   s.setTheme('dark');s.resize(320,568,2);s.setTheme('light')
   await s.setMotif(id);s.frame(5000)
   check(!layers.some(c=>c.isConnected)&&Object.values(s.layers)[0].width,'renew '+id)
 }
 for(const id of ['bamboo','horse','plum','lotus-rain']){
   const a=make(id),other=make(id)
   a.setTheme('dark')
   await Promise.resolve()
   a.setTheme('light');a.setTheme('dark')
   await Promise.all([a.ready,other.ready])
   a.frame(3200);other.frame(3200)
   check(a.layers.base.toDataURL()!==other.layers.base.toDataURL(),'themes '+id)
   if(id==='plum'){
     for(let y=500;y<844&&container.querySelectorAll('.ink-plum-tint').length<2;y+=4)
      for(let x=0;x<390;x+=4)a.pointer({phase:'down',x,y,dx:0,dy:0})
     a.frame(4500)
     check(a.root.querySelectorAll('.ink-plum-tint').length>=2&&!other.root.querySelector('.ink-plum-tint'),'isolation')
     a.frame(15000);check(!a.root.querySelector('.ink-plum-tint'),'fade')
   }
   a.destroy()
   check(other.layers.base.width>0,'shared')
   other.destroy()
 }
 await s.setMotif('none')
 s.destroy()
 check(!events&&!raf&&!container.children.length,'ownership '+events+'/'+raf)
 return 'controlled pass'
 }"""),flush=True)
 url='http://127.0.0.1:5187/examples/'
 t.goto(url+'vanilla/')
 assert t.evaluate("""async()=>{
   const {shared}=await import('/src/core/runtime/shared.ts')
   const calls=[]
   const acquire=shared((k,signal)=>new Promise(resolve=>calls.push({signal,resolve})))
   const a=new AbortController(),b=new AbortController(),c=new AbortController()
   const one=acquire('day',a.signal),two=acquire('day',b.signal)
   a.abort()
   if(calls.length!==1||calls[0].signal.aborted)return false
   b.abort()
   if(!calls[0].signal.aborted)return false
   const current=acquire('day',c.signal)
   calls[1].resolve('fresh')
   await current
   calls[0].resolve('late')
   await Promise.all([one,two])
   c.abort()
   return await acquire('day',new AbortController().signal)==='fresh'&&calls.length===2
 }""")
 t.set_viewport_size(dict(width=1440,height=900))
 assert t.locator('nav option').count()==18
 assert t.locator('nav option[value="butterfly"]').inner_text()=='蝶入花间'
 assert t.locator('nav option[value="orchid"]').inner_text()=='幽兰听风'
 assert t.locator('nav option[value="snow-home"]').inner_text()=='雪夜归庐'
 assert t.locator('nav option[value="dragonfly-lotus"]').inner_text()=='蜻蜓点水'
 assert t.locator('nav option[value="reed-geese"]').inner_text()=='芦汀归雁'
 assert t.locator('nav option[value="chrysanthemum-fence"]').inner_text()=='东篱秋菊'
 t.locator('#motion').click()
 t.locator('select').select_option('bamboo')
 t.wait_for_selector('[data-ready=true]')
 t.screenshot(path=out/'gallery.png')
 t.locator('select').select_option('pine-crane')
 t.wait_for_selector('[data-motif=pine-crane] canvas')
 for w,h in [(1440,900),(768,1024),(531,816),(390,844),(320,568)]:
  t.set_viewport_size(dict(width=w,height=h))
  t.wait_for_function("document.querySelector('canvas').width===innerWidth")
  assert t.evaluate("""()=>[...document.querySelectorAll('nav button,nav select')].every(b=>{
    const r=b.getBoundingClientRect()
    return r.left>=0 && r.right<=innerWidth && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
  })""")
  t.screenshot(path=out/f'pine-gallery-{w}.png')
  t.keyboard.press('Escape')
  assert not t.locator('nav').is_visible()
  t.screenshot(path=out/f'pine-art-{w}.png')
  t.keyboard.press('Escape')
 t.set_viewport_size(dict(width=1440,height=900))
 t.goto(url+'vue-consumer/')
 t.wait_for_selector('.ink-verse canvas')
 t.wait_for_timeout(3100)
 t.evaluate("""()=>{window.bg=0;document.querySelector('.ink-verse').parentElement.addEventListener('pointerdown',()=>bg++)}""")
 field=t.locator('input')
 for w,h,name in [(1440,900,'day'),(1440,900,'night'),(768,1024,'tablet'),(390,844,'phone'),(320,568,'small')]:
  t.set_viewport_size(dict(width=w,height=h))
  if name in ['night','tablet']:t.locator('nav button').last.click()
  if name in ['tablet','small']:t.locator('nav button').nth(1).click()
  if name=='phone':
   field.tap()
   field.dispatch_event('compositionstart')
   field.fill('听雨')
   field.dispatch_event('compositionend')
   field.press('Enter')
   assert '听雨' in t.locator('output').inner_text()
   field.fill('荷叶上的水珠落下了吗？')
   box=field.bounding_box()
   t.mouse.move(box['x']+4,box['y']+10)
   t.mouse.down()
   t.mouse.move(box['x']+88,box['y']+10,steps=6)
   t.mouse.up()
   assert field.evaluate('i=>i.selectionEnd>i.selectionStart')
   field.press('Control+a')
   assert t.evaluate('bg===0')
  if name=='small':
   field.press('Escape')
   assert field.input_value()==''
   t.locator('nav button').first.click()
   t.locator('nav button').last.click()
   field.fill('小窗')
   t.locator('[type=submit]').click()
   assert '小窗' in t.locator('output').inner_text()
  t.wait_for_timeout(350)
  assert t.evaluate('document.body.scrollWidth===innerWidth')
  t.screenshot(path=out/(name+'.png'))
 t.locator('nav button').nth(1).click()
 t.screenshot(path=out/'off.png')
 t.locator('nav button').first.click()
 t.screenshot(path=out/'on.png')
 t.touchscreen.tap(80,480)
 assert t.evaluate('bg===1')
 for h in [310,568]:
  t.set_viewport_size(dict(width=320,height=h))
  t.wait_for_timeout(150)
  assert t.evaluate("document.querySelector('.ink-verse canvas').height===innerHeight")
 t.set_viewport_size(dict(width=1024,height=768))
 t.locator('select').select_option('bamboo')
 t.wait_for_selector('[data-ready=true]')
 t.wait_for_timeout(1050)
 t.screenshot(path=out/'overlap.png')
 field.press('Escape')
 if t.locator('nav button').nth(1).get_attribute('aria-pressed')=='true':
  t.locator('nav button').nth(1).click()
 t.emulate_media(reduced_motion='reduce')
 for motif,prefix in [('pine-crane','pine'),('forest-deer','deer')]:
  t.locator('select').select_option(motif)
  t.wait_for_selector(f'[data-motif={motif}] canvas')
  for w,h in [(1440,900),(1280,800),(1024,768),(960,600),(820,820),(768,1024),(531,816),(390,844),(320,568),(844,390)]:
   t.set_viewport_size(dict(width=w,height=h))
   t.wait_for_function("document.querySelector('canvas').width===innerWidth")
   for mode in ['light','dark']:
    night=t.locator('nav button').last
    if (night.get_attribute('aria-pressed')=='true')!=(mode=='dark'):night.click()
    if motif=='forest-deer':
     assert t.evaluate("""()=>{
       const box=document.querySelector('form').getBoundingClientRect()
       const s=Math.min(innerWidth/530,innerHeight/940)
       return innerWidth>innerHeight ? box.left>390*s : box.bottom<innerHeight*.44
     }"""),(w,h,mode)
    t.screenshot(path=out/f'{prefix}-vue-{w}-{mode}.png')
 assert not errors,errors
 print('Vue and gallery pass',b.version)
 b.close()
