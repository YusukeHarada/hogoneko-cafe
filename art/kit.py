"""絵を作る道具。丸いおもちゃの箱庭に見えるように、形は太く丸く、色ははっきり、模様は細かくしない。
形は「ふくらみ」を溶け合わせて作り、Blender（bpy）で光を当てて描く。
座標はゲームの箱庭と同じ：x は右下へ、y は左下へ、z は上へ。"""
import colorsys
import math
import bpy
import numpy as np
from skimage.measure import marching_cubes

EL = math.asin(1 / math.sqrt(3))   # 箱庭の見下ろす角度
UNIT = math.sqrt(1.5)              # 画面の1に対する、世界の1の大きさ


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# 物の色を、明るくはっきりした色へ寄せる。猫と人は、毛色や服の色をそのまま使う
VIVID = [False]
TOY = {'#4f8273': '#6fbfa3', '#cfc3ae': '#e8c892', '#f1e9d8': '#f8e3b6', '#7fae5e': '#86bb63', '#4f7f6f': '#6fbfa3', '#d9cdb8': '#efd9a8', '#b9aea0': '#dcc7a4', '#3f7565': '#3f9c80', '#a7a59c': '#cfc6b4'}


def toy(h):
    if h.lower() in TOY:
        return hexrgb(TOY[h.lower()])
    a, s, v = colorsys.rgb_to_hsv(*hexrgb(h))
    if s > .06:
        s = min(.80, s * 1.18 + .03)
    return np.array(colorsys.hsv_to_rgb(a, s, v + (1 - v) * (.22 if s > .06 else .1)))


def srgb(h):
    return linear(toy(h) if VIVID[0] else hexrgb(h))


def reset(samples=48, sky=0.82):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 4
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .06
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.82, 0.89, 1.0, 1)
    bg.inputs[1].default_value = sky
    # 左手前の上から、暖かい日差し
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 2.5
    sun.angle = math.radians(9)
    sun.color = (1.0, 0.91, 0.77)
    o = bpy.data.objects.new('sun', sun)
    from mathutils import Vector
    o.rotation_euler = Vector((0.62, 0.50, -1.45)).to_track_quat('-Z', 'Y').to_euler()
    s.collection.objects.link(o)
    return s


def camera(cx, cy, w, h, px):
    """画面の座標 (cx, cy) を中心に、w×h の範囲を、1 あたり px 点で描く"""
    from mathutils import Vector
    s = bpy.context.scene
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h) / UNIT
    cam.clip_end = 6000
    o = bpy.data.objects.new('cam', cam)
    d = Vector((-1, 1, 0)).normalized() * math.cos(EL) + Vector((0, 0, -math.sin(EL)))
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    # 地面の上で、画面の (cx, cy) に当たる点
    x = (cx / 0.866 + cy * 2) / 2
    y = cy * 2 - x
    o.location = Vector((x, -y, 0)) - d * 2500
    s.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x = round(w * px)
    s.render.resolution_y = round(h * px)


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


_mats = {}


def mat(color=None, rough=0.7, attr=False, bump=0.0, scale=8.0, emit=0.0, coat=0.0, sheen=0.0, key=None, metal=0.0):
    bump = 0   # 表面の細かい凹凸は付けない
    if color is not None and coat < 1:
        rough = max(rough, .55)
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Sheen Weight'].default_value = sheen
    if color is not None:
        c = (*srgb(color), 1)
        b.inputs['Base Color'].default_value = c
        if emit:
            b.inputs['Emission Color'].default_value = c
            b.inputs['Emission Strength'].default_value = emit
    if attr:
        a = nt.nodes.new('ShaderNodeAttribute')
        a.attribute_name = 'col'
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    if bump:
        t = nt.nodes.new('ShaderNodeTexNoise')
        g = nt.nodes.new('ShaderNodeTexCoord')
        t.inputs['Scale'].default_value = scale
        t.inputs['Detail'].default_value = 4
        nt.links.new(g.outputs['Object'], t.inputs['Vector'])
        n = nt.nodes.new('ShaderNodeBump')
        n.inputs['Strength'].default_value = bump
        nt.links.new(t.outputs['Fac'], n.inputs['Height'])
        nt.links.new(n.outputs['Normal'], b.inputs['Normal'])
    return m


def mesh(v, f, material, colors=None, smooth=True):
    """v はゲームの座標。右手系へ直して置く"""
    v = np.asarray(v, float) * [1, -1, 1]
    me = bpy.data.meshes.new('me')
    me.from_pydata(v.tolist(), [], [tuple(int(i) for i in q[::-1]) for q in f])
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if colors is not None:
        a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.c_[colors, np.ones(len(colors))].ravel())
    me.materials.append(material)
    me.update()
    return link(bpy.data.objects.new('ob', me))


