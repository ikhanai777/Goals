"""Speculative morph: 1 g human -> shorter, broader, thicker-limbed body plan. Both bodies share topology, so the morph is a true vertex blend."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *; from human import *
s = reset(); NF = 210
base = dict(gender=1., age=.5, race=dict(asian=.2, caucasian=.4, african=.4))
def stand(rig, stocky):
    for sd, k in (('Left', 1), ('Right', -1)):
        rotb(rig, sd + 'Arm', y=(24 if stocky else 36) * k, x=13, z=-10 * k); rotb(rig, sd + 'ForeArm', x=-6)
    if stocky:
        for n, sc in (('Neck', 1.32), ('Head', 1.04), *[(sd + b, v) for sd in ('Left', 'Right') for b, v in (('UpLeg', 1.16), ('Leg', 1.30), ('Foot', 1.22), ('Arm', 1.14), ('ForeArm', 1.24), ('Hand', 1.12))]):
            b = pb(rig, n); b.bone.inherit_scale = 'NONE'; b.scale = (sc, 1.04 if 'Foot' in n or 'Hand' in n or n == 'Head' else 1, sc)
        for n in ('LeftToeBase', 'RightToeBase'): pb(rig, n).scale = (1.2, 1.05, 1.1)
R = []
for st, mac in ((0, dict(muscle=.62, weight=.42, proportions=.8, height=.60)), (1, dict(muscle=1., weight=.80, proportions=.25, height=.02))):
    rig, h, o = build(dict(base, **mac)); stand(rig, st); bpy.context.view_layer.update(); R.append((rig, [x for x in o if x.type == 'MESH']))
dg = bpy.context.evaluated_depsgraph_get()
key = lambda o: o.name.split('.')[1] if '.' in o.name and not o.name.split('.')[1].isdigit() else 'body'
A, B = ({key(o): o for o in r[1]} for r in R); made = []
zmin = [min((o.evaluated_get(dg).matrix_world @ v.co).z for o in r[1] for v in o.evaluated_get(dg).data.vertices) for r in R]
for k in A:
    a, b = A[k].evaluated_get(dg), B[k].evaluated_get(dg); me = bpy.data.meshes.new_from_object(a, depsgraph=dg)
    assert len(me.vertices) == len(b.data.vertices), (k, len(me.vertices), len(b.data.vertices))
    n = bpy.data.objects.new('m_' + k, me); s.collection.objects.link(n); made.append(n)
    for v, w in zip(me.vertices, a.data.vertices): v.co = a.matrix_world @ w.co - Vector((0, 0, zmin[0]))
    n.shape_key_add(name='Basis'); sk = n.shape_key_add(name='G2')
    for i, w in enumerate(b.data.vertices): sk.data[i].co = b.matrix_world @ w.co - Vector((0, 0, zmin[1]))
    for f in range(39, 94):                                                # same quintic as the overlay + scan line
        u = max(0, min(1, (f / 30 - 1.35) / 1.7)); sk.value = u ** 3 * (u * (u * 6 - 15) + 10); sk.keyframe_insert('value', frame=f)
    me.shade_smooth()
print('HEIGHTS', [max((o.evaluated_get(dg).matrix_world @ v.co).z for o in r[1] for v in o.evaluated_get(dg).data.vertices) - z for r, z in zip(R, zmin)])
for r, o in R:
    for x in o + [r]: x.hide_render = True
piv = bpy.data.objects.new('piv', None); s.collection.objects.link(piv)
for n in made: n.parent = piv
key_ = [(0, math.radians(38)), (NF - 1, math.radians(-14))]
for f, v in key_: piv.rotation_euler.z = v; piv.keyframe_insert('rotation_euler', frame=f, index=2)
for k in piv.animation_data.action.fcurves[0].keyframe_points: k.interpolation = 'LINEAR'
human_pass(s, NF, 10)
c, a = camera(s, (0, -9, 1.0), (0, 0, 1.0)); c.data.type = 'ORTHO'; c.data.ortho_scale = 3.4   # 564.7 px per metre; ground y=1525
area(s, (2.2, 2.8, 2.2), (0, 0, 1.1), 1.2, 1100, (1., .60, .30)); area(s, (-2.2, 2.2, 2.8), (0, 0, 1.1), 1.0, 560, (.30, .58, 1.))
area(s, (-2.0, -3.6, 2.6), (0, 0, 1.1), 1.6, 270, (.75, .86, 1.)); area(s, (1.5, -4, .6), (0, 0, 1), 3, 70, (1., .7, .5))
run(s, 's8h')
