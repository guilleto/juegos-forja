"""Genera los 12 héroes de El Trono de Ceniza con Blender -> game/models/<id>.json
Uso:  D:\\Blender\\blender.exe -b -P tools/blender_heroes.py
Coordenadas del script = las de Three.js (x derecha, y arriba, z frente). Se convierte a Blender al crear.
"""
import bpy, bmesh, json, math, os, random
from mathutils import Vector, Euler, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'models')
os.makedirs(OUT, exist_ok=True)
random.seed(7)
PI = math.pi

class Ctx:
    def __init__(s): s.parts = {}; s.mats = {}
    def mat(s, name, hexc, metal=0.0, rough=.7, emi=0.0): s.mats[name] = (hexc, metal, rough, emi)

def b2(v): return Vector((v[0], -v[2], v[1]))           # three -> blender

def make(ctx, kind, pos, size, mat, rot=(0, 0, 0), sub=0, seg=14, r2=None, bevel=0.0, flat=False, jit=0.0):
    """kind: sph | cyl | box | cone.  size: sph (rx,ry,rz) | cyl/cone (r1,r2,h) via size=(r,_,h) | box (w,h,d)"""
    bm = bmesh.new()
    if kind == 'sph':
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=1.0)
        for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.z * size[1], -v.co.y * size[2]))
    elif kind in ('cyl', 'cone'):
        r1, rr2, h = size
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=rr2, depth=h)
        for v in bm.verts: v.co = Vector((v.co.x, v.co.z, -v.co.y))     # eje Z blender -> eje Y three
    else:  # box
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.z * size[1], -v.co.y * size[2]))
    if jit:
        for v in bm.verts: v.co += Vector((random.uniform(-jit, jit), random.uniform(-jit, jit), random.uniform(-jit, jit)))
    # rotación en ejes three (rx,ry,rz) y traslación
    R = Euler((rot[0], rot[1], rot[2]), 'XYZ').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=R, verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(pos), verts=bm.verts)
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [not flat] * len(me.polygons))
    ob = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(ob)
    # three(x,y,z) -> blender(x,-z,y)
    ob.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    if kind == 'box':
        m = ob.modifiers.new('b', 'BEVEL'); m.width = bevel or min(size) * .22; m.segments = 2; m.limit_method = 'NONE'
    if sub: m = ob.modifiers.new('s', 'SUBSURF'); m.levels = sub; m.render_levels = sub
    collect(ctx, ob, mat, flat)
    return ob

def collect(ctx, ob, mat, flat=False):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg); me = ev.to_mesh()
    me.calc_loop_triangles()
    nr = me.corner_normals
    for t in me.loop_triangles:
        mn = mat(t.normal, sum((me.vertices[i].co for i in t.vertices), Vector()) / 3) if callable(mat) else mat
        P = ctx.parts.setdefault(mn, {'p': [], 'n': [], 'i': [], 'k': {}})
        for k in range(3):
            l = t.loops[k]; v = me.vertices[t.vertices[k]].co
            n = (t.normal if flat else nr[l].vector)
            key = (round(v.x, 3), round(v.z, 3), round(-v.y, 3), round(n.x, 2), round(n.z, 2), round(-n.y, 2))
            if key not in P['k']:
                P['k'][key] = len(P['p']) // 3
                P['p'] += key[:3]; P['n'] += key[3:]
            P['i'].append(P['k'][key])
    ev.to_mesh_clear()
    om = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(om)

def surf(ctx, mat, rings, segs, arc, a0, fn, thick=.012, sub=0):
    """superficie abierta (capa/capucha): fn(i,j)->(x,y,z). rings x segs, solidificada."""
    bm = bmesh.new(); vs = []
    for i in range(rings):
        row = []
        for j in range(segs):
            row.append(bm.verts.new(b2(fn(i / (rings - 1), a0 + arc * j / (segs - 1)))))
        vs.append(row)
    for i in range(rings - 1):
        for j in range(segs - 1):
            bm.faces.new((vs[i][j], vs[i][j + 1], vs[i + 1][j + 1], vs[i + 1][j]))
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(ob)
    m = ob.modifiers.new('so', 'SOLIDIFY'); m.thickness = thick; m.offset = 0
    if sub: m = ob.modifiers.new('s', 'SUBSURF'); m.levels = sub
    collect(ctx, ob, mat)

def cloak(ctx, mat, y0, y1, rt, rb, arc=4.4, mid=PI, folds=6, amp=.025, zoff=-.02, thick=.014, trim=None):
    """capa abierta por delante. mid = ángulo del centro (PI = espalda)"""
    def f(u, a):
        y = y1 + (y0 - y1) * u; r = rt + (rb - rt) * u ** 1.3
        r += math.sin(a * folds) * amp * u + (math.sin(a * folds * 2.3) * amp * .3 * u)
        return (math.sin(a) * r, y, math.cos(a) * r + zoff)
    surf(ctx, mat, 12, 40, arc, mid - arc / 2, f, thick)   # +PI: a=0 -> frente(+z)
    if trim:
        def g(u, a):
            x, y, z = f(1 - u * .05, a); return (x * 1.01, y, z * 1.01)
        surf(ctx, trim, 3, 30, arc, mid - arc / 2, g, thick * 1.6, sub=0)

