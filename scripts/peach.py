"""After pnpm build, run against the static test server (5188) and Vite (5187)."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:5188/scripts/harness.html', wait_until='networkidle')
    print(page.evaluate("""async()=>{
      const {ControlledVerse}=await import('/dist/adapter.js')
      const {InkVerse,motifs}=await import('/dist/index.js')
      const id='peach-blossom', root=document.querySelector('main')
      function check(ok,msg){if(!ok)throw Error(msg)}
      check(motifs.find(m=>m.id===id)?.name==='桃之夭夭','registration')
      const old=window.requestAnimationFrame
      let raf=0
      window.requestAnimationFrame=cb=>{raf++;return old(cb)}
      const create=()=>{
        const s=new ControlledVerse({motif:id,interactive:true,container:root})
        s.resize(390,844,2)
        return s
      }
      const a=create(), b=create()
      await Promise.all([a.ready,b.ready])
      const {base,wind}=a.layers
      const hash=c=>c.toDataURL()
      const clear=c=>!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)
      const down=(x,y)=>a.pointer({phase:'down',x,y,dx:0,dy:0})
      const art=hash(base)
      check(base.width===605&&wind.width===605&&base!==b.layers.base&&art===hash(b.layers.base),'masters')
      a.frame(2600);b.frame(2600)
      const before=hash(wind)
      check(before===hash(b.layers.wind)&&!clear(wind),'determinism')
      a.pause();a.frame(3400);check(hash(wind)===before&&!down(48,127),'pause')
      a.resume();a.configure({interactive:false})
      check(!down(48,127),'disabled')
      a.configure({interactive:true})
      check(!down(383,490)&&down(48,127),'flower hit')
      a.frame(3160);b.frame(3160)
      check(hash(wind)!==hash(b.layers.wind)&&hash(base)===art,'local response')
      a.frame(4000,true)
      check(clear(wind)&&!down(48,127)&&hash(base)===art,'reduced')
      a.frame(4100);check(!clear(wind),'re-enable')
      a.configure({animated:false,background:'transparent'})
      check(clear(wind)&&hash(base)===art&&getComputedStyle(base.parentElement).backgroundColor==='rgba(0, 0, 0, 0)','still')
      a.resize(844,390,1.25)
      check(base===a.layers.base&&base.width===1055&&wind.height===488,'resize')
      a.setTheme('dark')
      await a.mounted
      check(!base.width&&clear(a.layers.wind)&&!clear(a.layers.base),'theme')
      a.destroy()
      check(hash(b.layers.base)===art&&!raf,'no scheduled frame or shared mutation')
      b.resize(0,0);check(!root.querySelector('canvas'),'zero')
      b.resize(390,844);await b.mounted
      for(let i=0;i<20;i++){
        const layers=b.layers
        await b.setMotif(i%2?id:'none')
        check(!Object.values(layers).some(c=>c.width||c.isConnected),'layer leak')
      }
      const pending=b.setMotif(id)
      b.destroy()
      check(await pending.catch(e=>e.name)==='AbortError'&&!root.children.length,'pending')
      window.requestAnimationFrame=old
      const s=window.scene=new InkVerse({container:root,motif:id,interactive:true})
      await s.ready
      return 'PASS peach controlled clock, DPR, multi-instance, motion, input, 20 switches and teardown'
    }"""))
    page.touchscreen.tap(48, 127)
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("!scene.raf")
    page.emulate_media(reduced_motion='no-preference')
    page.wait_for_function("!!scene.raf")
    page.evaluate("scene.destroy()")
    assert not page.locator('canvas').count()
    page.goto('http://127.0.0.1:5187/scripts/harness.html', wait_until='networkidle')
    print(page.evaluate("""async()=>{
      const load=n=>import('/src/core/motifs/peach/'+n+'.ts')
      const {onWater}=await load('stream')
      const {framing,local}=await load('layout')
      const {tree}=await load('tree'),{palette,sheet}=await load('brush'),{drift}=await load('drift')
      const p=palette(false),steps=tree(p)
      let step=steps.next()
      while(!step.done)step=steps.next()
      const {sources,canvas}=step.value
      if(onWater(160,578)||onWater(740,823)||onWater(1267,810)||onWater(592,913)||
          onWater(1060,753)||onWater(590,840)||onWater(395,881)||
          !onWater(430,904)||!onWater(1056,872))throw Error('land mask')
      // Empty the overhead branches to isolate waterborne motion. At full scale
      // screen and bank coordinates coincide, so each painted pixel can be checked.
      const channel=drift(framing(1672,941),[],p,canvas),ctx=sheet(1672,941)
      function current(ms,still=false){
        channel.frame(ctx,ms,still)
        const pixels=ctx.getImageData(0,820,1672,121).data
        let sum=0,count=0
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]>24){
          const x=(i>>2)%1672,y=820+Math.floor((i>>2)/1672)
          if(!onWater(x,y))throw Error('floating petal on land')
          if(x<550){sum+=x;count++}
        }
        return count?sum/count:0
      }
      const from=current(2000),to=current(6000)
      if(!(from>to+20&&to>380)||current(6300,true))throw Error('floating drift or reduced motion')
      for(let ms=7000;ms<23000;ms+=500)current(ms)
      let contacts=0
      for(const [w,h] of [[1672,941],[768,1024],[390,844],[844,390]]){
        const f=framing(w,h),motion=drift(f,sources,p,canvas)
        let hits=0
        for(let ms=0;ms<=90000;ms+=100){
          const active=motion.poses(ms)
          if(active.length>(w<500?7:16))throw Error('particle count')
          for(const item of active)if(item.wet>=0){
            if(!onWater(...local(f.land,item.x,item.y)))throw Error('dry ripple')
            if(item.wet<.1)hits++
          }
        }
        if(!hits)throw Error('no contact '+w)
        contacts+=hits
        motion.frame(sheet(w,h),3200,false)
        const q=motion.poses(3200).find(q=>q.wet<-2&&q.alpha>.4)
        if(!q||!motion.pointer({phase:'move',x:q.x,y:q.y,dx:12,dy:-7},3200))throw Error('gust')
        const natural=drift(f,sources,p,canvas).poses(3500).find(t=>t.id===q.id)
        if(motion.poses(3500).find(t=>t.id===q.id).x===natural.x)throw Error('no deflection')
      }
      return 'PASS water and gusts, '+contacts+' impacts over four simulated 90 s runs'
    }"""))
    assert not errors, errors
    browser.close()
