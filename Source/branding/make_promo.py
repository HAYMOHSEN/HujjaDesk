import json, subprocess, sys, base64
from pathlib import Path
B = Path('/home/claude/work/brand'); P = Path('/home/claude/work/promo'); S = Path('/home/claude/work/shots')
FONTS = Path('/home/claude/work/app/src/renderer/fonts')
mark = (B/'mark.svg').read_text(); glyph = (B/'glyph.svg').read_text()
ranges = json.loads((FONTS/'ranges.json').read_text())
ff = ''.join(f"@font-face{{font-family:Plex;font-weight:{w};src:url('file://{FONTS}/ibm-plex-sans-arabic-{sub}-{w}-normal.woff2');unicode-range:{ranges[sub]}}}" for sub in ['arabic','latin'] for w in [400,500,600,700])
def b64(p): return 'data:image/png;base64,' + base64.b64encode(Path(p).read_bytes()).decode()
def svg(s, size): return s.replace('<svg ', f'<svg width="{size}" height="{size}" ', 1)
TXT = {
  'en': {'tag': 'Face the panel before the panel.', 'sub': 'Offline rehearsal for pitches, thesis defenses and proposals', 'dir': 'ltr',
         'pts': ['The hard questions, linked to each slide', 'Answer frameworks and a rehearsal timer', 'Arabic and English · nothing leaves your PC']},
  'ar': {'tag': 'واجه اللجنة قبل أن تواجهها', 'sub': 'تدرّب دون اتصال على العروض ومناقشات الرسائل والمقترحات', 'dir': 'rtl',
         'pts': ['الأسئلة الصعبة مرتبطة بكل شريحة', 'أطر للإجابة ومؤقت للتدريب', 'عربي وإنجليزي · لا يغادر شيء حاسوبك']},
}
BG = "background:radial-gradient(110% 80% at 85% 0%, #5a2a10 0%, #23160f 30%, #12141b 62%), #12141b;"
def base(w, h, body, extra_css=''):
    return f"""<html><head><style>{ff}
    *{{box-sizing:border-box}} body{{margin:0;width:{w}px;height:{h}px;overflow:hidden;font-family:Plex,sans-serif;color:#fff;{BG}}}
    .name{{font-weight:700;letter-spacing:-.02em;line-height:1}} .ar{{font-weight:600;color:#fdba74}}
    .shot{{border-radius:28px;box-shadow:0 40px 120px rgba(0,0,0,.6),0 0 0 2px rgba(255,255,255,.08);display:block}}
    .pt{{display:flex;gap:18px;align-items:center;color:#e7e9ee}} .pt i{{width:14px;height:14px;border-radius:50%;background:#f97316;flex:none}}
    {extra_css}</style></head><body>{body}</body></html>"""

def poster(lang):
    t = TXT[lang]; w, h = 1440, 2160
    shot = b64(S/lang/'02-question-detail.png')
    body = f"""<div dir="{t['dir']}" style="padding:120px 110px 0;height:100%;display:flex;flex-direction:column">
      <div style="display:flex;align-items:center;gap:40px">{svg(mark,200)}
        <div><div class="name" style="font-size:118px">HujjaDesk</div><div class="ar" style="font-size:58px;margin-top:14px">حُجّة دِسك</div></div></div>
      <div style="font-size:84px;font-weight:700;line-height:1.2;margin-top:100px;letter-spacing:-.01em">{t['tag']}</div>
      <div style="font-size:44px;color:#c9ccd3;margin-top:34px;line-height:1.45">{t['sub']}</div>
      <div style="margin-top:70px;display:grid;gap:26px;font-size:38px">{''.join(f'<div class="pt"><i></i>{p}</div>' for p in t['pts'])}</div>
      <div style="flex:1"></div>
      <img class="shot" src="{shot}" style="width:1560px;margin-bottom:-120px;{'margin-left:0' if lang=='en' else 'margin-right:0;align-self:flex-start'}">
    </div>"""
    return {'w': w, 'h': h, 'html': base(w, h, body), 'out': str(P/f'poster-art-1440x2160-{lang}.png'), 'transparent': False, 'wait': 400}

def box(lang):
    t = TXT[lang]; w = h = 2160
    shot = b64(S/lang/'02-question-detail.png')
    body = f"""<div dir="{t['dir']}" style="padding:150px 150px 0;height:100%;display:flex;flex-direction:column">
      <div style="display:flex;align-items:center;gap:48px">{svg(mark,240)}
        <div><div class="name" style="font-size:150px">HujjaDesk</div><div class="ar" style="font-size:70px;margin-top:16px">حُجّة دِسك</div></div></div>
      <div style="font-size:104px;font-weight:700;line-height:1.2;margin-top:110px">{t['tag']}</div>
      <div style="font-size:54px;color:#c9ccd3;margin-top:36px">{t['sub']}</div>
      <div style="flex:1"></div>
      <img class="shot" src="{shot}" style="width:1860px;margin-bottom:-90px">
    </div>"""
    return {'w': w, 'h': h, 'html': base(w, h, body), 'out': str(P/f'box-art-2160x2160-{lang}.png'), 'transparent': False, 'wait': 400}

