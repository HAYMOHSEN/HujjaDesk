import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
arg = sys.argv[1]
jobs = json.loads(Path(arg[1:]).read_text()) if arg.startswith('@') else json.loads(arg)
with sync_playwright() as p:
    b = p.chromium.launch()
    for j in jobs:
        pg = b.new_page(viewport={'width': j['w'], 'height': j['h']}, device_scale_factor=1)
        pg.set_content(j['html'])
        pg.wait_for_timeout(j.get('wait', 60))
        Path(j['out']).parent.mkdir(parents=True, exist_ok=True)
        pg.screenshot(path=j['out'], omit_background=j.get('transparent', True), clip={'x': 0, 'y': 0, 'width': j['w'], 'height': j['h']})
        pg.close()
    b.close()
