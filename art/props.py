"""部屋、家具、家、町の絵。python props.py 出力先 [名前 ...]。形の寸法は src/ui/view.ts と合わせてある"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

W, SPLIT, WALL = 170, 112, 74
WALLC = '#f6e3c0'


def pot(x, y, z, r, h, color='#c9745a'):
    m = mat(color, .7, bump=.1, scale=.6)
    tube(x, y, z, r * .72, r * .95, h * .82, m)
    tube(x, y, z + h * .78, r * 1.06, r * 1.08, h * .22, m)
    tube(x, y, z + h * .9, r * .9, r * .9, h * .11, mat('#4a3527', 1))


def books(x, y, z, w, along='x', deep=7, seed=0, h=9):
    rng = np.random.default_rng(seed)
    t = 0
    pal = ['#c8705c', '#6f9a94', '#dcb05c', '#8f86ad', '#f0e4cf', '#54707a', '#a8b98a']
    while t < w - 2.2:
        b = rng.uniform(1.7, 3)
        hh = h * rng.uniform(.72, 1)
        c = mat(pal[rng.integers(len(pal))], .7)
        if along == 'x':
            rbox(x + t, y - deep, z, b - .15, deep, hh, c, .25)
        else:
            rbox(x, y + t, z, deep, b - .15, hh, c, .25)
        t += b


def cup(x, y, z):
    c = mat('#fdfaf4', .25, coat=.6)
    tube(x, y, z, 3.0, 3.6, .7, c, bevel=.2)
    tube(x, y, z + .6, 1.5, 2.2, 3.2, c, bevel=.25)
    tube(x, y, z + 3.3, 1.8, 1.8, .55, mat('#7a4a2c', .2, coat=.8), bevel=.05)
    wire([(x + 1.9, y - 1.9 * 0, z + 3.1), (x + 3.4, y, z + 2.9), (x + 3.2, y, z + 1.6), (x + 1.7, y, z + 1.4)], .32, c)


def bush(x, y, z, r, color, n=1500, seed=0, squash=.85):
    """葉の集まり"""
    rng = np.random.default_rng(seed)
    lumps = [(np.array([0, 0, r * squash]), r)] + [(np.array([math.cos(a) * r * .55, math.sin(a) * r * .55, r * (squash + rng.uniform(-.35, .5))]), r * rng.uniform(.5, .68)) for a in np.arange(6) * 1.05 + rng.random()]
    base = np.array([x, y, z])
    ball(base + lumps[0][0], (r * .9,) * 3, mat('#ffffff', 1), seg=12)
    core = bpy.context.scene.collection.objects[-1]
    core.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*(srgb(color) * .35), 1)
    V, F, Cc = [], [], []
    for c, q in lumps:
        k = int(n * q * q / (r * r) / 2.2)
        d = rng.normal(size=(k, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        p = base + c + d * q * rng.uniform(.86, 1.08, (k, 1))
        nrm = d + rng.normal(0, .45, (k, 3))
        nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
        a = np.cross(nrm, rng.normal(size=(k, 3)))
        a /= np.linalg.norm(a, axis=1, keepdims=True)
        b = np.cross(nrm, a)
        s = r * .17 * rng.uniform(.7, 1.25, (k, 1)) * (13 / max(r, 13)) ** .3
        o = len(V) and sum(len(v) for v in V)
        V.append(np.stack([p - a * s, p - b * s * .55 + nrm * s * .15, p + a * s, p + b * s * .55 + nrm * s * .15], 1).reshape(-1, 3))
        F.append(np.arange(k * 4).reshape(-1, 4) + (o or 0))
        shade = (.72 + .5 * np.clip((p[:, 2:] - z) / (2 * r), 0, 1)) * rng.uniform(.8, 1.2, (k, 1))
        Cc.append(np.repeat(np.clip(srgb(color) * shade * [1, 1, .9], 0, 1), 4, 0))
    m = mat(attr=True, rough=.6)
    return mesh(np.concatenate(V), np.concatenate(F), m, np.concatenate(Cc), smooth=False)


def tree(x, y, r, tone=0, seed=0):
    h = r * 1.25
    bark = mat('#7d5a40', .95, bump=.6, scale=.8)
    v, f, n, near = blend([(cone((x, y, 0), (x, y, h + r * .5), r * .2, r * .12), 0, ''), (cone((x, y, 0), (x + r * .1, y, 1.2), r * .3, r * .2), r * .2, ''),
                           (cone((x, y, h * .7), (x + r * .4, y + r * .3, h * 1.25), r * .1, r * .06), r * .1, '')], r * .05)
    mesh(v, f, bark)
    bush(x, y, h * .72, r, ['#8fc083', '#aed073', '#77b192'][tone], 2600, seed)


def lit_glass(lit):
    if lit:
        return mat('#ffd98a', .3, emit=1.5)
    m = mat('#8fbccb', .08, coat=1, metal=.25)
    return m


def window(axis, x, y, z, w, h, lit, sill=True):
    """壁に付ける窓。axis='y' は y が一定の壁（左手前）、'x' は x が一定の壁（右手前）"""
    fr = mat('#fffaf0', .5)
    g = lit_glass(lit)
    B = (lambda a, z0, ww, hh, d, m, o=0: rbox(x + a, y + o, z + z0, ww, d, hh, m, .3)) if axis == 'y' else (lambda a, z0, ww, hh, d, m, o=0: rbox(x + o, y + a, z + z0, d, ww, hh, m, .3))
    B(0, 0, w, h, .5, g)
    for a, z0, ww, hh in ((-1.2, -1.2, w + 2.4, 1.6), (-1.2, h - .4, w + 2.4, 1.6), (-1.2, -1.2, 1.6, h + 2.4), (w - .4, -1.2, 1.6, h + 2.4), (w / 2 - .5, 0, 1, h), (0, h * .55, w, .8)):
        B(a, z0, ww, hh, 1.5, fr)
    if sill:
        B(-2, -2.3, w + 4, 1.4, 3, fr)


STYLE = {
    'miura': dict(at=(-148, 4), base=0, wall='#fbe6c8', roof='#cf6248', floor='#dfae7c', rug='#e9a48c', door='#7b5238'),
    'saeki': dict(at=(-148, -148), base=50, wall='#e8ecec', roof='#8b98a0', floor='#d3bb9c', rug='#7ea5b0', door='#51636b'),
    'mizuno': dict(at=(126, 250), base=0, wall='#eef3f5', roof='#4f7ba0', floor='#e0ceb2', rug='#a9c0c9', door='#9c7a5c'),
    'noda': dict(at=(4, -148), base=0, wall='#efdfc0', roof='#5f656f', floor='#c9bd78', rug='#b98a5a', door='#6d4b34'),
    'kataoka': dict(at=(250, 126), base=0, wall='#f7e5d6', roof='#4e8a69', floor='#d3a274', rug='#97b592', door='#a2583f'),
}


def lawn(x, y, w, h, z=0, seed=0, step=1.0, color='#9ccb78', bare=57):
    """芝。短い草を生やす"""
    rng = np.random.default_rng(seed)
    n = int(w * h * 1.1 * step)
    mesh([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], [(0, 1, 2, 3)], mat(color, 1, bump=.3, scale=.4), smooth=False)
    p = np.c_[rng.random(n) * w + x, rng.random(n) * h + y, np.full(n, z)]
    p = p[~((p[:, 0] > -1) & (p[:, 0] < bare) & (p[:, 1] > -1) & (p[:, 1] < bare))]
    grass(p, color, rng)


def grass(p, color, rng, L=2.4, thick=.32):
    n = len(p)
    lean = rng.normal(0, .5, (n, 3)) * L
    lean[:, 2] = 0
    hh = L * rng.uniform(.5, 1.2, (n, 1))
    pts = np.stack([p, p + [0, 0, 1] * hh * .6 + lean * .35, p + [0, 0, 1] * hh + lean], 1) * [1, -1, 1]
    hc = bpy.data.hair_curves.new('grass')
    hc.add_curves([3] * n)
    hc.attributes['position'].data.foreach_set('vector', pts.astype(np.float32).ravel())
    ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT')
    ra.data.foreach_set('value', np.tile(np.array([1, .8, .1]) * thick, n).astype(np.float32))
    patch = .92 + .16 * np.sin(p[:, 0] * .031 + np.sin(p[:, 1] * .023) * 2) * np.sin(p[:, 1] * .037 + 1)
    col = srgb(color) * (rng.uniform(.8, 1.25, (n, 1)) * patch[:, None]) * np.where(rng.random((n, 1)) < .12, [1.35, 1.1, .7], [1, 1, 1])
    at = hc.attributes.new('col', 'FLOAT_COLOR', 'CURVE')
    at.data.foreach_set('color', np.c_[np.clip(col, 0, 1), np.ones(n)].astype(np.float32).ravel())
    hc.materials.append(mat(attr=True, rough=.8))
    link(bpy.data.objects.new('grass', hc))


def flowers(x, y, w, h, n, colors, seed=0, z=0):
    rng = np.random.default_rng(seed)
    ms = [mat(c, .7) for c in colors]
    for i in range(n):
        a, b = x + rng.random() * w, y + rng.random() * h
        t = rng.uniform(3, 5.5)
        wire([(a, b, z), (a + .3, b, z + t)], .22, mat('#5c8f4c', .8))
        m = ms[rng.integers(len(ms))]
        for k in range(5):
            q = k * 1.257 + rng.random()
            ball((a + math.cos(q) * .85, b + math.sin(q) * .85, z + t), (.75, .75, .4), m, seg=6)
        ball((a, b, z + t + .3), (.55, .55, .5), mat('#f4cf58', .8), seg=6)


def fence(x, y, w, axis='x', color='#fffaf0', h=9):
    m = mat(color, .6)
    n = int(w / 5)
    for i in range(n + 1):
        a = i * w / n
        q = (x + a - .8, y - .5) if axis == 'x' else (x - .5, y + a - .8)
        rbox(*q, 0, 1.6 if axis == 'x' else 1, 1 if axis == 'x' else 1.6, h, m, .4)
    for z in (h * .35, h * .72):
        rbox(x, y - .9, z, w, .7, 1.3, m, .2) if axis == 'x' else rbox(x - .9, y, z, .7, w, 1.3, m, .2)


def house(name, state):
    c = STYLE[name]
    base, H, TOP = c['base'], 56, 38
    x = y = 0
    lit, op = state == 'lit', state == 'open'
    wall = mat(c['wall'], .9, bump=.35, scale=.5)
    trim = mat('#fffaf0', .6)
    stone = mat('#b9aea0', .9, bump=.4, scale=.5)
    top = base if op else base + TOP
    lawn(x - 13, y - 13, H + 28, H + 28, .2, 3, 1, '#a8d683')
    catcher(0)
    rbox(-1.2, -1.2, 0, H + 2.4, H + 2.4, .3 if op and not base else 3, stone, .2)
    if top:
        rbox(0, 0, 0, H, H, top, wall, .5)
    # 小道と戸
    tile = mat('#d9cdb8', .9, bump=.3, scale=.4)
    for i in range(3):
        rbox(H + 2.5 + i * 4.4, 13, 0, 3.8, 14, .9, tile, .4)
    if base or not op:
        dz = 20 if base else 25
        dm = wood(c['door'], .5, 'z', .7)
        rbox(H - .5, 11, 0, 2, 18, dz + 1.5, trim, .3)
        rbox(H + .6, 13, .5, 1.6, 14, dz - 1, dm, .3)
        rbox(H + 1.9, 15.5, dz * .56, .5, 9, dz * .28, lit_glass(lit), .1)
        ball((H + 2.8, 25, dz * .45), (.7, .7, .7), mat('#e6c36a', .25, metal=.8), seg=10)
        rbox(H, 9.5, dz + 1.5, 7, 21, 1.4, mat(c['roof'], .7), .4)
    if base:
        for z in ([0, 25] if True else []):
            for a in (8, 33):
                window('y', a, H, z + 8, 15, 11, lit and z == 25 and a == 8)
            window('x', H, 34, z + 8, 13, 11, lit and z == 25)
        rbox(-1, -1, 24, H + 2, H + 2, 1.6, trim, .3)
        # 外の階段の代わりの、つる草
        bush(H + 6, 44, 0, 5, '#6d9c62', 600, 4)
    if op:
        z = base
        rbox(-3, -3, z - 1.5, H + 3.6, H + 3.6, 1.7, trim, .3)
        for i in range(7):
            rbox(0, i * 8, z + .1, H, 7.85, .5, wood(c['floor'], .4, 'x', .82), .12)
        inner = mat(c['wall'], .95, bump=.12, scale=.4)
        rbox(-2.6, -2.6, z, 2.6, H + 2.6, TOP, inner, .3)
        rbox(-2.6, -2.6, z, H + 2.6, 2.6, TOP, inner, .3)
        for q in ((0, 0, z, .7, H, 3), (0, 0, z, H, .7, 3)):
            rbox(*q, trim, .15)
        rbox(-3, -3, z + TOP, 3.4, H + 3.4, 1.3, trim, .3)
        rbox(-3, -3, z + TOP, H + 3.4, 3.4, 1.3, trim, .3)
        window('x', 0, 18, z + 16, 20, 13, False)
        # たんす、鉢、本、絵
        wd = wood('#c99763', .45, 'x')
        rbox(24, 1, z, 24, 10, 13, wd, .5)
        for a in (0, 1):
            for b in (0, 1):
                rbox(25 + a * 11.3, 10.6, z + 1.2 + b * 5.8, 10.6, .9, 5.2, wood('#dcb07c', .45, 'x'), .25)
                ball((30.2 + a * 11.3, 11.9, z + 3.8 + b * 5.8), (.5, .5, .5), mat('#7a5236'), seg=8)
        pot(29, 6, z + 13, 2.7, 4.5)
        bush(29, 6, z + 16, 3.8, '#6d9c5c', 500, 2)
        books(36, 8.5, z + 13, 10, h=7, deep=5)
        rbox(30, .1, z + 24, 13, .8, 9, wood('#8d623f'), .2)
        rbox(31, .6, z + 25, 11, .5, 7, mat('#cfe0cf', .9), .1)
        rug = srgb(c['rug'])
        pile(31, 33, z + .7, 21, 21, lambda r, a: np.where((np.abs(r - .8) < .06)[:, None], srgb('#fff6e6'), rug), 26000, 1.5)
        # 椅子
        seat = cloth(c['rug'], .9)
        rbox(3, 40, z, 13, 13, 6, seat, 1.8, 4)
        rbox(3, 40, z + 4, 4, 13, 9, seat, 1.6, 4)
    elif base == 0:
        window('y', 8, H, 13, 20, 16, lit)
        window('y', 39, H, 16, 9, 11, lit)
        window('x', H, 38, 14, 10, 13, lit)
        # 花台
        rbox(7, H + 1.4, 8.2, 22, 3.4, 3, wood('#a87449'), .3)
        for i in range(6):
            bush(9.5 + i * 3.4, H + 3, 10.4, 1.7, ['#e98f86', '#f3c95f', '#f4efe2'][i % 3] if name != 'noda' else '#789f5c', 160, i)
        # 切妻の屋根。瓦を一枚ずつ重ねる
        mesh([[H, 0, TOP], [H, H, TOP], [H, H / 2, TOP + 22.5], [H - 1.5, 0, TOP], [H - 1.5, H, TOP], [H - 1.5, H / 2, TOP + 22.5]], [(0, 1, 2), (3, 5, 4)], wall, smooth=False)
        rng = np.random.default_rng(5)
        up, dn = TOP + 24, TOP - 5
        for s in (1, -1):
            run = H / 2 + 6
            ang = math.degrees(math.atan2(up - dn, run))
            L = math.hypot(up - dn, run)
            R = rot('x', -ang if s > 0 else ang)
            piv = np.array([0, H / 2, up])
            y0 = H / 2 if s > 0 else H / 2 - L
            rbox(-4.5, y0, up - 2.4, H + 9, L, 2.2, trim, .3, R=R, piv=piv)
            rows, cols = 8, 15
            for i in range(rows):
                for j in range(cols):
                    q = srgb(c['roof']) * rng.uniform(.84, 1.14)
                    m = mat('#ffffff', .65)
                    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*np.clip(q, 0, 1), 1)
                    w = (H + 10) / cols
                    a = L * i / rows
                    yy = H / 2 + a if s > 0 else H / 2 - a - L / rows - 1
                    tilt = R @ rot('x', 3.5 if s > 0 else -3.5)
                    rbox(-5 + j * w + (w / 2 if i % 2 else 0) * .0, yy, up + .1, w - .25, L / rows + 1, 1.3, m, .55, R=R, piv=piv)
        tubes = mat(c['roof'], .6)
        wire([(-5.5, H / 2, up + 1.4), (H + 5.5, H / 2, up + 1.4)], 1.7, tubes)
        rbox(14, 11, TOP + 8, 7, 7, 17, mat('#b98a72', .9, bump=.4, scale=.6), .4)
        rbox(13, 10, TOP + 24, 9, 9, 1.8, stone, .3)
        tube(H + .4 - .6, H / 2, TOP + 9, .1, .1, .1, trim)
    else:
        rbox(-2, -2, top, H + 4, H + 4, 2.2, trim, .4)
        rbox(3, 3, top + 1.4, H - 6, H - 6, 1, mat(c['roof'], .9, bump=.2, scale=.4), .2)
        for q in ((-2, -2, H + 4, 2.4), (-2, H - .4, H + 4, 2.4)):
            rbox(q[0], q[1], top, q[2], q[3], 5.5, trim, .4)
        for q in ((-2, -2, 2.4, H + 4), (H - .4, -2, 2.4, H + 4)):
            rbox(q[0], q[1], top, q[2], q[3], 5.5, trim, .4)
        rbox(14, 12, top + 2, 14, 12, 10, mat('#d5dcdf', .5), .5)
        tube(41, 17, top + 2, 6, 6, 11, mat('#c8d2d4', .4, metal=.3))
        for a in (8, 33):
            window('y', a, H, base + 10, 15, 16, lit)
        window('x', H, 34, base + 10, 13, 16, lit)
        rbox(6, H, base + 4, 45, 5, 1.2, trim, .3)
        for i in range(15):
            rbox(6.4 + i * 3.1, H + 4, base + 5, .8, .8, 6, trim, .2)
        rbox(6, H + 3.8, base + 10.6, 45, 1.2, 1, trim, .2)
    # それぞれの庭
    if name == 'miura':
        ball((H + 9, 46, 4.2), (4, 4, 4), mat('#f0bd48', .5), seg=16)
        rbox(H + 8, 46, 2, 2, 1, 1, mat('#f0bd48'), .2)
        flowers(-9, H + 5, 30, 6, 12, ['#ee8f84', '#fff3e4'], 1)
        fence(-12, H + 14, 52)
    if name == 'noda':
        tree(H + 8, 48, 8, 2, 8)
        for i, r in enumerate((5, 3.6)):
            ball((40 + i * 8, H + 7, r * .45), (r, r * .9, r * .75), mat('#a7a59c', .95, bump=.5, scale=.3))
    if name == 'kataoka':
        for n in range(4):
            pot(6 + n * 9, H + 7.5, 0, 3, 5.4)
            bush(6 + n * 9, H + 7.5, 4.4, 3.4, ['#ef9d95', '#f3cc62', '#d7a4d0', '#f6efe0'][n], 380, n)
        bush(H + 9, 46, 0, 6, '#6fa267', 900, 3)
    if name == 'mizuno':
        for i in range(5):
            bush(-6 + i * 11, H + 9, 0, 5, '#5f9470', 700, i, .7)
    if name == 'saeki':
        rbox(H + 6, 34, 6, 6, 6, 5, mat('#c9563f', .5, coat=.4), .8)
        rbox(H + 8.4, 36.4, 0, 1.2, 1.2, 6, mat('#5a4a40'), .1)


def floorboards(x, y, w, h, color, z=0):
    n = round(h / 11.3)
    rng = np.random.default_rng(int(y) + 1)
    for i in range(n):
        d = h / n
        cut = [0, *sorted(rng.uniform(.2, .8, 1) * w + (i % 2) * 14), w]
        for a, b in zip(cut, cut[1:]):
            q = srgb(color) * rng.uniform(.93, 1.07)
            hx = '#%02x%02x%02x' % tuple(int(255 * min(1, (1.055 * t ** (1 / 2.4) - .055))) for t in q)
            rbox(x + a, y + i * d, z - 1, b - a - .12, d - .12, 1, wood(hx, .38, 'x', .8), .18)


def home():
    wallm = mat(WALLC, .95, bump=.1, scale=.3)
    trim, brown = mat('#fffaf0', .55), wood('#a87449', .45, 'x')
    rbox(-6, -6, -8, W + 12, W + 12, 7, wood('#b98a5c', .6, 'x'), .8)
    rbox(-6, -6, -1.6, W + 12, W + 12, .7, wood('#e3c79a', .5, 'x'), .3)
    floorboards(0, 0, W, SPLIT, '#d29a64')
    # 店の予定地は、まだ土間
    rng = np.random.default_rng(2)
    for i in range(6):
        for j in range(2):
            rbox(i * 28.33, SPLIT + j * 29, -1, 28.2, 28.9, .85, mat(['#d8d1c2', '#d2cbbb', '#ddd6c8'][rng.integers(3)], .9, bump=.15, scale=.3), .2)
    # 壁。左の壁は窓を開けて、日が差すようにする
    for q in ((-5, -5, 0, 5, 35, WALL), (-5, 86, 0, 5, W - 86, WALL), (-5, 30, 0, 5, 56, 42), (-5, 30, 68, 5, 56, WALL - 68)):
        rbox(*q, wallm, 0)
    rbox(-5, -5, 0, W + 5, 5, WALL, wallm, 0)
    lower = mat('#fbf3e2', .7)
    for i in range(24):          # 腰壁
        if not 114 - 7 < i * 7.1 < 146:
            rbox(i * 7.1, 0, 0, 6.9, .8, 20, lower, .25)
        if i * 7.1 < 108:
            rbox(0, i * 7.1, 0, .8, 6.9, 20, lower, .25)
    rbox(0, 0, 20, 112, 1.6, 1.6, brown, .3)
    rbox(150, 0, 20, 20, 1.6, 1.6, brown, .3)
    rbox(0, 0, 20, 1.6, 108, 1.6, brown, .3)
    rbox(-5.5, -5.5, WALL, W + 6, 6.2, 1.8, trim, .4)
    rbox(-5.5, -5.5, WALL, 6.2, W + 6, 1.8, trim, .4)
    # 窓
    for y, w in ((28.5, 2.5), (85, 2.5), (57, 2)):
        rbox(-4, y, 41, 5, w, 28, trim, .3)
    for z in (40.5, 67):
        rbox(-4, 28.5, z, 5.6, 59, 2, trim, .3)
    for y in (31, 59):
        rbox(-3, y, 54, 1.4, 26, 1, trim, .2)
    sky = mat('#cfe9f3', .9, emit=.42)
    pane = rbox(-4.6, 30, 42, .3, 56, 26, sky, 0)
    pane.visible_shadow = False
    cur = mat('#e9967f', .95, bump=.2, scale=.6, sheen=.4)
    wire([(2.2, 19, 71.5), (2.2, 98, 71.5)], .7, brown)
    for a, b in ((20, 33), (84, 97)):
        n = 40
        v, f = [], []
        for i in range(n):
            t = i / (n - 1)
            yy = a + (b - a) * t
            v += [[2.2 + 1.1 * math.sin(t * 28), yy, 71], [2.6 + 1.5 * math.sin(t * 28 + .4), yy, 37.5]]
            if i:
                f.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        mesh(v, f, cur)
    # 戸
    d = wood('#a86f45', .45, 'z', .75)
    rbox(113, 0, 0, 36, 2.2, 63, wood('#8a5a38', .5, 'z'), .5)
    rbox(117, 1, .5, 28, 2.4, 58, d, .4)
    rbox(121, 3, 6, 20, 1, 20, wood('#b98052', .45, 'z', .8), .4)
    rbox(121, 3, 31, 20, 1, 22, lit_glass(False), .3)
    rbox(130.3, 3.4, 31, 1.4, 1, 22, d, .2)
    ball((141.5, 5, 28.5), (1.3, 1.3, 1.3), mat('#e9c66e', .2, metal=.9), seg=12)
    rbox(114, 5, 0, 34, 15, .8, cloth('#8a9f7c', 1.2, .6), .4)
    # 写真立て
    for i in range(3):
        rbox(36 + i * 18, 0, 46, 14, 1.4, 15, wood('#8d623f', .4, 'z'), .35)
        rbox(37.4 + i * 18, 1, 47.4, 11.2, .7, 12.2, mat('#fbf6ea', .9), .1)
    # 机と電話、書類、明かり
    wd = wood('#dcb27e', .42, 'x', .8)
    rbox(35, 3, 20, 50, 24, 2.4, wd, .6)
    rbox(37, 5, 0, 14, 19, 20, wd, .5)
    for b in range(3):
        rbox(38, 23.4, 1.4 + b * 6.2, 12, 1.2, 5.6, wood('#e9c594', .42, 'x', .85), .3)
        ball((44, 25, 4.2 + b * 6.2), (.7, .7, .7), mat('#8a5a38'), seg=8)
    for q in ((80, 5), (80, 22)):
        rbox(*q, 0, 3, 3, 20, wd, .4)
    for i in range(4):
        rbox(41 + i * .7, 8 + i * .5, 22.4 + i * .3, 12, 15, .3, mat(['#ffffff', '#f3efe4', '#ffffff', '#fdf6e3'][i], .9), .05)
    wire([(45, 10, 24), (52, 20, 24)], .45, mat('#d9694f', .4))
    ph = mat('#56796f', .3, coat=.6)
    tube(73, 15, 22.4, 6, 4, 4.6, ph)
    tube(73, 17, 26, 2.8, 2.6, 1.2, mat('#f4ead6', .4))
    v, f, n, _ = blend([(cone((66.5, 11, 30), (79.5, 11, 30), 1.4, 1.4), 0, ''), (ell((66, 11, 29.2), (2.5, 2.4, 2)), 1.5, ''), (ell((80, 11, 29.2), (2.5, 2.4, 2)), 1.5, '')], .35)
    mesh(v, f, ph)
    tube(60, 8, 22.4, 1.6, 1.9, 4, mat('#fdfaf4', .3, coat=.5))
    # 椅子
    seat = wood('#c08a58', .45, 'x')
    # 敷物
    pile(94, 64, 0, 46, 46, lambda r, a: np.where(((np.abs(r - .86) < .035) | (np.abs(r - .56) < .02))[:, None], srgb('#f7efdc'), np.where((r > .7)[:, None], srgb('#5b938a'), srgb('#7fb3a9'))), 130000, 2.0, 1, .2)
    # 丸い寝床
    for x, y, a, b in ((54, 82, '#dc7f6d', '#fbe6d6'), (156, 66, '#dfae4f', '#fdf1cf')):
        v, f, n, _ = blend([(lambda g: g)(p) for p in [(cone((x + 14 * math.cos(t), y + 14 * math.sin(t), 3.6), (x + 14 * math.cos(t + .42), y + 14 * math.sin(t + .42), 3.6), 3.7, 3.7), 1.5, '') for t in np.arange(15) * .42]], .6, 0)
        mesh(v, f, cloth(a, .7, .6))
        pile(x, y, 1.6, 12.5, 12.5, lambda r, t, b=b: np.tile(srgb(b), (len(r), 1)), 9000, 2.2, 3, .2)
        tube(x, y, 0, 13, 13, 1.7, cloth(b))
    pot(160, 11, 0, 6, 10)
    leaf_plant(160, 11, 9, 26, '#5f9a68', 15, 3)
    # おもちゃ
    ball((124, 88, 2.4), (2.4, 2.4, 2.4), mat('#d9694f', .9, bump=1, scale=1.4), seg=16)
    ball((34, 100, 1.8), (1.8, 1.8, 1.8), mat('#6c9fc0', .8, bump=.6, scale=1.4), seg=16)
    # 目に入る木の床の、つや
    catcher(-8)


def shelf():
    wd, dk = wood('#b67d4d', .42, 'y', .8), wood('#8f5f3c', .5, 'z')
    for x, y in ((4, 16), (25, 16), (4, 85), (25, 85)):
        rbox(x, y, 0, 3, 3, 30, dk, .4)
    rbox(3, 14, 29, 26, 76, 5, wd, .7)
    rbox(5, 16, 34, 22, 72, .6, cloth('#cfe0d5', .6), .3)
    rbox(26, 18, 25.5, 1.6, 68, 3.5, dk, .3)
    catcher(0)


def partition():
    wd, pn = wood('#e6c290', .45, 'y', .85), mat('#fff7e6', .7)
    n = 9
    for i in range(n + 1):
        rbox(.6, 28 + i * (SPLIT - 37) / n, 0, 2.6, 2.6, 13, pn, .4)
    for z in (1.5, 12.2):
        rbox(0, 28, z, 4, SPLIT - 34, 1.8, wd, .4)
    catcher(0)


def lowwall():
    pn, wd = mat(WALLC, .9, bump=.1, scale=.3), wood('#c48f5c', .42, 'x', .8)
    for x, w in ((0, 64), (104, W - 104)):
        rbox(x, SPLIT - 4, 0, w, 5, 14, pn, .3)
        rbox(x - .5, SPLIT - 5, 14, w + 1, 7, 1.8, wd, .5)
        rbox(x, SPLIT + .8, 0, w, .9, 2.4, wd, .2)
    catcher(0)


def shopfloor():
    y = SPLIT
    floorboards(0, y + 1.8, W, W - y - 1.8, '#e0b27c', .4)
    wd = wood('#a87449', .42, 'y')
    for z in (34, 52):
        rbox(.2, y + 7, z, 7, 46, 1.8, wd, .3)
        for a in (12, 46):
            rbox(.2, y + a, z - 4, 4.5, 1.2, 4, wd, .2)
    books(1, y + 9, 35.8, 14, 'y', 5, 1, 8)
    books(1, y + 34, 53.8, 16, 'y', 5, 3, 8)
    for a, z, s in ((30, 35.8, 1), (44, 35.8, 2), (14, 53.8, 3)):
        pot(4, y + a, z, 2.6, 4.4, ['#c9745a', '#f1e6d2', '#6f9a94'][s - 1])
        bush(4, y + a, z + 3.6, 3.2, '#6d9c5c', 420, s)
    cup(4, y + 26, 53.8)


def sign(opened):
    wd = wood('#96673f', .5, 'z')
    for a in (-8, 7):
        rbox(a, -1, 0, 1.8, 1.8, 24, wd, .3, R=rot('z', -45), piv=np.zeros(3))
        rbox(a, -9, 0, 1.8, 1.8, 24, wd, .3, R=rot('z', -45) @ rot('x', -18), piv=np.zeros(3))
    rbox(-9.5, 0, 6, 19, 1.4, 18, wd, .5, R=rot('z', -45), piv=np.zeros(3))
    rbox(-8, 1.2, 7.4, 16, .6, 15, mat('#2f5a4c' if opened else '#fbf4e4', .9), .1, R=rot('z', -45), piv=np.zeros(3))
    catcher(0)


def boxb():
    card = mat('#d2a56c', .95, bump=.15, scale=.5)
    inn = mat('#a97b48', .95)
    rbox(-11, -10, 0, 22, 20, .6, inn, .1)
    rbox(-11, -10, 0, .8, 20, 11, card, .1)
    rbox(-11, -10, 0, 22, .8, 11, card, .1)
    rbox(-11, -10, 0, 22, .7, 7, card, .1, R=rot('x', 38), piv=np.array([0, -10, 11.0])) if False else None
    for R, piv, q in ((rot('y', -60), [-11, 0, 11], (-11, -9.6, 11, .6, 19, 8)), (rot('x', 55), [0, -10, 11], (-10.6, -10, 11, 21, .6, 8))):
        rbox(*q, card, .1, R=R, piv=np.array(piv, float))
    catcher(0)


def boxf():
    card = mat('#dcb07a', .95, bump=.15, scale=.5)
    rbox(-11, 9.2, 0, 22, .8, 9, card, .1)
    rbox(10.2, -10, 0, .8, 20, 9, card, .1)
    rbox(-2.5, 9.6, .5, 5, .7, 8.4, mat('#eed9ae', .5), .05)
    for R, piv, q in ((rot('x', -70), [0, 10, 9], (-10.6, 9.4, 9, 21, .6, 7)), (rot('y', 70), [11, 0, 9], (10.4, -9.6, 9, .6, 19, 7))):
        rbox(*q, card, .1, R=R, piv=np.array(piv, float))
    catcher(0)


def cushion():
    v, f, n, _ = blend([(ell((0, 0, 3), (14.5, 14.5, 3.6), None), 0, ''), (ell((0, 0, 2.6), (15.6, 15.6, 1.6)), 2, '')], .5, 0)
    mesh(v, f, cloth('#dfa945', .8, .7))
    for i in range(8):
        a = i * math.pi / 4
        wire([(1.2 * math.cos(a), 1.2 * math.sin(a), 6.7), (7 * math.cos(a), 7 * math.sin(a), 6.35), (12 * math.cos(a), 12 * math.sin(a), 4.9)], .22, mat('#fbe3a6', .9))
    ball((0, 0, 6.5), (1.6, 1.6, .7), cloth('#c97f3a'), seg=12)
    catcher(0)


def tower():
    plush = lambda c: cloth(c, 1.4, .8)
    rope = mat('#dcc39a', .95)
    rbox(-12, -12, 0, 24, 24, 3, plush('#7fb0a5'), 1.4, 4)
    for x, y, h in ((-5, -5, 28), (6, 6, 12)):
        tube(x, y, 3, 2.7, 2.7, h - 3, rope)
        t = np.linspace(0, 1, int((h - 4) * 14))
        wire([(x + 2.8 * math.cos(k * (h - 4) * 5.2), y + 2.8 * math.sin(k * (h - 4) * 5.2), 3.5 + k * (h - 4.5)) for k in t], .5, mat('#cdb083', .95))
    rbox(-1, -1, 12, 13, 13, 2.4, plush('#f0d9b0'), 1.1, 4)
    rbox(-12, -12, 27, 24, 24, 4, plush('#8cc0b4'), 1.8, 4)
    wire([(-9, 12, 28), (-9, 12.6, 20)], .2, mat('#c9b28b'))
    ball((-9, 12.6, 18.4), (1.9, 1.9, 1.9), cloth('#d9694f', 1.5), seg=14)
    catcher(0)


def plant():
    pot(0, 0, 0, 7.5, 12, '#f1e6d2')
    leaf_plant(0, 0, 11, 30, '#5a9866', 20, 1)
    catcher(0)


def bookcase():
    wd, dk = wood('#a9744a', .45, 'z'), mat('#6b4730', .9)
    rbox(-12, -7, 0, 24, 1, 35, dk, .1)
    for x in (-12, 10.4):
        rbox(x, -7, 0, 1.6, 13, 35, wd, .3)
    for z in (0, 11.3, 22.6, 34):
        rbox(-12, -7, z, 24, 13, 1.5, wood('#bb8556', .45, 'x'), .3)
    books(-10, 4.4, 1.5, 20, seed=1)
    books(-10, 4.4, 12.8, 13, seed=2)
    pot(6.5, .5, 12.8, 2.3, 4)
    bush(6.5, .5, 15.6, 2.7, '#6d9c5c', 300, 1)
    books(-10, 4.4, 24.1, 20, seed=5)
    rbox(-8, -4, 35.5, 9, 7, 3.4, wood('#e2c293', .5), .4)
    catcher(0)


def counter():
    wd = wood('#dcb27e', .42, 'x', .82)
    rbox(-12, -11, 0, 24, 22, 19, wood('#b98052', .45, 'z', .8), .4)
    for i in range(5):
        rbox(-11.4 + i * 4.6, 10.6, 1.5, 4.3, 1, 16.4, mat('#fbf1de', .7), .3)
        rbox(11.6, -10.4 + i * 4.2, 1.5, 1, 3.9, 16.4, mat('#fbf1de', .7), .3)
    rbox(-13.2, -12.2, 19, 26.4, 24.4, 2, wd, .6)
    # コーヒーの道具
    m = mat('#d5dadb', .25, metal=.8)
    rbox(-9, -9, 21, 8, 8, 9, mat('#d9694f', .35, coat=.6), 1)
    rbox(-8, -1.4, 26.4, 6, 2.4, 2, m, .3)
    tube(5, -6, 21, 2.6, 2.2, 6, mat('#cfe3e2', .1, coat=1))
    catcher(0)


def table(round_):
    wd = wood('#dfb784', .4, 'x', .84)
    leg = wood('#96673f', .5, 'z')
    if round_:
        tube(0, 0, 0, 7, 6, 1.4, leg)
        tube(0, 0, 1, 1.8, 1.5, 14, leg)
        tube(0, 0, 15, 14, 14, 2, wd)
    else:
        for x in (-9.5, 7.3):
            for y in (-9.5, 7.3):
                rbox(x, y, 0, 2.2, 2.2, 15, leg, .4)
        rbox(-12, -12, 14.8, 24, 24, 2.2, wd, .7)
    catcher(0)


def carrier():
    a, b = mat('#6e9aa6', .5), mat('#f3f1ea', .5)
    rbox(-10, -7, 0, 21, 15, 8, a, 1.6, 4)
    rbox(-10, -7, 7.4, 21, 15, 8, b, 2.2, 4)
    rbox(-8, 7.4, 3, 14, 1, 9.5, mat('#4c5e64', .8), .5)
    for i in range(6):
        wire([(-6.6 + i * 2.3, 8.7, 3), (-6.6 + i * 2.3, 8.7, 12.4)], .32, mat('#e5e9ea', .3, metal=.7))
    wire([(-4, .5, 15), (-3.6, .5, 18), (4.6, .5, 18), (5, .5, 15)], .9, a)
    catcher(0)


def bowl():
    c = mat('#6f9f97', .3, coat=.6)
    tube(0, 0, 0, 7, 5.6, 3.6, c)
    tube(0, 0, 3.2, 4.9, 4.9, .5, mat('#5a3a26'))
    rng = np.random.default_rng(1)
    for i in range(60):
        a, r = rng.random() * 6.28, 4.3 * math.sqrt(rng.random())
        ball((r * math.cos(a), r * math.sin(a), 3.9 + .5 * (1 - r / 4.3)), (.7, .7, .5), mat(['#9a6440', '#b27a4e', '#84532f'][i % 3], .9), seg=6)
    tube(13, -8, 0, 6, 5.4, 2.8, mat('#f6f2e8', .3, coat=.5))
    tube(13, -8, 2.5, 4.6, 4.6, .45, mat('#a7d4e2', .05, coat=1))
    catcher(0)


def blanket():
    v, f = [], []
    n = 44
    for i in range(n):
        for j in range(n):
            a, b = (i / (n - 1) - .5) * 2, (j / (n - 1) - .5) * 2
            e = 1 - .1 * (a * a * b * b)
            v.append([a * 24 * e + math.sin(b * 5) * .8, b * 24 * e + math.sin(a * 4) * .8, .8 + .8 * math.sin(a * 7 + b * 3) * math.sin(b * 6 - a * 2) + .9 * (abs(a) > .9) + .9 * (abs(b) > .9)])
    f = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)]
    col = np.array([srgb('#f6ead2') if ((i // 6) + (j // 6)) % 2 else srgb('#5f9890') for i in range(n) for j in range(n)])
    m = mat(attr=True, rough=.95, bump=.5, scale=1.4, sheen=.5)
    ob = mesh(v, f, m, col)
    s = ob.modifiers.new('s', 'SOLIDIFY')
    s.thickness = .8
    catcher(0)


# ---- 相手の家へ持っていく荷物。小さめに作る ----

def g_fence():
    m = wood('#e2bd86', .5, 'z', .86)
    for z in (1.2, 11.6):
        rbox(-.9, -11, z, 1.8, 22, 1.7, wood('#d3a86c', .5, 'y', .86), .4)
    for i in range(8):
        rbox(-.6, -10.4 + i * 2.8, 1.8, 1.2, 1.3, 11, m, .35)
    for y in (-11.4, 10):
        rbox(-1.3, y, 0, 2.6, 1.8, 15, wood('#c4945a', .5, 'z', .86), .5)
        rbox(-3.6, y + .2, 0, 7.2, 1.4, 1.2, wood('#c4945a', .5, 'x', .86), .4)
    catcher(0)


def g_den():
    card, inn = mat('#d6aa72', .95, bump=.15, scale=.5), mat('#5b3f2a', .98)
    rbox(-8, -8, 0, 16, 16, 12, card, .5)
    # 出入り口は、手前の二つの面にある
    for q in ((-3.6, 7.75, 0, 7.2, .5, 5.4),):
        rbox(*q, inn, .1)
    ball((0, 8.02, 5.2), (3.6, .28, 3.4), inn, seg=28)
    c = cloth('#7ea99b', 1.4, .7)
    rbox(-8.8, -8.8, 11.6, 17.6, 17.6, 1.5, c, .7, 4)
    rbox(8.1, -8.6, 5, .9, 17.2, 7.4, c, .4, 3)
    rbox(-8.6, 8.1, 9.6, 17.2, .9, 2.6, c, .4, 3)
    for i in range(6):
        ball((8.9, -7.2 + i * 2.9, 5), (.5, .8, .8), mat('#f6ead2', .9), seg=8)
    catcher(0)


def g_bed():
    t = np.linspace(0, 2 * math.pi, 26, endpoint=False)
    ring = [(ell((8.2 * math.cos(a), 8.2 * math.sin(a), 2.9), (3.6, 3.6, 2.9)), 1.6, '') for a in t]
    v, f, n, _ = blend(ring, .5, 0)
    mesh(v, f, cloth('#d98873', 1, .8))
    pile(0, 0, 1.2, 7, 7, lambda r, a: np.tile(srgb('#fbeedd'), (len(r), 1)), 9000, 1.3)
    catcher(0)


def g_tower():
    plush = lambda c: cloth(c, 1.4, .8)
    rope = mat('#dcc39a', .95)
    rbox(-7.5, -7.5, 0, 15, 15, 2, plush('#7fb0a5'), .9, 4)
    for x, y, h in ((-3.4, -3.4, 18), (4, 4, 8.5)):
        tube(x, y, 2, 1.7, 1.7, h - 2, rope)
        k = np.linspace(0, 1, int(h * 12))
        wire([(x + 1.8 * math.cos(q * h * 6), y + 1.8 * math.sin(q * h * 6), 2.4 + q * (h - 2.8)) for q in k], .34, mat('#cdb083', .95))
    rbox(-.8, -.8, 8.2, 8.6, 8.6, 1.6, plush('#f0d9b0'), .8, 4)
    rbox(-8, -8, 17.6, 15, 15, 2.6, plush('#8cc0b4'), 1.1, 4)
    catcher(0)


def g_bowl():
    tube(-3.4, 1, 0, 4.6, 3.7, 2.4, mat('#d98873', .3, coat=.6))
    tube(-3.4, 1, 2.1, 3.3, 3.3, .35, mat('#5a3a26'))
    rng = np.random.default_rng(1)
    for i in range(34):
        a, r = rng.random() * 6.28, 2.8 * math.sqrt(rng.random())
        ball((-3.4 + r * math.cos(a), 1 + r * math.sin(a), 2.6 + .4 * (1 - r / 2.8)), (.5, .5, .4), mat(['#9a6440', '#b27a4e', '#84532f'][i % 3], .9), seg=6)
    tube(5, -3, 0, 4, 3.5, 2, mat('#f6f2e8', .3, coat=.5))
    tube(5, -3, 1.75, 3, 3, .32, mat('#a7d4e2', .05, coat=1))
    catcher(0)


TREES = [
    [-80, -92, 12, 0], [-92, -78, 9, 1], [-176, -60, 14, 2], [-60, -176, 13, 0], [-210, -30, 12, 1], [-30, -212, 14, 2], [-230, -230, 15, 0], [-90, -240, 12, 1], [-240, -90, 13, 0],
    [-180, 90, 15, 2], [-150, 120, 11, 1], [-90, 160, 14, 0], [-100, 230, 12, 2], [90, -180, 15, 0], [120, -150, 11, 1], [160, -90, 14, 2], [230, -100, 12, 0], [-24, 276, 13, 1], [24, 316, 14, 0], [276, -24, 13, 1], [316, 24, 14, 2],
    [338, 250, 15, 0], [350, 282, 11, 1], [250, 338, 13, 2], [84, 344, 12, 0], [344, 84, 12, 1], [180, 376, 14, 2], [376, 180, 14, 0], [-300, 40, 14, 0], [40, -300, 14, 1], [-280, 160, 13, 2], [160, -280, 13, 0], [-200, 260, 14, 1], [260, -200, 14, 2], [360, 340, 14, 1], [400, -60, 14, 0], [-60, 400, 14, 2],
    [-330, -120, 14, 1], [-120, -330, 14, 2], [-370, 90, 15, 0], [90, -380, 13, 1], [-300, 260, 14, 2], [260, -320, 14, 0], [440, 260, 14, 1], [260, 440, 14, 0], [-160, 380, 13, 1], [380, -180, 13, 2],
]
ROADS = [(-68, 34), (196, 34)]


def on_road(x, y, pad=0):
    return sum(((x > a - pad) & (x < a + w + pad)) | ((y > a - pad) & (y < a + w + pad)) for a, w in ROADS) > 0


def ground(near):
    S = 900
    rng = np.random.default_rng(1)
    soil = mat('#7fae5e', 1, bump=.3, scale=.1)
    mesh([[-S, -S, -1.2], [S, -S, -1.2], [S, S, -1.2], [-S, S, -1.2]], [(0, 1, 2, 3)], soil, smooth=False)
    # 道。ふち石と、白い線
    asphalt = mat('#cfc3ae', .95, bump=.35, scale=.8)
    curb = mat('#f1e9d8', .85, bump=.1, scale=.5)
    seg = sorted([-S, S] + [q for a, w in ROADS for q in (a, a + w)])
    for a, w in ROADS:
        rbox(a, -S, -3, w, 2 * S, 2.2, asphalt, 0)
        rbox(-S, a, -3, 2 * S, w, 2.21, asphalt, 0)
        for lo, hi in ((seg[0], seg[1]), (seg[2], seg[3]), (seg[4], seg[5])):
            for e in (a - 2, a + w):
                rbox(e, lo, -2, 2, hi - lo, 2.6, curb, .3)
                rbox(lo, e, -2, hi - lo, 2, 2.6, curb, .3)
    paint = mat('#fffaf0', .9)
    for a, w in ROADS:
        for n in range(-800, 800, 44):
            if not on_road(np.array(n), np.array(5000), 14):
                rbox(a + w / 2 - .8, n, -.9, 1.6, 20, .2, paint, 0)
                rbox(n, a + w / 2 - .8, -.9, 20, 1.6, .2, paint, 0)
    for a, w in ROADS:         # 横断歩道
        for b, _ in ROADS:
            for i in range(6):
                rbox(a + 3 + i * 5, b - 13, -.9, 3, 10, .22, paint, 0)
    n = 620000 if near else 900000
    # 画面に入る範囲にだけ、草を生やす
    sx, sy = rng.uniform(-1, 1, n) * (330 if near else 760), 60 + rng.uniform(-1, 1, n) * (322 if near else 660)
    p = np.c_[(sx / .866 + sy * 2) / 2, (sy * 2 - sx / .866) / 2, np.full(n, -1.2)]
    keep = ~on_road(p[:, 0], p[:, 1], 2) & ~((p[:, 0] > -4) & (p[:, 0] < 174) & (p[:, 1] > -4) & (p[:, 1] < 174))
    grass(p[keep], '#c3e39c', rng, 2.8 if near else 4.6, .55 if near else 1.0)
    off = lambda q: -82 if -84 < q <= -51 else -20 if -51 < q < -20 else 182 if 180 < q <= 213 else 244 if 213 < q < 244 else q
    for i, (x, y, r, t) in enumerate(TREES):
        x, y = off(x), off(y)
        tree(x, y, r, t, i)
    if near:
        flowers(-58 + 26, 100, 10, 40, 26, ['#ffffff', '#f4b9c4', '#f7d36a'], 1, -1)
        flowers(100, -32, 40, 12, 22, ['#ffffff', '#e98f86', '#f7d36a'], 2, -1)
        flowers(-130, 80, 40, 20, 26, ['#ffffff', '#c7a9dc', '#f7d36a'], 3, -1)
        flowers(180, 176, 10, 14, 10, ['#ffffff', '#f7d36a'], 4, -1)
        flowers(70, 236, 40, 30, 26, ['#ffffff', '#f4b9c4'], 5, -1)
        for i in range(9):       # 生け垣
            bush(-30, -24 + i * 7, -1, 5.2, '#5f9668', 700, i, .72) if i < 0 else None
            bush(-86 - i * 7, 70, -1, 5.4, '#639a66', 700, i + 20, .72)
            bush(70, -84 - i * 7, -1, 5.4, '#639a66', 700, i + 40, .72)
        # 街灯
        pole, lamp = mat('#4d5c58', .5, metal=.5), mat('#fff0c4', .5, emit=1.1)
        for x, y in ((-28, -28), (-28, 188), (188, -28), (238, 238), (-76, 40), (40, -76), (100, 188 + 48)):
            tube(x, y, -1, 1.6, 1.2, 3, pole)
            tube(x, y, 1, .7, .6, 38, pole)
            wire([(x, y, 38), (x + 1, y + 1, 42), (x + 5, y + 5, 42)], .6, pole)
            ball((x + 5.4, y + 5.4, 40.6), (2.3, 2.3, 1.8), lamp, seg=12)
        # 公園の長椅子
        wd = wood('#b98052', .5, 'y')
        for k in range(3):
            rbox(-112 + k * 3, 100, 6, 2.6, 28, 1, wd, .2)
        for k in range(2):
            rbox(-114, 100, 9 + k * 3.6, 1, 28, 2.8, wd, .2)
        for q in (102, 124):
            rbox(-113, q, -1, 9, 1.4, 7, pole, .2)
        # 車
        body, gl = mat('#e7a94e', .25, coat=1), mat('#5b7480', .08, coat=1)
        cx, cy = 88, 204
        rbox(cx, cy, 2, 34, 14, 7, body, 2.6, 5)
        rbox(cx + 6, cy + 1, 7.5, 20, 12, 7, gl, 2.4, 5)
        rbox(cx + 6.5, cy + 1.2, 13, 19, 11.6, 1.6, body, .7, 3)
        for a in (6, 27):
            for b in (0.2, 13):
                v = np.array([[0, 0, 0]])
                wire([(cx + a, cy + b, 2.6), (cx + a, cy + b + 1.2, 2.6)], 3, mat('#33363a', .9))
        for b in (2.5, 11):
            ball((cx + 33.8, cy + b, 6), (.6, 1.3, 1.1), mat('#fff6d8', .3, emit=.6), seg=8)


def loop_room():
    """「保護施設の一日」の建物。1m = 20 で、10m 四方。手前の 5m が保護施設、奥の 5m がカフェ"""
    L, H, S = LOOP_W, 52, 99            # 壁 2.6m、境の位置
    wallm, trim, brown = mat(WALLC, .95, bump=.1, scale=.3), mat('#fffaf0', .55), wood('#a87449', .45, 'x')
    rbox(-5, -5, -7, L + 10, L + 10, 6, wood('#b98a5c', .6, 'x'), .8)
    rbox(-5, -5, -1.6, L + 10, L + 10, .7, wood('#e3c79a', .5, 'x'), .3)
    # カフェは板の床、施設は拭きやすい明るい床。個室・大部屋・診察と面会で、少しずつ色を変える
    rng = np.random.default_rng(1)
    for i in range(16):
        d = S / 16
        cut = [0, *sorted((rng.uniform(.1, .3) * L, rng.uniform(.4, .6) * L, rng.uniform(.7, .9) * L)), L]
        for a, b in zip(cut, cut[1:]):
            q = np.clip(srgb('#ecd3ac') * rng.uniform(.95, 1.04), 0, 1)
            rbox(a, i * d, -1, b - a - .1, d - .1, 1, wood('#%02x%02x%02x' % tuple(int(255 * (1.055 * t ** (1 / 2.4) - .055)) for t in q), .4, 'x', .84), .1)
    rng = np.random.default_rng(4)
    for i in range(20):
        for j in range(10):
            x, y = i * 10, S + j * 10.1
            tone = ['#d5e4e6', '#cfdfe1', '#dae8ea'] if x < 40 else ['#ead9c4', '#e5d3bd', '#eedeca'] if x >= 144 and y > 144 else ['#dde6e0', '#d7e1da', '#e2eae5'] if x >= 144 else ['#eae7da', '#e5e2d4', '#eeebe0']
            rbox(x, y, -1, 9.9, 10, 1, mat(tone[rng.integers(3)], .55), .12)
    # 左の壁。手前は、個室ごとに窓がある
    win = [(CELL_Y[k] + 5, 15, 21, 41) for k in range(4)]
    y = -4
    for a, w, z0, z1 in win:
        rbox(-4, y, 0, 4, a - y, H, wallm, 0)
        rbox(-4, a, 0, 4, w, z0, wallm, 0)
        rbox(-4, a, z1, 4, w, H - z1, wallm, 0)
        y = a + w
    rbox(-4, y, 0, 4, L - y, H, wallm, 0)
    rbox(-4, -4, 0, L + 4, 4, H, mat('#4f8273', .95, bump=.08, scale=.3), 0)
    sky = mat('#cfe9f3', .9, emit=.42)
    for a, w, z0, z1 in win:
        rbox(-3.7, a, z0, .3, w, z1 - z0, sky, 0).visible_shadow = False
        for yy in (a - 1, a + w - 1):
            rbox(-3, yy, z0, 4, 1.6, z1 - z0, trim, .2)
        for z in (z0 - 1, z1 - .6):
            rbox(-3, a - 1, z, 4.4, w + 2.2, 1.5, trim, .2)
    # 奥の壁の窓
    for a in (104, 128):
        rbox(a, -.2, 20, 20, .5, 22, sky, 0)
        for x in (a - 1, a + 9.4, a + 19.6):
            rbox(x, -.2, 20, 1.5, 1.4, 22, trim, .2)
        for z in (19, 41.6):
            rbox(a - 1.4, -.2, z, 23, 1.8, 1.5, trim, .2)
    # カフェの壁は、下が木、上が深い緑。施設は、下が拭ける板
    rbox(-.2, 0, 15, .7, S, H - 15, mat('#4f8273', .95, bump=.08, scale=.3), 0)
    for i in range(16):
        rbox(0, i * S / 16, 0, 1, S / 16 - .1, 15, wood('#b98558', .5, 'z', .8), .1)
    for i in range(26):
        rbox(i * 158 / 26, 0, 0, 158 / 26 - .1, 1, 15, wood('#b98558', .5, 'z', .8), .1)
    rbox(0, 0, 15, 1.5, S, 1, wood('#94663f', .45, 'y'), .2)
    rbox(0, 0, 15, 158, 1.5, 1, wood('#94663f', .45, 'x'), .2)
    for i in range(16):
        rbox(0, S + 2 + i * 99 / 16, 0, .6, 99 / 16 - .12, 14, mat('#fbf3e2', .7), .15)
    rbox(0, S + 2, 14, 1.1, L - S - 2, 1.1, mat('#8fb3a4', .6), .2)
    rbox(-4.5, -4.5, H, L + 5, 5, 1.5, trim, .3)
    rbox(-4.5, -4.5, H, 5, L + 5, 1.5, trim, .3)
    # 猫の段と、高い通り道と、くぐれる箱
    pine = wood('#e8c48f', .5, 'y', .86)
    for a, z in ((36, 21), (44, 28), (52, 35)):
        rbox(.6, a, z, 7, 8, .9, pine, .25)
        rbox(.6, a + 3.5, z - 2.5, 4, .9, 2.5, pine, .1)
    rbox(.6, 6, 41, 7, 46, 1, pine, .25)
    for a in (8, 28, 49):
        rbox(.6, a, 38.5, 4, .9, 2.5, pine, .1)
    for a, z in ((8, 27), (22, 29)):
        rbox(.6, a, z, 8, 9.5, 8.5, pine, .5)
        ball((8.55, a + 4.75, z + 4.2), (.35, 3, 3), mat('#6b4a30', 1), seg=18)
    # 奥の壁沿いのソファ。座面 40cm
    sofa_x(40, 2.6, 3, '#c47c45', ('#8fb3bd', '#f1e6cf'))
    for i in range(2):
        rbox(46 + i * 24, 0, 27, 16, 4.4, .9, brown, .2)
        books(47 + i * 24, 3.9, 27.9, 10, h=5, deep=3.4, seed=i)
    litterbox(9, 10)
    waterbowl(8, 28)
    # 手洗い場
    white, steel = mat('#fbfaf6', .3, coat=.5), mat('#c3c9cb', .22, metal=.9)
    rbox(.8, 47, 0, 10, 14, 14.5, wood('#dcb27e', .42, 'z', .8), .3)
    rbox(.4, 46.4, 14.5, 11, 15.2, 2.2, white, .7, 4)
    ball((6, 54, 16.6), (3.7, 5, .5), mat('#c9d6d8', .2, coat=.6), seg=24)
    wire([(1.8, 54, 16.6), (1.8, 54, 21.5), (3.2, 54, 22.6), (5, 54, 21.6)], .55, steel)
    # 入口。高さ 2m
    rbox(-.5, 71, 0, 2.2, 21, 42, wood('#8a5a38', .5, 'z'), .3)
    rbox(.9, 72.6, .4, 1.4, 17.8, 39.6, wood('#e0b888', .45, 'z', .85), .3)
    rbox(2, 75, 12, .6, 13, 25, lit_glass(False), .2)
    ball((3.4, 88.4, 17.5), (.7, .7, .7), mat('#e9c66e', .2, metal=.9), seg=10)
    rbox(3, 72, 0, 12, 19, .5, cloth('#8a9f7c', 1.2, .6), .3)
    for i in range(5):
        for j in range(3):
            rbox(70 + i * 12, 40 + j * 12, -.2, 11.9, 11.9, .6, mat(['#e6decd', '#c4ae95'][(i + j) % 2], .95, bump=.15, scale=1.2), .15)
    # 飲み物の小部屋
    wd = wood('#dcb27e', .42, 'x', .8)
    rbox(160, .8, 0, 39, 10, 16.4, wd, .4)
    rbox(159.6, .6, 16.4, 39.8, 10.8, 1, white, .3)
    rbox(163, 2.6, 17.4, 9, 7, 9.5, mat('#4d5a58', .3, coat=.5), .8, 3)
    tube(177, 6, 17.4, 2.5, 1.7, 4.2, steel, 30, .4)
    rbox(184, 2.6, 17.35, 11, 6.6, .5, steel, .2)
    wire([(189.5, 1.8, 17.4), (189.5, 1.8, 22.4), (189.5, 3.4, 23.4), (189.5, 5, 22.4)], .5, steel)
    for z in (28, 36):
        rbox(162, 0, z, 34, 4.6, .9, brown, .2)
        for i in range(6):
            tube(165 + i * 5.4, 2.4, z + .9, 1.1, 1.4, 2.5, mat(['#fffaf0', '#8fb3bd', '#e3c07a', '#dc9a86'][(i + z) % 4], .35, coat=.4), 20, .2)
    # 大部屋。寝床と、手前にトイレと水、洗った布のかご
    for i in range(4):
        bed(*LOOP_BEDS[i], ['#dc7f6d', '#7fb3a9', '#dfae4f', '#9d94b8'][i])
    litterbox(66, 189)
    litterbox(80, 189)
    waterbowl(96, 189)
    rbox(110, 182, 0, 14, 10, 7, wood('#d9b98a', .7, 'x', .8), 1, 3)
    for i, c in enumerate(('#fbeedb', '#dc9a86', '#8fb3bd')):
        rbox(111 + i * 4, 183, 5, 3.6, 8, 4.4, cloth(c, .9, .5), .8, 3)
    # 面会の部屋の、敷物と低い机
    rbox(154, 160, -.1, 40, 32, .6, cloth('#c9d6bd', 1.1, .6), .3)
    catcher(-7)


LOOP_W = 200
CELL_Y = [101 + k * 24.5 for k in range(4)]   # 個室の奥の端
LOOP_BEDS = [(64, 130), (90, 130), (64, 155), (90, 155), (116, 130), (116, 155)]
TALL = 34                           # 間仕切りの高さ


def bed(x, y, c):
    v, f, n, _ = blend([(cone((x + 6.8 * math.cos(t), y + 6.8 * math.sin(t), 1.6), (x + 6.8 * math.cos(t + .42), y + 6.8 * math.sin(t + .42), 1.6), 1.6, 1.6), .7, '') for t in np.arange(15) * .42], .4, 0)
    mesh(v, f, cloth(c, .9, .5))
    tube(x, y, 0, 6.4, 6.4, .9, cloth('#fbeedb'))


def sofa_x(x, y, n, color, pads):
    """壁に背を向けた長椅子。一人分 80cm"""
    sofa, leg = mat(color, .5, bump=.12, scale=.9, coat=.15), mat('#3b3530', .5)
    for k in range(n):
        rbox(x + k * 16, y, 5.2, 15.8, 11, 3, sofa, 1, 4)
        rbox(x + k * 16, y - .8, 8.4, 15.8, 2.6, 8, sofa, 1, 4)
    rbox(x, y - .2, 4.2, n * 16 - .2, 11, 1.3, wood('#8a5a38', .5, 'x'), .3)
    for a in (x + 1, x + n * 16 - 2):
        for b in (y + .8, y + 9.4):
            rbox(a, b, 0, .9, .9, 4.4, leg, .1)
    for k, c in enumerate(pads):
        rbox(x + 4 + k * (n * 16 - 16), y + 2.8, 8.2, 6.6, 2.2, 6.2, cloth(c, .9, .4), 1, 4)


def litterbox(x, y):
    """ふた付きの猫のトイレ。入口は手前"""
    rbox(x - 5.5, y - 6, 0, 11, 12, 4.2, mat('#8fa9a4', .5), .8, 3)
    rbox(x - 5.2, y - 5.7, 4, 10.4, 11.4, 5.2, mat('#e9efec', .45), 1.4, 4)
    rbox(x + 4.9, y - 2.8, 3, .6, 5.6, 4.6, mat('#46534f', .9), .5, 3)


def waterbowl(x, y):
    rbox(x - 4.5, y - 4, -.1, 9, 8, .5, mat('#9db5a8', .9), .3)
    tube(x, y, .4, 3, 2.7, 1.7, mat('#fbfaf6', .3, coat=.5), 30, .3)
    tube(x, y, 1.75, 2.35, 2.35, .4, mat('#8cc3d6', .05, coat=1), 30, .05)


def pane():
    gl = mat('#d9eef0', .1)
    gl.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .13
    return gl, mat('#fffaf0', .5), wood('#c99763', .5, 'x', .85)


def glass_x(a, b, y, base=6, posts=()):
    gl, fr, wd = pane()
    rbox(a + .8, y + .6, base, b - a - 1.6, .3, TALL - base, gl, 0).visible_shadow = False
    rbox(a, y, 0, b - a, 1.6, base, wd, .2)
    for p in (a, *posts, b - 1.4):
        rbox(p, y - .1, 0, 1.4, 1.8, TALL, fr, .2)
    rbox(a, y - .2, TALL, b - a, 2, 1.6, fr, .2)


def glass_y(x, a, b, base=6, posts=(), top=True):
    gl, fr, _ = pane()
    rbox(x + .6, a, base, .3, b - a, TALL - base, gl, 0).visible_shadow = False
    rbox(x, a, 0, 1.6, b - a, base, wood('#c99763', .5, 'y', .85), .2)
    for p in (a, *posts, b - 1.4):
        rbox(x - .1, p, 0, 1.8, 1.4, TALL, fr, .2)
    if top:
        rbox(x - .2, a, TALL, 2, b - a, 1.6, fr, .2)


def loop_wall():
    """カフェと施設の境。施設側には、電話の机と、薬の棚が並ぶ。猫の通る戸は loop-door"""
    y = 98
    _, fr, wd = pane()
    glass_x(0, 102, y, 9, (38, 70))
    glass_x(121, 200, y, 9, (144, 172))
    rbox(100, y - .2, TALL, 24, 2, 1.6, fr, .2)
    # 電話の机。相談の控えと、暦
    d = wood('#dcb27e', .42, 'x', .8)
    rbox(122, 101, 0, 20, 10, 14, d, .3)
    rbox(121.4, 100.6, 14, 21.2, 11, 1.1, mat('#fbfaf6', .4), .3)
    rbox(125, 103, 15.1, 6, 5, 2, mat('#4f8273', .4, coat=.4), .6, 3)
    wire([(124.6, 105.5, 18.6), (128, 105.5, 19.4), (131.4, 105.5, 18.6)], .9, mat('#4f8273', .4, coat=.4))
    rbox(134, 103, 15.1, 6, 7, .8, mat('#fffaf0', .8), .1)
    # 薬と道具の棚
    rbox(148, 101, 0, 34, 8, 17, mat('#f4f7f4', .45), .5, 3)
    for i in range(3):
        rbox(149 + i * 11, 108.8, 1.4, 10, .6, 14, mat('#dfe9e4', .5), .3)
        rbox(153 + i * 11, 109.4, 8, 2, .5, 1, mat('#9aa7aa', .3, metal=.7), .1)
    for i, c in enumerate(('#8fb3bd', '#fffaf0', '#dc9a86', '#e3c07a', '#fffaf0')):
        tube(152 + i * 5, 105, 17, 1.7, 1.7, 4 + i % 2, mat(c, .3, coat=.4), 20, .3)
    catcher(0)


def loop_door():
    """猫の通る引き戸。閉めた所"""
    gl, fr, wd = pane()
    y, T = 100, TALL - 2
    rbox(103, y + .5, 6, 18, .3, T - 7, gl, 0).visible_shadow = False
    rbox(102, y, .6, 20, 1.3, 6, wd, .2)
    for a in (102, 120.6):
        rbox(a, y, .6, 1.4, 1.4, T, fr, .2)
    rbox(102, y, T - .6, 20, 1.4, 1.4, fr, .2)
    rbox(104.4, y + 1.2, 13, .9, .9, 6, mat('#a87449', .5), .2)


def loop_nest():
    """個室の中。奥の左にトイレ、右に水"""
    litterbox(7.5, 8)
    waterbowl(8, 19)
    catcher(0)


def loop_den():
    """怖がりの猫が隠れる、布張りの箱。手前が開いている。x=-9..9、y=-7..6"""
    out, dark, rim = cloth('#d98a63', .9, .5), mat('#3a332c', 1), cloth('#f3c9a4', .9, .4)
    rbox(-9, -7, 0, 18, 1.4, 15, out, .5, 3)
    for x in (-9, 7.6):
        rbox(x, -7, 0, 1.4, 13, 15, out, .5, 3)
    rbox(-9, -7, 13.8, 18, 13, 1.4, out, .5, 3)
    rbox(-7.7, -5.7, .3, 15.4, .3, 13.4, dark, 0)
    rbox(-7.7, -5.6, .2, 15.4, 11.4, .3, cloth('#c9b79a', .9, .4), 0)
    for a, b, w, h in ((-9.3, 0, 1.9, 15.3), (7.4, 0, 1.9, 15.3), (-9.3, 13.6, 18.6, 1.9)):
        rbox(a, 5.2, b, w, 1.2, h, rim, .5, 3)
    catcher(0)


def loop_cell():
    """個室ひとつ分の、手前と右の仕切り。x=0..38、y=0..24.5"""
    glass_y(38, 0, 24.5, 9)
    glass_x(0, 39.4, 23, 5)
    ball((40.4, 5, 16), (.6, .6, 1.6), mat('#e9c66e', .2, metal=.9), seg=10)
    catcher(0)


def loop_store():
    """まだ個室になっていない所の、荷物"""
    card = wood('#d2a773', .8, 'x', .88)
    rbox(4, 3, 0, 14, 11, 10, card, .3)
    rbox(6, 4, 10, 11, 9, 8, card, .3)
    rbox(20, 4, 0, 12, 10, 8, card, .3)
    for i, c in enumerate(('#8fb3a4', '#dc9a86')):
        rbox(21 + i * 6, 5, 8, 5.4, 4, 9, mat(c, .6), 1.2, 4)
    catcher(0)


def loop_exam():
    """大部屋と診察の間の仕切りと、診察の台"""
    glass_y(144, 100, 118, 9)
    glass_y(144, 131, 172, 9)
    glass_y(144, 186, 200, 9)
    _, fr, _ = pane()
    rbox(143.8, 100, TALL, 2, 100, 1.6, fr, .2)
    steel = mat('#c3c9cb', .25, metal=.85)
    rbox(161, 118, 14.4, 26, 14, 1.4, steel, .5, 3)
    rbox(162, 119, 15.7, 24, 12, .7, cloth('#a9cfc4', 1, .4), .3)
    for a in (163, 183):
        for b in (120, 129):
            rbox(a, b, 0, 1.4, 1.4, 14.4, steel, .2)
    rbox(162, 119, 4, 24, 12, .8, steel, .2)
    tube(191, 124, 0, 3, 3, 1, mat('#4d5a58', .5), 24, .3)
    tube(191, 124, 1, .7, .7, 24, steel, 12)
    ball((187.6, 124, 26.4), (4, 4, 1.8), mat('#fffaf0', .4, emit=.3), seg=20)
    wire([(191, 124, 25), (190, 124, 27.4), (188, 124, 27.6)], .5, steel)
    catcher(0)


def loop_meet():
    """静かな面会の部屋の、奥の仕切りと長椅子"""
    glass_x(144, 200, 144, 9, (172,))
    sofa_x(158, 147.4, 2, '#7f9f8f', ('#f1e6cf',))
    leaf = LOOP_W - 7
    tube(leaf, 153, 0, 3.4, 4.2, 6.5, mat('#c9745a', .7), 30, .4)
    leaf_plant(leaf, 153, 6.5, 13, '#5f9668', 14, 3)
    catcher(0)


def loop_bar():
    """飲み物の小部屋の仕切りと、渡し口"""
    glass_y(158, 0, 42, 16, (20,))
    glass_x(158, 200, 41, 16, (178,))
    rbox(160, 42.4, 15.6, 40, 5, 1.1, wood('#e8c48f', .4, 'x', .86), .3)
    for i, c in enumerate(('#fffaf0', '#8fb3bd')):
        tube(187 + i * 4.4, 45, 16.7, 1.1, 1.4, 2.5, mat(c, .35, coat=.4), 20, .2)
    catcher(0)


def loop_lobby():
    """入口の前室。外の戸と、この中の戸は、同時に開けない"""
    glass_x(0, 32, 66, 6)
    glass_y(31, 66, 98, 6, (74, 91))
    ball((33, 88.5, 16), (.6, .6, 1.6), mat('#e9c66e', .2, metal=.9), seg=10)
    catcher(0)


def loop_fair():
    """町の集会所。譲渡会の日の部屋。160×116"""
    w, d, H = 160, 116, 50
    wallm, trim, wd = mat('#f3ead6', .95, bump=.1, scale=.3), mat('#fffaf0', .55), wood('#c99763', .5, 'x', .85)
    rbox(-5, -5, -7, w + 10, d + 10, 6, wood('#b98a5c', .6, 'x'), .8)
    rng = np.random.default_rng(3)
    for i in range(14):
        q = ['#d9b98a', '#d3b182', '#dfc094'][rng.integers(3)]
        rbox(0, i * d / 14, -1, w, d / 14 - .1, 1, wood(q, .35, 'x', .86), .1)
    rbox(-4, -4, 0, w + 4, 4, H, wallm, 0)
    rbox(-4, 0, 0, 4, d, H, wallm, 0)
    rbox(-4.5, -4.5, H, w + 5, 5, 1.5, trim, .3)
    rbox(-4.5, -4.5, H, 5, d + 5, 1.5, trim, .3)
    rbox(0, 0, 0, w, .8, 12, wd, .2)
    rbox(0, 0, 0, .8, d, 12, wood('#c99763', .5, 'y', .85), .2)
    sky = mat('#cfe9f3', .9, emit=.42)
    for a in (22, 66):
        rbox(-.2, a, 18, .5, 30, 24, sky, 0)
        for y in (a - 1, a + 14.3, a + 29.5):
            rbox(-.2, y, 18, 1.4, 1.5, 24, trim, .2)
        for z in (17, 41.6):
            rbox(-.2, a - 1.4, z, 1.8, 33, 1.5, trim, .2)
    # 三角の旗
    wire([(8, 1.4, 44), (44, 1.4, 40), (80, 1.4, 44), (116, 1.4, 40), (152, 1.4, 44)], .3, trim)
    for i in range(17):
        x = 12 + i * 8.5
        z = 42 + 2 * math.cos((x - 8) / 36 * math.pi)
        mesh([[x - 3, 1.6, z], [x + 3, 1.6, z], [x, 1.6, z - 7]], [(0, 1, 2)], mat(['#dc9a86', '#8fb3a4', '#e3c07a', '#8fb3bd'][i % 4], .8), smooth=False)
    # 受付の机と椅子
    rbox(118, 82, 13, 34, 13, 1.2, cloth('#8fb3a4', 1, .4), .3)
    rbox(118, 94.4, 2, 34, .6, 11.4, cloth('#8fb3a4', 1, .4), .2)
    for i in range(3):
        rbox(122 + i * 9, 85, 14.2, 6, 7, .7, mat('#fffaf0', .8), .1)
    for i in range(4):
        rbox(20 + i * 34, 24, -.1, 28, 24, .5, cloth(['#efe0c6', '#dfe9d8'][i % 2], 1.1, .6), .3)
        tube(42 + i * 34, 30, 0, 5.6, 5.6, 1.6, cloth('#dc9a86' if i % 2 else '#8fb3bd', .9, .5), 30, .6)
    catcher(-7)


def loop_pen():
    """集会所の、猫の囲い。手前と右の柵"""
    fr = mat('#fffaf0', .5)
    wd = wood('#c99763', .5, 'x', .85)
    for k in range(14):
        rbox(k * 2.1, 24, 2, .5, .5, 14, fr, .1)
    for k in range(11):
        rbox(28, k * 2.2, 2, .5, .5, 14, fr, .1)
    for z in (0, 15.6):
        rbox(-.6, 23.7, z, 29.6, 1.2, 2, wd, .3)
        rbox(27.7, 0, z, 1.2, 24, 2, wood('#c99763', .5, 'y', .85), .3)
    catcher(0)


def loop_beds():
    """大部屋を広げた時の、寝床二つ"""
    for i, c in ((4, '#e3a24f'), (5, '#8fb3bd')):
        bed(*LOOP_BEDS[i], c)
    catcher(0)


def annex(w, d, tone, wall='#f6e3c0', win=((), ())):
    """向かいの空き地に建てる、小さな棟。奥の二面だけ壁がある。win は、奥（x 沿い）と左（y 沿い）の窓"""
    H = 40
    wallm, trim, base = mat(wall, .95, bump=.1, scale=.3), mat('#fffaf0', .55), mat('#fbf3e2', .7)
    rbox(-5, -5, -7, w + 10, d + 10, 6, wood('#b98a5c', .6, 'x'), .8)
    rbox(-5, -5, -1.6, w + 10, d + 10, .7, wood('#e3c79a', .5, 'x'), .3)
    rng = np.random.default_rng(int(w))
    for i in range(math.ceil(w / 10)):
        for j in range(math.ceil(d / 10)):
            rbox(i * 10, j * 10, -1, min(9.9, w - i * 10), min(9.9, d - j * 10), 1, mat(tone[rng.integers(len(tone))], .55), .12)
    sky = mat('#cfe9f3', .9, emit=.42)
    for along, long, holes in (('x', w, win[0]), ('y', d, win[1])):
        def box(a, z, n, h, m, off=-4, t=4, r=0.0):
            return rbox(a, off, z, n, t, h, m, r) if along == 'x' else rbox(off, a, z, t, n, h, m, r)
        a = -4
        for q, n in holes:
            box(a, 0, q - a, H, wallm)
            box(q, 0, n, 16, wallm)
            box(q, 33, n, H - 33, wallm)
            box(q, 16, n, 17, sky, -3.7, .3).visible_shadow = False
            for u in (q - 1, q + n / 2 - .7, q + n - .6):
                box(u, 16, 1.5, 17, trim, -3, 4, .2)
            for z in (15, 32.4):
                box(q - 1, z, n + 2.2, 1.5, trim, -3, 4.4, .2)
            a = q + n
        box(a, 0, long - a, H, wallm)
        box(0, 0, long, 11, base, 0, .7, .1)
        box(0, 11, long, 1, trim, 0, 1.1, .2)
        box(-4.5, H, long + 5, 1.5, trim, -4.5, 5, .3)


def loop_cells():
    """個室の棟。左に個室が二つ、右は通り道。62×50"""
    annex(62, 50, ['#dde6e0', '#d7e1da', '#e2eae5'], win=(((44, 12),), ((5, 14), (29.5, 14))))
    rbox(47, 1.2, 0, 14, 7, 15, mat('#f4f7f4', .45), .5, 3)
    for i, c in enumerate(('#fbeedb', '#dc9a86', '#8fb3bd')):
        rbox(47.6 + i * 4.4, 2, 15, 4, 5.6, 2.4 + i, cloth(c, .9, .4), .8, 3)
    rbox(49, 40, 0, 10, 8, 6, wood('#d9b98a', .7, 'x', .8), 1, 3)
    rbox(50, 41, 4, 8, 6, 4, cloth('#fffaf0', .9, .5), 1.4, 3)
    catcher(-7)


def loop_clinic():
    """診察室。50×48"""
    annex(50, 48, ['#d5e4e6', '#cfdfe1', '#dae8ea'], '#dfece8', (((28, 15),), ((20, 18),)))
    steel, white = mat('#c3c9cb', .25, metal=.85), mat('#fbfaf6', .3, coat=.5)
    # 奥の棚と手洗い
    rbox(1, 1, 0, 26, 9, 14.5, mat('#f4f7f4', .45), .5, 3)
    rbox(.6, .8, 14.5, 27, 9.8, 1.2, white, .4)
    ball((8, 5.6, 15.6), (3.6, 2.8, .5), mat('#c9d6d8', .2, coat=.6), seg=24)
    wire([(8, 1.8, 15.6), (8, 1.8, 20), (8, 3, 21), (8, 4.6, 20)], .5, steel)
    for i, c in enumerate(('#8fb3bd', '#fffaf0', '#dc9a86', '#e3c07a')):
        tube(16 + i * 3.2, 4.6, 15.7, 1.3, 1.3, 3.2 + i % 2, mat(c, .3, coat=.4), 18, .25)
    rbox(2, 0, 25, 22, 4, .9, wood('#e0b888', .45, 'x', .85), .2)
    books(3, 3.6, 25.9, 14, h=5.5, deep=3.2, seed=5)
    # 診察の台
    rbox(19, 22, 14.4, 24, 13, 1.4, steel, .5, 3)
    rbox(20, 23, 15.7, 22, 11, .7, cloth('#a9cfc4', 1, .4), .3)
    for a in (21, 40):
        for b in (24, 32.4):
            rbox(a, b, 0, 1.4, 1.4, 14.4, steel, .2)
    tube(46.5, 24, 0, 2.6, 2.6, 1, mat('#4d5a58', .5), 24, .3)
    tube(46.5, 24, 1, .7, .7, 24, steel, 12)
    ball((42.6, 24.6, 26), (3.8, 3.8, 1.7), mat('#fffaf0', .4, emit=.3), seg=20)
    wire([(46.5, 24, 25), (45, 24, 27), (43, 24.4, 27.2)], .5, steel)
    # 体重計
    rbox(3, 36, 0, 12, 9, 1.6, white, .5, 3)
    rbox(3.6, 36.6, 1.6, 10.8, 7.8, .3, mat('#8fa9a4', .6), .2)
    catcher(-7)


def loop_staff():
    """スタッフの部屋。50×44"""
    annex(50, 44, ['#e6cfa8', '#dfc69c', '#ead6b2'], win=(((6, 16), (28, 16)), ((22, 15),)))
    sofa_x(2, 2.4, 2, '#7f9f8f', ('#f1e6cf', '#dc9a86'))
    for i, c in enumerate(('#8fb3bd', '#e3c07a')):
        rbox(37 + i * 6.2, 1, 0, 6, 7, 25, mat('#f0e8d8', .5), .4, 3)
        rbox(38 + i * 6.2, 8, 13, 4, .3, 9, mat(c, .6), .1)
    rbox(18, 21, -.1, 28, 20, .5, cloth('#c9d6bd', 1.1, .6), .3)
    tube(32, 31, 0, 1.6, 1.2, 11, wood('#a87449', .45, 'z'), 20, .3)
    tube(32, 31, 11, 9.4, 9.4, 1.4, wood('#e0b888', .42, 'x', .85), 44, .4)
    cup(28, 32, 12.4)
    cup(35, 28, 12.4)
    for x, y, c in ((21, 36, '#dc9a86'), (43, 25, '#8fb3bd')):
        tube(x, y, 0, 3, 3.4, 6, wood('#c99763', .5, 'z'), 24, .3)
        tube(x, y, 6, 3.9, 3.9, 1.8, cloth(c, .9, .5), 26, .6)
    catcher(-7)


def loop_staff2():
    """二度目の工事で増える、机とパソコンと、もう一つの棚"""
    d = wood('#dcb27e', .42, 'y', .8)
    rbox(1.4, 20, 11, 10, 20, 1.2, d, .3)
    for b in (20.6, 38):
        rbox(2, b, 0, 8.6, 1.2, 11, d, .2)
    rbox(3, 25, 12.2, 1, 10, 7, mat('#4d5a58', .4), .3)
    rbox(4, 25.4, 12.6, .2, 9.2, 6.2, mat('#cfe9f3', .5, emit=.3), 0)
    rbox(5.6, 26, 12.2, 3.6, 8, .5, mat('#dfe5e3', .5), .2)
    tube(16, 31, 0, 3, 3.4, 6, wood('#c99763', .5, 'z'), 24, .3)
    tube(16, 31, 6, 3.9, 3.9, 1.8, cloth('#e3c07a', .9, .5), 26, .6)
    catcher(0)


def loop_site():
    """工事中。土台と、柱と、足場。56×46"""
    post, plank = wood('#e0b888', .5, 'z', .85), wood('#d2a773', .6, 'x', .86)
    rbox(-5, -5, -7, 66, 56, 6, mat('#cfc8ba', .9, bump=.2, scale=.6), .6)
    for x in (0, 26, 52):
        for y in (0, 42):
            if x == 0 or y == 0 or x == 52:
                rbox(x, y, -1, 2.4, 2.4, 32, post, .2)
    rbox(-1, 0, 30, 56, 2.4, 2.4, plank, .2)
    rbox(0, -1, 30, 2.4, 46, 2.4, wood('#d2a773', .6, 'y', .86), .2)
    rbox(-1, 0, 13, 56, 1.6, 1.6, plank, .2)
    # 奥の足場
    steel = mat('#9aa7aa', .35, metal=.7)
    for x in (-4, 16, 36, 56):
        tube(x, -5, -7, .6, .6, 46, steel, 10)
    rbox(-6, -8, 15, 64, 5, 1, plank, .2)
    # 積んだ板と、囲い
    for k in range(4):
        rbox(14, 18 + k * .6, -1 + k * 1.6, 30, 9, 1.4, plank, .2)
    rbox(10, 34, -1, 9, 6, 6, mat('#dc9a86', .6), .8, 3)
    for i in range(5):
        x = i * 13 - 3
        rbox(x, 50, -7, 1.4, 1.4, 14, mat('#fffaf0', .6), .2)
    rbox(-4, 50.4, 2.6, 56, .8, 2.6, mat('#e3c07a', .6), .2)
    catcher(-7)


def loop_branch():
    """駅前の小さな部屋。112×90。窓の外を電車が通る。人が一組と、猫が二匹だけなので、物は少なく"""
    annex(112, 90, ['#d8b98c', '#d1b083', '#dfc297'], '#e4ecdf', (((14, 30), (56, 30)), ((40, 28),)))
    trainm, line = mat('#fbf6ea', .4, coat=.4), mat('#e08a5a', .5)
    rbox(4, -3.3, 18, 90, .2, 10, trainm, .1)
    rbox(4, -3.0, 20, 90, .1, 1.8, line, 0)
    for x in range(8, 94, 9):
        rbox(x, -3.0, 23, 6, .1, 3.6, mat('#7fa9b8', .3, emit=.12), 0)
    # 窓の下の、長い腰掛け。猫が外を見る所
    rbox(20, 1, 0, 72, 11, 9, wood('#c99763', .5, 'x', .85), .5, 3)
    for i, c in enumerate(('#8fb3a4', '#f1e6cf', '#e3c07a')):
        rbox(21 + i * 23.6, 1.6, 9, 22.6, 10, 2, cloth(c, .9, .5), .9, 3)
    # 猫の寝床と、隠れる箱
    bed(18, 40, '#dc9a86')
    bed(18, 66, '#8fb3bd')
    rbox(97, 2, 0, 13, 13, 13, wood('#d9b98a', .6, 'x', .85), 1, 3)
    tube(103.5, 15.1, 6, 4.2, 4.2, .4, mat('#3b2d25', .9), 30, .1)
    rbox(98, 3, 13, 11, 11, 1.8, cloth('#fbeedb', .9, .5), .9, 3)
    # 敷物と、客の座布団
    rbox(44, 34, -.1, 54, 42, .5, cloth('#dcc7a0', 1.1, .6), .3)
    tube(82, 48, .3, 6, 6, 1.8, cloth('#8fb3bd', .9, .5), 30, .7)
    tube(82, 65, .3, 6, 6, 1.8, cloth('#dc9a86', .9, .5), 30, .7)
    pot(104, 26, 0, 3.6, 6)
    bush(104, 26, 11, 6, '#6fa06a', 700, 4)
    waterbowl(38, 82)
    litterbox(9, 14)
    catcher(-7)


def loop_house(two=False):
    """トライアル中の、町の人の部屋。104×88。二つの色違いで、家具の並びも変える"""
    tone, wall, c1, c2 = (['#c99a6c', '#c19263', '#d2a477'], '#e6e0ea', '#a3869c', '#e3c07a') if two else (['#dcb98a', '#d4b080', '#e2c296'], '#f5e2c8', '#7f9f8f', '#dc9a86')
    annex(104, 88, tone, wall, (((62, 26),), ((36, 32),)))
    if two:      # 本棚と、低い棚
        rbox(6, 1, 0, 30, 8, 26, wood('#a87449', .5, 'z', .85), .4, 3)
        for z in (1.6, 14):
            rbox(7.4, 8.6, z, 27.2, .5, 10.4, mat('#6a4a32', .9), 0)
            books(8, 9.4, z, 25, h=8.5, deep=2.2, seed=int(z) + 31)
    else:
        sofa_x(6, 2.4, 3, c1, ('#f1e6cf', c2))
    # 窓の下の台と、植木
    rbox(62, 1, 0, 28, 9, 11, wood('#d9b98a', .5, 'x', .85), .5, 3)
    pot(84, 5.5, 11, 2.4, 4)
    bush(84, 5.5, 18, 4.4, '#6fa06a', 500, 6)
    # 敷物と、低い机
    rbox(38, 34, -.1, 52, 40, .5, cloth('#e9dcc0' if two else '#a9c8b2', 1.1, .6), .3)
    # 猫の物。寝床、隠れる箱、水、爪とぎ
    bed(16, 66, c2)
    rbox(4, 16, 0, 14, 14, 12, wood('#d9b98a', .6, 'y', .85), 1, 3)
    rbox(18, 19, 1, .3, 8, 8, mat('#3b2d25', .9), 0)
    waterbowl(34, 82)
    rbox(94, 14, 0, 8, 8, 1.4, wood('#c99763', .5, 'x'), .4)
    tube(98, 18, 1.4, 2, 2, 15, cloth('#d8c39a', 1.6, .4), 24, .2)
    catcher(-7)


def loop_class():
    """学校の図書室。120×96。子どもは床に座る"""
    annex(120, 96, ['#dcbf92', '#d4b586', '#e3c89e'], '#f4eeda', (((78, 28),), ((14, 30), (56, 30))))
    # 黒板と、猫の絵
    rbox(8, 0, 15, 60, 1.2, 19, wood('#b98a5c', .5, 'x', .85), .3)
    rbox(9.4, 1.0, 16.4, 57.2, .5, 16.2, mat('#3f6b58', .85), .1)
    chalk = mat('#f6f3e6', .95)
    wire([(24, 1.8, 20), (24, 1.8, 26), (26, 1.8, 29.5), (28.5, 1.8, 27), (33.5, 1.8, 27), (36, 1.8, 29.5), (38, 1.8, 26), (38, 1.8, 20), (31, 1.8, 18.4), (24, 1.8, 20)], .28, chalk)
    for x in (28, 34):
        ball((x, 1.8, 23.6), (.7, .3, 1), chalk, seg=12)
    for z in (28, 25, 22):
        wire([(46, 1.8, z), (60, 1.8, z)], .25, chalk)
    # 低い本棚
    rbox(74, 1, 0, 40, 9, 14, wood('#c99763', .5, 'x', .85), .4, 3)
    rbox(75.4, 9.6, 1.6, 37.2, .6, 10.6, mat('#7a5638', .9), 0)
    for i in range(3):
        books(76 + i * 12.4, 10.3, 1.8, 11, h=8.5, deep=2.4, seed=20 + i)
    for i, c in enumerate(('#dc9a86', '#8fb3bd', '#e3c07a')):
        rbox(80 + i * 10, 3, 14, 7, 5, 1.2, mat(c, .7), .2)
    rbox(26, 32, -.1, 82, 56, .5, cloth('#a9c8b2', 1.1, .6), .3)
    catcher(-7)


def loop_garden():
    """日だまりの庭。奥に木の囲い、手前は低い囲い。網は、猫の見える所だけ細く描く。50×44"""
    rbox(-5, -5, -7, 60, 54, 6, wood('#b98a5c', .6, 'x'), .8)
    rbox(-5, -5, -1.6, 60, 54, .7, wood('#e3c79a', .5, 'x'), .3)
    lawn(0, 0, 50, 44, -.8, 3, bare=0)
    post, bar = wood('#fffaf0', .5, 'z', .9), wood('#e0b888', .5, 'x', .85)
    for k in range(4):
        rbox(-2, -3, 3 + k * 6, 54, 1.4, 4.4, bar, .3)
        rbox(-3, -2, 3 + k * 6, 1.4, 48, 4.4, wood('#e0b888', .5, 'y', .85), .3)
    for x in (-3.4, 16, 34, 51):
        rbox(x, -3.4, -1, 2.2, 2.2, 40, post, .3)
    for y in (14, 30, 45):
        rbox(-3.4, y, -1, 2.2, 2.2, 40, post, .3)
    rbox(-3.6, -3.6, 38, 57, 2.4, 1.8, post, .3)
    rbox(-3.6, -3.6, 38, 2.4, 51, 1.8, post, .3)
    net = mat('#eef2ea', .6)
    for i in range(18):
        tube(-1 + i * 3, -2.6, 27, .16, .16, 11, net, 6)
        if i < 15:
            tube(-2.6, 1 + i * 3, 27, .16, .16, 11, net, 6)
    for z in (30.5, 34.2):
        rbox(-2, -2.7, z, 54, .3, .3, net, 0)
        rbox(-2.7, -2, z, .3, 48, .3, net, 0)
    for x, y in ((8, 38), (15, 33), (23, 31), (31, 33)):
        ball((x, y, -.8), (4, 3.2, .8), mat('#cfc8ba', .9, bump=.2, scale=.6), seg=20)
    rbox(33, 34, -.8, 15, 8, 2.4, wood('#d2a773', .6, 'x', .86), .3)
    flowers(2, 14, 5, 14, 10, ['#ffffff', '#f4b9c4', '#f7d36a'], 6, -.8)
    waterbowl(44, 27)
    catcher(-7)


def loop_garden_a():
    """渡り板。高さの違う二つの台と、間の板"""
    trunk, top = wood('#a87449', .5, 'z'), wood('#e0b888', .45, 'x', .85)
    for x, y, h in ((5, 6, 27), (25, 7, 19)):
        tube(x, y, -.8, 2.1, 1.7, h, trunk, 22, .3)
        rbox(x - 6, y - 5.5, h - 1, 12, 11, 1.6, top, .8, 4)
        rbox(x - 5, y - 4.6, h + .5, 10, 9.2, 1, cloth('#8cc0b4', 1, .6), .5, 3)
    rbox(10, 4.4, 19.4, 10, 5, 1.2, top, .4)
    rbox(12, 13, 8, 10, 7, 1.4, top, .6, 3)
    tube(17, 16.5, -.8, 1.4, 1.2, 9, trunk, 18, .2)
    catcher(-.8)


def loop_garden_b():
    """木かげの隠れ場所。植え込みと、小さな木の家"""
    wall, roof = wood('#d9b98a', .55, 'x', .85), mat('#7ea99b', .7)
    rbox(6, 6, -.8, 14, 12, 10, wall, .5, 3)
    rbox(4.8, 4.8, 9, 16.6, 14.6, 1.8, roof, .8, 4)
    ball((13, 18.02, 3.4), (3.4, .3, 3.6), mat('#4a3626', .98), seg=26)
    bush(2, 9, -.8, 6, '#5f9668', 900, 3, .9)
    bush(23, 5, -.8, 6.4, '#6aa56c', 900, 4, .95)
    bush(24, 15, -.8, 4.2, '#7fb56f', 600, 5, .8)
    catcher(-.8)


def loop_annex():
    """静かな離れ。厚い敷物と、布の掛かった窓と、一人がけの椅子。50×44"""
    annex(50, 44, ['#d9c3a0', '#d2ba95', '#dec9a8'], '#dcd9e6', win=(((30, 13),), ()))
    for x in (27.4, 41.6):
        rbox(x, .6, 9, 4.6, 1.4, 27, cloth('#8f8fb3', 1, .6), .6, 3)
    rbox(26, .4, 35.4, 21, 1.8, 1.6, wood('#a87449', .5, 'x'), .3)
    rbox(4, 20, -.1, 42, 21, .6, cloth('#b9bcd6', 1.2, .8), .3)
    sofa_x(29, 3.4, 1, '#8f8fb3', ('#f1e6cf',))
    bed(39, 31, '#dc9a86')
    waterbowl(46, 40)
    catcher(-7)


def loop_annex_a():
    """夜の付き添いの、仮眠の寝床と、小さな明かり"""
    rbox(1, 1, 0, 24, 11, 4.4, wood('#c99763', .5, 'x', .85), .5)
    rbox(1.6, 1.5, 4.2, 22.8, 10, 2.6, cloth('#fffaf0', .8, .5), 1, 4)
    rbox(9, 1.2, 5.4, 15.6, 10.8, 2.4, cloth('#7f9f8f', 1, .7), 1, 4)
    rbox(2.4, 2.8, 6.4, 5.4, 7.4, 2, cloth('#f1e6cf', .8, .5), .9, 4)
    catcher(0)


def loop_annex_b():
    """見守りの窓。低い壁に、横長の窓と、前の座布団"""
    wall, fr = mat('#f3eee4', .8), wood('#c99763', .5, 'x', .85)
    rbox(1, 9, 0, 24, 1.8, 7, wall, .2)
    rbox(1, 9, 17, 24, 1.8, 3, wall, .2)
    for x in (1, 12.4, 23.6):
        rbox(x, 8.8, 0, 1.5, 2.2, 20, fr, .2)
    rbox(1, 8.8, 6.6, 24, 2.2, 1, fr, .2)
    rbox(.6, 8.4, 20, 25, 3, 1.2, fr, .3)
    for x, c in ((7, '#e3c07a'), (18, '#8cc0b4')):
        tube(x, 15.5, 0, 4.2, 4.2, 1.8, cloth(c, .9, .5), 28, .8)
    catcher(0)


def loop_desk():
    """家さがしの相談室。丸い机と、椅子と、壁の写真。50×44"""
    annex(50, 44, ['#e6cfa8', '#dfc69c', '#ead6b2'], '#cfe0d4', win=(((31, 15),), ()))
    rbox(16, 18, -.1, 31, 23, .5, cloth('#f1dcc0', 1.1, .6), .3)
    tube(32, 29, 0, 1.6, 1.2, 11, wood('#a87449', .45, 'z'), 20, .3)
    tube(32, 29, 11, 9, 9, 1.4, wood('#e0b888', .42, 'x', .85), 44, .4)
    cup(28, 30, 12.4)
    cup(35, 26, 12.4)
    rbox(30, 31, 12.4, 5, 4, .5, mat('#fffaf0', .8), .1)
    for x, y, c in ((20, 34, '#dc9a86'), (44, 24, '#8fb3bd'), (36, 40, '#e3c07a')):
        tube(x, y, 0, 3, 3.4, 6, wood('#c99763', .5, 'z'), 24, .3)
        tube(x, y, 6, 3.9, 3.9, 1.8, cloth(c, .9, .5), 26, .6)
    rbox(.1, 17, 17, .8, 22, 15, wood('#c99763', .5, 'y'), .3)
    rbox(.6, 18, 18, .6, 20, 13, mat('#e9d2ab', .95), .1)
    for i, c in enumerate(('#fffaf0', '#f4d9d2', '#fffaf0', '#d9e8ec', '#fffaf0', '#f7e7bf')):
        rbox(1.1, 19 + (i % 3) * 6.3, 19 + (i // 3) * 6.2, .3, 4.8, 4.8, mat(c, .8), .1)
    catcher(-7)


def loop_desk_a():
    """紹介の棚。猫の紹介の紙が、段に並ぶ"""
    w = wood('#d9b98a', .5, 'z', .85)
    rbox(1, 1, 0, 14, 5, 24, w, .4)
    for k in range(3):
        rbox(1.4, 5.4, 3 + k * 7, 13.2, 1.6, 1.2, w, .2)
        for i, c in enumerate(('#fffaf0', '#f4d9d2', '#d9e8ec')):
            rbox(2.2 + i * 4.2, 5.8, 4 + k * 7, 3.6, .4, 5, mat(c, .8), .1)
            ball((4 + i * 4.2, 6.2, 7 + k * 7), (1, .15, 1), mat(('#d98a4e', '#5b5653', '#b9a58c')[(i + k) % 3], .9), seg=12)
    catcher(0)


def loop_desk_b():
    """支度の手伝いの、見本の柵と、道具箱"""
    m, fr = wood('#fffaf0', .5, 'z', .9), wood('#c99763', .5, 'x', .85)
    for z in (1.2, 20):
        rbox(1, 3, z, 14, 1.5, 1.6, fr, .3)
    for i in range(6):
        rbox(1.6 + i * 2.5, 3.2, 1.8, 1, 1, 19, m, .3)
    for x in (.4, 14):
        rbox(x, 1, 0, 1.6, 5.4, 1.4, fr, .3)
        rbox(x, 2.8, 0, 1.6, 1.8, 23, fr, .3)
    rbox(3, 9, 0, 10, 6, 5, mat('#dc9a86', .5), .8, 3)
    rbox(5.4, 11.4, 5, 5.2, 1.2, 2, mat('#4d5a58', .5), .5, 3)
    catcher(0)


# 名前: (描く範囲の中心 x, y, 幅, 高さ, 1 あたりの点の数, 作り方)
JOBS = {
    'loop-room': (0, 72, 376, 300, 6, loop_room), 'loop-wall': (42, 122, 210, 170, 6, loop_wall), 'loop-door': (10, 92, 44, 76, 6, loop_door),
    'loop-nest': (4, 14, 70, 60, 6, loop_nest), 'loop-cell': (6, 12, 80, 84, 6, loop_cell), 'loop-den': (4, -4, 52, 44, 7, loop_den), 'loop-store': (6, 8, 70, 64, 6, loop_store),
    'loop-exam': (28, 122, 150, 150, 6, loop_exam), 'loop-meet': (26, 146, 100, 90, 6, loop_meet), 'loop-bar': (136, 84, 100, 100, 6, loop_bar),
    'loop-lobby': (-44, 46, 80, 90, 6, loop_lobby), 'loop-fair': (19, 60, 300, 230, 6, loop_fair), 'loop-pen': (4, 12, 70, 60, 6, loop_pen), 'loop-beds': (-22, 130, 60, 60, 6, loop_beds),
    'loop-cells': (6, 10, 134, 134, 6, loop_cells), 'loop-clinic': (4, 8, 122, 128, 6, loop_clinic), 'loop-staff': (4, 7, 120, 126, 6, loop_staff), 'loop-staff2': (-18, 16, 60, 56, 6, loop_staff2), 'loop-site': (8, 10, 138, 132, 6, loop_site),
    'loop-garden': (4, 7, 120, 126, 6, loop_garden), 'loop-garden-0': (6, -6, 62, 78, 6, loop_garden_a), 'loop-garden-1': (4, 2, 66, 60, 6, loop_garden_b),
    'loop-annex': (4, 7, 120, 126, 6, loop_annex), 'loop-annex-0': (6, 4, 56, 48, 6, loop_annex_a), 'loop-annex-1': (4, 4, 60, 56, 6, loop_annex_b),
    'loop-desk': (4, 7, 120, 126, 6, loop_desk), 'loop-desk-0': (6, -2, 40, 50, 6, loop_desk_a), 'loop-desk-1': (4, 0, 44, 50, 6, loop_desk_b),
    'loop-branch': (11, 28, 230, 200, 6, loop_branch), 'loop-class': (12, 32, 244, 208, 6, loop_class), 'loop-house': (8, 28, 222, 196, 6, loop_house), 'loop-house2': (8, 28, 222, 196, 6, lambda: loop_house(True)),
    'ground': (0, 60, 640, 620, 3.2, lambda: ground(True)),
    'far': (0, 60, 1500, 1300, 1.25, lambda: ground(False)),
    'home': (0, 46, 330, 268, 6, home),
    'shelf': (-28, 24, 110, 110, 6, shelf),
    'partition': (-56, 32, 96, 70, 6, partition),
    'lowwall': (-10, 88, 200, 130, 6, lowwall),
    'shopfloor': (-28, 88, 252, 180, 6, shopfloor),
    'sign': (4, -9, 50, 44, 7, lambda: sign(False)),
    'signopen': (4, -9, 50, 44, 7, lambda: sign(True)),
    'boxback': (6, -8, 66, 50, 7, boxb), 'boxfront': (6, -4, 66, 46, 7, boxf),
    'cushion': (4, -2, 54, 34, 7, cushion), 'tower': (6, -16, 62, 62, 7, tower), 'plant': (6, -20, 76, 64, 7, plant),
    'books': (8, -18, 60, 62, 7, bookcase), 'counter': (6, -14, 64, 60, 7, counter),
    'table1': (6, -8, 60, 46, 7, lambda: table(True)), 'table2': (6, -8, 60, 46, 7, lambda: table(False)),
    'cup': (1, -2, 14, 10, 9, lambda: (cup(0, 0, 0), catcher(0))),
    'carrier': (4, -8, 52, 42, 7, carrier), 'bowl': (8, -1, 50, 28, 7, bowl), 'blanket': (2, 0, 92, 54, 7, blanket),
    'g-fence': (5, -4, 48, 42, 9, g_fence), 'g-den': (5, -4, 46, 42, 9, g_den), 'g-bed': (4, -2, 44, 32, 9, g_bed), 'g-tower': (5, -8, 44, 46, 9, g_tower), 'g-bowl': (3, 0, 34, 22, 9, g_bowl),
    **{f'{n}-{s}': (8, 28 - STYLE[n]['base'] * .5 - 14, 150, 142 + STYLE[n]['base'], 5, (lambda n=n, s=s: house(n, s))) for n in STYLE for s in ('dark', 'lit', 'open')},
}

if __name__ == '__main__':
    out = sys.argv[1]
    q = float(os.environ.get('Q', 1))
    for name in sys.argv[2:] or JOBS:
        cx, cy, w, h, px, make = JOBS[name]
        reset(int(os.environ.get('SPP', 48)))
        make()
        camera(cx, cy, w, h, px * q)
        render(f'{out}/{name}.png')
