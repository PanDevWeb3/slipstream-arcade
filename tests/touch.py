"""Validate portrait drag, hold, tap, rotation, daily rollover and storage fallback."""
import json
import shutil

from playwright.sync_api import sync_playwright

if __package__:
    from .booth import CONTROL, OUT, ROOT
else:
    from booth import CONTROL, OUT, ROOT

CLOCK = """
const OriginalDate = Date;
let overrideDay = OriginalDate.parse('2026-12-24T23:55:00Z');
window.Date = class extends OriginalDate {
  constructor(...args) { if (args.length) super(...args); else super(overrideDay); }
  static now() { return overrideDay; }
};
window.tomorrow = () => {overrideDay+=86400000};
"""


def exercise(browser):
    url = 'http://localhost:4173/'
    html = ROOT / 'build/index.html'
    decks = json.loads(html.read_text(encoding='utf-8').split('const DECKS = ')[1].split(';')[0])
    phone = {'width': 390, 'height': 844}
    c = browser.new_context(viewport=phone, has_touch=True, is_mobile=True, device_scale_factor=2,
                            locale='zh-CN', offline=True, timezone_id='UTC', reduced_motion='reduce')
    errors = []
    c.on('weberror', lambda e: errors.append(str(e.error)))
    c.add_init_script(CONTROL + CLOCK)
    c.route(url, lambda r: r.fulfill(path=html, content_type='text/html'))
    page = c.new_page()
    page.set_default_timeout(12000)
    page.goto(url)
    js = page.evaluate
    dev = c.new_cdp_session(page)
    js('document.fonts.ready.then(()=>true)')
    assert '选择' in page.locator('h1').inner_text()
    assert js('matchMedia("(pointer:coarse)").matches')
    assert js('document.documentElement.scrollWidth <= innerWidth')

    def tap(action):
        page.locator('[data-act="' + action + '"]:visible').first.tap()

    def touch(event, x=0, y=0):
        points = [] if event == 'touchEnd' else [dict(x=x, y=y, id=1)]
        dev.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=points))

    def snap(tag):
        page.screenshot(path=OUT / ('touch-' + tag + '.png'))

    snap('home')
    tap('sound')
    tap('select-3')
    tap('start')
    js('pass(2200)')
    box = page.locator('#field').bounding_box()
    width, height = box['width'], box['height']
    today = js('Math.floor(Date.now()/86400000)%32')
    _, _, rx, ry, _ = decks[today][0][0]
    u = min(width, height) / 640
    scale = min((width - 66 * u) / 562, (height - 74 * u) / 760)
    rail_x = box['x'] + width * 0.5 + (rx - 0.5) * 562 * scale
    rail_y = box['y'] + (height - scale * 760) * 0.55 + ry * 760 * scale
    touch('touchStart', 180, 370)
    touch('touchMove', rail_x, rail_y)
    js('pass(60)')
    snap('bank')
    touch('touchEnd')
    js('pass(1300,250)')
    assert int(page.locator('#pts').inner_text()) > 0
    page.set_viewport_size({'width': 844, 'height': 390})
    js('pass(120)')
    snap('rotation')
    page.set_viewport_size(phone)
    js('pass(30100,500)')
    tap('next')
    js('pass(2200)')
    touch('touchStart', 221, 493)
    js('pass(240)')
    touch('touchEnd')
    js('pass(160)')
    snap('flight')
    js('pass(30400,500)')
    tap('next')
    js('pass(2200)')
    snap('hunt')
    for count in [3, 3, 4, 4, 5, 5, 6, 6]:
        js('pass(2300,460)')
        pos = box['x'] + width * (0.11 + 0.78 / (count - 1))
        page.touchscreen.tap(pos, box['y'] + height * 0.51)
        js('pass(1450,400)')
    snap('result')
    rows = js("JSON.parse(localStorage.getItem('ss4.scores')).rows")
    a, b, d = rows[3][0]['legs']
    assert a['clean'] and a['attempts'] == 1 and a['tall']
    assert len(b['events']) == 2 and b['events'][0][1] == 1 and b['events'][1][1] == 0
    assert d['attempts'] == 8 and all(x[1] == 1 for x in d['events'])
    tap('home')
    js('tomorrow();pass(2000,500)')
    tap('ranks')
    assert not page.locator('.row-score').count()
    tap('close')
    c.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw new Error('unavailable')}})")
    page.close()
    page = c.new_page()
    js = page.evaluate
    page.goto(url + '#bankshot')
    assert page.locator('[data-act="start"]').is_visible()
    tap('close')
    assert '仅本次' in page.locator('.foot-status').inner_text()
    tap('select-0')
    tap('start')
    js('pass(2200)')
    page.touchscreen.tap(rail_x, rail_y)
    js('pass(30100,500)')
    tap('home')
    tap('ranks')
    tap('tab-0')
    assert page.locator('.row-score').count() == 1
    tap('close')
    tap('cards')
    snap('cards')
    tap('sample')
    assert 'ACE' in page.locator('[data-act="start"]').inner_text()
    snap('duel')
    tap('close')
    assert not errors, errors
    c.close()
    print("Passed Chinese touch relay, rotation, rollover, URL launch and storage fallback.")


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        app = p.chromium.launch(executable_path=shutil.which('chromium'))
        exercise(app)
        app.close()
