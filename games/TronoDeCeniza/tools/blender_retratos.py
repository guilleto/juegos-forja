"""Renderiza los retratos (PNG transparente) de los 12 héroes desde game/models/*.json
Uso:  D:\Blender\blender.exe -b -P tools/blender_retratos.py
"""
import bpy, json, os, math
from mathutils import Vector
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
IDS = ['aldara', 'brannoc', 'lirien', 'pico', 'kael', 'ysolde', 'odrin', 'mirela', 'vexra', 'gorrak', 'nefri', 'dren']
OUT = os.path.join(ROOT, 'game', 'models', 'retratos'); os.makedirs(OUT, exist_ok=True)
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c]
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def build(cid):
    clear(); d = json.load(open(os.path.join(ROOT, 'game', 'models', cid + '.json')))
    mn = Vector((9, 9, 9)); mx = Vector((-9, -9, -9))
    for p in d['parts']:
        me = bpy.data.meshes.new('m'); P = p['p']; vs = [(P[i], -P[i + 2], P[i + 1]) for i in range(0, len(P), 3)]
        fs = [tuple(p['i'][i:i + 3]) for i in range(0, len(p['i']), 3)]
        me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        N = p['n']; me.normals_split_custom_set_from_vertices([(N[i], -N[i + 2], N[i + 1]) for i in range(0, len(N), 3)])
        ob = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(ob)
        m = bpy.data.materials.new('x'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*lin(p['c']), 1); b.inputs['Metallic'].default_value = p['m'] * .6; b.inputs['Roughness'].default_value = max(p['r'], .5 if p['m'] else 0)
        if p['e']:
            b.inputs['Emission Color'].default_value = (*lin(p['c']), 1); b.inputs['Emission Strength'].default_value = p['e']
        me.materials.append(m)
        for v in vs: mn = Vector(map(min, mn, v)); mx = Vector(map(max, mx, v))
    cen = (mn + mx) / 2; hgt = (mx.z - mn.z) * 1.12; wid = (mx.x - mn.x) * 1.15
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'
    asp = 360 / 440; cam.ortho_scale = max(hgt, wid / asp * asp) if False else max(hgt * asp, wid) / asp * asp
    cam.ortho_scale = max(hgt, wid / asp)
    co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co)
    co.location = (cen.x, -8, cen.z); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
    def light(kind, e, loc, rot, col=(1, 1, 1)):
        l = bpy.data.lights.new('l', kind); l.energy = e; l.color = col
        o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    light('SUN', 2.6, (2, -4, 5), (math.radians(50), 0, math.radians(30)), (1, .95, .88))
    light('SUN', 1.6, (-3, -3, 2), (math.radians(70), 0, math.radians(-50)), (.75, .85, 1))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.55, .5, .5, 1); bg.inputs[1].default_value = .9
    sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 360; sc.render.resolution_y = 440; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = os.path.join(OUT, cid + '.png'); sc.render.resolution_percentage = 100
    bpy.ops.render.render(write_still=True)
for i in IDS: build(i); print('ok', i)