def hero():
    # Super hero art: no text, no logo; calm lower-left for the Store's title overlay
    w, h = 3840, 2160
    def bubble(x, y, s, fill, op=1, rot=0, q=False):
        qm = '' if not q else '<path d="M88 116a24 24 0 1 1 34 21.8c-7 3.2-10 7.6-10 14.2v4" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round"/><circle cx="112" cy="176" r="10" fill="#fff"/>'
        return f'''<svg width="{s}" height="{s}" viewBox="0 0 256 256" style="position:absolute;left:{x}px;top:{y}px;opacity:{op};transform:rotate({rot}deg)">
          <path d="M60 72h104a32 32 0 0 1 32 32v54a32 32 0 0 1-32 32H96l-38 32v-32h2a32 32 0 0 1-32-32v-54a32 32 0 0 1 32-32z" fill="{fill}"/>{qm}</svg>'''
    ring = '''<svg width="1100" height="1100" viewBox="0 0 200 200" style="position:absolute;left:2500px;top:380px;opacity:.9">
      <circle cx="100" cy="100" r="84" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="10"/>
      <circle cx="100" cy="100" r="84" fill="none" stroke="#f97316" stroke-width="10" stroke-linecap="round" stroke-dasharray="528" stroke-dashoffset="150" transform="rotate(-90 100 100)"/></svg>'''
    body = f'''<div style="position:absolute;inset:0;background:radial-gradient(60% 70% at 78% 35%, rgba(249,115,22,.35), transparent 70%)"></div>
      {ring}
      {bubble(2000, 120, 900, 'url(#g)', 1, -6, True)}
      {bubble(2950, 1180, 620, '#3b4254', .95, 8)}
      {bubble(1650, 1050, 420, '#2a2f3c', .9, -12)}
      {bubble(3300, 200, 360, '#ff9a4a', .55, 14)}
      {bubble(1350, 300, 260, '#3b4254', .6, 10)}
      <svg width="0" height="0"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a4a"/><stop offset="1" stop-color="#d9480f"/></linearGradient></defs></svg>
      <div style="position:absolute;inset:0;background:linear-gradient(28deg, rgba(10,11,15,.95) 22%, rgba(10,11,15,.55) 42%, transparent 62%)"></div>'''
    return {'w': w, 'h': h, 'html': base(w, h, body), 'out': str(P/'super-hero-art-3840x2160.png'), 'transparent': False, 'wait': 300}

def feature(lang):
    t = TXT[lang]; w, h = 1200, 630
    shot = b64(S/lang/'03-figures-mismatch.png')
    side = 'left' if lang == 'en' else 'right'
    body = f"""<div dir="{t['dir']}" style="position:absolute;top:70px;{side}:70px;width:560px">
      <div style="display:flex;align-items:center;gap:22px">{svg(mark,96)}<div><div class="name" style="font-size:56px">HujjaDesk</div><div class="ar" style="font-size:28px;margin-top:6px">حُجّة دِسك</div></div></div>
      <div style="font-size:44px;font-weight:700;line-height:1.25;margin-top:44px">{t['tag']}</div>
      <div style="font-size:22px;color:#c9ccd3;margin-top:18px;line-height:1.5">{t['sub']}</div></div>
      <img class="shot" src="{shot}" style="position:absolute;top:120px;{'left' if lang=='en' else 'right'}:660px;width:960px;border-radius:16px">"""
    return {'w': w, 'h': h, 'html': base(w, h, body), 'out': str(P/f'feature-graphic-1200x630-{lang}.png'), 'transparent': False, 'wait': 300}

def lockup(bg, fg, out, w=1600, h=520):
    body = f"""<div style="width:{w}px;height:{h}px;background:{bg};display:flex;align-items:center;gap:56px;padding:0 90px">{svg(mark,300)}
      <div><div class="name" style="font-size:140px;color:{fg}">HujjaDesk</div><div style="font-size:64px;font-weight:600;color:#ea580c;margin-top:16px">حُجّة دِسك</div></div></div>"""
    html = base(w, h, body).replace(BG, 'background:transparent;')
    return {'w': w, 'h': h, 'html': html, 'out': str(P/out), 'transparent': bg == 'transparent'}

jobs = [poster('en'), poster('ar'), box('en'), box('ar'), hero(), feature('en'), feature('ar'),
        lockup('#ffffff', '#151821', 'logo-light-bg-1600x520.png'), lockup('#12141b', '#ffffff', 'logo-dark-bg-1600x520.png'),
        lockup('transparent', '#151821', 'logo-transparent-1600x520.png')]
(P/'jobs.json').write_text(json.dumps(jobs))
subprocess.run([sys.executable, str(B/'render.py'), '@' + str(P/'jobs.json')], check=True)
print('ok')
