"""人の絵。python people.py 出力先 [人 ...]"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

P = {
    'miura1': dict(hair='bob', color='#5a3b2c', top='#e08a6a', bottom='#4f5d75'),
    'miura2': dict(hair='short', color='#2f2a2b', top='#6d8fae', bottom='#4a4644'),
    'miura3': dict(hair='short', color='#3a2c26', top='#f0c04f', bottom='#4f6f8f'),
    'saeki': dict(hair='short', color='#4a3a35', top='#5e7d74', bottom='#3d4653'),
    'mizuno': dict(hair='bob', color='#26242a', top='#c9d3d8', bottom='#56606b', glasses=1),
    'noda1': dict(hair='short', color='#c9c6c1', top='#8a6f54', bottom='#57534e'),
    'noda2': dict(hair='bun', color='#b9b4b0', top='#a86a7c', bottom='#5d5560'),
    'kataoka1': dict(hair='bun', color='#4b352b', top='#79a07f', bottom='#4d4a55'),
    'kataoka2': dict(hair='short', color='#4a4442', top='#d8b98b', bottom='#4f5a66', glasses=1),
    'neighbor': dict(hair='bob', color='#8b827c', top='#8f86ad', bottom='#4c4854'),
    'friend': dict(hair='bob', color='#7a4a34', top='#5f9aa3', bottom='#4a4f5c'),
    'guest1': dict(hair='short', color='#3c2f2b', top='#b8614a', bottom='#46505c'),
    'guest2': dict(hair='bun', color='#5c4030', top='#6f8f86', bottom='#504a4c'),
    'takada': dict(hair='short', color='#77706a', top='#8d8f77', bottom='#4a4a46'),
    'sakaki': dict(hair='short', color='#8f8a86', top='#54707a', bottom='#5b5349', glasses=1),
    'mori': dict(hair='bun', color='#3b2c28', top='#c58f9b', bottom='#4a5166'),
    'yamaguchi': dict(hair='short', color='#a9a39c', top='#7d9a68', bottom='#5a5148'),
    'ogawa1': dict(hair='bob', color='#3f2f2a', top='#d9a45f', bottom='#4b5a70'),
    'ogawa2': dict(hair='bob', color='#4a352c', top='#c96f6a', bottom='#56606b'),
    'hayashi': dict(hair='short', color='#2c2a30', top='#5f6f96', bottom='#3c414d', glasses=1),
    'aoki': dict(hair='short', color='#3a2a22', top='#a9503f', bottom='#3f4a5a'),
    'terada1': dict(hair='short', color='#5b4a40', top='#f3ead8', bottom='#6b5a4a'),
    'terada2': dict(hair='bun', color='#6a4a38', top='#e2b46a', bottom='#5c5148'),
    'fujii1': dict(hair='bob', color='#332a2c', top='#7fb0b0', bottom='#4d5468'),
    'fujii2': dict(hair='short', color='#332a2c', top='#8c7fb0', bottom='#4a4d57'),
    'ono': dict(hair='bob', color='#b3ada8', top='#5f6f8c', bottom='#4c4a50', glasses=1),
    'hori1': dict(hair='bun', color='#40302a', top='#8fa36a', bottom='#46505c'),
    'hori2': dict(hair='short', color='#40302a', top='#d98a5c', bottom='#5a6474'),
    'nishimura1': dict(hair='short', color='#6d6058', top='#7b9bb5', bottom='#55504a'),
    'nishimura2': dict(hair='bob', color='#6b4b3a', top='#cf9a8c', bottom='#4f5560'),
    'staff': dict(hair='bun', color='#4b352b', top='#e9dfc9', bottom='#4a5166', apron='#3f7565'),
    'ishii': dict(hair='bob', color='#4a3a38', top='#7fc0b4', bottom='#e8e6df'),
    'hara': dict(hair='short', color='#2f2622', top='#3f5f86', bottom='#8a7350'),
    'miyamoto': dict(hair='bun', color='#7a6a60', top='#fbf6ea', bottom='#4a3f3a', apron='#7a4a36'),
    'kinoshita': dict(hair='short', color='#6b4a34', top='#f0b45a', bottom='#5b7a9a'),
    'matsuda': dict(hair='bob', color='#9a918a', top='#b85c50', bottom='#4c5a4c', apron='#e3d3ad'),
    'kobayashi': dict(hair='short', color='#241f22', top='#d8735c', bottom='#46505c'),
    'daniel': dict(hair='short', color='#1f1917', top='#e6c65f', bottom='#3f4a5a', skin='#c48a60'),
    'linh': dict(hair='bun', color='#1d1a1e', top='#8a9fc6', bottom='#ece7dc'),
    'emma': dict(hair='bob', color='#a8683a', top='#6f8f5f', bottom='#6b5a4a', skin='#f7d4ba'),
    'sano': dict(hair='short', color='#5a4a42', top='#a9b86a', bottom='#5b5148', glasses=1),
    'vet': dict(hair='bun', color='#3a3230', top='#f4f6f4', bottom='#6f98a0'),
    'yang': dict(hair='short', color='#232026', top='#3f6f72', bottom='#4f4a48', glasses=1),
    'nakano': dict(hair='bob', color='#6b4630', top='#f1e6cf', bottom='#a5744d'),
    # 秋の後に越してくる人。b は、一緒に来る人
    'f0': dict(hair='bob', color='#4a342a', top='#f2ede0', bottom='#5f7688'),
    'f1': dict(hair='short', color='#bdb7b0', top='#7d8a6a', bottom='#57504a', glasses=1),
    'f2': dict(hair='bun', color='#5a3d2c', top='#8fae6a', bottom='#5b4a3c', apron='#d9b46a'),
    'f3': dict(hair='short', color='#6f655e', top='#f4f1ea', bottom='#3f4148'),
    'f3b': dict(hair='bun', color='#7a5a46', top='#f4f1ea', bottom='#6f4f5e'),
    'f4': dict(hair='bob', color='#3b2c28', top='#e3b85c', bottom='#4c5a70'),
    'f4b': dict(hair='short', color='#3b2c28', top='#5fa08c', bottom='#56606b'),
    'f5': dict(hair='short', color='#241f22', top='#7a93c4', bottom='#3f4654'),
    'f6': dict(hair='short', color='#35302e', top='#33506e', bottom='#2f3a48'),
    'f7': dict(hair='pony', color='#8a5a3a', top='#b9657a', bottom='#4a4e5e'),
    'f8': dict(hair='cap', color='#3a2e2a', top='#d06a4a', bottom='#41505e', hat='#33506e'),
    'f9': dict(hair='bun', color='#2c262a', top='#a9d0d6', bottom='#e8e6df'),
    'f10': dict(hair='pony', color='#6a4735', top='#f0cdb8', bottom='#6b6f86'),
    'f11': dict(hair='bob', color='#1f1c20', top='#57796b', bottom='#8b6b52', glasses=1),
    'f12': dict(hair='short', color='#a49c94', top='#5b7d8a', bottom='#4a4a50'),
    'f12b': dict(hair='bob', color='#8f7f74', top='#d99f86', bottom='#54505a'),
    'f13': dict(hair='cap', color='#2a2426', top='#4f7f9a', bottom='#46505c', hat='#c9573f'),
    'f14': dict(hair='bun', color='#cfcac4', top='#9a7fa6', bottom='#56505c'),
    'f15': dict(hair='bun', color='#2b2528', top='#7fa3cf', bottom='#4a4c58'),
    'f15b': dict(hair='bob', color='#2b2528', top='#f0c04f', bottom='#7a5a7a'),
    'f16': dict(hair='short', color='#4a3b34', top='#e9ecef', bottom='#4f5a66'),
    'f17': dict(hair='bob', color='#5b3a5a', top='#cfd6e6', bottom='#3d4150'),
    'f18': dict(hair='short', color='#8a8078', top='#2f4a63', bottom='#35404c'),
    'f19': dict(hair='short', color='#2a2524', top='#8fc4b5', bottom='#e8e6df', glasses=1),
    'f20': dict(hair='bun', color='#4e3528', top='#c8d6a4', bottom='#6a5d52'),
    'f21': dict(hair='cap', color='#6b4a38', top='#e8dcc6', bottom='#5e6a56', hat='#8a5a78'),
    'f22': dict(hair='bob', color='#a06a40', top='#e6d5a0', bottom='#5d6b4a', apron='#6d8f63'),
    'f23': dict(hair='pony', color='#1e1b1f', top='#c4564f', bottom='#50545f'),
    'f24': dict(hair='short', color='#403530', top='#d8c7a6', bottom='#44505c'),
    'f25': dict(hair='pony', color='#6b4530', top='#7fb0a8', bottom='#59505a'),
    'f26': dict(hair='short', color='#2d2829', top='#41607c', bottom='#2f3843', glasses=1),
    'f27': dict(hair='bob', color='#c08a4e', top='#6d86a8', bottom='#4a4552'),
    'f28': dict(hair='short', color='#54443a', top='#c98a4a', bottom='#55604a', apron='#e0d3b0'),
    'f29': dict(hair='short', color='#1b181c', top='#f2a65a', bottom='#3d4a5e', skin='#e2b184'),
    'f30': dict(hair='pony', color='#2a1d18', top='#c9574f', bottom='#46506a', skin='#c98f66'),
    'f31': dict(hair='short', color='#3a2f2b', top='#7c9a5e', bottom='#4c566a'),
    'f31b': dict(hair='bob', color='#3a2f2b', top='#e8836b', bottom='#56606b'),
    'f32': dict(hair='short', color='#9d958e', top='#b9863f', bottom='#4c4f45', apron='#5a7a56'),
    'f33': dict(hair='bob', color='#3a2d2a', top='#bcd8c8', bottom='#ecebe4'),
    'f34': dict(hair='pony', color='#3c2c26', top='#a9b7de', bottom='#6a6470'),
    'f35': dict(hair='bun', color='#6d5a50', top='#f5f2ea', bottom='#7a8a98'),
    'f36': dict(hair='pony', color='#9a5f45', top='#efe3c8', bottom='#7a5068'),
    'f37': dict(hair='short', color='#6a5f57', top='#f1ece0', bottom='#4b4f5b'),
    'f37b': dict(hair='short', color='#b0774a', top='#f1ece0', bottom='#7b5a4a'),
    'f38': dict(hair='cap', color='#30282a', top='#8a78ad', bottom='#4b4a56', hat='#e0b34e'),
    'f39': dict(hair='bob', color='#7a5140', top='#b4566a', bottom='#46495a'),
    'f39b': dict(hair='short', color='#7a5140', top='#6fa6cf', bottom='#5b5a50'),
    'f40': dict(hair='short', color='#d5d1cc', top='#a4574c', bottom='#4d4a48'),
    'f41': dict(hair='bob', color='#2a2326', top='#f3d27a', bottom='#5f6b80'),
    'f42': dict(hair='cap', color='#4a3630', top='#5e8f74', bottom='#3f4a5a', hat='#ece2cd'),
    'f43': dict(hair='short', color='#57473e', top='#f3efe4', bottom='#6b7f78'),
    'f44': dict(hair='pony', color='#2f2a30', top='#d8b7c4', bottom='#4d5468'),
    'f45': dict(hair='bun', color='#332b2d', top='#35556f', bottom='#30394a'),
    'f46': dict(hair='bob', color='#c4beb8', top='#5a7f86', bottom='#5d5650', glasses=1),
    'f47': dict(hair='bob', color='#2b2427', top='#c0504a', bottom='#3f4d62'),
}
TOWN = tuple(k for k in P if k[0] == 'f' and k[1].isdigit())
KID = ('miura3', 'ogawa2', 'hori2', 'f4b', 'f15b', 'f31b', 'f39b')
# 「保護施設の一日」で、床に座る人（絵の名前は s-）
SIT = ('guest1', 'guest2', 'yamaguchi', 'ogawa1', 'ogawa2', 'hayashi', 'sakaki', 'mori', 'neighbor', 'aoki', 'terada1', 'terada2', 'fujii1', 'fujii2', 'ono', 'hori1', 'hori2', 'nishimura1', 'nishimura2', 'yang') + TOWN
# 座った絵しか使わない人
SEATED = SIT[SIT.index('aoki'):]


def shoot(who, out, px=4, samples=40, sit=False):
    c = P[who]
    kid = who in KID
    reset(samples)
    before = set(bpy.context.scene.collection.objects)
    skin = mat(c.get('skin', '#f4cba6'), .55, bump=.02, scale=20)
    skin.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .12
    skin.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1, .35, .2)
    top, bottom = cloth(c['top'], 60, .5), cloth(c['bottom'], 70, .35)
    hair = mat(c['color'], .85, bump=.5, scale=14, sheen=.1)

    def put(parts, m, step=.011, keep=None):
        v, f, n, near = blend([(*p, 'x') if len(p) == 2 else p for p in parts], step)
        if keep is not None:
            keep.append(v)
        return mesh(v, f, m)
    h = np.array([.0, 0, .845])       # 頭の中心
    # 足、ズボン
    if sit:   # 床にあぐら
        for s in (1, -1):
            put([(ell((.20, -s * .085, .034), (.052, .080, .034)), 0)], mat('#fbf6ea', .9))
        put([(ell((0, 0, .10), (.125, .155, .095)), .05)] + [p for s in (1, -1) for p in ((cone((.02, s * .085, .085), (.19, s * .185, .070), .072, .060), .04), (cone((.19, s * .185, .062), (.21, -s * .02, .048), .056, .046), .03))], bottom)
    else:
        for s in (1, -1):
            put([(ell((.035, s * .078, .028), (.085, .052, .036)), 0), (cone((.0, s * .075, .03), (.0, s * .075, .06), .045, .045), .03)], mat('#5b4436', .5))
        put([(cone((0, s * .078, .055), (0, s * .07, .28), .056, .072), .02) for s in (1, -1)] + [(ell((0, 0, .31), (.115, .145, .09)), .05)], bottom)
    low = set(bpy.context.scene.collection.objects)
    # 上着
    put([(ell((0, 0, .40), (.135, .168, .15)), .02), (ell((-.005, 0, .53), (.108, .145, .10)), .08), (cone((0, -.05, .60), (0, .05, .60), .062, .062), .05)], top)
    put([(ell((.0, 0, .635), (.075, .085, .028)), .0)], mat(c['top'], .9, sheen=.3))
    if c.get('apron'):
        put([(ell((.03, 0, .37), (.128, .150, .165)), .02), (ell((.035, 0, .52), (.085, .085, .085)), .05)], cloth(c['apron'], 60, .4))
    for s in (1, -1):
        put([(cone((-.005, s * .135, .55), (.035, s * .205, .38), .055, .05), .0), (cone((.035, s * .205, .38), (.085, s * .185, .315), .05, .047), .03)], top)
        put([(ell((.105, s * .178, .293), (.04, .034, .042)), 0), (ell((.115, s * .155, .305), (.018, .014, .02)), .02)], skin)
    # 顔
    put([(ell(h, (.198, .208, .205)), .0), (ell(h + [.05, 0, -.07], (.150, .172, .125)), .08), (ell(h + [.203, 0, -.035], (.020, .019, .017)), .025)]
        + [(ell(h + [-.0, s * .205, -.025], (.032, .024, .042)), .015) for s in (1, -1)] + [(cone((0, 0, .62), (0, 0, .70), .058, .058), .03)], skin, keep=(kept := []))
    kept = kept[0]
    # 髪
    H = [(ell(h + [-.035, 0, .040], (.212, .226, .213)), .0)]
    front = [(ell(h + [.120, y, .172 - abs(y) * .34], (.075, .062, .062), rot('x', y * 160)), .045) for y in (-.145, -.075, 0, .075, .145)]
    if c['hair'] == 'short':
        H += front + [(ell(h + [-.10, 0, -.075], (.13, .165, .10)), .06), (ell(h + [-.02, .05, .22], (.10, .09, .05)), .08)]
    if c['hair'] == 'bob':
        H += front + [(ell(h + [-.075, 0, -.095], (.155, .205, .145)), .06)] + [(ell(h + [.035, s * .197, -.085], (.085, .048, .155)), .05) for s in (1, -1)]
    if c['hair'] == 'bun':
        H += front + [(ell(h + [-.10, 0, -.06], (.13, .17, .11)), .06), (ell(h + [-.115, 0, .245], (.092, .092, .085)), .02)]
    if c['hair'] == 'pony':    # 横で一つに結ぶ
        H += front + [(ell(h + [-.10, 0, -.06], (.13, .17, .11)), .06), (ell(h + [-.02, -.225, -.10], (.060, .055, .060)), .03), (cone(h + [-.01, -.235, -.13], h + [.03, -.235, -.33], .062, .030), .05)]
    if c['hair'] == 'cap':     # 毛糸の帽子の下から、少し見える
        H += [(ell(h + [-.075, 0, -.095], (.150, .200, .130)), .06)] + [(ell(h + [.035, s * .195, -.075], (.080, .045, .125)), .05) for s in (1, -1)]
    v, f, n, near = blend([(*p, 'x') for p in H], .011)
    # 顔の前は、髪をよける
    keep = ell(h + [.215, 0, -.075], (.17, .165, .165))
    d = keep(v)
    v = v + np.where(d[:, None] < 0, 1, 0) * np.array([-1.0, 0, .0]) * np.minimum(-d, .09)[:, None]
    mesh(v, f, hair)
    # 髪を一本ずつ、つむじから流す
    tone = srgb(c['color'])
    crown = h + [-.06, 0, .30]

    def color_of(p, part):
        lock = np.sin(np.arctan2(p[:, 1], p[:, 0] - crown[0]) * 17 + p[:, 2] * 9)
        return np.clip(tone * (1.12 + .22 * lock)[:, None] + .012, 0, 1)

    def flow(p, part):
        g = p - crown
        g[:, 2] = -np.abs(g[:, 2]) - .12
        if c['hair'] == 'bun':
            bun = p[:, 2] > h[2] + .19
            g[bun] = np.cross(p[bun] - (h + [-.115, 0, .245]), [0, 0, 1.0])
        return g
    flat = np.where(d < .012, 0, 1.0)
    fur(v, f, color_of, near, lambda p, k: np.full(len(p), .075), 60000, flow, thick=.0042, mask=flat, lift=.22)
    if c.get('hat'):
        knit = cloth(c['hat'], 34, .8)
        put([(ell(h + [-.045, 0, .105], (.232, .243, .175)), .0), (ell(h + [-.05, 0, .235], (.165, .175, .105)), .06)], knit)
        put([(ell(h + [-.045, 0, .062], (.247, .258, .042)), .0)], knit)
        ball(h + [-.06, 0, .355], (.052, .052, .050), mat('#fbf6ea', .95, bump=.5, scale=24, sheen=.4))
    # 目、眉、頬、口
    ink, blush = mat('#2b1e1a', .25, coat=.8), mat('#ee9b86', .8)

    def surf(y, z, o=.0):
        near = kept[(np.hypot(kept[:, 1] - h[1] - y, kept[:, 2] - h[2] - z) < .016) & (kept[:, 0] > 0)]
        return np.array([near[:, 0].max() + o - .006, h[1] + y, h[2] + z])
    shine = mat('#ffffff', .3, emit=1.5)
    for s in (1, -1):
        Re = rot('z', s * 22)
        ball(surf(s * .078, -.012, .004), (.012, .029, .041), ink, Re)
        ball(surf(s * .078, -.012, .004) + [.012, -.009, .015], (.004, .0085, .0095), shine, Re, 10)
        ball(surf(s * .122, -.070, .002), (.007, .030, .018), blush, rot('z', s * 38), 14)
        wire([surf(s * .056, .066, .006), surf(s * .084, .066, .006), surf(s * .112, .050, .006)], .0055, mat(c['color'], .8))
    wire([surf(-.032, -.080, .016), surf(0, -.106, .020), surf(.032, -.080, .016)], .0052, mat('#8d4a3e', .7))
    if c.get('glasses'):
        g = mat('#3a3a42', .25, metal=.4)
        for s in (1, -1):
            wire([surf(s * .078, -.012, .032) + [0, .043 * math.cos(a), .040 * math.sin(a)] for a in np.linspace(0, 2 * math.pi, 20)], .0045, g)
        wire([surf(-.036, -.006, .036), surf(.036, -.006, .036)], .0045, g)
    if kid:  # 子どもは、頭を少し大きく
        pass
    from mathutils import Matrix
    M = Matrix.Rotation(math.radians(-45 + 6), 4, 'Z') @ Matrix.Scale(64 * (.76 if kid else 1), 4)
    for o in set(bpy.context.scene.collection.objects) - before:
        o.matrix_world = M @ (Matrix.Translation((0, 0, -.2 if sit and o not in low else 0)) @ o.matrix_world)
    catcher()
    camera(20, -36, 104, 98, px)
    render(out)


if __name__ == '__main__':
    for w in sys.argv[2:] or P:
        sit = w.startswith('s-')
        shoot(w[2:] if sit else w, f"{sys.argv[1]}/{w if sit else 'p-' + w}.png", sit=sit, px=float(os.environ.get('PX', 4)), samples=int(os.environ.get('SPP', 40)))