def skirt(ctx, mat, y0, y1, rt, rb, folds=7, amp=.02, trim=None):
    def f(u, a):
        y = y1 + (y0 - y1) * u; r = rt + (rb - rt) * u ** 1.2 + math.sin(a * folds) * amp * u
        return (math.sin(a) * r, y, math.cos(a) * r)
    surf(ctx, mat, 12, 40, 2 * PI, 0, f, .014)
    if trim:
        make(ctx, 'cyl', (0, y0 + .018, 0), (rb * 1.02, rb * 1.03, .035), trim, seg=36, sub=0)

# ---------------------------------------------------------------- humanoid base
def humanoid(c, w=1.0, h=1.0, skin='skin', tunic='tunic', pants='pants', boots='boots', legs=True, bulk=1.0,
             arms='skin', arm_mat=None, gloves=None, head_s=1.0, neck=True, hands=True):
    """Devuelve dict con posiciones útiles."""
    S = h
    ly = .30 * S
    if legs:
        for sx in (-1, 1):
            make(c, 'cyl', (sx * .07 * w, ly * .55, 0), (.05 * w * bulk, .042 * w * bulk, ly * 1.0), pants, seg=12)
            make(c, 'cyl', (sx * .07 * w, .06 * S, 0), (.052 * w * bulk, .06 * w * bulk, .13 * S), boots, seg=12)
            make(c, 'box', (sx * .07 * w, .022 * S, .035 * w), (.075 * w * bulk, .045 * S, .15 * w), boots, bevel=.014)
    # torso
    ty = ly + .17 * S
    make(c, 'cyl', (0, ty, 0), (.13 * w * bulk, .165 * w * bulk, .31 * S), tunic, seg=16)
    make(c, 'sph', (0, ty + .05 * S, .0), (.16 * w * bulk, .13 * S, .1 * w * bulk), tunic)        # pecho
    # cuello y cabeza
    hy = ty + .31 * S / 2 + .13 * S * head_s + .02
    if neck: make(c, 'cyl', (0, hy - .1 * S * head_s, 0), (.04, .045, .06 * S), skin, seg=10, sub=0)
    make(c, 'sph', (0, hy, 0), (.088 * head_s, .1 * head_s, .092 * head_s), skin, seg=18)         # cráneo
    make(c, 'sph', (0, hy - .035 * head_s, .02 * head_s), (.075 * head_s, .07 * head_s, .075 * head_s), skin, seg=14)  # mandíbula
    make(c, 'sph', (0, hy - .01 * head_s, .088 * head_s), (.016, .02, .018), skin, seg=8, sub=0)  # nariz
    for sx in (-1, 1):
        make(c, 'sph', (sx * .035 * head_s, hy + .008 * head_s, .08 * head_s), (.014, .016, .01), 'eye', seg=8, sub=0)
        make(c, 'sph', (sx * .087 * head_s, hy - .01 * head_s, 0), (.012, .026, .018), skin, seg=8, sub=0)  # orejas
    # brazos
    sy = ty + .13 * S; am = arm_mat or tunic
    for sx in (-1, 1):
        make(c, 'sph', (sx * .17 * w * bulk, sy, 0), (.058 * w * bulk, .055 * bulk, .055 * bulk), am)
        make(c, 'cyl', (sx * .205 * w * bulk, sy - .12 * S, .02), (.043 * bulk, .036 * bulk, .24 * S), am, rot=(0, 0, sx * .13), seg=12)
        if gloves: make(c, 'cyl', (sx * .225 * w * bulk, sy - .2 * S, .03), (.04 * bulk, .042 * bulk, .1 * S), gloves, rot=(0, 0, sx * .13), seg=12)
        if hands: make(c, 'sph', (sx * .228 * w * bulk, sy - .26 * S, .035), (.036 * bulk, .04 * bulk, .036 * bulk), gloves or skin)
    return dict(ty=ty, hy=hy, sy=sy, ly=ly)

def belt(c, y, r, mat='belt', buckle='gold', w=1.0, pouch=True):
    make(c, 'cyl', (0, y, 0), (r, r * 1.01, .045), mat, seg=20, sub=0)
    make(c, 'box', (0, y, r * .98), (.045, .05, .018), buckle, bevel=.006)
    if pouch:
        make(c, 'box', (r * .95, y - .03, .04), (.06, .07, .05), mat, bevel=.01)
        make(c, 'sph', (r * .95, y + .005, .04), (.034, .018, .028), mat)

def straps(c, y0, y1, w, mat='belt'):
    for s in (-1, 1):
        make(c, 'box', (0, (y0 + y1) / 2, .06 * w), (.03, abs(y1 - y0) * 1.15, .02), mat,
             rot=(0, 0, s * .6), bevel=.006)

def hair_cap(c, hy, mat, hs=1.0, back=.045, top=1.0):
    make(c, 'sph', (0, hy + .018 * hs, -.012 * hs), (.098 * hs, .098 * hs * top, .1 * hs), mat, seg=18)

