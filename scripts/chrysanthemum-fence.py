"""Run after pnpm build with the built project on 5188 and Vite on 5187."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path('test-results/chrysanthemum-fence')
out.mkdir(parents=True, exist_ok=True)
motif = 'chrysanthemum-fence'
sizes = [(1920, 945), (390, 844), (360, 800)]
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=dict(width=1920, height=945))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:5188/scripts/harness.html', wait_until='networkidle')
    print(page.evaluate("""async id => {
      const {ControlledVerse} = await import('/dist/adapter.js')
      const {motifs} = await import('/dist/index.js')
      function check(value, name) { if (!value) throw Error(name) }
      check(motifs.find(m=>m.id===id)?.name==='东篱秋菊','registration')
      const host=document.querySelector('main')
      const s=new ControlledVerse({container:host,motif:id,background:'transparent'})
      s.resize(1920,945)
      await s.ready
      const {base,wind}=s.layers
      const pixels=(c,...a)=>c.getContext('2d').getImageData(...a).data
      const compare=(a,b)=>a.every((v,i)=>v===b[i])
      const clear=(c,...a)=>!pixels(c,...a).some(Boolean)
      const bow=()=>pixels(wind,875,574,154,200)
      const gold=()=>pixels(wind,1320,313,350,257)
      const post=()=>pixels(wind,1802,466,98,220)
      const root=()=>pixels(wind,1395,887,30,21)
      check(!clear(base,1395,887,30,21),'root in static layer')
      const hills=base.toDataURL()
      const initial=wind.toDataURL()
      const flower=bow(), crown=gold(), wood=post(), foot=root()
      check(getComputedStyle(host.firstElementChild).backgroundColor==='rgba(0, 0, 0, 0)','background')
      check(clear(base,0,0,1920,210)&&clear(wind,0,0,1920,210),'transparent sky')
      check([flower,crown,wood,foot].every(a=>a.some(Boolean)),'empty crop')
      s.frame(2820)
      const bent=bow()
      check(!compare(bent,flower)&&!compare(crown,gold()),'two flowering stems')
      check(hills===base.toDataURL()&&compare(wood,post())&&compare(foot,root()),'stationary layers')
      s.pause()
      s.frame(4950)
      check(compare(bent,bow()),'pause')
      s.resume()
      for (const ms of [8500,9400,10000,17500,19960,20000,20040]) {
        s.frame(ms)
        check(wind.toDataURL()===initial,'rest or seam at '+ms)
      }
      s.frame(22820)
      check(compare(bent,bow()),'20 s loop')
      s.frame(22900,true)
      check(initial===wind.toDataURL(),'reduced motion')
      s.resize(390,844,2)
      check(wind.width===Math.round(390*1.55)&&wind.height===Math.round(844*1.55),'DPR')
      check(!clear(wind,32,1040,112,140)&&!clear(wind,470,1030,100,190),'mobile bow and rail')
      s.resize(1920,945)
      check(initial===wind.toDataURL(),'restore after resizing')
      await s.setMotif('none')
      check(!host.querySelector('canvas')&&!base.width&&!wind.width,'detach')
      await s.setMotif(id)
      s.destroy()
      check(!host.children.length,'destroy')
      return 'PASS registration, transparency, two stems, wood, roots, rest, cycle, pause, reduced motion, resize, teardown'
    }""", motif), flush=True)

    page.emulate_media(reduced_motion='reduce')
    for app in ['vanilla', 'vue-consumer']:
        page.goto(f'http://127.0.0.1:5187/examples/{app}/', wait_until='networkidle')
        select = page.get_by_role('combobox', name='意象')
        expect(select.locator(f'option[value="{motif}"]')).to_have_text('东篱秋菊')
        select.select_option(motif)
        for theme in ['light', 'dark']:
            if theme == 'dark':
                page.get_by_role('button', name='夜色').click()
            for w, h in sizes:
                page.set_viewport_size(dict(width=w, height=h))
                page.wait_for_function("""() => {
                  const c=document.querySelector('[data-motif="chrysanthemum-fence"] canvas:last-child')
                  return c&&c.width===innerWidth&&c.height===innerHeight&&
                    c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)
                }""")
                expect(page.locator('canvas')).to_have_count(2)
                if app == 'vue-consumer':
                    assert page.evaluate("""() => {
                      const c=document.querySelector('.ink-verse canvas:last-child').getContext('2d')
                      return ['h1','form'].every(selector=>{
                        const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
                        return !c.getImageData(x-6,y-6,width+12,height+12).data.some(Boolean)
                      })
                    }"""), (app, theme, w)
                page.screenshot(path=out/f'{app}-{w}-{theme}.png')
        page.evaluate("window.oldLayers=[...document.querySelectorAll('canvas')]")
        select.select_option('boat')
        expect(page.locator('[data-motif="boat"] canvas').first).to_be_visible()
        assert page.evaluate("oldLayers.every(c=>!c.isConnected&&!c.width)")
    assert not errors, errors
    print('PASS both selectors, day/night, greeting and form clearance, replacement', browser.version)
    browser.close()
