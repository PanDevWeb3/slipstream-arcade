"""Exercise the shipping HTML offline with Playwright, without backdoors in the game."""
import argparse
import json
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'reports'
CONTROL = """
if(location.hash !== '#board') {
  let now=0, q=[];
  performance.now=()=>now;
  window.requestAnimationFrame=fn=>q.push(fn);
  window.pass=(ms,step=100)=>{
    for(let n=0;n<ms;n+=step){
      now+=Math.min(step,ms-n);
      const list=q;q=[];
      list.forEach(fn=>fn(now));
    }
  };
  window.tap=(selector)=>document.querySelector(selector).click();
  window.byAction=action=>tap('[data-act="'+action+'"]');
  window.btn=(key)=>document.dispatchEvent(new KeyboardEvent('keydown',{key}));
}
"""


def exercise(browser, name, local_file, count):
    errors = []
    context = browser.new_context(viewport={'width': 1280, 'height': 800}, locale='en-US', timezone_id='UTC',
                                  offline=name != "webkit", accept_downloads=True)
    context.on('weberror', lambda error: errors.append(str(error.error)))
    context.add_init_script(CONTROL)
    page = context.new_page()
    page.set_default_timeout(9000)
    html = ROOT / 'build/index.html'
    url = html.as_uri() if local_file else 'http://localhost:4173/'
    if not local_file:
        context.route(url, lambda r: r.fulfill(path=html, content_type='text/html'))
    page.goto(url)
    js = page.evaluate
    js('document.fonts.ready.then(()=>true)')
    assert js('document.querySelectorAll(".poster").length') == 3
    assert js('[...document.images].every(i=>i.complete&&i.naturalWidth>0)')
    assert js('document.querySelector("#track").duration') > 56

    def snap(key, win=page):
        win.wait_for_timeout(300)
        win.screenshot(path=OUT / f'{name}-{key}.png', timeout=10000)

    def click(key):
        js('(k)=>byAction(k)', key)

    def record():
        return js('JSON.parse(localStorage.getItem("ss4.scores"))')

    with context.expect_page() as result:
        click('screen')
    screen = result.value
    screen.wait_for_load_state()
    screen.wait_for_selector('.spectator', state='attached')
    page.bring_to_front()
    click('sound')
    click('select-3')
    js('pass(800)')
    click('start')
    js('pass(2200)')
    # Use a real pointer with the bank angle derived from the current deck.
    deck = json.loads(html.read_text(encoding="utf-8").split('const DECKS = ')[1].split(';')[0])
    today = js("Math.floor(Date.now()/86400000)%32")
    _, _, rail_x, rail_y, _ = deck[today][0][0]
    box = page.locator('#field').bounding_box()
    factor = min(box['height'], box['width']) / 640
    scale = min((box['width'] - 66 * factor) / 1000, (box['height'] - 74 * factor) / 510)
    x = box['x'] + (box['width'] - scale * 1000) / 2 + rail_x * 1000 * scale
    y = box['y'] + (box['height'] - scale * 510) * .55 + rail_y * 510 * scale
    page.mouse.click(x, y)
    js('pass(1200)')
    assert js('Number(document.querySelector("#pts").textContent)') > 0
    snap('cast', screen)
    assert screen.locator('#mirror').count() == 1
    click('pause')
    old_time = page.locator('#secs').inner_text()
    js('pass(3000,300)')
    assert old_time == page.locator('#secs').inner_text()
    click('resume')
    js('pass(1600);pass(29000,500)')
    assert page.locator('.handoff').count()
    click('next')
    js('pass(2200)')
    for _ in range(30):
        page.keyboard.down('Space')
        js('pass(475,250)')
        page.keyboard.up('Space')
        js('pass(525,275)')
    assert page.locator('.handoff').count()
    js('pass(5200,250);pass(2200)')
    for _ in range(8):
        js("pass(2330,500);btn('1');pass(1420,500)")
    assert page.locator('.result').count()
    rows = record()['rows']
    assert rows[3][0]['score'] == sum(part['score'] for part in rows[3][0]['legs'])
    assert len(rows[3][0]['legs'][1]['events']) > 40
    assert rows[3][0]['legs'][2]['attempts'] == 8
    assert name and not errors, errors
    page.locator('#name').fill('J0Y')
    assert record()['rows'][3][0]['tag'] == 'J0Y'
    snap('result')
    snap('endboard', screen)
    with page.expect_download() as download:
        click('card')
    path = OUT / f'{name}-score.png'
    download.value.save_as(path)
    assert path.stat().st_size > 10000
    click('ranks')
    click('pin-0')
    assert record()['pins'][3]['tag'] == 'J0Y'
    snap('rank')
    click('tab-1')
    with page.expect_download() as download:
        click('savecard-0')
    solo_card = OUT / f'{name}-solo.png'
    download.value.save_as(solo_card)
    assert b'Slipstream\0' in solo_card.read_bytes()
    click('tab-3')
    with page.expect_download() as download:
        click('csv')
    assert 'J0Y' in download.value.path().read_text()
    click('replay-0')
    js('pass(91000,500)')
    assert page.locator('.ranks').count() == 1
    assert len(record()['rows'][3]) == 1
    click('close')
    click('home')
    page.reload()
    js('pass(100)')
    assert record()['pins'][3]['score'] == rows[3][0]['score']
    click('select-3')
    click('start')
    assert 'J0Y' in page.locator('#pace').inner_text()
    click('pause')
    js('pass(46000,500)')
    assert page.locator('#stage').is_hidden()
    click('lang')
    assert '选择' in page.locator('h1').inner_text()
    click('lang')
    click('ranks')
    click('reset')
    page.wait_for_timeout(1650)
    click('erase')
    assert record()['rows'] == [[], [], [], []]
    click('close')
    # The original board is gone. A PNG from the previous session carries
    # its own course and inputs across the reset without restoring any rows.
    click('cards')
    snap('cards')
    page.locator('#cardfile').set_input_files(path)
    page.wait_for_selector('.intro')
    assert 'J0Y' in page.locator('[data-act="start"]').inner_text()
    assert f"{rows[3][0]['score']:,}" in page.locator('[data-act="start"]').inner_text()
    click('start')
    js('pass(2200)')
    assert 'J0Y' in page.locator('#pace').inner_text()
    try:
        screen.wait_for_selector('.duel-target', timeout=10000)
    except Exception:
        print('Spectator diagnostics', screen.evaluate("[window.name, !!window.opener, document.body.innerText]"))
        print('Player diagnostics', js("[sessionStorage.getItem('ss4.screen'), document.body.innerText]"))
        print('Window errors', errors)
        raise
    page.mouse.click(x, y)
    js('pass(1200,300)')
    snap('duel', screen)
    js('pass(29300,450)')
    for _ in range(2):
        assert page.locator('.handoff').count()
        click('next')
        js('pass(2200); pass(30300,450)')
    assert 'Unranked' in page.locator('.result').inner_text()
    assert record()['rows'] == [[], [], [], []]
    page.locator('#name').fill('WIN')
    assert record()['rows'] == [[], [], [], []]
    click('again')
    assert 'J0Y' in page.locator('#pace').inner_text()
    click('pause')
    click('quit')
    click('cards')
    click('sample')
    assert 'ACE' in page.locator('[data-act="start"]').inner_text()
    click('start')
    js('pass(2200)')
    assert 'ACE' in page.locator('#pace').inner_text()
    js('pass(30500,450)')
    assert 'Unranked' in page.locator('.result').inner_text()
    assert record()['rows'] == [[], [], [], []]
    click('home')
    click('select-1')
    assert 'CPU' in page.locator('.intro').inner_text()
    click('close')
    screen.close()
    page.bring_to_front()
    for k in range(count):
        i = k % 3
        click(f'select-{i}')
        click('start')
        js('pass(2200)')
        if i == 2:
            js("pass(2300,500);btn('2');pass(28000,500)")
        elif i == 1:
            page.keyboard.down('Space')
            js('pass(850,250)')
            page.keyboard.up('Space')
            js('pass(29500,500)')
        else:
            page.mouse.click(x, y)
            js('pass(30500,500)')
        assert page.locator('.result').count() == 1, k
        if k % 2 == 0:
            js('pass(25500,500)')
        else:
            click('home')
        assert js('document.querySelectorAll(".poster").length') == 3
        assert page.locator('#stage').is_hidden()
        assert all(len(a) <= 10 for a in record()['rows'])
        assert not errors, errors
    print(name,
          'passed: artwork, audio, pointer, keyboard, scores, pin, broadcast, downloads, '
          'replay, PNG duel, persistence, reset,',
          count, 'consecutive rounds. Page errors:', errors)
    context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', choices=['chromium', 'firefox', 'webkit'], default='chromium')
    parser.add_argument('--rounds', type=int, default=12)
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        launcher = getattr(p, args.browser)
        b = launcher.launch(
            executable_path=shutil.which('chromium') if args.browser == 'chromium' else launcher.executable_path)
        exercise(b, args.browser, args.browser != 'chromium', args.rounds)
        b.close()
