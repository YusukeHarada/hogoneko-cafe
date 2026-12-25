"""猫の絵。姿 4 つ＋まばたき、毛色 9 種。python cats.py 出力先 [毛色 ...]"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

C = lambda h: srgb(h)
COATS = {
    'mugi': dict(base='#f2b56c', dark='#cf7d38', light='#fff1da', eye='#9fb041', nose='#d9796c', stripes=1),
    'sumi': dict(base='#2c2a31', dark='#1f1d23', light='#3a3740', eye='#efc23d', nose='#4a3f45'),
    'kohaku': dict(base='#fff8ee', dark='#e2903f', light='#ffffff', eye='#86aa5c', nose='#e58f88', patch='#3f3330', size=0.8),
    'kiji': dict(base='#a58d6f', dark='#4a3a2d', light='#ecdfc9', eye='#b5b94a', nose='#b8705f', stripes=1),
    'sora': dict(base='#8f979f', dark='#565e66', light='#dfe3e6', eye='#d8bd55', nose='#a5807c', stripes=1),
    'azuki': dict(base='#3d2e29', dark='#c07a3d', light='#6b4d3b', eye='#e0b548', nose='#6e4d47', tortie=1),
    'shiratama': dict(base='#fffaf3', dark='#efe6da', light='#ffffff', eye='#6cb4d8', nose='#efa29a'),
    'hachi': dict(base='#2d2b32', dark='#201e24', light='#ffffff', eye='#a9bf4e', nose='#dd8d88', tuxedo=1, size=0.9),
    'maru': dict(base='#fff6e8', dark='#dd9348', light='#ffffff', eye='#c39237', nose='#df8b7e', patch='#dd9348'),
}


def noise(p, s, seed=0):
    """なめらかなむら。-1〜1"""
    q = p * s + seed * 7.31
    return (np.sin(q[:, 0] * 1.7 + 1.3 * np.sin(q[:, 1] * 1.1 + seed)) + np.sin(q[:, 1] * 1.9 + 1.2 * np.sin(q[:, 2] * 1.3)) + np.sin(q[:, 2] * 1.6 + 1.4 * np.sin(q[:, 0] * 1.2))) / 3


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# 形は、f=前、r=右、u=上。体の高さが約 1.3
def cat_parts(mood):
    H = []  # 頭（頭の中心を原点にして作る）
    head = lambda f, k, n: H.append((f, k, n))
    head(ell((0, 0, 0), (.285, .335, .27)), .02, 'head')
    head(ell((.02, 0, .10), (.23, .25, .20)), .10, 'head')
    for s in (1, -1):
        head(ell((.12, s * .16, -.09), (.16, .16, .135)), .10, 'cheek')
        head(ell((.262, s * .052, -.092), (.066, .070, .054)), .05, 'muzzle')
    head(ell((.235, 0, -.145), (.07, .07, .045)), .06, 'muzzle')
    head(ell((.262, 0, -.035), (.05, .042, .05)), .08, 'bridge')
    flat = mood == 'wary'
    for s in (1, -1):
        tip = (-.09, s * .41, .20) if flat else (-.035, s * .275, .405)
        base = (-.02, s * .195, .13)
        head(cone(base, tip, .155, .022, squash=(.40, 1, 1)), .06, 'ear')
    B = []
    add = lambda f, k, n: B.append((f, k, n))
    if mood in ('normal', 'blink'):
        center, tiltv, yaw = np.array([.17, 0, 1.03]), -27, 0
        add(ell((-.20, 0, .30), (.37, .37, .31)), .05, 'body')
        add(cone((-.12, 0, .42), (.06, 0, .78), .31, .205), .15, 'body')
        add(ell((.13, 0, .60), (.17, .20, .24)), .12, 'chest')
        for s in (1, -1):
            add(ell((.02, s * .27, .20), (.27, .15, .21)), .10, 'thigh')
            add(ell((.24, s * .30, .052), (.145, .085, .055)), .05, 'paw')
            add(cone((.17, s * .115, .50), (.255, s * .105, .08), .10, .075), .07, 'leg')
            add(ell((.30, s * .105, .055), (.115, .088, .060)), .04, 'paw')
        tail = [(-.50, .05, .12), (-.50, .34, .09), (-.30, .55, .085), (-.02, .62, .085), (.22, .56, .09), (.33, .47, .10)]
    elif mood == 'wary':
        center, tiltv, yaw = np.array([.40, .0, .42]), -26, 0
        add(ell((-.28, 0, .31), (.42, .33, .30)), .05, 'body')
        add(ell((.10, 0, .30), (.32, .28, .25)), .18, 'body')
        add(ell((-.05, 0, .47), (.30, .17, .13)), .16, 'body')
        for s in (1, -1):
            add(ell((-.28, s * .29, .19), (.27, .13, .19)), .10, 'thigh')
            add(cone((.24, s * .17, .22), (.50, s * .17, .06), .10, .07), .07, 'leg')
            add(ell((.57, s * .17, .055), (.11, .085, .058)), .04, 'paw')
        tail = [(-.62, .02, .14), (-.76, .25, .08), (-.62, .46, .08), (-.36, .52, .08), (-.12, .50, .08)]
    elif mood == 'relaxed':
        center, tiltv, yaw = np.array([.42, 0, .66]), -26, 0
        add(ell((-.34, 0, .30), (.44, .37, .31)), .05, 'body')
        add(ell((.06, 0, .31), (.38, .30, .27)), .20, 'body')
        add(cone((.14, 0, .36), (.34, 0, .54), .23, .19), .16, 'chest')
        for s in (1, -1):
            add(ell((-.36, s * .29, .20), (.27, .15, .20)), .10, 'thigh')
            add(cone((.18, s * .19, .20), (.42, s * .12, .075), .11, .08), .08, 'leg')
            add(ell((.47, s * .085, .065), (.12, .10, .066)), .05, 'paw')
        tail = [(-.74, .02, .13), (-.86, .28, .09), (-.68, .52, .085), (-.38, .60, .085), (-.10, .56, .09)]
    else:  # 眠り。丸くなる
        center, tiltv, yaw = np.array([.36, -.20, .27]), -30, 28
        n = 9
        for i in range(n):
            a = math.radians(-70 - i * 30)
            r = .205 + .085 * math.sin(math.pi * i / (n - 1))
            add(ell((.33 * math.cos(a) - .06, .33 * math.sin(a) + .0, r * .96), (r * 1.12, r * 1.12, r)), .16, 'body')
        add(ell((-.05, 0, .22), (.30, .30, .20)), .16, 'body')
        add(ell((.13, .36, .16), (.22, .15, .16)), .12, 'thigh')
        add(ell((.36, .14, .06), (.12, .085, .06)), .05, 'paw')
        add(ell((.45, .03, .055), (.11, .08, .057)), .05, 'paw')
        tail = [(-.06, .50, .10), (.22, .52, .10), (.45, .38, .10), (.58, .18, .10), (.62, -.02, .10)]
    # 尾
    T = np.array(tail, float)
    ts = np.linspace(0, len(T) - 1, 16)
    from scipy.interpolate import CubicSpline
    P = CubicSpline(np.arange(len(T)), T)(ts)
    for i in range(15):
        rr = lambda j: .085 - .022 * abs(j / 15 - .45)
        add(cone(P[i], P[i + 1], rr(i), rr(i + 1)), .045 if i else .10, 'tail')
    R = rot('z', yaw) @ rot('y', tiltv)
    H = [(moved(f, R, (0, 0, 0)), k, n) for f, k, n in H]

    def shift(f):
        g = lambda p: f(p - center)
        g.box = (f.box[0] + center, f.box[1] + center)
        return g
    parts = B + [(shift(f), k if i else .13, n) for i, (f, k, n) in enumerate(H)]
    return parts, center, R, P


def build(coat, mood, part='all', detail=.014, hairs=150000):
    c = COATS[coat]
    parts, center, R, tailP = cat_parts(mood)
    v, faces, n, near = blend(parts, detail, floor=0.0)
    names = np.array([p[2] for p in parts])
    base, dark, light = C(c['base']), C(c['dark']), C(c['light'])

    def color_of(p, part):
        nm = names[part]
        q = (p - center) @ R          # 頭の座標
        inhead = np.isin(nm, ['head', 'cheek', 'muzzle', 'bridge', 'ear'])
        col = np.tile(base, (len(p), 1))
        mix = lambda col, to, w: col * (1 - w[:, None]) + to * w[:, None]
        side = np.abs(q[:, 1])
        if c.get('stripes'):
            wob = noise(p, 5, 2) * .035
            w = smooth(np.sin((p[:, 0] * .85 + p[:, 2] * .35 + wob) * 27), .15, .62)
            top = smooth(p[:, 2], .10, .26)
            w = np.where(inhead, 0, w * top * .85)
            leg = np.isin(nm, ['leg']); w = np.where(leg, smooth(np.sin(p[:, 2] * 38), .4, .8) * .6, w)
            tl = nm == 'tail'
            along = np.argmin(((p[:, None] - tailP[None]) ** 2).sum(-1), 1)
            w = np.where(tl, smooth(np.sin(along * 1.55), .1, .6) * .9 + (along > 13), w)
            # 額の縞と、頬の線
            brow = smooth(q[:, 2], .07, .12) * smooth(np.cos(q[:, 1] * 52), .15, .65) * (side < .155) * (q[:, 0] > -.12)
            back = smooth(-q[:, 0], .02, .10) * smooth(np.sin(q[:, 0] * 36), .1, .6)
            chk = smooth(side, .20, .24) * smooth(np.sin((q[:, 2] + side * .25) * 46), .35, .8) * (q[:, 2] < .06)
            w = np.where(inhead & (nm != 'ear'), np.clip(brow + back * .8 + chk * .8, 0, 1) * .85, w)
            col = mix(col, dark, np.clip(w, 0, 1))
        if c.get('patch'):
            pt = C(c['patch'])
            a = noise(p, 3.1, 4 if coat == 'kohaku' else 9)
            h1 = smooth(q[:, 1], .035, .06) * smooth(q[:, 2] + q[:, 0] * -.25, -.03, .02)
            h2 = smooth(-q[:, 1], .05, .075) * smooth(q[:, 2] + q[:, 0] * -.25, .0, .05)
            col = mix(col, dark, np.where(inhead, h1, smooth(a, .12, .20) * smooth(p[:, 2], .12, .2)))
            col = mix(col, pt, np.where(inhead, h2, smooth(-a, .26, .34) * smooth(p[:, 2], .12, .2)))
            col = np.where((nm == 'tail')[:, None], pt, col)
        if c.get('tortie'):
            a = noise(p, 6.5, 3) + noise(p, 13, 5) * .55
            col = mix(col, dark, smooth(a, .16, .34) * .95)
            col = mix(col, C('#e0a566'), smooth(a, .62, .8) * .7)
            col = mix(col, dark, np.where(inhead & (q[:, 1] > 0) & (q[:, 0] > .05), smooth(q[:, 1], .0, .03) * smooth(-np.abs(q[:, 2] + .02), -.12, -.05) * .9, 0))
        # 口元、胸、足先
        if c.get('tuxedo'):
            blaze = smooth(.035 + np.clip(.08 - q[:, 2], 0, 1) * 1.15 - side, -.012, .012) * (q[:, 0] > .02) * (q[:, 2] < .16)
            col = mix(col, light, np.where(inhead & (nm != 'ear'), blaze, 0))
            col = mix(col, light, np.where(np.isin(nm, ['chest', 'paw']), 1.0, 0))
            col = mix(col, light, np.where(nm == 'leg', smooth(.30 - p[:, 2], -.02, .02), 0))
        elif coat not in ('sumi', 'azuki'):
            m = smooth(-q[:, 2] + (q[:, 0] - .2) * .5, .035, .085) * (q[:, 0] > .1) * (side < .17)
            col = mix(col, light, np.where(inhead, m, 0))
            col = mix(col, light, np.where(nm == 'muzzle', 1.0, 0))
            col = mix(col, light, np.where(nm == 'chest', .9, 0) * smooth(p[:, 0], .06, .16))
            col = mix(col, light, np.where(nm == 'paw', .85, 0))
        else:
            col = mix(col, light, np.where(np.isin(nm, ['muzzle', 'chest']), .5, 0))
        # 耳の内側
        tz = np.array([.20, .20] if mood == 'wary' else [.08, .275])
        h = np.clip(((side - .195) * tz[0] + (q[:, 2] - .13) * tz[1]) / (tz @ tz), 0, 1)
        off = np.abs((side - .195 - tz[0] * h) * tz[1] - (q[:, 2] - .13 - tz[1] * h) * tz[0]) / np.linalg.norm(tz)
        rad = .155 - .133 * h
        inner = (nm == 'ear') * smooth(q[:, 0] + .02 + .015 * h, .08 * rad, .22 * rad) * smooth(.66 * rad - off, -.012, .012) * smooth(.93 - h, 0, .08)
        col = mix(col, C(c['nose']) * .55 + .45 * C('#ffd9cc') if coat not in ('sumi', 'azuki') else C('#7a5a58'), inner * .85)
        return col

    skin = color_of(v, near)
    # 目のまわりと鼻には毛を生やさない
    q = (v - center) @ R
    eyes = [np.array([.262, s * .130, .012]) for s in (1, -1)]
    mask = np.ones(len(v))
    for e in eyes:
        mask *= np.linalg.norm((q - e) / [1, 1, 1], axis=1) > (.088 if mood in ('normal', 'wary') else .046)
    mask *= np.linalg.norm(q - [.318, 0, -.048], axis=1) > .03

    def flow(p, part):
        nm = names[part]
        qh = (p - center) @ R
        g = np.tile([-.55, 0, -1.0], (len(p), 1))
        if mood != 'normal' and mood != 'blink':
            g = np.tile([-1.0, 0, -.45], (len(p), 1))
        hd = np.isin(nm, ['head', 'cheek', 'muzzle', 'bridge'])
        out = np.c_[-np.ones(len(p)) * .6, qh[:, 1] * 3, (qh[:, 2] + .04) * 2.2] @ R.T
        g[hd] = out[hd]
        g[nm == 'ear'] = np.array([0, 0, 1]) @ R.T
        tl = nm == 'tail'
        if tl.any():
            i = np.clip(np.argmin(((p[tl][:, None] - tailP[None]) ** 2).sum(-1), 1), 0, len(tailP) - 2)
            g[tl] = tailP[i + 1] - tailP[i]
        return g
    L = {'head': .024, 'cheek': .036, 'muzzle': .013, 'bridge': .009, 'ear': .015, 'body': .036, 'chest': .056, 'thigh': .034, 'leg': .022, 'paw': .015, 'tail': .046}
    table = np.array([L[x] for x in names])
    tail = (names[near] == 'tail')[faces].all(1)
    made = {}
    for key, sel, n in (('body', ~tail, .84), ('tail', tail, .16)):
        if part == 'body' and key == 'tail':
            continue
        made[key] = [mesh(v, faces[sel], mat(attr=True, rough=.85), skin * .8),
                     fur(v, faces[sel], color_of, near, lambda p, k: table[k], int(hairs * n), flow, thick=.0036, mask=mask)]
    if part == 'tail':
        for o in made['body']:
            o.is_holdout, o.visible_shadow = True, False
        return

    at = lambda q: np.array(q) @ R.T + center
    line = mat('#2a1c18', .5)
    if mood in ('normal', 'wary'):
        big = 1.12 if mood == 'wary' else 1.0
        iris, black = mat(c['eye'], .12, coat=1.0), mat('#0c090a', .08, coat=1.0)
        rim = mat('#1d1513' if coat not in ('shiratama', 'kohaku', 'maru') else '#5a433b', .6)
        shine = mat('#ffffff', .3, emit=2.0)
        for i, s in enumerate((1, -1)):
            Re = R @ rot('z', s * 13) @ rot('y', -4)
            e = np.array([.226, s * .130, .012])
            ball(at(e - [.010, 0, 0]), (.074 * big, .089 * big, .089 * big), rim, Re)
            ball(at(e), (.076 * big, .078 * big, .078 * big), iris, Re)
            d = Re @ np.array([.034, 0, 0])
            ball(at(e) + d, (.047 * big, (.043 if mood == 'normal' else .056) * big, .062 * big), black, Re)
            ball(at(e) + Re @ np.array([.074 * big, -.022, .030]), (.012, .018, .018), shine, Re, 10)
            ball(at(e) + Re @ np.array([.077 * big, .020, -.024]), (.007, .009, .009), shine, Re, 10)
    else:
        lid = mat('#2a1c18' if coat not in ('sumi', 'hachi', 'azuki') else ('#d9c9b8' if coat != 'hachi' else '#1a1210'), .6)
        up = -1 if mood == 'asleep' else 1
        for s in (1, -1):
            pts = []
            for t in np.linspace(-1, 1, 7):
                y = s * .128 + t * .062
                z = .010 + up * (.022 - t * t * .030)
                x = .285 * math.sqrt(max(0, 1 - (y / .335) ** 2 - (z / .27) ** 2)) + .054
                pts.append(at([x, y, z]))
            wire(pts, .0125, lid)
    ball(at([.322, 0, -.046]), (.020, .030, .019), mat(c['nose'], .35, coat=.4), R)
    mouth = mat('#5b3a34' if coat not in ('sumi', 'azuki') else '#120e10', .7)
    for s in (1, -1):
        wire([at([.333, 0, -.082]), at([.338, s * .020, -.108]), at([.330, s * .052, -.106])], .0052, mouth)
        w = mat('#ffffff' if coat != 'shiratama' else '#cfc4b8', .4)
        for j, z in enumerate((-.075, -.095, -.115)):
            wire([at([.30, s * .075, z]), at([.31, s * .24, z + .012 - j * .012]), at([.24, s * .42, z + .01 - j * .035])], .0034, w, True)


# 描く範囲は 260×210。足元が (130, 150)
SCALE = 86


def shoot(coat, mood, out, px=1.5, samples=40, part='all'):
    reset(samples)
    objs_before = set(bpy.context.scene.collection.objects)
    build(coat, mood, part)
    k = SCALE * COATS[coat].get('size', 1)
    # 前を手前へ向け、少しだけ斜めにする
    from mathutils import Matrix
    face = {'normal': 30, 'blink': 30, 'wary': 26, 'relaxed': 20, 'asleep': 52}[mood]
    M = Matrix.Rotation(math.radians(-face), 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation((-.02, 0, 0))
    for o in set(bpy.context.scene.collection.objects) - objs_before:
        o.matrix_world = M @ o.matrix_world
    catcher()
    camera(0, 105 - 150, 260, 210, px)
    render(out)


if __name__ == '__main__':
    out = sys.argv[1]
    for a in sys.argv[2:]:
        coat, mood = a.split(':')
        part = 'tail' if mood.endswith('tail') else 'body' if mood in ('normal', 'blink', 'relaxed') else 'all'
        shoot(coat, mood.removesuffix('tail'), f'{out}/{coat}-{mood}.png', part=part, px=float(os.environ.get('PX', 1.5)), samples=int(os.environ.get('SPP', 40)))
