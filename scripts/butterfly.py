"""After pnpm build, serve the repo on 5188 and Vite on 5187."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path('test-results/butterfly')
out.mkdir(parents=True, exist_ok=True)
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=dict(width=1672, height=941))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:5188/scripts/harness.html')
    print(page.evaluate("""async () => {
      const {ControlledVerse}=await import('/dist/adapter.js')
      const {motifs}=await import('/dist/index.js')
      const check=(ok,label)=>{if(!ok) throw Error(label)}
      check(motifs.find(m=>m.id==='butterfly')?.name==='蝶入花间','registration')
      const host=document.querySelector('main')
      const make=()=>{
        const s=new ControlledVerse({container:host,motif:'butterfly',interactive:true,background:'transparent'})
        s.resize(1672,941)
        return s
      }
      // Stop a cold build after the canvas is attached, then immediately acquire the same key.
      const cancelled=make()
      while(!cancelled.layers.base)await new Promise(requestAnimationFrame)
      const pending=Object.values(cancelled.layers)
      cancelled.destroy()
      check(await cancelled.ready.then(()=>false,e=>e.name==='AbortError'),'abort')
      const s=make(), second=make()
      await Promise.all([s.ready,second.ready])
      check(pending.every(c=>!c.isConnected&&!c.width&&!c.height),'late paint after abort')
      const {base,wind}=s.layers
      const pixels=(c,...args)=>c.getContext('2d').getImageData(...args).data
      const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
      const wings=(c=wind)=>pixels(c,908,386,242,215)
      const leaf=()=>pixels(wind,1492,409,172,172)
      const send=(x,y,phase='move')=>s.pointer({phase,x,y,dx:10,dy:1})
      check(getComputedStyle(host.firstElementChild).backgroundColor==='rgba(0, 0, 0, 0)','alpha')
      check(![base,wind].some(c=>pixels(c,0,0,1672,240).some(Boolean)),'sky')
      check(pixels(base,413,735,492,200).some(Boolean),'pale branch')
      const distant=base.toDataURL(),calm=wings(),stillLeaf=leaf()
      s.frame(4120)
      check(!same(stillLeaf,leaf())&&base.toDataURL()===distant,'wind')
      s.frame(13250)
      const open=wings()
      check(!same(calm,open),'spread')
      s.frame(61250)
      check(same(open,wings()),'48s joint cycle')
      // Observe real transforms of the seat, 4 wings, body and foreground petals.
      const ctx=wind.getContext('2d')
      const draw=ctx.drawImage
      let stamps
      ctx.drawImage=function(...args){
        stamps.push({args,m:this.getTransform()})
        return draw.apply(this,args)
      }
      let lastTip,travel=0
      const xy=(m,x,y)=>m.transformPoint({x,y})
      const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.005
      for(let i=0;i<=72;i++){
        stamps=[]
        s.frame(10900+68*i)
        const [seat,ff,fh,body,nf,nh,petal]=stamps.slice(-7)
        check(seat.args[3]===267&&petal.args[3]===350&&body.args[3]===125,'depth order')
        for(const [wing,x,y,u,v] of [[ff,1027,600,1025,597],[fh,1036,604,1034,601],
          [nf,1027,600,1027,599],[nh,1036,604,1036,603]]){
          const m=wing.m
          check(m.a*m.d-m.b*m.c>.17,'inverted wing')
          check(near(xy(m,x,y),xy(body.m,u,v)),'detached root '+i)
        }
        for(const [x,y] of [[999,644],[1011,649],[1031,645]]){
          check(near(xy(seat.m,x,y),xy(body.m,x,y))&&near(xy(petal.m,x,y),xy(body.m,x,y)),'foot drift')
          const [,u,v,w,h]=seat.args
          const canvas=seat.args[0]
          check(pixels(canvas,(x-u)*canvas.width/w,(y-v)*canvas.height/h,1,1)[3]>80,'floating toe '+x)
        }
        if(!i) lastTip=xy(ff.m,1149,452)
        const tip=xy(ff.m,1149,452)
        const d=Math.hypot(tip.x-lastTip.x,tip.y-lastTip.y)
        check(d<10,'discontinuous spread')
        travel+=d
        lastTip=tip
      }
      delete ctx.drawImage
      check(travel>160,'insufficient motion')
      s.frame(23000)
      check(same(calm,wings())&&!send(320,400),'rest and empty space')
      check(send(1080,495)&&!send(1011,593),'wing hit and cooldown')
      s.frame(23950);second.frame(23950)
      check(!same(wings(),wings(second.layers.wind)),'instance isolation')
      check(!send(1011,593),'repeated reaction')
      s.frame(26900);second.frame(26900)
      check(same(wings(),wings(second.layers.wind)),'reaction recovery')
      second.destroy()
      s.frame(48000)
      check(send(1520,510,'down')&&!send(1520,510),'local air')
      s.frame(48450)
      check(!same(stillLeaf,leaf())&&same(calm,wings()),'local disturbance')
      s.frame(71000)
      check(same(stillLeaf,leaf()),'leaf recovery')
      s.pause()
      s.frame(13250)
      check(!send(1011,593)&&same(calm,wings()),'pause')
      s.resume()
      s.frame(13250,true)
      check(same(calm,wings())&&!send(1011,593),'reduced')
      s.frame(13250)
      check(same(open,wings()),'seek')
      s.configure({animated:false})
      check(same(calm,wings())&&!send(1011,593),'static')
      s.configure({animated:true,interactive:false})
      s.frame(23000)
      check(!send(1011,593)&&!send(1520,510),'disabled')
      s.configure({interactive:true})
      s.resize(390,844,2)
      s.frame(23000)
      check(wind.width===605&&wind.height===1308,'DPR')
      check(send(133,643,'down'),'portrait contact')
      s.resize(1672,941)
      s.frame(0,true)
      check(same(calm,wings()),'resize')
      s.setTheme('dark')
      await s.mounted
      check(!base.width&&!wind.width,'old layers')
      check(!same(calm,wings(s.layers.wind)),'night')
      const old=Object.values(s.layers)
      await s.setMotif('none')
      check(old.every(c=>!c.width&&!c.height&&!c.isConnected),'release')
      s.resize(0,0)
      await s.setMotif('butterfly')
      check(!host.querySelector('canvas'),'zero size')
      s.resize(768,1024)
      await s.mounted
      check(s.layers.wind.width===768&&s.layers.wind.height===1024,'restore size')
      s.destroy()
      check(!host.children.length&&!send(1280,875),'teardown')
      return 'PASS wind, 73 projected wing and contact samples, cooldown, recovery, switches, resize, concurrency, teardown'
    }"""), flush=True)

    page.emulate_media(reduced_motion='reduce')
    for app in ['vanilla', 'vue-consumer']:
        page.goto(f'http://127.0.0.1:5187/examples/{app}/', wait_until='networkidle')
        select = page.get_by_role('combobox', name='意象')
        expect(select.locator('option[value="butterfly"]')).to_have_text('蝶入花间')
        select.select_option('butterfly')
        for theme in ['light', 'dark']:
            if theme == 'dark':
                page.get_by_role('button', name='夜色').click()
            for w, h in [(1672, 941), (768, 1024), (390, 844), (320, 568), (844, 390)]:
                page.set_viewport_size(dict(width=w, height=h))
                page.wait_for_function("""() => {
                  const c=document.querySelector('[data-motif="butterfly"] canvas:last-child')
                  return c&&c.width===innerWidth&&c.height===innerHeight&&
                    c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)
                }""")
                expect(page.locator('canvas')).to_have_count(2)
                if app == 'vue-consumer':
                    assert page.evaluate("""() => {
                      const c=document.querySelector('.ink-verse canvas:last-child').getContext('2d')
                      return ['h1','form'].every(selector=>{
                        const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
                        return !c.getImageData(x,y,width,height).data.some(Boolean)
                      })
                    }"""), (app, theme, w)
                page.screenshot(path=out/f'{app}-{w}-{theme}.png')
        page.evaluate("window.oldLayers=[...document.querySelectorAll('canvas')]")
        select.select_option('boat')
        expect(page.locator('[data-motif="boat"] canvas').first).to_be_visible()
        assert page.evaluate("oldLayers.every(c=>!c.isConnected&&!c.width)")
    assert not errors, errors
    print('PASS both galleries, day/night, greeting and form clearance, replacement', browser.version)
    browser.close()


