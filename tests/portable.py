"""Open a card on another day with an empty profile and no network access.

Pass the path of an exported Ghost Card or run tests/booth.py first.
"""
import argparse
import json
import shutil
import struct
import zlib
from pathlib import Path

from playwright.sync_api import sync_playwright

if __package__:
    from .booth import CONTROL, OUT, ROOT
    from .touch import CLOCK
else:
    from booth import CONTROL, OUT, ROOT
    from touch import CLOCK


def read_replay(png):
    """Independently verify PNG chunks with Python's standard library."""
    assert png[:8] == bytes([137, 80, 78, 71, 13, 10, 26, 10])
    assert len(png) > 33
    kind = None
    start = 8
    replay = None
    while start < len(png):
        size, kind = struct.unpack_from('>I4s', png, start)
        end = start + size + 8
        assert struct.unpack_from('>I', png, end)[0] == zlib.crc32(png[start + 4:end])
        payload = png[start + 8:end]
        if kind == b'tEXt' and payload.startswith(b'Slipstream\0'):
            replay = json.loads(payload.split(b'\0', 1)[1])
        start = end + 4
    assert kind == b'IEND' and replay
    return replay


def exercise(browser, path):
    data = path.read_bytes()
    record = read_replay(data)
    url = 'http://localhost:4173/'
    c = browser.new_context(viewport={'width': 1200, 'height': 760}, offline=True, locale='en-US',
                            timezone_id='UTC')
    errors = []
    c.on('weberror', lambda e: errors.append(str(e.error)))
    c.add_init_script(CONTROL + CLOCK)
    c.route(url, lambda r: r.fulfill(path=ROOT / 'build/index.html', content_type='text/html'))
    page = c.new_page()
    page.goto(url)
    js = page.evaluate
    if js('Math.floor(Date.now()/86400000)%32') == record['deck']:
        js('tomorrow();pass(2000,500)')
    assert js('Math.floor(Date.now()/86400000)%32') != record['deck']
    assert js("localStorage.getItem('ss4.scores')") is None
    # A damaged recording or an unrelated screenshot must not start a game.
    dummy = bytearray(data)
    dummy[dummy.index(b'Slipstream\0') + 14] ^= 1
    for payload in (bytes(dummy), b'not a card'):
        page.locator('#cardfile').set_input_files(dict(name='invalid.png', mimeType='image/png', buffer=payload))
        page.wait_for_selector('#toast', timeout=6000)
        assert page.locator('.intro').count() == 0
        js('pass(3000,500)')

    # Exercise the drop listener with the original, exported file.
    page.evaluate("document.body.insertAdjacentHTML('beforeend', '<input type=file hidden id=dropfile>')")
    page.locator('#dropfile').set_input_files(path)
    js("""() => {
      const dt = new DataTransfer();
      dt.items.add(document.getElementById('dropfile').files[0]);
      for (const type of ['dragover', 'drop']) document.body.dispatchEvent(
        new DragEvent(type, {dataTransfer: dt, bubbles: true, cancelable: true}));
    }""")
    page.wait_for_selector('.intro')
    title = page.locator('[data-act="start"]').inner_text()
    assert record['tag'] in title and f"{record['score']:,}" in title
    js("byAction('start');pass(2200)")
    assert record['tag'] in page.locator('#pace').inner_text()
    for i in range(len(record['legs'])):
        if i:
            js("byAction('next');pass(2200)")
        js('pass(30500,500)')
    assert 'Unranked' in page.locator('.result').inner_text()
    assert js("localStorage.getItem('ss4.scores')") is None
    js("byAction('home')")
    assert page.locator('.poster').count() == 3
    assert not errors, errors
    c.close()
    print('Portable replay verified on a different course day', path.name, record['tag'], record['score'])


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('paths', nargs='*', type=Path, default=[OUT / 'chromium-score.png'])
    with sync_playwright() as p:
        app = p.chromium.launch(executable_path=shutil.which('chromium'))
        for file_path in args.parse_args().paths:
            exercise(app, file_path)
        app.close()
