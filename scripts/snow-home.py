"""Run after pnpm build, with Vite on 5187 and the project root served on 5188."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path('test-results/snow-home')
out.mkdir(parents=True, exist_ok=True)
motif = 'snow-home'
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
      check(motifs.find(m => m.id === motif)?.name === '雪夜归庐', 'registration')
      const container = document.querySelector('main')
      const s = new ControlledVerse({container, motif, background:'transparent', interactive:true})
      s.resize(1920,945)
      await s.ready
      const {base,front,wind} = s.layers
      const pixel = (canvas,x,y,w=1,h=1) => canvas.getContext('2d').getImageData(x,y,w,h).data
      const empty = (canvas,...box) => !pixel(canvas,...box).some(Boolean)
      const root = container.querySelector('.ink-verse')
      check(getComputedStyle(root).backgroundColor === 'rgba(0, 0, 0, 0)', 'transparent host')
      check(empty(base,620,0,500,420) && !empty(base,730,829,150,110),'transparent sky and snow')
      const drawing=base.toDataURL()
      s.configure({background:'paper'})
      check(pixel(base,960,70)[3]===255,'paper sky')
      s.configure({background:'transparent'})
      check(base.toDataURL()===drawing,'sky toggle without recomposition drift')
      const snapshot = () => [wind.toDataURL(),front.toDataURL()]
      const initial=snapshot()
      s.frame(1680)
      const moving=snapshot()
      check(moving.every((v,i)=>v!==initial[i]) && drawing===base.toDataURL(),'snow and lamp only')
      check(empty(front,0,0,1170,945) && !empty(front,1520,525,86,82),'local light')
      s.pause()
      s.frame(3900)
      check(snapshot().every((v,i)=>v===moving[i]),'pause')
      s.resume()
      s.frame(4000,true)
      check(snapshot().every((v,i)=>v===initial[i]),'still')
      const sweep = (phase='move') => s.pointer({phase,x:950,y:340,dx:23,dy:17})
      check(!sweep(),'no touch during reduced motion')
      s.configure({animated:false})
      s.frame(4400)
      check(snapshot().every((v,i)=>v===initial[i]),'animation off')
      s.configure({animated:true,interactive:false})
      check(!sweep(),'interaction off')
      s.configure({interactive:true})
      check(!sweep('down'),'no burst')
      // Compare the same clock with an untouched instance, including final recovery.
      const b = new ControlledVerse({container,motif,background:'transparent'})
      b.resize(1920,945);await b.ready
      const control = b.layers.wind
      check(control!==wind,'isolated instances')
      for (const ms of [4550,4650,4750,4850]) {
        s.frame(ms)
        check(sweep() && !sweep(),'gust throttle')
      }
      s.frame(5120); b.frame(5120)
      check(wind.toDataURL()!==control.toDataURL(), 'nearby flakes')
      const left=pixel(wind,0,0,650,560), other=pixel(control,0,0,650,560)
      check(left.every((v,i)=>v===other[i]),'local gust')
      s.frame(6460); b.frame(6460)
      check(wind.toDataURL()===control.toDataURL() && drawing===base.toDataURL(),'air recovery, still traveller')
      b.destroy()
      for(const [w,h,d] of [[1672,941,1],[1280,720,1],[844,390,1],[768,1024,1],[390,844,2],[320,568,1]]) {
        s.resize(w,h,d)
        s.frame(3100,true)
        const {a,e,f}=front.getContext('2d').getTransform()
        check(e-181*a>0 && e+43*a<front.width && f-43*a>0 && f+181*a<front.height, 'gate '+w)
        check(!empty(front,e-6*a,f-7*a,12*a,14*a),'lamp '+w)
        check(!empty(base,e-69*a,f+37*a,16*a,60*a),'shoulders '+w)
        check(empty(base,Math.floor(base.width*.36),0,Math.floor(base.width*.28),Math.floor(base.height*.36)),'sky '+w)
      }
      s.resize(0,0)
      check(!root.children.length && !base.width && !wind.width && !front.width,'zero')
      s.resize(390,844)
      await s.setMotif(motif)
      const retired=Object.values(s.layers)
      s.destroy()
      check(!container.children.length && retired.every(c=>!c.width),'release')
      return 'PASS cache, scene layers, still, gusts, recovery, transparency, framing and release'
    }""", motif), flush=True)

    page.reload()
    print(page.evaluate("""async motif => {
      const {ControlledVerse} = await import('/dist/adapter.js')
      const container = document.querySelector('main')
      let start, ended = 0
      const started = new Promise(resolve => start = resolve)
      window.Worker = class extends Worker {
        constructor(...args) { super(...args); start() }
        terminate() { ended++; super.terminate() }
      }
      const make = () => {
        const s = new ControlledVerse({container, motif, theme:'dark'})
        s.resize(768,1024)
        return s
      }
      const pending = make()
      await started
      pending.destroy()
      if (ended !== 1 || container.children.length) throw Error('pending worker')
      window.Worker = undefined
      const fallback = make()
      await fallback.ready
      const {base,front} = fallback.layers
      if (!base.getContext('2d').getImageData(250,50,1,1).data[3] ||
          !front.getContext('2d').getImageData(0,0,768,1024).data.some(Boolean))
        throw Error('fallback')
      fallback.destroy()
      if (base.width || front.width || container.children.length) throw Error('fallback teardown')
      return 'PASS cancel pending worker and redraw without Worker'
    }""", motif), flush=True)

    page.route('**/examples/vanilla/main.ts*', expose_vanilla)
    page.emulate_media(reduced_motion='reduce')
    for app in ['vanilla', 'vue-consumer']:
        page.goto(f'http://127.0.0.1:5187/examples/{app}/', wait_until='networkidle')
        select = page.get_by_role('combobox', name='意象')
        expect(select.locator(f'option[value="{motif}"]')).to_have_text('雪夜归庐')
        select.select_option(motif)
        loaded = """() => {
          const c = document.querySelector('[data-motif="snow-home"] canvas:last-child')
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
            field.fill('雪夜归庐')
            field.press('Control+a')
            assert field.evaluate('e => e.selectionEnd-e.selectionStart === 4')
            field.press('Escape')
        page.touchscreen.tap(168,665)
        page.mouse.move(110,515)
        page.mouse.move(270,585,steps=8)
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
