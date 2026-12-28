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
    """頭の大きい、丸い人形。髪はかたまりで作る"""
    c = P[who]
    reset(samples)
    before = set(bpy.context.scene.collection.objects)
    skin, hair, ink = mat(c.get('skin', '#ffd9b5'), .8), mat(c['color'], .85), mat('#3a2320', .4)
    lift = lambda h: '#%02x%02x%02x' % tuple(int(255 * (v * .55 + w * .45)) for v, w in zip(toy(h), hexrgb(h)))   # 服の色は、少し明るく
    top, bottom = mat(lift(c['top']), .9), mat(lift(c['bottom']), .9)
    glad = sum(map(ord, who)) % 3 == 0      # 口を開けて笑う人もいる
    dz = -.12 if sit else 0

    def put(parts, m, step=.013, keep=None):
        v, f, *_ = blend([(*p, '') for p in parts], step)
        if keep:
            v = keep(v)
        return mesh(v, f, m)
    if sit:   # 床にあぐら
        put([(ell((.02, 0, .10), (.18, .22, .11)), 0)] + [p for s in (1, -1) for p in ((cone((.05, s * .11, .10), (.19, s * .19, .08), .085, .072), .05), (cone((.19, s * .19, .07), (.20, -s * .02, .06), .068, .06), .04))], bottom)
    else:
        for s in (1, -1):
            put([(ell((.04, s * .085, .035), (.095, .065, .045)), 0)], mat('#7a4a35', .8))
            put([(cone((0, s * .08, .05), (0, s * .075, .30), .066, .08), 0)], bottom)
    # 服、腕、手
    put([(cone((0, 0, .30 + dz), (0, 0, .52 + dz), .20, .125), 0), (ell((0, 0, .30 + dz), (.205, .215, .09)), .05)], top)
    if c.get('apron'):
        put([(cone((.028, 0, .29 + dz), (.022, 0, .50 + dz), .185, .112), 0)], mat(lift(c['apron']), .9))
        put([(ell((.225, 0, .36 + dz), (.02, .045, .035)), 0)] + [(ell((.215, s * .038, .41 + dz), (.018, .018, .022)), 0) for s in (1, -1)], mat('#fff6df', .9), .008)
    for s in (1, -1):
        w = np.array([.13, s * (.27 if sit else .24), .36 + dz])
        put([(cone((0, s * .14, .52 + dz), w, .070, .065), 0)], top)
        put([(ell(w + [.03, 0, -.045], (.052, .050, .055)), 0)], skin, .011)
    # 頭と髪
    h = np.array([0, 0, .70 if sit else .86])
    put([(ell(h, (.255, .285, .25)), 0), (ell(h + [.06, 0, -.08], (.19, .235, .155)), .06), (ell(h + [.265, 0, -.055], (.02, .022, .018)), .02), (cone((0, 0, h[2] - .30), h, .07, .07), .02)]
        + [(ell(h + [-.02, s * .285, -.04], (.04, .03, .05)), .01) for s in (1, -1)], skin, .012)
    bangs = [(ell(h + [.17, y, .165 - abs(y) * .45], (.10, .10, .075), rot('x', y * 120)), .02) for y in (-.19, -.03, .13)]
    H = [(ell(h + [-.055, 0, .06], (.27, .305, .255)), 0)]
    if c['hair'] != 'cap':
        H += bangs
    if c['hair'] == 'short':
        H += [(ell(h + [-.05, .05, .27], (.14, .12, .07)), .06)]
    if c['hair'] == 'bun':
        H += [(ell(h + [-.12, 0, .285], (.125, .125, .105)), 0)]
    if c['hair'] == 'pony':    # 横で一つに結ぶ
        H += [(ell(h + [-.02, -.31, -.06], (.075, .070, .075)), .02), (cone(h + [-.01, -.33, -.10], h + [.03, -.33, -.34], .080, .040), .05)]
    if c['hair'] in ('bob', 'cap'):
        H += [(ell(h + [-.10, 0, -.13], (.20, .27, .17)), .04)] + [(ell(h + [.03, s * .265, -.12], (.115, .065, .18 if c['hair'] == 'bob' else .14)), .04) for s in (1, -1)]
    face = ell(h + [.27, 0, -.10], (.20, .225, .20))

    def bare(v):               # 顔の前は、髪をよける
        d = face(v)
        return v + np.where(d[:, None] < 0, 1, 0) * np.array([-1.0, 0, 0]) * np.minimum(-d, .12)[:, None]
    put(H, hair, keep=bare)
    if c.get('hat'):
        knit = mat(lift(c['hat']), .95)
        put([(ell(h + [-.055, 0, .125], (.285, .32, .225)), 0)], knit)
        put([(ell(h + [-.050, 0, .080], (.305, .338, .055)), 0)], knit)
        ball(h + [-.07, 0, .375], (.065, .065, .062), mat('#fff6df', .95))
    # 目、眉、ほお、口
    fx = lambda y, z: max(.255 * math.sqrt(max(0, 1 - (y / .285) ** 2 - (z / .25) ** 2)), .06 + .19 * math.sqrt(max(0, 1 - (y / .235) ** 2 - ((z + .08) / .155) ** 2)))
    shine, blush = mat('#ffffff', .4, emit=1.0), mat('#ff9f8c', .9)
    for s in (1, -1):
        Re = rot('z', s * 24)
        ball(h + [fx(s * .105, -.02) - .004, s * .105, -.02], (.022, .036, .056), ink, Re, 16)
        ball(h + [fx(s * .105, 0) + .016, s * .105 - .012, .004], (.010, .014, .018), shine, Re, 8)
        ball(h + [fx(s * .165, -.10) - .004, s * .165, -.10], (.012, .042, .026), blush, rot('z', s * 40), 10)
        wire([h + [fx(s * y, z) + .012, s * y, z] for y, z in ((.075, .075), (.105, .085), (.14, .07))], .009, hair)
    if glad:
        ball(h + [fx(0, -.125) + .006, 0, -.128], (.014, .040, .030), mat('#c94f4a', .8), None, 12)
    else:
        wire([h + [fx(y, z) + .014, y, z] for y, z in ((-.048, -.098), (-.026, -.126), (0, -.136), (.026, -.126), (.048, -.098))], .009, mat('#a84a3e', .8))
    if c.get('glasses'):
        g = mat('#4a3b3a', .5)
        for s in (1, -1):
            wire([h + [fx(s * .105, -.02) + .045 - .25 * (s * y) , s * .105 + y, z - .02] for y, z in ((.062 * math.cos(a), .066 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24))], .008, g)
        wire([h + [fx(.04, -.01) + .040, .043, -.012], h + [fx(.04, -.01) + .040, -.043, -.012]], .008, g)
    from mathutils import Matrix
    M = Matrix.Rotation(math.radians(-45 + 6), 4, 'Z') @ Matrix.Scale(62 * (.78 if who in KID else 1), 4)
    for o in set(bpy.context.scene.collection.objects) - before:
        o.matrix_world = M @ o.matrix_world
    catcher()
    camera(20, -36, 104, 98, px)
    render(out)


if __name__ == '__main__':
    for w in sys.argv[2:] or P:
        sit = w.startswith('s-')
        shoot(w[2:] if sit else w, f"{sys.argv[1]}/{w if sit else 'p-' + w}.png", sit=sit, px=float(os.environ.get('PX', 4)), samples=int(os.environ.get('SPP', 40)))
