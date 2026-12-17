"""Run after pnpm build, with Vite on 5187 and the project root served on 5188."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path('test-results/dragonfly-lotus')
out.mkdir(parents=True, exist_ok=True)
motif = 'dragonfly-lotus'
errors = []


def expose_vanilla(route):
    # The native example keeps its InkVerse instance private. Expose it only in this test.
    response = route.fetch()
    route.fulfill(response=response, body=response.text() + '\nwindow.testScene = scene;\n')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=dict(width=1920, height=945), has_touch=True)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5188/scripts/harness.html')
    print(page.evaluate("""async motif => {
      const {ControlledVerse} = await import('/dist/adapter.js')
      const {motifs} = await import('/dist/index.js')
      function check(ok, label) { if (!ok) throw Error(label) }
      check(motifs.find(m => m.id === motif)?.name === '蜻蜓点水', 'registration')
      const container = document.querySelector('main')
      const s = new ControlledVerse({container, motif, background:'transparent', interactive:true})
      s.resize(1920,945)
      await s.ready
      const {base,water,wind} = s.layers
      check(getComputedStyle(container.firstElementChild).backgroundColor === 'rgba(0, 0, 0, 0)', 'paper')
      for (const c of [base,water,wind])
        check(!c.getContext('2d').getImageData(0,0,1920,260).data.some(Boolean), 'clear sky')
      const ctx = wind.getContext('2d'), draw = ctx.drawImage.bind(ctx)
      const sample = (x,y,w,h) => ctx.getImageData(x,y,w,h).data
      const same = (a,b) => a.every((v,i) => v===b[i])
      const wings = () => sample(1240,420,380,180)
      const plumes = () => sample(320,570,210,78)
      const foot = () => sample(0,919,270,26)
      const ink = base.toDataURL(), rest = wind.toDataURL(), folded = wings()
      const tuft = plumes(), ground = foot()
      check(tuft.some(Boolean) && ground.some(Boolean), 'visible reeds')
      const roots = []
      ctx.drawImage = (...args) => {
        const {e,f} = ctx.getTransform()
        if (e > wind.width/2) roots.push([e,f])
        draw(...args)
      }
      const stamps = ms => {
        roots.length = 0
        s.frame(ms)
        return JSON.stringify(roots)
      }
      check(stamps(2100) === '[]' && same(wings(),folded), 'no wing redraw at rest')
      check(!same(plumes(),tuft) && same(foot(),ground), 'sway with a fixed root')
      const plume = plumes()
      s.frame(6400)
      check(!same(plumes(),plume) && same(foot(),ground), 'reed return')
      s.frame(0)
      check(wind.toDataURL()===rest, 'no reed trails')
      const anchors = stamps(2800)
      check(roots.length === 4 && new Set(roots.map(String)).size === 4, 'distinct wing roots')
      const mid = wings()
      check(stamps(3900) === anchors, 'roots at full lift')
      const peak = wings()
      check(!same(mid,folded) && !same(mid,peak) && !same(peak,folded), 'lift')
      check(stamps(4100) === '[]' && same(peak,wings()), 'hold')
      check(stamps(5100) === anchors && !same(peak,wings()), 'descent')
      const tap = (x,y,phase='down') => s.pointer({phase,x,y,dx:2,dy:3})
      for (const [x,y] of [[960,100],[225,483],[463,749],[731,798],[584,679],[1840,812],
                          [1428,534],[1439,579],[1400,625],[1358,806],[-2,735],[905,950]])
        check(!tap(x,y),'dry surface ' + x + ',' + y)
      for (const ms of [6650,13999,14000,14001]) {
        s.frame(ms)
        check(same(wings(),folded), 'wing seam ' + ms)
      }
      s.frame(17900)
      check(same(wings(),peak) && ink === base.toDataURL(), 'loop and stationary base')
      s.pause()
      s.frame(19000)
      check(rest === wind.toDataURL(), 'pause')
      s.resume()
      s.frame(3900)
      check(same(peak,wings()) && !same(tuft,plumes()), 'resume')
      s.frame(3900,true)
      check(rest === wind.toDataURL(), 'reduced')
      s.frame(3900)
      s.configure({animated:false})
      check(rest === wind.toDataURL(), 'motion off')
      s.configure({animated:true})
      const blank = water.toDataURL()
      const wet = (x,y,w,h) => water.getContext('2d').getImageData(x,y,w,h).data.some(Boolean)
      s.frame(7200)
      s.configure({interactive:false})
      check(!tap(960,770),'input disabled')
      s.configure({interactive:true})
      check(tap(960,770) && tap(1150,830),'two contacts')
      check(!tap(1050,710,'move') && !tap(1050,710,'up'),'motion throttling')
      s.frame(7550)
      check(wet(929,755,62,30) && wet(1120,815,60,30) && !wet(830,735,50,50),'contact centers')
      check(!tap(1151,830,'move') && tap(825,690,'move'),'move distance')
      s.frame(8300)
      check(wet(830,735,50,50) && wet(752,652,150,78),'expansion and hover')
      check(base.toDataURL() === ink && same(wings(),folded),'independent water')
      s.frame(10100)
      check(water.toDataURL() === blank,'fade')
      check(tap(579,750),'tap beside pad')
      s.frame(11100)
      check(!wet(485,732,55,31) && wet(637,710,63,70),'leaf occlusion')
      s.pause()
      check(!tap(950,700) && water.toDataURL() === blank,'paused water')
      s.resume()
      s.frame(11200,true)
      check(!tap(950,700) && water.toDataURL() === blank,'reduced water')
      s.frame(11300)
      s.resize(390,844,2)
      const mobile = sample(0,1108,221,82)
      s.frame(13200)
      check(mobile.some(Boolean) && !same(mobile,sample(0,1108,221,82)), 'mobile sway')
      check(!tap(254,557) && !tap(218,690) && !tap(110,706) && tap(155,781),'mobile masks')
      s.frame(13800)
      check(wet(165,1165,150,88),'DPR contact')
      for (const [w,h,d] of [[1920,945,1],[390,844,2],[320,568,1],[844,390,1],[1280,720,1]]) {
        s.resize(w,h,d)
        const {a,e,f} = ctx.getTransform()
        check(e-200*a > 0 && e+153*a < wind.width && f-85*a > 0 && f+311*a < wind.height,
          'tail, tips, waterline ' + w)
        const still = base.toDataURL()
        s.frame(3900)
        const origin = stamps(0)
        check(roots.length === 4, 'resting wings ' + w)
        for (let ms=2100; ms<=6700; ms+=40) {
          const pos = stamps(ms)
          check(pos === '[]' || pos === origin, 'root drift ' + w + ' at ' + ms)
        }
        check(still === base.toDataURL(), 'feet, tail, landscape ' + w)
      }
      s.destroy()
      check(!container.children.length && !base.width && !water.width && !wind.width, 'destroy')
      return 'PASS four roots, lift and loop, static base, transparency, water hit testing, overlap, occlusion, decay, DPR, pause, reduced motion'
    }""", motif), flush=True)

    page.route('**/examples/vanilla/main.ts*', expose_vanilla)
    page.emulate_media(reduced_motion='reduce')
    for app in ['vanilla', 'vue-consumer']:
        page.goto(f'http://127.0.0.1:5187/examples/{app}/', wait_until='networkidle')
        select = page.get_by_role('combobox', name='意象')
        expect(select.locator(f'option[value="{motif}"]')).to_have_text('蜻蜓点水')
        select.select_option(motif)
        loaded = """() => {
          const c = document.querySelector('[data-motif="dragonfly-lotus"] canvas:last-child')
          return c && c.width === innerWidth && c.height === innerHeight &&
            c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)
        }"""
        for theme in ['light', 'dark']:
            if theme == 'dark':
                page.get_by_role('button', name='夜色').click()
            for w, h in [(1920,945), (390,844), (844,390)]:
                page.set_viewport_size(dict(width=w, height=h))
                page.wait_for_function(loaded)
                expect(page.locator('canvas')).to_have_count(3)
                if app == 'vue-consumer':
                    assert page.evaluate("""() => [...document.querySelectorAll('h1,form')].every(el => {
                      const {x,y,width,height} = el.getBoundingClientRect()
                      return [...document.querySelectorAll('canvas')].every(c =>
                        !c.getContext('2d').getImageData(x,y,width,height).data.some(Boolean))
                    })"""), (theme, w)
                page.screenshot(path=out/f'{app}-{w}-{theme}.png')
        page.get_by_role('button', name='透明').click()
        page.wait_for_function("getComputedStyle(document.querySelector('.ink-verse')).backgroundColor === 'rgba(0, 0, 0, 0)'")
        page.set_viewport_size(dict(width=390, height=844))
        page.wait_for_function(loaded)
        page.emulate_media(reduced_motion='no-preference')
        if app == 'vanilla':
            page.get_by_role('button', name='交互').click()
        else:
            field = page.get_by_role('textbox')
            field.fill('蜻蜓点水')
            field.press('Control+a')
            assert field.evaluate('e => e.selectionEnd-e.selectionStart === 4')
            assert page.evaluate("!document.querySelectorAll('canvas')[1].getContext('2d').getImageData(0,0,390,844).data.some(Boolean)")
            field.press('Escape')
        page.touchscreen.tap(155,781)
        page.wait_for_function("document.querySelectorAll('canvas')[1].getContext('2d').getImageData(96,751,120,61).data.some(Boolean)")
        page.emulate_media(reduced_motion='reduce')
        save = "window.oldLayers = [...document.querySelectorAll('canvas')]"
        released = "oldLayers.length === 3 && oldLayers.every(c => !c.isConnected && !c.width && !c.height)"
        page.evaluate(save)
        select.select_option('boat')
        expect(page.locator('[data-motif="boat"] canvas').first).to_be_visible()
        assert page.evaluate(released)
        select.select_option(motif)
        page.wait_for_function(loaded)
        page.evaluate(save)
        page.evaluate("testScene.destroy()" if app == 'vanilla' else "document.querySelector('#app').__vue_app__.unmount()")
        expect(page.locator('.ink-verse')).to_have_count(0)
        assert page.evaluate(released)
        print('PASS', app, 'switch, themes, reduced motion, transparent, teardown', flush=True)
    assert not errors, errors
    browser.close()
