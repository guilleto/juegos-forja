"""Wyrm, atrezo del tablero, volcán, gólem, marco y plintos -> game/models/*.json
Uso:  D:\\Blender\\blender.exe -b -P tools/blender_mundo.py
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
import blender_heroes as H
from blender_heroes import Ctx, make, collect, surf, finish, PI
random.seed(11)

def mats(c, **kw):
    for k, v in kw.items(): c.mat(k, *v)

def tube(c, mat, pts, rads, seg=12, up=(0, 1, 0), belly=None, spikes=None, taper_cap=True):
    """tubo a lo largo de pts (coords three). belly: material para la cara inferior. spikes: (mat, cada, tam)"""
    bm = bmesh.new(); rings = []
    n = len(pts); up = Vector(up)
    for i, p in enumerate(pts):
        p = Vector(p)
        T = (Vector(pts[min(i + 1, n - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        N = (up - T * up.dot(T)); N = N.normalized() if N.length > 1e-4 else Vector((1, 0, 0))
        B = T.cross(N)
        ring = []
        for k in range(seg):
            a = 2 * PI * k / seg
            v = p + (N * math.cos(a) + B * math.sin(a)) * rads[i]
            ring.append(bm.verts.new(H.b2(v)))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(seg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(ob)
    if belly:
        # blender: arriba = +z. belly si la normal apunta hacia abajo
        collect(c, ob, lambda nrm, ce: belly if nrm.z < -.35 else mat)
    else:
        collect(c, ob, mat)
    if spikes:
        sm, every, sz = spikes
        for i in range(1, n - 1, every):
            p = Vector(pts[i]); T = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
            N = (up - T * up.dot(T)).normalized()
            q = p + N * rads[i] * .95
            ang_x = math.atan2(N.z, N.y) if False else 0
            # orientar el cono según N: rot (rx, 0, rz)
            rx = math.asin(max(-1, min(1, N.z))); rz = -math.atan2(N.x, N.y)
            make(c, 'cone', tuple(q + N * sz * .35), (sz * .38, .003, sz), sm, rot=(rx, 0, rz), seg=5)

def lathe(c, mat, prof, seg=24, jit=0.0, noise=None, phase=0.0):
    """prof: [(r,y)...]; noise(a,y)->dr"""
    def f(u, a):
        i = u * (len(prof) - 1); i0 = int(min(i, len(prof) - 2)); t = i - i0
        r = prof[i0][0] * (1 - t) + prof[i0 + 1][0] * t; y = prof[i0][1] * (1 - t) + prof[i0 + 1][1] * t
        if noise: r += noise(a, y)
        return (math.sin(a) * r, y, math.cos(a) * r)
    surf(c, mat, len(prof) * 3, seg * 2, 2 * PI, 0, f, .02)

# ===================================================================== WYRM
def wyrm():
    # ---- cabeza (frente = +z) ------------------------------------------------
    c = Ctx(); mats(c, scale=('#8a2a22', .25, .45), scale2=('#a8402c', .25, .5), horn=('#efe4c8', 0, .55), dark=('#1e0d0a', 0, .8),
                    belly=('#e0b062', 0, .65), tooth=('#fff6dc', 0, .4), mouth=('#7a1a1a', 0, .6), tongue=('#c0405a', 0, .6), nostril=('#2a0e0c', 0, .8))
    make(c, 'sph', (0, 0, .08), (.155, .12, .22), 'scale', seg=20)                       # cráneo
    make(c, 'sph', (0, -.01, .36), (.095, .075, .2), 'scale', seg=18)                    # hocico
    make(c, 'sph', (0, .015, .5), (.075, .055, .08), 'scale2', seg=14)                   # punta
    for sx in (-1, 1):
        make(c, 'sph', (sx * .06, .02, .56), (.015, .012, .015), 'nostril', seg=8)       # fosas
        make(c, 'sph', (sx * .1, .11, .17), (.07, .035, .12), 'scale2', rot=(0, sx * .3, sx * .2), seg=12)   # cejas
        make(c, 'sph', (sx * .11, -.03, .09), (.045, .06, .11), 'scale2', seg=10)        # mejilla
        # cuernos principales (curvan hacia atrás)
        for k in range(5):
            t = k / 4; r = .052 * (1 - t * .85)
            make(c, 'cone', (sx * (.11 + .035 * t), .12 + .17 * t - .04 * t * t * 2, -.02 - .2 * t * t - .1 * t), (r, r * .8, .13), 'horn',
                 rot=(-.6 - t * .5, 0, sx * -.25), seg=8)
        # cuernos menores en la mandíbula superior y espinas del cuello
        for k in range(3):
            make(c, 'cone', (sx * (.145 - k * .01), .0 - k * .005, -.07 - k * .06), (.026, .004, .12), 'horn', rot=(-1.25, 0, sx * -1.0), seg=6)
        # dientes superiores
        for k in range(6):
            z = .2 + k * .06; x = sx * (.09 - k * .007)
            make(c, 'cone', (x, -.075, z), (.012, .001, .05 - (k % 2) * .01), 'tooth', rot=(PI, 0, 0), seg=5)
        make(c, 'sph', (sx * .12, .07, .24), (.05, .05, .045), 'dark', seg=10)           # cuenca del ojo
    # aletas/cresta dorsal
    for k in range(5):
        make(c, 'cone', (0, .12 - k * .005, .1 - k * .06), (.03 - k * .003, .004, .12 - k * .01), 'horn', rot=(-.35 - k * .12, 0, 0), seg=5)
    make(c, 'sph', (0, -.075, .26), (.08, .014, .2), 'mouth', seg=12)                    # paladar
    finish(c, 'wyrm_head', 0)

    # ---- mandíbula: origen = bisagra --------------------------------------------
    c = Ctx(); mats(c, **{k: v for k, v in [('belly', ('#d9a65a', 0, .65)), ('tooth', ('#fff6dc', 0, .4)), ('tongue', ('#c0405a', 0, .6)),
                                           ('scale', ('#8a2a22', .25, .45)), ('horn', ('#efe4c8', 0, .55))]})
    make(c, 'sph', (0, -.02, .24), (.1, .035, .3), 'belly', seg=18)
    make(c, 'sph', (0, -.003, .13), (.07, .012, .15), 'tongue', seg=10)
    for sx in (-1, 1):
        make(c, 'sph', (sx * .09, 0, .1), (.03, .035, .08), 'scale', seg=8)
        for k in range(5):
            z = .13 + k * .06
            make(c, 'cone', (sx * (.07 - k * .006), .02, z), (.011, .001, .045 + (k % 2) * .012), 'tooth', rot=(0, 0, 0), seg=5)
    make(c, 'cone', (0, -.05, .5), (.03, .003, .08), 'horn', rot=(PI + .6, 0, 0), seg=6)    # barbilla
    finish(c, 'wyrm_jaw', 0)

    # ---- segmento de cuello (esfera con espina) -----------------------------------
    c = Ctx(); mats(c, scale=('#8a2a22', .25, .45), belly=('#e0b062', 0, .65), horn=('#3a1410', 0, .6))
    make(c, 'sph', (0, 0, 0), (.2, .19, .21), lambda n, ce: 'belly' if (n.z < -.2 and n.y < .1) else 'scale', seg=20)
    for k in range(4):
        make(c, 'cone', (0, .17 + k * .0, -.07 + k * .07), (.04, .004, .12), 'horn', rot=(-.2 + k * .1, 0, 0), seg=5)
    for k in range(6):  # escamas
        a = k / 6 * 2 * PI
        make(c, 'sph', (math.sin(a) * .15, .06 - math.cos(a) * .0, math.cos(a) * .15), (.05, .03, .05), 'scale', seg=8, jit=.0)
    finish(c, 'wyrm_seg', 0)

    # ---- cuerpo enroscado + cola ---------------------------------------------------
    c = Ctx(); mats(c, scale=('#8a2a22', .25, .45), belly=('#e0b062', 0, .65), horn=('#2e0f0b', 0, .6), tip=('#efe4c8', 0, .5))
    pts, rads = [], []
    N = 150
    for i in range(N + 1):
        t = i / N
        ang = 4.0 + t * 15.6                                   # ~2.5 vueltas
        base_r = .96 - .34 * min(1, t / .16) - .13 * t         # cola entra desde fuera
        if t > .86: base_r = base_r * (1 - ((t - .86) / .14) ** 2) + .14 * ((t - .86) / .14) ** 2
        y = .13 + .46 * t ** .9
        pts.append((math.cos(ang) * base_r, y, math.sin(ang) * base_r))
        rads.append(.014 + (.16 - .014) * min(1, (t / .16)) ** .8 - .035 * t)
    tube(c, 'scale', pts, rads, seg=14, belly='belly', spikes=('horn', 3, .1))
    make(c, 'cone', (pts[0][0], pts[0][1], pts[0][2]), (.03, .003, .14), 'tip', rot=(1.4, 0, 0), seg=6)
    finish(c, 'wyrm_coil', 0)

    # ---- ala (+x hacia afuera, plano XZ; se espeja con scale.x) -----------------------
    c = Ctx(); mats(c, mem=('#b04a30', 0, .7), bone=('#3a1410', .1, .55), claw=('#efe4c8', 0, .5), vein=('#7a2a1c', 0, .8))
    S = Vector((0, .0, -.02)); E = Vector((.38, .1, -.16)); W = Vector((.75, .06, -.34))
    F = [Vector((1.08, .0, -.62)), Vector((1.02, -.02, -.28)), Vector((.88, -.03, .02)), Vector((.6, -.03, .18))]
    Bk = Vector((.05, -.02, .22))
    poly = [S, E, W, F[0], (F[0] + F[1]) / 2 * .93 + Vector((-.0, 0, .0)) - Vector((.07, 0, -.04)), F[1],
            (F[1] + F[2]) / 2 - Vector((.07, 0, -.03)), F[2], (F[2] + F[3]) / 2 - Vector((.06, 0, -.03)), F[3], Bk]
    ctr = Vector((.45, -.01, -.04))
    bm = bmesh.new()
    vs = [bm.verts.new(H.b2(p)) for p in poly]; vc = bm.verts.new(H.b2(ctr))
    for i in range(len(vs)):
        j = (i + 1) % len(vs)
        if i in (0, 1): continue
        try: bm.faces.new((vc, vs[i], vs[j]))
        except ValueError: pass
    bm.faces.new((vc, vs[0], vs[1])); bm.faces.new((vc, vs[1], vs[2]))
    me = bpy.data.meshes.new('w'); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new('w', me); bpy.context.collection.objects.link(ob)
    m = ob.modifiers.new('so', 'SOLIDIFY'); m.thickness = .01; m.offset = 0
    m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = 1
    collect(c, ob, 'mem')
    def bone(a, b, r0, r1, mt='bone'):
        d = b - a; mid = (a + b) / 2
        rx = -math.atan2(d.z, math.hypot(d.x, d.y)) ; rz = -math.atan2(d.x, d.y) if abs(d.y) > 1e-4 else -PI / 2
        # cilindro eje Y -> alinear con d usando dos giros
        make(c, 'cyl', tuple(mid), (r1, r0, d.length * 1.04), mt, rot=(_rx(d), 0, _rz(d)), seg=8)
    for a, b, r0, r1 in [(S, E, .035, .028), (E, W, .028, .02)]: bone(a, b, r0, r1)
    for f in F: bone(W, f, .016, .005)
    bone(S, Bk, .014, .007); bone(Bk, F[3], .01, .005)
    make(c, 'sph', tuple(E), (.04, .04, .04), 'bone', seg=8); make(c, 'sph', tuple(W), (.04, .04, .04), 'bone', seg=8)
    make(c, 'cone', tuple(W + Vector((.0, .03, -.05))), (.022, .002, .12), 'claw', rot=(-1.1, 0, .3), seg=6)
    make(c, 'cone', tuple(W + Vector((.04, .0, .0))), (.018, .002, .1), 'claw', rot=(-.3, 0, -1.2), seg=6)
    finish(c, 'wyrm_wing', 0)

def _rz(d): return -math.atan2(d.x, d.y)
def _rx(d): return math.asin(max(-1, min(1, d.z / d.length)))

# ===================================================================== ATREZO
def prop(cid, fn):
    c = Ctx(); mats(c, **COL); fn(c); finish(c, cid, 0)

COL = dict(
    trunk=('#6b4a2a', 0, .9), bark2=('#4f351d', 0, .95), pine1=('#2f6b35', 0, .85), pine2=('#3a7d3f', 0, .85), pine3=('#47934c', 0, .85), pine4=('#265a2c', 0, .9),
    oak1=('#4f9a47', 0, .85), oak2=('#61ad56', 0, .85), oak3=('#3f8a3d', 0, .9), rock=('#8b8578', 0, .95), rock2=('#6f6a5e', 0, .95), moss=('#5a7a4a', 0, 1),
    wall=('#ead8b2', 0, .9), wall2=('#e2cfa6', 0, .9), timber=('#5a3a1e', 0, .9), roofr=('#b5532f', 0, .85), roofr2=('#963f22', 0, .9), roofs=('#7a8a9a', 0, .8), roofs2=('#5f6e7e', 0, .85),
    door=('#4a2c18', 0, .8), win=('#ffe9a8', 0, .4), stone=('#c9c4b0', 0, .9), stone2=('#aaa58f', 0, .95), stone3=('#8d8778', 0, .95), chap=('#f2ead6', 0, .9), chroof=('#6a7a9a', 0, .8),
    gold=('#ffd86a', .7, .35), tow=('#7a6a9a', 0, .8), tow2=('#5a4a7a', 0, .85), towr=('#3a2a5e', 0, .75), thatch=('#b78a42', 0, 1), thatch2=('#8a5a2e', 0, 1), cloth=('#c0392b', 0, .9),
    cloth2=('#f6ead2', 0, .9), wood=('#7a4a22', 0, .85), dark=('#2a1a18', 0, .9), crys1=('#7fe0ff', .1, .15), crys2=('#a58bff', .1, .15), crys3=('#9ef0ff', .1, .15),
    grave=('#9aa09a', 0, .95), water=('#6fc4ff', 0, .2), purple=('#7a3cff', 0, .3), runeg=('#6b6a78', 0, .9), tent=('#6a3a8a', 0, .9), tent2=('#4a2670', 0, .9),
    cact=('#4f9a4a', 0, .85), cact2=('#3b7d3a', 0, .9), lava=('#ff6a20', 0, .4, 1.6), obs=('#2a2638', .3, .3), obs2=('#3a3450', .3, .3), hay=('#d9b24a', 0, 1),
    iron=('#3a3a40', .6, .5), rope=('#b8985a', 0, 1), black=('#16120f', 0, 1), ember=('#ff9a2a', 0, .4, 1.4)
)
def J(): return random.uniform(-1, 1)

def pine(c):
    make(c, 'cyl', (0, .09, 0), (.065, .045, .2), 'trunk', seg=8)
    for r in (.2, .16, .13): make(c, 'cone', (.0, .06, 0), (.0, .0, .0), 'trunk', seg=3) if False else None
    tiers = [(.3, .22, .32, 'pine4'), (.25, .4, .3, 'pine1'), (.2, .56, .27, 'pine2'), (.14, .71, .24, 'pine3'), (.08, .85, .2, 'pine3')]
    for i, (r, y, h, m) in enumerate(tiers):
        make(c, 'cone', (0, y, 0), (r, .01, h), m, seg=9, jit=.012, rot=(0, i * .7, 0))
        make(c, 'cone', (0, y - h * .38, 0), (r * 1.03, r * .92, h * .15), 'pine4', seg=9, jit=.01)   # faldón
    make(c, 'cone', (0, 1.0, 0), (.025, .001, .12), 'pine3', seg=6)

def oak(c):
    make(c, 'cyl', (0, .16, 0), (.075, .05, .34), 'trunk', seg=8)
    for a in range(3): make(c, 'cone', (math.cos(a * 2.1) * .06, .01, math.sin(a * 2.1) * .06), (.04, .01, .1), 'trunk', rot=(math.sin(a * 2.1) * -.9, 0, math.cos(a * 2.1) * .9), seg=5)
    make(c, 'cyl', (.07, .38, 0), (.02, .03, .2), 'bark2', rot=(0, 0, -.8), seg=6)
    blobs = [(0, .56, 0, .27, 'oak1'), (.17, .5, .08, .17, 'oak2'), (-.17, .52, -.06, .18, 'oak3'), (.04, .73, .02, .17, 'oak2'), (-.05, .5, .17, .15, 'oak1'), (.1, .66, -.14, .14, 'oak3')]
    for x, y, z, r, m in blobs: make(c, 'sph', (x, y, z), (r, r * .85, r), m, seg=10, jit=.018)

def rock(c):
    make(c, 'sph', (0, .04, 0), (.12, .08, .095), 'rock', seg=8, jit=.012, flat=True)
    make(c, 'sph', (.09, .025, .05), (.06, .04, .05), 'rock2', seg=7, jit=.008, flat=True)
    make(c, 'sph', (-.08, .02, -.04), (.05, .03, .045), 'rock', seg=7, jit=.008, flat=True)
    make(c, 'sph', (.0, .075, .0), (.06, .02, .05), 'moss', seg=7, jit=.008)

def house(c, tall=False, slate=False):
    w, d, h = (.3, .26, .3) if tall else (.34, .28, .22)
    wm = 'wall2' if tall else 'wall'; ro, ro2 = ('roofs', 'roofs2') if slate else ('roofr', 'roofr2')
    make(c, 'box', (0, h / 2, 0), (w, h, d), wm, bevel=.01)
    make(c, 'box', (0, .02, 0), (w + .03, .04, d + .03), 'stone3', bevel=.008)
    for x in (-w / 2, w / 2):
        for z in (-d / 2, d / 2): make(c, 'box', (x, h / 2, z), (.025, h, .025), 'timber', bevel=.004)
    for y in ([h * .5] if not tall else [h * .45, h * .78]): make(c, 'box', (0, y, d / 2 + .004), (w, .018, .012), 'timber', bevel=.003); make(c, 'box', (0, y, -d / 2 - .004), (w, .018, .012), 'timber', bevel=.003)
    # tejado a dos aguas
    rh = .16 if not tall else .18; sl = math.atan2(rh, w / 2)
    ln = math.hypot(rh, w / 2) + .03
    for s in (-1, 1):
        make(c, 'box', (s * w / 4 - s * 0, h + rh / 2 - .005, 0), (ln, .018, d + .06), ro if s > 0 else ro2, rot=(0, 0, -s * sl), bevel=.005)
    make(c, 'box', (0, h + rh - .005, 0), (.03, .03, d + .07), 'timber', bevel=.006)
    for z in (-d / 2 - .005, d / 2 + .005):
        make(c, 'cone', (0, h + rh / 2 - .0, z), (w / 2 * .98, .001, rh * .98), wm, rot=(0, 0, 0), seg=3, r2=None) if False else None
    make(c, 'box', (w * .25, h + rh + .02, -d * .15), (.05, .1, .05), 'stone3', bevel=.008)                 # chimenea
    make(c, 'box', (0, .06, d / 2 + .004), (.07, .12, .014), 'door', bevel=.005); make(c, 'sph', (.022, .06, d / 2 + .014), (.007, .007, .007), 'gold', seg=6)
    make(c, 'box', (0, .005, d / 2 + .04), (.12, .012, .06), 'stone2', bevel=.004)
    for x in ((w * .3,) if not tall else (w * .3, -w * .3)):
        for y in ([h * .62] if not tall else [h * .27, h * .68]):
            if tall and x < 0 and y < .2: continue
            make(c, 'box', (x, y, d / 2 + .004), (.06, .06, .012), 'win', bevel=.004); make(c, 'box', (x, y, d / 2 + .008), (.07, .008, .014), 'timber', sub=0)
            for s in (-1, 1): make(c, 'box', (x + s * .042, y, d / 2 + .008), (.016, .06, .012), 'door', sub=0)
    if tall: make(c, 'box', (0, h * .55, d / 2 + .03), (w * .7, .014, .07), 'timber', bevel=.004)       # balcón

def chapel(c):
    make(c, 'box', (0, .13, 0), (.4, .26, .3), 'chap', bevel=.01); make(c, 'box', (0, .02, 0), (.43, .04, .33), 'stone3', bevel=.008)
    for s in (-1, 1): make(c, 'box', (-.0 + s * .1, .36, 0), (.26, .018, .34), 'chroof', rot=(0, 0, -s * .75), bevel=.005) if False else None
    sl = .8;
    for s in (-1, 1): make(c, 'box', (s * .095, .335, 0), (.22, .018, .34), 'chroof', rot=(0, 0, -s * sl), bevel=.005)
    make(c, 'box', (0, .385, 0), (.03, .03, .35), 'timber', bevel=.005)
    make(c, 'box', (.22, .21, -.06), (.14, .42, .14), 'chap', bevel=.01); make(c, 'box', (.22, .43, -.06), (.17, .03, .17), 'stone3', bevel=.006)
    make(c, 'cone', (.22, .54, -.06), (.1, .005, .2), 'chroof', seg=4, rot=(0, PI / 4, 0))
    make(c, 'box', (.22, .66, -.06), (.018, .1, .018), 'gold', sub=0); make(c, 'box', (.22, .68, -.06), (.06, .016, .016), 'gold', sub=0)
    make(c, 'box', (.22, .36, -.06 + .072), (.05, .09, .012), 'door', bevel=.004)
    make(c, 'box', (0, .09, .152), (.09, .17, .014), 'door', bevel=.006); make(c, 'sph', (0, .17, .152), (.045, .045, .012), 'door', seg=10)
    for x in (-.14, .14): make(c, 'box', (x, .17, .152), (.05, .1, .012), 'win', bevel=.006); make(c, 'sph', (x, .22, .152), (.025, .025, .008), 'win', seg=8)
    make(c, 'sph', (0, .31, .152), (.03, .03, .008), 'win', seg=10)
    for z in (-.08, .08): make(c, 'box', (-.202, .15, z), (.012, .1, .05), 'win', bevel=.004)

def tower(c):
    make(c, 'cyl', (0, .03, 0), (.3, .3, .06), 'stone3', seg=14)
    make(c, 'cyl', (0, .5, 0), (.26, .2, 1.0), 'tow', seg=14, jit=.004)
    for y in (.2, .45, .72): make(c, 'cyl', (0, y, 0), (.268 - y * .05, .268 - y * .05, .03), 'tow2', seg=14)
    for i, y in enumerate((.28, .55, .8)):
        a = i * 2.1
        make(c, 'box', (math.sin(a) * (.225 - y * .06), y, math.cos(a) * (.225 - y * .06)), (.05, .1, .02), 'win', rot=(0, a, 0), bevel=.005)
        make(c, 'box', (math.sin(a) * (.228 - y * .06), y + .06, math.cos(a) * (.228 - y * .06)), (.07, .014, .024), 'tow2', rot=(0, a, 0), sub=0)
    make(c, 'cyl', (0, 1.02, 0), (.3, .24, .08), 'tow2', seg=14)
    for k in range(10): a = k * PI / 5; make(c, 'box', (math.sin(a) * .285, 1.1, math.cos(a) * .285), (.04, .09, .05), 'tow2', rot=(0, a, 0), bevel=.006)
    make(c, 'cyl', (0, 1.05, 0), (.23, .23, .06), 'tow', seg=14)
    make(c, 'cone', (0, 1.32, 0), (.29, .015, .48), 'towr', seg=14, jit=.004)
    make(c, 'sph', (0, 1.58, 0), (.035, .035, .035), 'gold', seg=8)
    for k in range(3): a = k * 2.1 + .5; make(c, 'box', (math.sin(a) * .25, 1.24, math.cos(a) * .25), (.05, .01, .05), 'towr', rot=(.6, a, 0), sub=0)
    make(c, 'box', (0, .075, .285), (.1, .15, .03), 'door', bevel=.01)

def hut(c):
    make(c, 'cyl', (0, .08, 0), (.14, .13, .16), 'wall2', seg=14)
    make(c, 'cyl', (0, .01, 0), (.15, .15, .03), 'stone3', seg=14)
    make(c, 'cone', (0, .25, 0), (.22, .01, .2), 'thatch', seg=14, jit=.006)
    make(c, 'cone', (0, .17, 0), (.225, .2, .06), 'thatch2', seg=14)
    make(c, 'box', (0, .06, .134), (.05, .1, .02), 'door', bevel=.006); make(c, 'box', (.07, .1, .12), (.035, .035, .014), 'win', bevel=.004)

def pillar(c, broken=False):
    h = .4 if not broken else .17
    make(c, 'box', (0, .02, 0), (.2, .04, .2), 'stone2', bevel=.008)
    make(c, 'cyl', (0, .04 + h / 2, 0), (.068, .062, h), 'stone', seg=12)
    for k in range(8 if not broken else 5):
        a = k * PI / 4 if not broken else k * 1.3
        make(c, 'cyl', (math.sin(a) * .06, .04 + h / 2, math.cos(a) * .06), (.012, .012, h), 'stone2', seg=6)
    if not broken:
        make(c, 'box', (0, .44, 0), (.2, .04, .2), 'stone', bevel=.01); make(c, 'cyl', (0, .41, 0), (.085, .068, .04), 'stone2', seg=12)
    else:
        make(c, 'sph', (0, .04 + h, 0), (.075, .02, .07), 'stone', seg=8, jit=.014, flat=True); make(c, 'box', (.16, .05, .06), (.14, .09, .09), 'stone', rot=(0, .6, .2), bevel=.012, jit=.006); make(c, 'sph', (.13, .03, -.1), (.06, .04, .05), 'stone2', seg=7, jit=.01)
        make(c, 'sph', (-.1, .02, .08), (.05, .03, .04), 'moss', seg=7)

def arch(c):
    for s in (-1, 1):
        make(c, 'box', (s * .22, .03, 0), (.16, .06, .16), 'stone2', bevel=.01)
        for k in range(4): make(c, 'box', (s * .22 + J() * .004, .09 + k * .11, 0), (.1, .105, .1), 'stone' if k % 2 else 'stone2', bevel=.01)
    for k in range(7):
        a = PI * k / 6
        make(c, 'box', (math.cos(a) * -.22, .5 + math.sin(a) * .2 - .02, 0), (.075, .075, .11), 'stone' if k % 2 else 'stone2', rot=(0, 0, a - PI / 2), bevel=.012) if False else None
    make(c, 'box', (0, .56, 0), (.54, .08, .12), 'stone', bevel=.014); make(c, 'box', (0, .62, 0), (.14, .07, .1), 'stone2', bevel=.012)
    make(c, 'sph', (-.3, .02, .1), (.05, .035, .04), 'moss', seg=7); make(c, 'box', (.3, .04, .12), (.09, .06, .07), 'stone', rot=(0, .5, 0), bevel=.01)
    make(c, 'cyl', (-.22, .45, .06), (.008, .008, .3), 'moss', seg=5)

def runegate(c):
    for s in (-1, 1):
        make(c, 'box', (s * .38, .05, 0), (.26, .1, .26), 'runeg', bevel=.016)
        make(c, 'box', (s * .38, .45, 0), (.17, .7, .17), 'runeg', bevel=.016)
        for k in range(4): make(c, 'box', (s * .38, .2 + k * .16, .09), (.06, .02, .012), 'purple', sub=0); make(c, 'box', (s * .38 + .012, .26 + k * .16, .09), (.015, .06, .012), 'purple', sub=0)
        make(c, 'cone', (s * .38, .85, 0), (.075, .002, .12), 'runeg', seg=4, rot=(0, PI / 4, 0))
    make(c, 'box', (0, .9, 0), (1.0, .18, .2), 'runeg', bevel=.02)
    make(c, 'box', (0, .98, 0), (.3, .08, .16), 'runeg', bevel=.014)
    for k in range(5): make(c, 'box', (-.32 + k * .16, .9, .102), (.05, .05, .012), 'purple', sub=0)
    make(c, 'box', (0, .44, 0), (.56, .7, .05), 'purple', bevel=.01)

def grave(c):
    make(c, 'box', (0, .02, .0), (.2, .04, .26), 'moss', bevel=.015)
    make(c, 'sph', (0, .03, .1), (.1, .035, .13), 'moss', seg=10)
    make(c, 'box', (0, .09, -.02), (.15, .15, .05), 'grave', bevel=.012); make(c, 'sph', (0, .165, -.02), (.075, .075, .026), 'grave', seg=14)
    make(c, 'box', (0, .13, .005), (.012, .07, .01), 'stone3', sub=0); make(c, 'box', (0, .14, .005), (.05, .012, .01), 'stone3', sub=0)

def cross(c):
    make(c, 'box', (0, .02, 0), (.16, .04, .16), 'stone2', bevel=.008); make(c, 'box', (0, .06, 0), (.11, .04, .11), 'stone3', bevel=.008)
    make(c, 'box', (0, .22, 0), (.05, .3, .05), 'grave', bevel=.01); make(c, 'box', (0, .28, 0), (.18, .05, .05), 'grave', bevel=.01)
    make(c, 'sph', (.02, .12, .03), (.03, .06, .01), 'moss', seg=6)

def crystal(c):
    spec = [(0, 0, .34, .075, 'crys1', 0, 0), (.1, .04, .22, .05, 'crys2', 0, -.3), (-.1, .02, .2, .05, 'crys3', 0, .3), (.05, -.08, .16, .04, 'crys1', -.35, 0), (-.06, .09, .15, .04, 'crys2', .35, .1)]
    for x, z, h, r, m, rx, rz in spec:
        make(c, 'cyl', (x + rz * -.04, h * .38, z), (r, r, h * .76), m, rot=(rx, 0, rz), seg=6)
        make(c, 'cone', (x + rz * -.08, h * .76 + h * .1 * 0, z - rx * .0), (r, .004, h * .34), m, rot=(rx, 0, rz), seg=6) if False else None
        make(c, 'cone', (x + rz * -.04 + math.sin(-rz) * h * .45, h * .78 + math.cos(rz) * h * .12, z + math.sin(rx) * h * .45), (r, .004, h * .34), m, rot=(rx, 0, rz), seg=6)
    make(c, 'sph', (0, .015, 0), (.16, .03, .14), 'rock2', seg=8, jit=.01)

def well(c):
    make(c, 'cyl', (0, .06, 0), (.12, .12, .12), 'stone2', seg=14)
    for k in range(14): a = k * 2 * PI / 14; make(c, 'box', (math.sin(a) * .115, .06 + (k % 2) * .005, math.cos(a) * .115), (.05, .115, .035), 'stone' if k % 2 else 'stone3', rot=(0, a, 0), bevel=.008)
    make(c, 'cyl', (0, .125, 0), (.085, .085, .02), 'water', seg=14)
    for s in (-1, 1): make(c, 'box', (s * .1, .2, 0), (.02, .22, .02), 'timber', bevel=.004)
    for s in (-1, 1): make(c, 'box', (s * .07, .32, 0), (.12, .014, .1), 'roofr' if s > 0 else 'roofr2', rot=(0, 0, -s * .6), bevel=.004)
    make(c, 'cyl', (0, .27, 0), (.012, .012, .22), 'wood', rot=(0, 0, PI / 2), seg=6); make(c, 'cyl', (0, .2, 0), (.004, .004, .1), 'rope', seg=4)
    make(c, 'cyl', (0, .15, 0), (.022, .018, .035), 'wood', seg=8)

def stall(c):
    make(c, 'box', (0, .08, 0), (.3, .16, .2), 'wood', bevel=.01); make(c, 'box', (0, .165, .0), (.32, .014, .22), 'timber', bevel=.004)
    for sx in (-1, 1):
        for sz in (-1, 1): make(c, 'cyl', (sx * .15, .17, sz * .1), (.012, .012, .34), 'timber', seg=6)
    for k in range(6): make(c, 'box', (-.135 + k * .054, .345 - .0, .02), (.052, .016, .3), 'cloth' if k % 2 else 'cloth2', rot=(.18, 0, 0), bevel=.003)
    make(c, 'box', (0, .30, .15), (.34, .03, .012), 'cloth', sub=0)
    for k, x in enumerate((-.08, 0, .08)): make(c, 'sph', (x, .19, .02), (.03, .028, .03), ('oak2', 'cloth', 'gold')[k], seg=8)
    make(c, 'box', (.2, .05, .16), (.08, .1, .08), 'wood', bevel=.008); make(c, 'box', (-.2, .035, .16), (.07, .07, .07), 'wood', bevel=.008, rot=(0, .4, 0))

def tent(c):
    make(c, 'cone', (0, .2, 0), (.3, .01, .4), 'tent', seg=7, jit=.004)
    for k in range(7): a = k * 2 * PI / 7; make(c, 'box', (math.sin(a) * .17, .2, math.cos(a) * .17), (.012, .38, .012), 'tent2', rot=(math.cos(a) * -.62, 0, math.sin(a) * .62) if False else (0, 0, 0), sub=0) if False else None
    make(c, 'cone', (0, .015, 0), (.3, .3, .03), 'tent2', seg=7)
    make(c, 'box', (0, .1, .19), (.09, .17, .02), 'black', rot=(-.35, 0, 0), bevel=.006)
    for s in (-1, 1): make(c, 'box', (s * .06, .1, .2), (.04, .18, .014), 'tent2', rot=(-.4, 0, s * .12), bevel=.004)
    make(c, 'cyl', (0, .44, 0), (.007, .007, .12), 'gold', seg=6); make(c, 'sph', (0, .51, 0), (.035, .035, .035), 'gold', seg=10)
    make(c, 'box', (.04, .52, 0), (.08, .05, .004), 'cloth', sub=0)

def fountain(c):
    make(c, 'cyl', (0, .05, 0), (.25, .27, .1), 'stone2', seg=20); make(c, 'cyl', (0, .105, 0), (.26, .26, .03), 'stone', seg=20)
    make(c, 'cyl', (0, .1, 0), (.205, .205, .025), 'water', seg=20)
    make(c, 'cyl', (0, .2, 0), (.05, .06, .2), 'stone', seg=12); make(c, 'cyl', (0, .3, 0), (.13, .06, .04), 'stone2', seg=16); make(c, 'cyl', (0, .32, 0), (.115, .115, .015), 'water', seg=16)
    make(c, 'cyl', (0, .4, 0), (.035, .04, .15), 'stone', seg=10); make(c, 'sph', (0, .5, 0), (.05, .05, .05), 'water', seg=12)
    for k in range(6): a = k * PI / 3; make(c, 'sph', (math.sin(a) * .09, .39, math.cos(a) * .09), (.012, .05, .012), 'water', seg=6, rot=(0, 0, 0))

def altar(c):
    make(c, 'box', (0, .03, 0), (.42, .06, .28), 'stone3', bevel=.012); make(c, 'box', (0, .09, 0), (.34, .07, .22), 'stone2', bevel=.012)
    make(c, 'box', (0, .19, 0), (.26, .14, .16), 'stone', rot=(0, .08, 0), bevel=.014)
    make(c, 'box', (.04, .275, 0), (.2, .03, .17), 'stone2', rot=(0, .1, .08), bevel=.01)
    for x, z in ((.2, .14), (-.22, -.12)): make(c, 'box', (x, .05, z), (.1, .08, .1), 'stone', rot=(.3, .5, .2), bevel=.012)
    make(c, 'cyl', (-.05, .31, 0), (.012, .012, .06), 'gold', seg=6); make(c, 'sph', (-.05, .35, 0), (.02, .028, .02), 'ember', seg=8)

def cactus(c):
    make(c, 'cyl', (0, .15, 0), (.048, .05, .3), 'cact', seg=10); make(c, 'sph', (0, .3, 0), (.048, .045, .048), 'cact', seg=10)
    for s, y in ((-1, .17), (1, .21)):
        make(c, 'cyl', (s * .08, y, 0), (.03, .03, .09), 'cact', seg=8); make(c, 'sph', (s * .08, y + .045, 0), (.03, .03, .03), 'cact', seg=8)
        make(c, 'cyl', (s * .045, y - .045, 0), (.03, .03, .08), 'cact', rot=(0, 0, s * 1.2), seg=8)
    for k in range(6): a = k * 1.05; make(c, 'cyl', (math.sin(a) * .045, .15, math.cos(a) * .045), (.006, .006, .3), 'cact2', seg=4)
    make(c, 'sph', (.0, .325, .0), (.018, .012, .018), 'cloth', seg=6)

def lavarock(c):
    make(c, 'sph', (0, .06, 0), (.12, .09, .1), 'dark', seg=8, jit=.014, flat=True)
    make(c, 'sph', (.07, .04, .06), (.06, .05, .05), 'black', seg=7, jit=.01, flat=True)
    for k in range(3): make(c, 'box', (math.sin(k * 2.1) * .06, .09 + k * .005, math.cos(k * 2.1) * .05), (.012, .01, .1), 'lava', rot=(0, k * 1.0, 0), sub=0)
    make(c, 'sph', (.05, .12, .04), (.03, .03, .03), 'lava', seg=6)

def obs(c):
    make(c, 'cone', (0, .14, 0), (.1, .01, .28), 'obs', seg=5, jit=.01, flat=True); make(c, 'cone', (0, .03, 0), (.12, .1, .08), 'obs2', seg=5, flat=True)
    make(c, 'cone', (.12, .09, .04), (.06, .005, .17), 'obs2', seg=5, jit=.008, flat=True, rot=(0, 0, -.2))

def hay(c):
    make(c, 'cyl', (0, .1, 0), (.1, .1, .16), 'hay', rot=(0, 0, PI / 2), seg=14)
    for k in range(5): make(c, 'cyl', (0, .1, -.06 + k * .03), (.101, .101, .006), 'thatch2', rot=(0, 0, PI / 2), seg=14)

for nm, fn in (('pine', pine), ('oak', oak), ('rock', rock), ('house', house), ('house2', lambda c: house(c, True, True)), ('chapel', chapel), ('tower', tower), ('hut', hut),
               ('pillar', pillar), ('stump', lambda c: pillar(c, True)), ('arch', arch), ('runegate', runegate), ('grave', grave), ('cross', cross), ('crystal', crystal),
               ('well', well), ('stall', stall), ('tent', tent), ('fountain', fountain), ('altar', altar), ('cactus', cactus), ('lavarock', lavarock), ('obs', obs), ('haybale', hay)):
    prop('prop_' + nm, fn)

# ===================================================================== TABLERO
def volcan():
    c = Ctx(); mats(c, r1=('#3a2420', 0, .95), r2=('#58382a', 0, .95), r3=('#6b4a34', 0, .95), ash=('#8a7a6c', 0, 1), lava=('#ff6a20', 0, .4, 1.5), lava2=('#ffb030', 0, .4, 1.7),
                    crust=('#2a1612', 0, .95))
    prof = [[2.3, 0], [2.05, .18], [1.75, .42], [1.5, .78], [1.3, 1.3], [1.08, 1.95], [.88, 2.6], [.72, 3.15], [.68, 3.5]]
    def nz(a, y):
        k = 1.0 - y / 3.6
        return -.05 * (.5 + .5 * math.sin(a * 7 + y * 2.3) * math.sin(a * 3 - y)) - .02 * math.sin(a * 17 + y * 5) * k + .01
    def col(n, ce):
        h = ce.z / 3.5   # alto (blender z)
        r = (ce.x * 1.7 + ce.y * 2.9)
        if abs(n.z) < .55 and math.sin(r * 4 + h * 9) > .55: return 'r1'
        return 'r3' if h < .22 else ('r2' if h < .7 else 'r1')
    # superficie con material por triángulo
    rings, segs = 30, 64
    def f(u, a):
        y = u * 3.5
        i = 0
        while i < len(prof) - 2 and prof[i + 1][1] < y: i += 1
        t = (y - prof[i][1]) / (prof[i + 1][1] - prof[i][1]); r = prof[i][0] * (1 - t) + prof[i + 1][0] * t + nz(a, y)
        return (math.sin(a) * r, y, math.cos(a) * r)
    bm = bmesh.new(); vs = []
    for i in range(rings):
        vs.append([bm.verts.new(H.b2(f(i / (rings - 1), 2 * PI * j / segs))) for j in range(segs)])
    for i in range(rings - 1):
        for j in range(segs): bm.faces.new((vs[i][j], vs[i][(j + 1) % segs], vs[i + 1][(j + 1) % segs], vs[i + 1][j]))
    me = bpy.data.meshes.new('v'); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new('v', me); bpy.context.collection.objects.link(ob)
    collect(c, ob, col)
    # borde del cráter dentado + piedras
    for k in range(22):
        a = k * 2 * PI / 22 + J() * .1
        make(c, 'sph', (math.sin(a) * .74, 3.55 + abs(J()) * .06, math.cos(a) * .74), (.11, .09 + abs(J()) * .05, .1), 'crust', seg=7, jit=.02, flat=True)
    make(c, 'cyl', (0, 3.5, 0), (.62, .56, .08), 'lava', seg=28)
    make(c, 'cyl', (0, 3.545, 0), (.42, .45, .02), 'lava2', seg=24)
    # ríos de lava (tubo que baja por la ladera)
    for s in range(6):
        a0 = s * 2 * PI / 6 + .35; pts = []; rads = []
        for i in range(26):
            u = i / 25; y = 3.48 - u * (2.1 + (s % 3) * .45)
            a = a0 + math.sin(u * 7 + s) * .07 + u * .08 * (1 if s % 2 else -1)
            idx = 0
            while idx < len(prof) - 2 and prof[idx + 1][1] < y: idx += 1
            t = (y - prof[idx][1]) / (prof[idx + 1][1] - prof[idx][1]); r = prof[idx][0] * (1 - t) + prof[idx + 1][0] * t + nz(a, y) + .008
            pts.append((math.sin(a) * r, y, math.cos(a) * r)); rads.append(.03 * (1 - u * .55) + .012)
        tube(c, 'lava', pts, rads, seg=6, up=(0, 1, 0))
    for k in range(10): a = random.random() * 6.28; y = .5 + random.random() * 2.6; make(c, 'sph', (math.sin(a) * (2.0 - y * .43), y, math.cos(a) * (2.0 - y * .43)), (.07, .05, .07), 'ash', seg=6, jit=.01, flat=True)
    finish(c, 'volcan', 0)

def golem():
    c = Ctx(); mats(c, st=('#8e8a7c', 0, .95), st2=('#7a766a', 0, 1), moss=('#5a7a4a', 0, 1), eye=('#ff9a2a', 0, .4, 2.5), dark=('#2a2824', 0, 1), crack=('#4a463c', 0, 1))
    def blk(x, y, z, w, h, d, m='st', **k): make(c, 'box', (x, y, z), (w, h, d), m, bevel=min(w, h, d) * .2, jit=.006, **k)
    blk(-.14, .1, 0, .2, .22, .24); blk(.14, .1, 0, .2, .22, .24, 'st2')                         # piernas
    blk(-.14, .28, 0, .22, .16, .26, 'moss' ); blk(.14, .28, 0, .22, .14, .26)
    blk(0, .5, 0, .52, .36, .34, 'st'); blk(0, .45, .02, .46, .26, .33, 'st2')                  # torso
    blk(0, .73, 0, .6, .12, .36, 'moss')                                                        # hombros musgo
    for s in (-1, 1):
        make(c, 'sph', (s * .36, .72, 0), (.13, .11, .13), 'st', seg=9, jit=.02, flat=True)
        blk(s * .4, .5, 0, .17, .36, .2, 'st2'); blk(s * .41, .27, .02, .22, .2, .24, 'st')       # brazos y puños
        make(c, 'sph', (s * .41, .72, 0), (.07, .04, .08), 'moss', seg=7)
    blk(0, .9, .02, .3, .27, .28); make(c, 'sph', (0, 1.02, .0), (.12, .05, .12), 'moss', seg=8)
    blk(0, .84, .15, .2, .05, .06, 'dark')
    for s in (-1, 1): make(c, 'box', (s * .07, .91, .165), (.07, .04, .02), 'eye', sub=0)
    blk(0, .98, .15, .24, .05, .06, 'st2')
    make(c, 'box', (.12, .55, .17), (.008, .2, .01), 'crack', rot=(0, 0, .3), sub=0)
    finish(c, 'golem', 0)

def marco():
    """marco decorativo alrededor de la losa del tablero (half 7.6)"""
    c = Ctx(); mats(c, st=('#6f6458', 0, .95), st2=('#8a7d6c', 0, .95), st3=('#4f463c', 0, 1), roof=('#5a3a6a', 0, .8), gold=('#e0b34a', .8, .35), fire=('#ff8a2a', 0, .4, 2.0), iron=('#2e2c30', .5, .5),
                    moss=('#5a7a4a', 0, 1))
    H_ = 7.6; wd = .55
    for s in (-1, 1):
        make(c, 'box', (0, .22, s * (H_ + wd / 2 + .05)), (2 * H_ + 2 * wd + .1, .44, wd), 'st', bevel=.04)
        make(c, 'box', (s * (H_ + wd / 2 + .05), .22, 0), (wd, .44, 2 * H_ + 2 * wd + .1), 'st', bevel=.04)
        make(c, 'box', (0, .47, s * (H_ + wd / 2 + .05)), (2 * H_ + 2 * wd - .2, .1, wd * .55), 'st2', bevel=.03)
        make(c, 'box', (s * (H_ + wd / 2 + .05), .47, 0), (wd * .55, .1, 2 * H_ + 2 * wd - .2), 'st2', bevel=.03)
        # almenas
        for k in range(-7, 8):
            make(c, 'box', (k * 1.0, .58, s * (H_ + wd / 2 + .05)), (.5, .16, .2), 'st3', bevel=.025)
            make(c, 'box', (s * (H_ + wd / 2 + .05), .58, k * 1.0), (.2, .16, .5), 'st3', bevel=.025)
    # torres de esquina
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (H_ + wd / 2 + .05), sz * (H_ + wd / 2 + .05)
            make(c, 'cyl', (x, .5, z), (.5, .55, 1.0), 'st', seg=14, jit=.005)
            make(c, 'cyl', (x, 1.02, z), (.62, .5, .1), 'st2', seg=14)
            for k in range(8): a = k * PI / 4; make(c, 'box', (x + math.sin(a) * .56, 1.15, z + math.cos(a) * .56), (.18, .16, .14), 'st3', rot=(0, a, 0), bevel=.02)
            make(c, 'cyl', (x, 1.1, z), (.4, .4, .06), 'st3', seg=14)
            make(c, 'cone', (x, 1.55, z), (.44, .02, .9), 'roof', seg=14)
            make(c, 'sph', (x, 2.05, z), (.06, .06, .06), 'gold', seg=8)
            make(c, 'box', (x, .55, z + sz * .5), (.12, .26, .05), 'iron', bevel=.01)
    # braseros a mitad de cada lado
    for sx, sz in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        x, z = sx * (H_ + wd / 2 + .05), sz * (H_ + wd / 2 + .05)
        make(c, 'cyl', (x, .6, z), (.06, .09, .3), 'iron', seg=8); make(c, 'cyl', (x, .8, z), (.16, .1, .1), 'iron', seg=10)
        make(c, 'sph', (x, .88, z), (.1, .13, .1), 'fire', seg=8, jit=.015)
    finish(c, 'marco', 0)

def plinto():
    """pedestal unitario 1x1, altura .32 (se escala en XZ)"""
    c = Ctx(); mats(c, st=('#6b5440', 0, .95), st2=('#7b624c', 0, .95), st3=('#4f3b2b', 0, 1), cap=('#8a7258', 0, .95))
    make(c, 'box', (0, .09, 0), (1.0, .18, 1.0), 'st3', bevel=.03)
    make(c, 'box', (0, .22, 0), (.985, .12, .985), 'st', bevel=.025)
    make(c, 'box', (0, .30, 0), (1.0, .05, 1.0), 'cap', bevel=.015)
    for sx in (-1, 1):
        for sz in (-1, 1):
            make(c, 'box', (sx * .47, .17, sz * .47), (.1, .34, .1), 'st2', bevel=.02)
    for k in range(-2, 3):
        make(c, 'box', (k * .17, .17, .494), (.012, .1, .01), 'st3', sub=0); make(c, 'box', (k * .17, .17, -.494), (.012, .1, .01), 'st3', sub=0)
        make(c, 'box', (.494, .17, k * .17), (.01, .1, .012), 'st3', sub=0); make(c, 'box', (-.494, .17, k * .17), (.01, .1, .012), 'st3', sub=0)
    finish(c, 'plinto', 0)

if __name__ == '__main__':
    wyrm(); volcan(); golem(); marco(); plinto()
    print('LISTO')
