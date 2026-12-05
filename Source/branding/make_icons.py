import json, subprocess, sys, base64
from pathlib import Path
from PIL import Image
B = Path('/home/claude/work/brand'); APP = Path('/home/claude/work/app')
mark = (B/'mark.svg').read_text(); glyph = (B/'glyph.svg').read_text()
def page(svg, w, h, size=None, bg='transparent', pad=0):
    s = size or min(w, h)
    return f"""<html><body style="margin:0;background:{bg};width:{w}px;height:{h}px;display:grid;place-items:center;overflow:hidden">
    <div style="width:{s}px;height:{s}px">{svg.replace('<svg ', f'<svg width="{s}" height="{s}" ')}</div></body></html>"""
jobs = []
# master PNGs of the full mark
for s in [16, 20, 24, 30, 32, 36, 40, 44, 48, 60, 64, 72, 96, 128, 150, 256, 300, 512, 1024]:
    jobs.append({'w': s, 'h': s, 'html': page(mark, s, s), 'out': str(B/'out'/f'icon-{s}.png')})
# manifest tiles (unscaled names used by electron-builder appx)
tiles = {
  'StoreLogo.png': (50, 50, 50), 'Square44x44Logo.png': (44, 44, 44), 'SmallTile.png': (71, 71, 52),
  'Square150x150Logo.png': (150, 150, 96), 'Wide310x150Logo.png': (310, 150, 96), 'LargeTile.png': (310, 310, 190),
}
for name, (w, h, s) in tiles.items():
    jobs.append({'w': w, 'h': h, 'html': page(mark, w, h, s), 'out': str(B/'tiles'/name)})
# transparent glyph (no tile background)
for s in [256, 512, 1024]:
    jobs.append({'w': s, 'h': s, 'html': page(glyph, s, s), 'out': str(B/'out'/f'glyph-{s}.png')})
subprocess.run([sys.executable, str(B/'render.py'), json.dumps(jobs)], check=True)
# ICO (multi-resolution)
imgs = [Image.open(B/'out'/f'icon-{s}.png').convert('RGBA') for s in [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]]
imgs[-1].save(B/'out'/'icon.ico', sizes=[im.size for im in imgs], append_images=imgs[:-1])
print('done')