def catcher(z=0.0, size=4000, quad=None):
    ob = mesh(quad or [[-size, -size, z], [size, -size, z], [size, size, z], [-size, size, z]], [(0, 1, 2, 3)], mat('#ffffff'), smooth=False)
    ob.is_shadow_catcher = True
    return ob


# ---- ふくらみ ----

def rot(axis, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis])


def ell(c, r, R=None):
    c, r = np.array(c, float), np.array(r, float)

    def f(p):
        q = p - c
        if R is not None:
            q = q @ R
        k0 = np.linalg.norm(q / r, axis=-1)
        k1 = np.linalg.norm(q / (r * r), axis=-1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    f.box = (c - r.max(), c + r.max())
    return f


def cone(a, b, ra, rb, squash=None):
    """太さの変わる棒"""
    a, b = np.array(a, float), np.array(b, float)
    q = np.ones(3) if squash is None else 1 / np.array(squash, float)

    def f(p):
        pa, ba = (p - a) * q, (b - a) * q
        h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
        return (np.linalg.norm(pa - h[..., None] * ba, axis=-1) - (ra + (rb - ra) * h)) / q.max()
    m = max(ra, rb) * 1.2
    f.box = (np.minimum(a, b) - m, np.maximum(a, b) + m)
    return f


def moved(f, R, pivot):
    """pivot のまわりに R だけ回す"""
    pivot = np.array(pivot, float)
    g = lambda p: f((p - pivot) @ R + pivot)
    lo, hi = f.box
    cs = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])])
    cs = (cs - pivot) @ R.T + pivot
    g.box = (cs.min(0), cs.max(0))
    return g


def blend(parts, step, floor=None):
    """parts: (形, 溶け具合, 名前)。表面の点と面、いちばん近い部分の番号を返す"""
    lo = np.min([f.box[0] for f, *_ in parts], 0) - step * 4
    hi = np.max([f.box[1] for f, *_ in parts], 0) + step * 4
    ax = [np.arange(lo[i], hi[i], step) for i in range(3)]
    shape = tuple(len(a) for a in ax)
    d = np.full(shape, 9.0)
    for f, k, *_ in parts:
        # 遠い所は計算しない
        m = k * 1.5 + step * 5
        sl = tuple(slice(max(0, int((f.box[0][i] - m - lo[i]) / step)), min(shape[i], int((f.box[1][i] + m - lo[i]) / step) + 2)) for i in range(3))
        g = np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)], indexing='ij'), -1)
        e = f(g)
        o = d[sl]
        h = np.maximum(k - np.abs(o - e), 0) / k if k else 0
        d[sl] = np.minimum(o, e) - h * h * k * 0.25
    v, faces, n, _ = marching_cubes(d, 0, spacing=(step,) * 3)
    v = v + lo
    if floor is not None:
        v[:, 2] = np.maximum(v[:, 2], floor)
    near = np.argmin(np.stack([f(v) for f, *_ in parts]), 0)
    # 面の向きを外へそろえる
    a, b, c = v[faces[0]]
    return v, faces, n, near


def fur(v, faces, color_of, near, length, count, flow, thick=0.0045, seed=1, mask=None, lift=1.0):
    """表面から短い毛を生やす。color_of(点, 部分) が毛の色"""
    rng = np.random.default_rng(seed)
    tri = v[faces]
    cr = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    area = np.linalg.norm(cr, axis=1)
    if mask is not None:
        area = area * mask[faces].min(1)
    idx = rng.choice(len(faces), count, p=area / area.sum())
    u = rng.random((count, 2))
    flip = u.sum(1) > 1
    u[flip] = 1 - u[flip]
    t = tri[idx]
    p = t[:, 0] + u[:, :1] * (t[:, 1] - t[:, 0]) + u[:, 1:] * (t[:, 2] - t[:, 0])
    n = cr[idx] / np.maximum(np.linalg.norm(cr[idx], axis=1, keepdims=True), 1e-12)
    ctr = v.mean(0)
    if ((tri.mean(1) - ctr) * cr).sum() < 0:
        n = -n
    part = near[faces[idx, 0]]
    g = flow(p, part)
    g = g - (g * n).sum(1, keepdims=True) * n
    g = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)
    L = (length(p, part) * rng.uniform(0.65, 1.2, count))[:, None]
    jit = rng.normal(0, 0.22, (count, 3))
    p1 = p + (n * 0.62 * lift + g * 0.6 + jit * lift) * L * 0.5
    p2 = p1 + (n * 0.12 * lift + g * 1.0 + jit * lift) * L * 0.5
    pts = np.stack([p - n * L * 0.15, p1, p2], 1) * [1, -1, 1]
    hc = bpy.data.hair_curves.new('fur')
    hc.add_curves([3] * count)
    hc.attributes['position'].data.foreach_set('vector', pts.astype(np.float32).ravel())
    r = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT')
    r.data.foreach_set('value', np.tile(np.array([1, 0.8, 0.12]) * thick, count).astype(np.float32))
    col = color_of(p, part) * rng.uniform(0.86, 1.12, (count, 1))
    a = hc.attributes.new('col', 'FLOAT_COLOR', 'CURVE')
    a.data.foreach_set('color', np.c_[np.clip(col, 0, 1), np.ones(count)].astype(np.float32).ravel())
    hc.materials.append(mat(attr=True, rough=0.75, sheen=0.2))
    return link(bpy.data.objects.new('fur', hc))