# ---------------------------------------------------------------- armas
def staff(c, x, y, z, h=1.0, orb='orb', wood='wood', gold='gold', fancy=False):
    make(c, 'cyl', (x, y + h / 2, z), (.019, .024, h), wood, seg=10, sub=0)
    for k in range(4):
        make(c, 'sph', (x + (k % 2 - .5) * .012, y + h - .06 + k * .02, z + (k // 2 - .5) * .012), (.028, .02, .028), wood, sub=0)
    make(c, 'sph', (x, y + h + .06, z), (.052, .052, .052), orb, seg=18)
    make(c, 'cyl', (x, y + h - .02, z), (.03, .04, .03), gold, seg=12, sub=0)
    make(c, 'cyl', (x, y + h - .12, z), (.026, .026, .025), gold, seg=12, sub=0)
    cl = c.parts  # garra decorativa
    for a in range(4):
        aa = a * PI / 2 + .3
        make(c, 'cone', (x + math.sin(aa) * .045, y + h + .02, z + math.cos(aa) * .045), (.016, .003, .1), wood,
             rot=(math.cos(aa) * -.3, 0, math.sin(aa) * .3), seg=6, sub=0)
    if fancy:
        make(c, 'cyl', (x, y + h + .06, z), (.1, .1, .014), gold, rot=(PI / 2, 0, 0), seg=24, sub=0)
        for a in range(10):
            aa = a * PI / 5
            make(c, 'cone', (x + math.cos(aa) * .11, y + h + .06 + math.sin(aa) * .11, z), (.012, .002, .08), gold,
                 rot=(0, 0, aa - PI / 2), seg=6, sub=0)

def sword(c, x, y, z, L=.62, blade='steel', guard='gold', grip='leather', tilt=(0, 0, 0), wid=.05):
    # gira todo alrededor de (x,y,z) mediante tilt (rx, ry, rz) aplicando por pieza
    R = Euler(tilt, 'XYZ').to_matrix()
    def at(dy): v = R @ Vector((0, dy, 0)); return (x + v.x, y + v.y, z + v.z)
    make(c, 'box', at(L / 2 + .02), (wid, L, .012), blade, rot=tilt, bevel=.004, sub=0)
    make(c, 'cone', at(L + .06), (wid * .5, .002, .08), blade, rot=tilt, seg=4, sub=0)
    make(c, 'box', at(.01), (.19, .03, .035), guard, rot=tilt, bevel=.008)
    make(c, 'cyl', at(-.07), (.014, .014, .12), grip, rot=tilt, seg=8, sub=0)
    make(c, 'sph', at(-.14), (.022, .022, .022), guard, seg=10, sub=0)

def dagger(c, x, y, z, L=.3, tilt=(0, 0, 0), blade='steel', guard='gold'):
    sword(c, x, y, z, L=L, blade=blade, guard=guard, tilt=tilt, wid=.04)

def spear(c, x, y, z, h=1.15, wood='wood', steel='steel'):
    make(c, 'cyl', (x, y + h / 2, z), (.016, .018, h), wood, seg=8, sub=0)
    make(c, 'cone', (x, y + h + .1, z), (.03, .001, .22), steel, seg=4, sub=0)
    make(c, 'cyl', (x, y + h - .02, z), (.03, .03, .03), 'gold', seg=10, sub=0)

def hammer(c, x, y, z, rot):
    # mango + cabeza, orientados con rot
    R = Euler(rot, 'XYZ').to_matrix()
    def at(v): q = R @ Vector(v); return (x + q.x, y + q.y, z + q.z)
    make(c, 'cyl', at((0, .3, 0)), (.022, .026, .7), 'wood', rot=rot, seg=10, sub=0)
    make(c, 'box', at((0, .67, 0)), (.3, .17, .17), 'steel', rot=rot, bevel=.03)
    make(c, 'box', at((0, .67, 0)), (.07, .2, .2), 'steel2', rot=rot, bevel=.02)
    make(c, 'cyl', at((0, .04, 0)), (.03, .03, .03), 'leather', rot=rot, seg=8, sub=0)

def bow(c, x, y, z, R=.38):
    n = 12
    pts = []
    for i in range(n + 1):
        a = -PI * .42 + PI * .84 * i / n
        pts.append((x, y + math.sin(a) * R, z - (math.cos(a) * R - R * .62) * .0 + (math.cos(a) - 1) * R * .4))
    for i in range(n):
        p, q = Vector(pts[i]), Vector(pts[i + 1]); mid = (p + q) / 2; d = q - p
        ang = math.atan2(d.z, d.y)
        make(c, 'cyl', tuple(mid), (.016 - i * 0 * .001, .016, d.length * 1.15), 'wood', rot=(-ang + PI * 0, 0, 0), seg=8, sub=0)
    make(c, 'cyl', (x, y, z), (.003, .003, 2 * R * math.sin(PI * .42)), 'steel', seg=4, sub=0)
    make(c, 'cyl', (x, y, z + .005), (.022, .022, .1), 'leather', rot=(0, 0, 0), seg=8, sub=0)

def axe(c, x, y, z, rot=(0, 0, 0), L=.6):
    R = Euler(rot, 'XYZ').to_matrix()
    def at(v): q = R @ Vector(v); return (x + q.x, y + q.y, z + q.z)
    make(c, 'cyl', at((0, L / 2 - .05, 0)), (.02, .024, L), 'wood', rot=rot, seg=8, sub=0)
    make(c, 'box', at((.07, L - .08, 0)), (.16, .18, .02), 'steel', rot=rot, bevel=.008)
    make(c, 'box', at((0, L - .08, 0)), (.05, .1, .05), 'steel2', rot=rot, bevel=.01)

def shield(c, x, y, z):
    make(c, 'cyl', (x, y, z), (.2, .2, .03), 'wood', rot=(0, 0, PI / 2), seg=24, sub=0)
    for k in range(10):
        a = k * PI / 5
        make(c, 'box', (x + .002, y + math.sin(a) * .1, z + math.cos(a) * .1), (.02, .2, .016), 'metal2', rot=(a, 0, 0) if False else (0, 0, 0), bevel=.004, sub=0) if False else None
    make(c, 'cyl', (x - .02, y, z), (.2, .2, .012), 'steel2', rot=(0, 0, PI / 2), seg=24, sub=0)
    make(c, 'cyl', (x - .03, y, z), (.17, .17, .025), 'wood', rot=(0, 0, PI / 2), seg=24, sub=0)
    make(c, 'sph', (x - .05, y, z), (.04, .06, .06), 'steel', seg=14)
    for a in range(6):
        aa = a * PI / 3
        make(c, 'box', (x - .05, y + math.sin(aa) * .1, z + math.cos(aa) * .1), (.012, .02, .15), 'steel2',
             rot=(-aa, 0, 0), bevel=.003, sub=0)

# ---------------------------------------------------------------- sombrero de bruja / capucha
def witch_hat(c, hy, mat, band, buckle='gold', tilt=.0, hs=1.0):
    make(c, 'cyl', (0, hy + .05, 0), (.2 * hs, .2 * hs, .014), mat, seg=28)       # ala
    make(c, 'cyl', (0, hy + .075, -.005), (.1 * hs, .085 * hs, .07), mat, seg=20)
    make(c, 'cone', (0, hy + .19, -.02), (.085 * hs, .045 * hs, .17), mat, rot=(-.15, 0, 0), seg=20)
    make(c, 'cone', (0, hy + .31, -.075), (.047 * hs, .01, .12), mat, rot=(-.5, 0, 0), seg=16)
    make(c, 'cyl', (0, hy + .065, 0), (.102 * hs, .102 * hs, .02), band, seg=20, sub=0)
    make(c, 'box', (0, hy + .065, .1 * hs), (.04, .035, .014), buckle, bevel=.005)

def hood(c, hy, mat, trim=None, hs=1.0, open_front=True, shadow=True):
    def f(u, a):
        # casco que cubre cabeza desde la frente hasta la nuca
        phi = u * PI * .62
        r = (.112 + .004 * math.sin(a * 5)) * hs
        return (math.sin(a) * math.sin(phi) * r * 1.02, hy + .005 + math.cos(phi) * r * 1.08, math.cos(a) * math.sin(phi) * r - .005)
    surf(c, mat, 10, 28, PI * 1.55, PI - PI * 1.55 / 2, f, .018)
    # punta trasera
    make(c, 'cone', (0, hy - .01, -.1 * hs), (.07 * hs, .02, .16), mat, rot=(PI / 2 + .5, 0, 0), seg=12)
    if shadow:
        make(c, 'sph', (0, hy - .015, .052 * hs), (.075, .085, .05), 'shadow', seg=12, sub=0)

# ---------------------------------------------------------------- personajes
def finish(c, cid, headY):
    parts = []
    for name, d in c.parts.items():
        hx, me, ro, em = c.mats[name]
        parts.append(dict(c=hx, m=me, r=ro, e=em, p=d['p'], n=d['n'], i=d['i']))
    with open(os.path.join(OUT, cid + '.json'), 'w') as f:
        json.dump(dict(id=cid, headY=headY, parts=parts), f, separators=(',', ':'))
    tris = sum(len(p['i']) // 3 for p in parts)
    print(cid, 'tris', tris, 'KB', os.path.getsize(os.path.join(OUT, cid + '.json')) // 1024)

def base_mats(c, skin='#efc9a0'):
    c.mat('skin', skin, 0, .6); c.mat('eye', '#1d1410', 0, .3)
    c.mat('wood', '#7a4a22', 0, .8); c.mat('leather', '#5b3a1e', 0, .75); c.mat('belt', '#4a2e18', 0, .7)
    c.mat('gold', '#e0b34a', .85, .3); c.mat('steel', '#cfd5dd', .9, .25); c.mat('steel2', '#8d96a3', .85, .35)
    c.mat('shadow', '#0d0a10', 0, 1); c.mat('boots', '#4a2c18', 0, .8); c.mat('dark', '#2a2220', 0, .8)

def aldara():
    c = Ctx(); base_mats(c); c.mat('green', '#3f8f3a', 0, .85); c.mat('green2', '#2d6a2c', 0, .9); c.mat('dress', '#4aa04a', 0, .8)
    c.mat('trim', '#c8b35a', .6, .4); c.mat('arrow', '#e8dcc0', 0, .7); c.mat('hairb', '#3a2416', 0, .6)
    b = humanoid(c, w=.92, tunic='dress', pants='green2', boots='boots', arm_mat='dress', gloves='leather', legs=False)
    skirt(c, 'dress', .02, .36, .12, .27, trim='trim')
    belt(c, .37, .14, w=.9)
    hy = b['hy']
    cloak(c, 'green', .0, .62, .13, .34, arc=4.6, mid=PI, folds=5, amp=.03, trim='trim')
    make(c, 'sph', (0, hy + .005, -.03), (.104, .104, .11), 'hairb', seg=16)
    hood(c, hy, 'green', hs=1.05, shadow=False)
    make(c, 'cyl', (.1, b['ty'] + .14, -.12), (.045, .05, .3), 'leather', rot=(.25, 0, -.35), seg=10, sub=0)  # carcaj
    for k in range(4):
        make(c, 'cone', (.14 + k * .01 - .02, b['ty'] + .31 + k * .005, -.07 - k * .01), (.008, .0, .07), 'arrow', rot=(.25, 0, -.35), seg=4, sub=0)
        make(c, 'cyl', (.135 + k * .01 - .02, b['ty'] + .27 + k * .005, -.075 - k * .01), (.004, .004, .12), 'wood', rot=(.25, 0, -.35), seg=4, sub=0)
    bow(c, .26, .43, .1, R=.4)
    finish(c, 'aldara', hy + .1)

def brannoc():
    c = Ctx(); base_mats(c, '#e0b890'); c.mat('shirt', '#c99a2a', 0, .85); c.mat('apron', '#7a4a22', 0, .8)
    c.mat('hair', '#1e1612', 0, .6); c.mat('pants', '#4a3b2a', 0, .9)
    b = humanoid(c, w=1.35, h=.96, tunic='shirt', pants='pants', arm_mat='skin', bulk=1.15, gloves='leather', head_s=.95)
    # hombros de la camisa
    for sx in (-1, 1): make(c, 'sph', (sx * .21 * 1.35 * 1.15, b['sy'], 0), (.085, .075, .08), 'shirt')
    # delantal
    make(c, 'box', (0, b['ty'] - .06, .105 * 1.35), (.26, .34, .035), 'apron', bevel=.012)
    make(c, 'box', (0, b['ty'] + .17, .112 * 1.35), (.09, .1, .02), 'apron', bevel=.008)
    belt(c, b['ly'] + .06, .2, w=1.4)
    for sx in (-1, 1): make(c, 'box', (sx * .09, b['ty'] + .16, .03), (.025, .14, .22), 'apron', bevel=.006, sub=0)
    hy = b['hy']
    hair_cap(c, hy, 'hair', .98)
    make(c, 'sph', (0, hy - .05, .04), (.082, .075, .075), 'hair', seg=14)      # barba
    make(c, 'sph', (0, hy - .105, .05), (.05, .06, .045), 'hair', seg=12)
    make(c, 'sph', (0, hy - .02, .085), (.055, .018, .02), 'hair', seg=8, sub=0)  # bigote
    hammer(c, .34, .43, .06, (0, 0, -1.9))                                         # al hombro
    finish(c, 'brannoc', hy + .1)

def lirien():
    c = Ctx(); base_mats(c); c.mat('cream', '#f2ead3', 0, .8); c.mat('gold2', '#e8b93a', .4, .5, ); c.mat('hairy', '#e8c76a', 0, .5)
    c.mat('orb', '#ffd45a', 0, .2, 2.2)
    b = humanoid(c, w=.9, tunic='cream', arm_mat='cream', legs=False, gloves='gold')
    skirt(c, 'cream', .0, .4, .12, .29, folds=9, amp=.02, trim='gold2')
    # sobrefalda dorada abierta
    cloak(c, 'gold2', .0, .45, .11, .31, arc=3.0, mid=0.0, folds=4, amp=.015, zoff=.015, trim='gold')
    belt(c, .38, .135, mat='gold2', buckle='gold', pouch=False)
    cloak(c, 'cream', .0, .6, .14, .38, arc=4.4, mid=PI, folds=6, amp=.03, trim='gold')
    hy = b['hy']
    make(c, 'sph', (0, hy + .018, -.015), (.098, .098, .105), 'hairy', seg=16)
    make(c, 'sph', (0, hy + .105, -.05), (.04, .04, .04), 'hairy', seg=12)                      # moño
    make(c, 'cyl', (0, hy + .09, 0), (.1, .1, .014), 'gold', rot=(.15, 0, 0), seg=20, sub=0)  # diadema
    make(c, 'sph', (0, hy - .02, .088), (.0, .0, .0), 'skin', seg=4, sub=0) if False else None
    for sx in (-1, 1): make(c, 'cyl', (sx * .12, b['sy'] - .04, 0), (.06, .075, .1), 'cream', rot=(0, 0, sx * .35), seg=12)   # mangas amplias
    staff(c, .27, .0, .09, h=1.08, orb='orb', fancy=True)
    finish(c, 'lirien', hy + .1)

def pico():
    c = Ctx(); base_mats(c, '#f0c9a6'); c.mat('blue', '#3a74c8', 0, .8); c.mat('blue2', '#2b5aa0', 0, .85); c.mat('curls', '#e8bb4a', 0, .6)
    c.mat('pants', '#4a3a30', 0, .9); c.mat('cream', '#f2ead3', 0, .8)
    b = humanoid(c, w=1.05, h=.74, tunic='blue', pants='pants', boots='boots', arm_mat='blue', head_s=1.55, bulk=1.1)
    make(c, 'cone', (0, b['ty'] + .02, 0), (.16, .2, .15), 'blue2', seg=16)    # capucha caída sobre hombros
    belt(c, b['ly'] + .06, .165)
    hy = b['hy']
    for i in range(22):
        a = random.random() * PI * 2; e = random.random() * 1.2 + .1
        make(c, 'sph', (math.sin(a) * math.cos(e) * .14, hy + .035 + math.sin(e) * .11, math.cos(a) * math.cos(e) * .13 - .02), (.05, .05, .05), 'curls', seg=8, sub=0) if e > .5 or math.cos(a) < .25 else None
    for sx in (-1, 1): make(c, 'sph', (sx * .06, hy + .05, .13), (.04, .035, .035), 'curls', seg=8, sub=0)
    make(c, 'box', (0, hy + .03, .15), (.008, .008, .008), 'skin', sub=0)
    shield(c, -.3, .33, .02)
    dagger(c, .27, .27, .06, L=.4, tilt=(.0, 0, -.12))
    finish(c, 'pico', hy + .16)

def kael():
    c = Ctx(); base_mats(c); c.mat('plate', '#b8c0cc', .9, .28); c.mat('plate2', '#8f98a6', .9, .38); c.mat('blue', '#2a3f78', 0, .85)
    c.mat('plume', '#b22222', 0, .7); c.mat('under', '#4a3a2a', 0, .8)
    b = humanoid(c, w=1.2, h=1.04, skin='plate', tunic='plate', pants='plate2', boots='plate2', arm_mat='plate', gloves='plate2', bulk=1.1, neck=False, head_s=1)
    ty = b['ty']; hy = b['hy']
    cloak(c, 'blue', .02, .66, .17, .4, arc=3.9, mid=PI, folds=6, amp=.035, zoff=-.04, trim='gold')
    make(c, 'box', (0, ty + .04, .09), (.27, .2, .09), 'plate', bevel=.03)                         # peto
    make(c, 'box', (0, ty - .09, .105), (.2, .14, .06), 'plate2', bevel=.02)                      # faldón
    for k in range(3): make(c, 'box', (0, ty - .2 + k * .02, .1 - k * .005), (.27 - k * .015, .035, .13), 'plate', bevel=.012, sub=0)
    belt(c, b['ly'] + .12, .18, mat='belt', pouch=False)
    for sx in (-1, 1):
        make(c, 'sph', (sx * .24, b['sy'] + .01, 0), (.095, .08, .09), 'plate', seg=14)             # hombreras
        make(c, 'cyl', (sx * .24, b['sy'] - .04, 0), (.1, .095, .06), 'plate2', seg=14, sub=0)
        make(c, 'box', (sx * .075, b['ly'] * .72, .05), (.07, .09, .075), 'plate', bevel=.02)         # rodillas
    # yelmo cerrado
    make(c, 'sph', (0, hy, 0), (.105, .12, .11), 'plate', seg=18)
    make(c, 'box', (0, hy - .005, .095), (.15, .02, .03), 'shadow', bevel=.006, sub=0)
    make(c, 'box', (0, hy - .045, .1), (.012, .08, .02), 'shadow', sub=0)
    make(c, 'box', (0, hy + .12, 0), (.016, .05, .16), 'plate2', bevel=.004, sub=0)
    make(c, 'sph', (0, hy + .12, -.1), (.035, .06, .12), 'plume', rot=(.6, 0, 0), seg=12)
    make(c, 'sph', (0, hy + .08, -.17), (.03, .07, .06), 'plume', rot=(.9, 0, 0), seg=10)
    sword(c, .29, .36, .12, L=.7, tilt=(.1, 0, -.02))
    finish(c, 'kael', hy + .15)

def ysolde():
    c = Ctx(); base_mats(c); c.mat('purple', '#7a3fb8', 0, .85); c.mat('purple2', '#552a88', 0, .9); c.mat('hairb', '#6a4026', 0, .6)
    c.mat('orb', '#c28bff', 0, .2, 2.4); c.mat('trim', '#e0b34a', .7, .4); c.mat('pants', '#3a2a50', 0, .9)
    b = humanoid(c, w=.92, tunic='purple', arm_mat='purple2', legs=False, gloves='leather')
    skirt(c, 'purple', .0, .38, .12, .29, folds=8, amp=.025, trim='trim')
    cloak(c, 'purple2', .0, .62, .15, .36, arc=4.4, mid=PI, folds=5, amp=.04, trim='trim')
    belt(c, .38, .14, w=.9)
    for sx in (-1, 1): make(c, 'cyl', (sx * .14, b['sy'] - .06, .02), (.06, .085, .13), 'purple2', rot=(0, 0, sx * .45), seg=12)
    hy = b['hy']
    for sx in (-1, 1): make(c, 'sph', (sx * .06, hy - .1, -.04), (.04, .15, .04), 'hairb', seg=8, sub=0)
    make(c, 'sph', (0, hy + .018, -.035), (.1, .1, .115), 'hairb', seg=16)
    make(c, 'cyl', (0, hy - .12, -.06), (.07, .045, .2), 'hairb', seg=10)
    witch_hat(c, hy + .02, 'purple2', 'leather')
    staff(c, .27, .0, .09, h=1.12, orb='orb')
    finish(c, 'ysolde', hy + .36)

def odrin():
    c = Ctx(); base_mats(c, '#e2b78e'); c.mat('olive', '#6d7d36', 0, .85); c.mat('olive2', '#4f6a30', 0, .9); c.mat('tan', '#9a7a30', 0, .85)
    c.mat('hair', '#2a1c14', 0, .6); c.mat('pants', '#3e3226', 0, .9); c.mat('band', '#1f1f1a', 0, .8)
    b = humanoid(c, w=1.3, h=1.0, tunic='tan', pants='pants', boots='boots', arm_mat='skin', bulk=1.1, gloves='leather')
    ty = b['ty']; hy = b['hy']
    cloak(c, 'olive', .0, .66, .17, .42, arc=3.8, mid=PI, folds=5, amp=.04, zoff=-.04, trim='olive2')
    make(c, 'sph', (0, b['sy'] + .02, -.02), (.22, .07, .13), 'olive', seg=16)          # esclavina
    make(c, 'cone', (0, ty + .2, .0), (.22, .18, .12), 'olive2', seg=18)
    straps(c, ty + .24, ty - .06, 1.7); belt(c, b['ly'] + .09, .185)
    for sx in (-1, 1):
        make(c, 'cyl', (sx * .27, b['sy'] - .15, .03), (.05, .05, .1), 'leather', rot=(0, 0, sx * .13), seg=10, sub=0)   # brazales
        make(c, 'sph', (sx * .075, b['ly'] * .72, .05), (.055, .06, .055), 'leather', seg=8, sub=0)                         # rodilleras
    make(c, 'sph', (0, hy + .018, -.015), (.095, .092, .1), 'hair', seg=16)
    make(c, 'cyl', (0, hy + .03, 0), (.093, .093, .035), 'band', seg=16, sub=0)
    make(c, 'sph', (0, hy - .075, .06), (.062, .045, .045), 'hair', seg=10)               # barba corta
    axe(c, .34, .24, .08, rot=(.1, 0, -.35), L=.62)
    finish(c, 'odrin', hy + .1)

def mirela():
    c = Ctx(); base_mats(c); c.mat('pink', '#d46a8a', 0, .85); c.mat('pink2', '#a84660', 0, .9); c.mat('cream', '#f1e6cf', 0, .85)
    c.mat('hairb', '#7a4a2c', 0, .6); c.mat('red', '#c0405a', 0, .85); c.mat('trim', '#f4dcc0', 0, .8)
    b = humanoid(c, w=.92, tunic='pink', arm_mat='cream', legs=False, gloves='cream', hands=True)
    skirt(c, 'pink', .0, .37, .12, .28, folds=8, amp=.02, trim='trim')
    skirt(c, 'pink2', .12, .35, .12, .2, folds=5, amp=.015)
    make(c, 'cyl', (0, .385, 0), (.14, .15, .08), 'pink2', seg=18)                    # corsé
    belt(c, .37, .145, mat='pink2', pouch=False)
    # mangas abullonadas
    for sx in (-1, 1):
        make(c, 'sph', (sx * .19, b['sy'], 0), (.07, .08, .07), 'cream')
        make(c, 'cyl', (sx * .22, b['sy'] - .12, .02), (.048, .042, .2), 'pink2', rot=(0, 0, sx * .13), seg=12)
    # esclavina y capucha
    make(c, 'cone', (0, b['sy'] - .01, 0), (.2, .13, .09), 'cream', seg=20)
    hy = b['hy']
    make(c, 'sph', (0, hy + .018, -.03), (.1, .1, .11), 'hairb', seg=16)
    for sx in (-1, 1): make(c, 'cyl', (sx * .08, hy - .08, -.03), (.035, .028, .16), 'hairb', seg=8)
    hood(c, hy + .01, 'red', hs=1.0, shadow=False)
    make(c, 'sph', (0, hy + .05, .09), (.09, .02, .03), 'hairb', seg=8, sub=0)               # flequillo
    dagger(c, .27, .33, .08, L=.46, tilt=(.15, 0, -.2))
    finish(c, 'mirela', hy + .1)

def vexra():
    c = Ctx(); base_mats(c, '#1a1318'); c.mat('purple', '#5a2a8a', 0, .85); c.mat('purple2', '#3c1c66', 0, .9); c.mat('trim', '#c9a8ff', .5, .4)
    c.mat('glow', '#ffd23a', 0, .2, 3.0)
    b = humanoid(c, w=1.02, tunic='purple', arm_mat='purple2', legs=True, pants='purple2', boots='dark', gloves='dark')
    skirt(c, 'purple', .0, .38, .13, .31, folds=8, amp=.03, trim='trim')
    cloak(c, 'purple2', .0, .64, .15, .42, arc=4.8, mid=PI, folds=6, amp=.05, trim='trim')
    belt(c, .37, .155, mat='dark')
    straps(c, b['ty'] + .22, b['ty'] - .06, 1.0, 'dark')
    hy = b['hy']
    make(c, 'sph', (0, hy, .02), (.085, .085, .06), 'shadow', seg=12, sub=0)
    hood(c, hy, 'purple', hs=1.12)
    for sx in (-1, 1): make(c, 'sph', (sx * .035, hy + .005, .075), (.015, .01, .008), 'glow', seg=8, sub=0)
    for sx in (-1, 1): make(c, 'sph', (sx * .21, b['sy'] + .01, 0), (.07, .05, .06), 'purple', seg=10)
    dagger(c, -.24, .22, .1, L=.42, tilt=(0, 0, .5)); dagger(c, .26, .26, .1, L=.42, tilt=(.5, 0, -.1))
    finish(c, 'vexra', hy + .12)

def gorrak():
    c = Ctx(); base_mats(c, '#d9ab84'); c.mat('red', '#b52a22', 0, .85); c.mat('plate', '#b8905a', .7, .4); c.mat('plate2', '#7a5a3a', .7, .5)
    c.mat('gold2', '#d9b24a', .8, .35); c.mat('tunic', '#c89a30', 0, .85); c.mat('hair', '#26180f', 0, .6); c.mat('pants', '#4a3a2c', 0, .9)
    b = humanoid(c, w=1.32, h=1.02, tunic='tunic', pants='pants', boots='plate2', arm_mat='skin', bulk=1.12, gloves='leather')
    ty = b['ty']; hy = b['hy']
    cloak(c, 'red', .02, .66, .17, .42, arc=4.1, mid=PI, folds=6, amp=.04, zoff=-.04, trim='gold2')
    make(c, 'box', (0, ty + .03, .115), (.3, .23, .08), 'plate2', bevel=.03)
    make(c, 'box', (0, ty + .03, .12), (.12, .2, .06), 'plate', bevel=.02)
    straps(c, ty + .22, ty - .1, 1.6, 'leather')
    belt(c, b['ly'] + .1, .19, buckle='gold2')
    for sx in (-1, 1):
        make(c, 'sph', (sx * .29, b['sy'] + .01, 0), (.11, .08, .1), 'plate', seg=14)
        make(c, 'cyl', (sx * .29, b['sy'] - .03, 0), (.115, .105, .06), 'plate2', seg=14, sub=0)
        make(c, 'cyl', (sx * .26, b['sy'] - .17, .03), (.055, .055, .1), 'plate2', rot=(0, 0, sx * .13), seg=10, sub=0)
        make(c, 'sph', (sx * .09, b['ly'] * .72, .05), (.06, .07, .06), 'plate', seg=8, sub=0)
    make(c, 'sph', (0, hy + .015, -.012), (.095, .09, .1), 'hair', seg=16)
    make(c, 'box', (0, hy + .075, .03), (.14, .04, .12), 'hair', bevel=.012)
    spear(c, .36, .0, .08, h=1.25)
    finish(c, 'gorrak', hy + .1)

def nefri():
    c = Ctx(); base_mats(c); c.mat('teal', '#1f8f80', 0, .85); c.mat('teal2', '#146659', 0, .9); c.mat('hairy', '#d9c07a', 0, .55)
    c.mat('orb', '#6fd8ff', 0, .2, 2.6); c.mat('trim', '#d9b24a', .7, .4); c.mat('pants', '#154a42', 0, .9)
    b = humanoid(c, w=.92, tunic='teal', arm_mat='teal2', legs=False, gloves='leather')
    skirt(c, 'teal', .0, .38, .12, .3, folds=7, amp=.03, trim='trim')
    cloak(c, 'teal2', .0, .62, .15, .36, arc=4.2, mid=PI, folds=5, amp=.04, trim='trim')
    belt(c, .38, .14, w=.9)
    straps(c, b['ty'] + .2, b['ty'] - .05, .9)
    for sx in (-1, 1): make(c, 'cyl', (sx * .14, b['sy'] - .06, .02), (.06, .085, .13), 'teal2', rot=(0, 0, sx * .45), seg=12)
    hy = b['hy']
    make(c, 'sph', (0, hy + .018, -.03), (.1, .1, .115), 'hairy', seg=16)
    for sx in (-1, 1): make(c, 'cyl', (sx * .07, hy - .09, -.02), (.03, .022, .16), 'hairy', seg=8)
    witch_hat(c, hy + .02, 'teal', 'leather')
    staff(c, .27, .0, .09, h=1.1, orb='orb')
    finish(c, 'nefri', hy + .36)

def dren():
    c = Ctx(); base_mats(c, '#16181e'); c.mat('navy', '#2a3f6e', 0, .85); c.mat('navy2', '#1c2a4a', 0, .9); c.mat('armor', '#2c2420', .3, .55)
    c.mat('trim', '#8a96b0', .7, .4); c.mat('mask', '#101216', 0, .6); c.mat('under', '#1e1c20', 0, .9)
    b = humanoid(c, w=1.05, h=1.02, tunic='armor', pants='under', boots='armor', arm_mat='under', gloves='armor', bulk=1.0)
    ty = b['ty']; hy = b['hy']
    cloak(c, 'navy', .02, .66, .15, .4, arc=4.6, mid=PI, folds=6, amp=.04, trim='navy2')
    make(c, 'sph', (0, b['sy'] + .01, -.01), (.2, .06, .12), 'navy', seg=14)
    make(c, 'box', (0, ty + .03, .1), (.25, .22, .06), 'armor', bevel=.025)
    for k in range(3): make(c, 'box', (0, ty - .12 - k * .028, .105), (.22 - k * .012, .035, .06), 'armor', bevel=.01, sub=0)
    straps(c, ty + .22, ty - .05, 1.0, 'leather'); belt(c, b['ly'] + .1, .165, mat='leather', buckle='trim')
    for sx in (-1, 1):
        make(c, 'sph', (sx * .21, b['sy'] + .01, 0), (.075, .06, .07), 'armor', seg=10)
        make(c, 'sph', (sx * .075, b['ly'] * .72, .05), (.05, .06, .05), 'armor', seg=8, sub=0)
        make(c, 'cyl', (sx * .225, b['sy'] - .17, .03), (.05, .05, .1), 'armor', rot=(0, 0, sx * .13), seg=10, sub=0)
    make(c, 'sph', (0, hy, .02), (.085, .085, .065), 'shadow', seg=12, sub=0)
    make(c, 'box', (0, hy - .04, .085), (.12, .1, .02), 'mask', bevel=.008)
    for sx in (-1, 1): make(c, 'box', (sx * .035, hy + .01, .092), (.04, .012, .01), 'trim', sub=0)
    hood(c, hy, 'navy', hs=1.12)
    sword(c, .27, .2, .12, L=.78, tilt=(1.1, 0, -.1), blade='steel2')
    dagger(c, -.25, .26, .08, L=.32, tilt=(.3, 0, .5))
    finish(c, 'dren', hy + .12)

if __name__ == '__main__':
    for fn in (aldara, brannoc, lirien, pico, kael, ysolde, odrin, mirela, vexra, gorrak, nefri, dren):
        fn()
    print('LISTO')
