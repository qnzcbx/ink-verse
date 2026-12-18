"""Run after pnpm build:demo. Only the static output is served."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1] / 'dist-demo'
motifs = 'boat mountain bamboo fish lotus-rain lotus-fish horse shrimp pine-crane forest-deer peach-blossom reed-geese chrysanthemum-fence dragonfly-lotus snow-home orchid butterfly plum'.split()
errors = []
loaded = set()


def response(r):
    if r.status >= 400:
        errors.append((r.status, r.url))
    if '/assets/' in r.url:
        loaded.add(r.url.split('/')[-1])


def touch_flowers(page):
    return page.evaluate("""() => {
      const host = document.querySelector('.ink-verse').parentElement
      const r = host.querySelector('.ink-plum').getBoundingClientRect()
      for(let y = Math.max(0,r.top); y < Math.min(innerHeight,r.bottom); y+=5){
        for(let x=0; x<Math.min(r.right,innerWidth); x+=5){
          host.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y}))
          if(host.querySelector('.ink-plum-tint')) return true
        }
      }
      return false
    }""")


with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for vue in (False, True):
            page = browser.new_page(viewport=dict(width=1024, height=768))
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('requestfailed', lambda r: errors.append((r.url, r.failure)))
            page.on('response', response)
            path = 'examples/vue-consumer/' if vue else 'examples/vanilla/'
            page.goto(base + (path if vue else ''))
            page.wait_for_url(base + path)
            page.wait_for_load_state('networkidle')
            assert page.locator('option').count() == len(motifs)
            for key, label in [('lotus-rain', '菡萏微雨'), ('bamboo', '疏竹曳影'), ('orchid', '幽兰听风'), ('butterfly', '蝶入花间'), ('pine-crane', '松鹤栖云'), ('forest-deer', '鹿隐幽林'), ('peach-blossom', '桃之夭夭'), ('chrysanthemum-fence', '东篱秋菊')]:
                expect(page.locator(f'option[value="{key}"]')).to_have_text(label)
            for name in motifs:
                page.get_by_role('combobox', name='意象').select_option(name)
                scene = page.locator(f'.ink-verse[data-motif="{name}"]')
                expect(scene.locator('canvas').first).to_be_visible()
                if name in ('bamboo', 'plum', 'horse', 'lotus-rain'):
                    scene.locator('[data-ready=true]').first.wait_for(state='attached')
                page.wait_for_function("""() => [...document.querySelectorAll('canvas')].some(c=>{
                  const probe=document.createElement('canvas')
                  probe.width=probe.height=64
                  const ctx=probe.getContext('2d')
                  ctx.drawImage(c,0,0,64,64)
                  return ctx.getImageData(0,0,64,64).data.some((v,i)=>i%4===3&&v)
                })""")
            before = scene.evaluate('e=>getComputedStyle(e).backgroundColor')
            page.get_by_role('button', name='夜色').click()
            expect(scene).not_to_have_css('background-color', before)
            scene.locator('.ink-plum[data-ready=true]').wait_for()
            toggle = page.get_by_role('button', name='交互')
            if vue:
                toggle.click()
                page.locator('input').fill('静态预览')
                page.locator('input').press('Enter')
                expect(page.locator('output')).to_contain_text('静态预览')
            else:
                expect(page.locator('output')).to_be_empty()
            assert not touch_flowers(page)
            toggle.click()
            assert touch_flowers(page)
            print('PASS', path, len(motifs), 'motifs, theme, interaction')
            page.close()
        assets = {f.name for f in (root / 'assets').iterdir()}
        print('browser assets', len(loaded), 'remaining', assets - loaded)
        for name in assets - loaded:
            assert p.request.new_context().get(base + 'assets/' + name).ok
        browser.close()
    server.shutdown()
assert not errors, errors
print('PASS static demo')