def ball(c, r, material, R=None, seg=24):
    a = np.linspace(0, math.pi, seg)
    b = np.linspace(0, 2 * math.pi, seg * 2, endpoint=False)
    v = np.array([[math.sin(i) * math.cos(j), math.sin(i) * math.sin(j), math.cos(i)] for i in a for j in b]) * np.array(r, float)
    if R is not None:
        v = v @ R.T
    m = seg * 2
    f = [(i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(seg - 1) for j in range(m)]
    return mesh(v + np.array(c, float), f, material)


def wire(points, r, material, taper=False):
    cu = bpy.data.curves.new('w', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    s = cu.splines.new('NURBS' if len(points) > 2 else 'POLY')
    s.points.add(len(points) - 1)
    for i, q in enumerate(points):
        s.points[i].co = (q[0], -q[1], q[2], 1)
        s.points[i].radius = 1 - 0.85 * i / (len(points) - 1) if taper else 1
    s.use_endpoint_u = True
    cu.materials.append(material)
    return link(bpy.data.objects.new('w', cu))


_n = 1


def rbox(x, y, z, w, h, t, m, bevel=.8, seg=2, R=None, piv=None):
    """角の丸い箱。(x, y, z) から w×h、高さ t"""
    # 面どうしがぴったり重なると黒くなるので、箱ごとに少しだけ大きさを変える
    global _n
    _n = (_n * 7 + 3) % 101
    e = .012 + _n * .0006
    x, y, z, w, h, t = x - e, y - e, z - e * .3, w + 2 * e, h + 2 * e, t + 1.3 * e
    v = [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], [x, y, z + t], [x + w, y, z + t], [x + w, y + h, z + t], [x, y + h, z + t]]
    if R is not None:
        v = (np.array(v, float) - piv) @ R.T + piv
    ob = mesh(v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, smooth=False)
    if bevel:
        b = ob.modifiers.new('b', 'BEVEL')
        b.width = min(bevel * 2.2 + .25, .48 * min(w, h, t))
        b.segments = max(seg, 4)
    return ob


def tube(x, y, z, r0, r1, t, m, seg=40, bevel=.6):
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    e = min(bevel, t * .3)
    rings = [(r0 - e, 0), (r0, e), (r1, t - e), (r1 - e, t)]
    v = [[x + r * math.cos(i), y + r * math.sin(i), z + u] for r, u in rings for i in a]
    f = [(k * seg + i, k * seg + (i + 1) % seg, (k + 1) * seg + (i + 1) % seg, (k + 1) * seg + i) for k in range(3) for i in range(seg)]
    mesh(v[3 * seg:], [tuple(range(seg))], m, smooth=False)
    return mesh(v, f, m)


def wood(color, rough=.7, along='x', dark=.72, scale=1.0):
    """木。木目は描かず、色だけで見せる"""
    return mat(color, max(rough, .7))


def cloth(color, scale=2.2, bump=.35):
    return mat(color, .95, bump=bump, scale=scale, sheen=.35)


def pile(cx, cy, z, rx, ry, colors, count, length=2.2, seed=0, thick=.16):
    """丸い敷物。colors は中心からの距離で色を返す"""
    n, m = 40, 72
    r = np.linspace(0, 1, n)
    v = np.array([[cx + rx * q * math.cos(a), cy + ry * q * math.sin(a), z + .9 * (1 - max(0, (q - .9) / .1) ** 2)] for q in r for a in np.arange(m) * 2 * math.pi / m])
    f = [(i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n - 1) for j in range(m)]
    col = colors(np.repeat(r, m), np.tile(np.arange(m) * 2 * math.pi / m, n)) * np.ones((n * m, 1))
    return mesh(v, f, mat(attr=True, rough=.9), np.clip(col, 0, 1))


def leaf_plant(x, y, z, size, color, n=16, seed=0, up=.9):
    """葉の束。太い葉を、少しだけ"""
    n = min(n, 9)
    for i in range(n):
        a, e = i * 2.4 + seed, 1.3 - i * .85 / n
        d = np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)])
        q, L = np.array([x, y, z], float), size * .78
        v, f, *_ = blend([(cone(q, q + d * L * .5, L * .06, L * .14), 0, ''), (cone(q + d * L * .5, q + d * L, L * .14, L * .035), L * .08, '')], L * .03)
        m = mat('#ffffff', .8)
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*np.clip(srgb(color) * (.85, 1.0, 1.2)[i % 3], 0, 1), 1)
        mesh(v, f, m)
