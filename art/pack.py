"""描いた絵の余白を切り、軽くして public/art に置く。置く場所の一覧は src/ui/art.json"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image, ImageDraw
from props import JOBS, STYLE
from people import P, SEATED, SIT
from cats import COATS, LOOP, POSES

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
out = f'{root}/public/art'
os.makedirs(out, exist_ok=True)
boxes = {n: (j[0], j[1], j[2], j[3]) for n, j in JOBS.items()}
boxes |= {f'p-{w}': (20, -36, 104, 98) for w in P if w not in SEATED} | {f's-{w}': (20, -36, 104, 98) for w in SIT}
boxes |= {f'{c}-{m}': (0, -45, 260, 210) for c in COATS for m in ('normal', 'blink', 'relaxed', 'wary', 'asleep', 'normaltail', 'relaxedtail')}
boxes |= {f'{c}-{m}': (0, -65, 260, 250) for c in LOOP for m in POSES}
# 手術を済ませた、町の猫。耳の先を、桜の花びらの形に切る。値は、元の絵と、耳の先の位置
EAR = {'town-1': ('kijishiro', 'normal', 358, 34), 'town-2': ('chashiro', 'relaxed', 376, 127), 'town-3': ('sabi', 'normal', 358, 34)}
def tipped(cat, pose, x, y):
    im = Image.open(f'{src}/{cat}-{pose}tail.png').convert('RGBA')
    im.alpha_composite(Image.open(f'{src}/{cat}-{pose}.png').convert('RGBA'))
    a = im.getchannel('A')
    ImageDraw.Draw(a).polygon([(x - 13, y - 12), (x + 13, y - 12), (x - 1, y + 27)], fill=0)
    im.putalpha(a)
    return im
if os.path.exists(f'{src}/kijishiro-normal.png'):
    boxes |= {n: boxes[f'{c}-{m}'] for n, (c, m, *_) in EAR.items()}
# 描き直した絵だけを渡しても、ほかの絵の置き場所は残す
table, total = json.load(open(f'{root}/src/ui/art.json')), 0
for name, (cx, cy, w, h) in boxes.items():
    f = f'{src}/{name}.png'
    if name not in EAR and not os.path.exists(f):
        print('まだない:', name)
        continue
    im = tipped(*EAR[name]) if name in EAR else Image.open(f).convert('RGBA')
    k = im.width / w
    solid = name in ('ground', 'ground-spring', 'far')
    a = im.getchannel('A').point(lambda v: max(0, v - 10) * 255 // 245)
    if not solid:             # 右へ伸びる影が、枠の所で切れて見えないようにする
        v = np.asarray(a).astype(float)
        n = int(im.width * (.035 if name in ('home', 'loop-room') else .08 if name.split('-')[0] in STYLE else .13 if w > 70 else .06))
        v *= np.clip(np.arange(im.width)[::-1] / n, 0, 1) ** .8 if v[:, -3:].max() > 0 else 1
        a = Image.fromarray(v.astype('uint8'))
    im.putalpha(a)
    l, t, r, b = (0, 0, im.width, im.height) if solid else a.getbbox()
    if name.startswith('ground'):      # ふちを、遠くの絵へなじませる
        n = 70
        X = np.minimum(np.arange(im.width), np.arange(im.width)[::-1])
        Y = np.minimum(np.arange(im.height), np.arange(im.height)[::-1])
        q = np.clip(np.minimum(X[None], Y[:, None]) / n, 0, 1)
        im.putalpha(Image.fromarray((q * 255).astype('uint8')))
    if name == 'far':
        im = im.convert('RGB')
    im.crop((l, t, r, b)).save(f'{out}/{name}.webp', quality=55 if name in ('ground', 'ground-spring', 'far') else 78 if solid else 84, alpha_quality=80, method=6)
    total += os.path.getsize(f'{out}/{name}.webp')
    table[name] = [round(v, 2) for v in (cx - w / 2 + l / k, cy - h / 2 + t / k, (r - l) / k, (b - t) / k)]
json.dump(table, open(f'{root}/src/ui/art.json', 'w'), separators=(',', ':'))
print(len(table), '枚', round(total / 1e6, 2), 'MB')
