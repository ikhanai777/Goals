"""Parametric CC0 human (MakeHuman/MPFB2) with mixamo-style rig + small procedural posing toolkit."""
import bpy, math, os, addon_utils
from mathutils import Matrix, Vector
from common import W
MH = f'{W}/mhsys'
def api():
    import importlib
    b = 'bl_ext.user_default.mpfb.services.'
    return importlib.import_module(b + 'humanservice').HumanService, importlib.import_module(b + 'targetservice').TargetService

def build(macro, skin='young_caucasian_male_special_suit', hair='short04', extra=None, sub=1):
    HS, TS = api(); d = TS.get_default_macro_info_dict(); d.update(macro)
    before = set(bpy.data.objects)
    h = HS.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=.1, macro_detail_dict=d)
    for k, v in (extra or {}).items():
        try: TS.load_target(h, f'{os.path.dirname(__import__("bl_ext.user_default.mpfb", fromlist=["x"]).__file__)}/data/targets/{k}.target.gz', weight=v)
        except Exception as e: print('Error target', k, e)
    rig = HS.add_builtin_rig(h, 'mixamo')
    HS.set_character_skin(f'{MH}/skins/{skin}/' + [f for f in os.listdir(f'{MH}/skins/{skin}') if f.endswith('.mhmat')][0], h, skin_type='MAKESKIN')
    for kind, typ, n in (('eyes', 'Eyes', 'high-poly'), ('eyebrows', 'Eyebrows', 'eyebrow001'), ('hair', 'Hair', hair)):
        p = f'{MH}/{kind}/{n}/{n}.mhclo'
        if n and os.path.exists(p): HS.add_mhclo_asset(p, h, asset_type=typ, subdiv_levels=0, material_type='MAKESKIN')
        elif n: print('Error missing', p, os.listdir(f'{MH}/{kind}'))
    objs = [o for o in bpy.data.objects if o not in before]
    m = h.modifiers.new('ss', 'SUBSURF'); m.levels = m.render_levels = sub
    for o in objs:
        if o.type == 'MESH': o.data.shade_smooth()
    return rig, h, objs

def pb(rig, n): return rig.pose.bones['mixamorig:' + n]
def rotb(rig, n, x=0., y=0., z=0.):
    """Rotate a bone about armature-space axes (degrees), independent of bone roll (order: y adduct, z twist, x swing)."""
    b = pb(rig, n); b.rotation_mode = 'QUATERNION'; B = b.bone.matrix_local.to_3x3()
    R = Matrix.Rotation(math.radians(x), 3, 'X') @ Matrix.Rotation(math.radians(z), 3, 'Z') @ Matrix.Rotation(math.radians(y), 3, 'Y')
    b.rotation_quaternion = (B.inverted() @ R @ B).to_quaternion()
def moveb(rig, n, v):
    b = pb(rig, n); b.location = b.bone.matrix_local.to_3x3().inverted() @ Vector(v)
def solve_leg(rig, side, pelvis_off, ankle, bend_fwd=True, pitch=0.):
    """Analytic 2-bone IK in the sagittal plane. ankle = (y, z) armature target; hips assumed un-rotated."""
    U, L = pb(rig, side + 'UpLeg').bone, pb(rig, side + 'Leg').bone; F = pb(rig, side + 'Foot').bone
    h = U.head_local + Vector(pelvis_off); k, a = L.head_local, F.head_local
    l1 = (k - U.head_local).yz.length; l2 = (a - k).yz.length
    d = Vector((ankle[0] - h.y, ankle[1] - h.z)); D = min(d.length, (l1 + l2) * .9995)
    ang = lambda v: math.atan2(v[0], -v[1])                                # 0 = straight down, + toward +y (back)
    c1 = math.acos(max(-1, min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)))); base = ang(d)
    th = base - c1                                                        # knee goes toward -y (forward)
    kn = Vector((h.y + math.sin(th) * l1, h.z - math.cos(th) * l1)); sh = ang(Vector((ankle[0] - kn.x, ankle[1] - kn.y)))
    r1 = ang((k - U.head_local).yz); r2 = ang((a - k).yz)
    A = math.degrees(th - r1); B = math.degrees(sh - r2)                    # rotation about +x maps -z toward +y
    rotb(rig, side + 'UpLeg', x=A); rotb(rig, side + 'Leg', x=B - A); rotb(rig, side + 'Foot', x=pitch - B)
def keyall(rig, f):
    for b in rig.pose.bones:
        if b.rotation_mode == 'QUATERNION': b.keyframe_insert('rotation_quaternion', frame=f)
    pb(rig, 'Hips').keyframe_insert('location', frame=f)
