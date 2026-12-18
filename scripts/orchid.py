"""After pnpm build, serve the repo on 5188 and Vite on 5187."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path('test-results/orchid')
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
      check(motifs.find(m=>m.id==='orchid')?.name==='幽兰听风','registration')
      const host=document.querySelector('main')
      const make=()=>{
        const s=new ControlledVerse({container:host,motif:'orchid',interactive:true,background:'transparent'})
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
      const {base,water,wind}=s.layers
      const pixels=(c,...args)=>c.getContext('2d').getImageData(...args).data
      const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
      const leaf=()=>pixels(wind,500,650,230,100)
      const flower=()=>pixels(wind,210,410,240,154)
      const rock=()=>pixels(wind,35,845,360,86)
      const wave=()=>pixels(water,1050,800,480,140).some(Boolean)
      const send=(x,y,phase='down',dx=0,dy=0)=>s.pointer({phase,x,y,dx,dy})
      check(getComputedStyle(host.firstElementChild).backgroundColor==='rgba(0, 0, 0, 0)','alpha')
      check(![base,water,wind].some(c=>pixels(c,0,0,1672,155).some(Boolean)),'sky')
      s.frame(19200)
      const calm=leaf(), bloom=flower(), root=rock(), hills=base.toDataURL()
      check([calm,bloom,root].every(a=>a.some(Boolean)),'blank details')
      s.frame(3420)
      const gust=leaf()
      check(!same(calm,gust)&&!same(bloom,flower())&&same(root,rock()),'wind')
      check(base.toDataURL()===hills,'stationary bank')
      s.frame(23420)
      check(same(gust,leaf()),'loop')
      // Compare the actual stem vertices to each flower stamp in the moving canvas.
      const ctx=wind.getContext('2d')
      let path,stems,stamps
      for(const key of ['beginPath','lineTo','stroke','drawImage']){
        const original=ctx[key]
        ctx[key]=function(...a){
          if(key==='beginPath')path=[]
          if(key==='lineTo')path.push(a)
          if(key==='stroke'&&path.length>6)stems.push(path)
          if(key==='drawImage'&&[110,108,45].includes(a[3])){
            const {e,f}=this.getTransform()
            stamps.push([e,f])
          }
          return original.apply(this,a)
        }
      }
      const meets=([x,y],points)=>points.some(([a,b])=>Math.hypot(x-a,y-b)<.001)
      for(let i=0;i<48;i++){
        stems=[];stamps=[]
        s.frame(100+i*389)
        check(stamps.length===3&&stamps.every((p,j)=>meets(p,stems[j])),'flower joint '+i)
        check(stems.slice(1,3).every(branch=>meets(branch[0],stems[0])),'branch joint '+i)
      }
      for(const key of ['beginPath','lineTo','stroke','drawImage'])delete ctx[key]
      s.frame(19200)
      for(const [x,y] of [[820,155],[294,883],[273,512],[1168,801],[1570,561],[995,826],[809,912]]){
        check(!send(x,y),'ripple outside water '+[x,y])
      }
      check(!send(1280,875,'move',30,5)&&!send(620,140,'move',10,3),'stray movement')
      check(send(548,704,'move',3,-27),'local air')
      s.frame(19600)
      check(!same(calm,leaf())&&same(bloom,flower())&&!wave(),'local deformation')
      second.frame(19600)
      check(same(calm,pixels(second.layers.wind,500,650,230,100)),'shared input')
      second.destroy()
      s.frame(39200)
      check(same(calm,leaf()),'recovery')
      check(send(1280,875),'water hit')
      s.frame(39900)
      check(wave(),'ripple visibility')
      s.pause()
      s.frame(45000)
      check(!send(1280,875)&&wave(),'pause')
      s.resume()
      s.frame(45000)
      check(!wave(),'ripple expiry')
      s.frame(3420,true)
      check(same(calm,leaf())&&!send(1280,875),'reduced')
      s.frame(3420)
      s.configure({animated:false})
      check(same(calm,leaf())&&!send(548,704,'move',3,-27),'static')
      s.configure({animated:true,interactive:false})
      check(!send(1280,875)&&!send(548,704,'move',3,-27),'disabled')
      s.configure({interactive:true})
      s.resize(390,844,2)
      s.frame(19200)
      check(wind.width===605&&wind.height===1308,'DPR')
      check(send(308,711,'move',3,-27),'portrait coordinates')
      s.resize(1672,941)
      s.frame(19200)
      check(same(calm,leaf()),'resize')
      s.setTheme('dark')
      await s.mounted
      check(!base.width&&!water.width&&!wind.width,'old layers')
      check(!same(bloom,pixels(s.layers.wind,210,410,240,154)),'night')
      const old=Object.values(s.layers)
      await s.setMotif('none')
      check(old.every(c=>!c.width&&!c.height&&!c.isConnected),'release')
      s.resize(0,0)
      await s.setMotif('orchid')
      check(!host.querySelector('canvas'),'zero size')
      s.resize(768,1024)
      await s.mounted
      check(s.layers.wind.width===768&&s.layers.wind.height===1024,'restore size')
      s.destroy()
      check(!host.children.length&&!send(1280,875),'teardown')
      return 'PASS wind, 48 joint samples, hit mask, recovery, switches, resize, concurrency, teardown'
    }"""), flush=True)

    page.emulate_media(reduced_motion='reduce')
    for app in ['vanilla', 'vue-consumer']:
        page.goto(f'http://127.0.0.1:5187/examples/{app}/', wait_until='networkidle')
        select = page.get_by_role('combobox', name='意象')
        expect(select.locator('option[value="orchid"]')).to_have_text('幽兰听风')
        select.select_option('orchid')
        for theme in ['light', 'dark']:
            if theme == 'dark':
                page.get_by_role('button', name='夜色').click()
            for w, h in [(1672, 941), (768, 1024), (390, 844), (320, 568), (844, 390)]:
                page.set_viewport_size(dict(width=w, height=h))
                page.wait_for_function("""() => {
                  const c=document.querySelector('[data-motif="orchid"] canvas:last-child')
                  return c&&c.width===innerWidth&&c.height===innerHeight&&
                    c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)
                }""")
                expect(page.locator('canvas')).to_have_count(3)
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
