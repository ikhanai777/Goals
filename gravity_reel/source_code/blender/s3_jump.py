"""Two identical jumpers, identical take-off speed (3.132 m/s). Flight is the exact ballistic solution in slow motion."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *; from human import *
s = reset()
A = dict(gender=1., age=.5, muscle=.74, weight=.42, proportions=.8, height=.52, race=dict(asian=0, caucasian=.5, african=.5))
V0 = math.sqrt(2 * 9.81 * .5); SLOW = 3.2; T0 = 3.9                    # take-off at 3.9 s of scene time
def ss(a, b, x): x = max(0, min(1, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10)
CAL = [(0., 0.), (1., .092)]                                            # toe-off amount -> ankle lift, calibrated below so soles touch z=0
def lift_of(x):
    for (a, u), (b, v) in zip(CAL, CAL[1:]):
        if x <= b: return u + (v - u) * (x - a) / (b - a)
    return CAL[-1][1]
def pose(rig, t, g, force=None):
    tf = 2 * V0 / g * SLOW; tau = t - T0; fly = 0 < tau < tf
    h = V0 * tau / SLOW - .5 * g * (tau / SLOW) ** 2 if fly else 0.
    heavy = ss(.9, 1.7, t) * (g > 10)                                  # visible sag as weight doubles
    if tau <= 0: c = ss(2.1, 3.25, t) * (1 - ss(3.42, T0, t)); arm = -48 * ss(2.1, 3.2, t) + 165 * ss(3.38, T0 + .05, t); toe = ss(3.62, T0, t)
    elif fly: c = 0.10 * math.sin(math.pi * tau / tf); arm = 117 - 55 * ss(0, tf, tau); toe = 1 - .55 * ss(tf * .55, tf, tau)
    else: u = tau - tf; c = .72 * ss(0, .42, u) * (1 - ss(.55, 1.6, u)); arm = 62 * (1 - ss(.1, 1.3, u)); toe = .45 * (1 - ss(0, .16, u))
    if force is not None: toe, h, c = force, 0., 0.
    br = .006 * math.sin(t * 2.4); c = max(c, .055 * heavy * (1 - ss(2.0, 2.4, t)) + .035)
    lift = lift_of(toe); F = pb(rig, 'LeftFoot').bone.head_local
    off = Vector((0, .20 * c, -.40 * c + lift * .9 + h + br * .3)); moveb(rig, 'Hips', off)
    for sd, k in (('Left', 1), ('Right', -1)):
        solve_leg(rig, sd, off, (F.y - .045 * toe, F.z + lift + h), pitch=36 * toe)
        rotb(rig, sd + 'Arm', x=13 * max(0, 1 - abs(arm) / 40) - arm * (.96 if arm > 0 else 1), y=(35 - 19 * abs(arm) / 117) * k, z=-10 * k)
        rotb(rig, sd + 'ForeArm', x=-7 - 26 * c - .10 * max(arm, 0))
    lean = 46 * c + 3 * heavy
    rotb(rig, 'Spine', x=lean * .5); rotb(rig, 'Spine1', x=lean * .3); rotb(rig, 'Spine2', x=lean * .2 + br * 60); rotb(rig, 'Neck', x=-lean * .35); rotb(rig, 'Head', x=-lean * .25 + 6 * heavy * (t < 2.3))
for g, x in ((9.81, -.675), (19.62, .675)):
    rig, h, o = build(A); rig.location.x = x; rig.rotation_euler.z = math.radians(34)
    if len(CAL) == 2:                                                  # measure the lowest sole vertex for several push-off angles
        def low():
            bpy.context.view_layer.update(); e = h.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); z = min((e.matrix_world @ v.co).z for v in me.vertices); e.to_mesh_clear(); return z
        pose(rig, 0, g, 0.); z0 = low(); new = [(0., 0.)]
        for x in (.2, .4, .6, .8, 1.): pose(rig, 0, g, x); new.append((x, lift_of(x) - (low() - z0)))
        CAL[:] = new; print('CAL', [(a, round(b, 4)) for a, b in CAL])
    for f in range(240): pose(rig, f / FPS, g); keyall(rig, f)
human_pass(s, 240, 10)
c, a = camera(s, (0, -12, 1.1), (0, 0, 1.1)); c.data.type = 'ORTHO'; c.data.ortho_scale = 4.8      # 400 px per metre at 1080x1920; ground at y=1400
for x in (-.675, .675):
    k = area(s, (x + 1.3, -3.4, 3.6), (x, 0, 1.1), 1.4, 330, (1., .95, .90)); r = area(s, (x - 1.1, 2.2, 2.7), (x, 0, 1.1), 1.0, 620, (.28, .58, 1.)); r2 = area(s, (x + 1.1, 2.4, 2.2), (x, 0, 1.0), 1.0, 430, (.45, .7, 1.) if x < 0 else (1., .55, .25))
area(s, (0, -5, .4), (0, 0, 1), 4, 130, (.45, .6, 1.))
run(s, 's3h')
