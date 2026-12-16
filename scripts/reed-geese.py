"""Serve the repository on 5188 after pnpm build, and Vite on 5187."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path('test-results/reed-geese')
out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width': 1672, 'height': 941})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:5188/scripts/harness.html', wait_until='networkidle')
    print(page.evaluate("""async () => {
      const {ControlledVerse} = await import('/dist/adapter.js')
      const {motifs} = await import('/dist/index.js')
      const id = 'reed-geese'
      const check = (ok, msg) => { if (!ok) throw Error(msg) }
      check(motifs.find(m => m.id === id)?.name === '芦汀归雁', 'registration')
      const root = document.querySelector('main')
      const s = new ControlledVerse({container:root,motif:id,background:'transparent'})
      s.resize(1672,941)
      await s.ready
      const {base,wind} = s.layers
      const air = wind.getContext('2d')
      const still = base.toDataURL()
      const crop = (...rect) => air.getImageData(...rect).data
      const sky = () => crop(550,0,630,300)
      const plume = () => crop(0,250,385,380)
      const changed = (a,b) => a.some((v,i) => v!==b[i])
      s.frame(1000)
      const start = sky(), reed = plume()
      s.frame(1600)
      check(changed(start,sky()) && changed(reed,plume()), 'wings and reeds')
      check(still===base.toDataURL(), 'static landscape')
      s.frame(1000)
      const loop = wind.toDataURL()
      s.frame(85000)
      check(loop===wind.toDataURL(), 'cycle')
      s.pause()
      s.frame(12345)
      check(loop===wind.toDataURL(), 'pause')
      s.resume()
      // Track the flock anchors above the reeds throughout a full cycle.
      const translate = air.translate
      let anchors = [], reference
      air.translate = function(x,y) {
        if (y<280 && this.getTransform().a===1) anchors.push(x)
        translate.call(this,x,y)
      }
      for(let t=0;t<=84000;t+=500) {
        anchors=[]
        s.frame(t)
        reference ??= anchors.join(',')
        check(anchors.length===7 && anchors.join(',')===reference,'formation '+t)
        check(!crop(575,214,521,81).some((v,i)=>i%4===3 && v>24),'greeting '+t)
      }
      air.translate = translate
      s.frame(2000,true)
      const frozen = wind.toDataURL()
      s.frame(5000,true)
      check(frozen===wind.toDataURL() && sky().some(Boolean) && plume().some(Boolean),'reduced motion')
      check(!crop(550,300,600,120).some(Boolean),'quiet centre')
      s.resize(390,844,2)
      s.frame(1400,true)
      check(wind.height===Math.round(844*1.55),'DPR')
      check(crop(40,120,500,240).some(Boolean) && crop(0,900,280,350).some(Boolean),'mobile')
      await s.setMotif('none')
      check(!root.querySelector('canvas'),'detach')
      s.destroy()
      return 'PASS formation, wind, static bank, pause, loop, reduced motion, DPR and teardown'
    }"""), flush=True)
    page.emulate_media(reduced_motion='reduce')
    for app in ['vanilla', 'vue-consumer']:
        page.goto(f'http://127.0.0.1:5187/examples/{app}/', wait_until='networkidle')
        page.locator('select').select_option('reed-geese')
        page.wait_for_function("""() => {
          const c=document.querySelector('[data-motif="reed-geese"] canvas:last-child')
          return c && c.width===innerWidth && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)
        }""")
        for w, h in [(1672, 941), (390, 844), (320, 568), (844, 390)]:
            page.set_viewport_size(dict(width=w, height=h))
            page.wait_for_function("document.querySelector('canvas').width===innerWidth")
            for theme in ['light', 'dark']:
                button = page.locator('#night' if app == 'vanilla' else 'nav button:last-of-type')
                if (button.get_attribute('aria-pressed') == 'true') != (theme == 'dark'):
                    button.click()
                expect(button).to_have_attribute('aria-pressed', 'true' if theme == 'dark' else 'false')
                page.wait_for_function("""() => {
                  const c=document.querySelector('[data-motif="reed-geese"] canvas:last-child')
                  return c && c.width===innerWidth && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)
                }""")
                page.screenshot(path=out/f'{app}-{w}-{theme}.png')
        page.locator('select').select_option('boat')
        expect(page.locator('[data-motif="boat"]')).to_have_count(1)
    assert not errors, errors
    print('PASS gallery and Vue', browser.version)
    browser.close()
