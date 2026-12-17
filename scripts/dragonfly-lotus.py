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
    page = browser.new_page(viewport=dict(width=1920, height=945))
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
      const {base,wind} = s.layers
      check(getComputedStyle(container.firstElementChild).backgroundColor === 'rgba(0, 0, 0, 0)', 'paper')
      for (const c of [base,wind])
        check(!c.getContext('2d').getImageData(0,0,1920,260).data.some(Boolean), 'clear sky')
      const ink = base.toDataURL(), rest = wind.toDataURL()
      const ctx = wind.getContext('2d'), draw = ctx.drawImage.bind(ctx)
      const roots = []
      ctx.drawImage = (...args) => {
        const {e,f} = ctx.getTransform()
        roots.push([e,f])
        draw(...args)
      }
      const stamps = ms => {
        roots.length = 0
        s.frame(ms)
        return JSON.stringify(roots)
      }
      check(stamps(2100) === '[]', 'no redraw at rest')
      const anchors = stamps(2800)
      check(roots.length === 4 && new Set(roots.map(String)).size === 4, 'distinct wing roots')
      const mid = wind.toDataURL()
      check(stamps(3900) === anchors, 'roots at full lift')
      const peak = wind.toDataURL()
      check(new Set([mid,rest,peak]).size === 3, 'lift')
      check(stamps(4100) === '[]' && peak === wind.toDataURL(), 'hold')
      check(stamps(5100) === anchors && peak !== wind.toDataURL(), 'descent')
      check(!s.pointer({phase:'down',x:1428,y:520,dx:0,dy:0}), 'no contact')
      for (const ms of [6650,13999,14000,14001]) {
        s.frame(ms)
        check(wind.toDataURL() === rest, 'seam ' + ms)
      }
      s.frame(17900)
      check(wind.toDataURL() === peak && ink === base.toDataURL(), 'loop and stationary base')
      s.pause()
      s.frame(19000)
      check(rest === wind.toDataURL(), 'pause')
      s.resume()
      s.frame(3900)
      check(peak === wind.toDataURL(), 'resume')
      s.frame(3900,true)
      check(rest === wind.toDataURL(), 'reduced')
      s.frame(3900)
      s.configure({animated:false})
      check(rest === wind.toDataURL(), 'motion off')
      s.configure({animated:true})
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
      check(!container.children.length && !base.width && !wind.width, 'destroy')
      return 'PASS four fixed roots, lift, hold, descent, loop, static base, framing, transparency, pause, reduced motion'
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
                expect(page.locator('canvas')).to_have_count(2)
                if app == 'vue-consumer':
                    assert page.evaluate("""() => [...document.querySelectorAll('h1,form')].every(el => {
                      const {x,y,width,height} = el.getBoundingClientRect()
                      return [...document.querySelectorAll('canvas')].every(c =>
                        !c.getContext('2d').getImageData(x,y,width,height).data.some(Boolean))
                    })"""), (theme, w)
                page.screenshot(path=out/f'{app}-{w}-{theme}.png')
        page.get_by_role('button', name='透明').click()
        page.wait_for_function("getComputedStyle(document.querySelector('.ink-verse')).backgroundColor === 'rgba(0, 0, 0, 0)'")
        save = "window.oldLayers = [...document.querySelectorAll('canvas')]"
        released = "oldLayers.length === 2 && oldLayers.every(c => !c.isConnected && !c.width && !c.height)"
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
