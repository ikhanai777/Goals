"""Shared Blender helpers for the human performance passes: render setup, lights, camera.
Every pass is a transparent RGBA sequence, stored at half exposure in sRGB, and composited by the GLSL stage."""
import bpy, math, sys, os
from mathutils import Vector
W = os.environ.get('REEL_WORK', '/opt/w')
FPS = 30

def reset():
    s = bpy.context.scene                       # keep user prefs: MPFB must stay enabled
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    return s

def human_pass(s, nframes, spp=10):
    r, c = s.render, s.cycles
    r.engine = 'CYCLES'; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .04
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'FAST'; c.denoising_quality = 'BALANCED'
    c.max_bounces = c.diffuse_bounces = c.glossy_bounces = 2; c.transparent_max_bounces = 6
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.use_animated_seed = True
    r.resolution_x, r.resolution_y, r.resolution_percentage = 720, 1280, 100
    r.use_persistent_data = True; r.film_transparent = True; r.fps = FPS; s.frame_start = 0; s.frame_end = nframes - 1
    f = r.image_settings; f.file_format = 'PNG'; f.color_mode = 'RGBA'; f.color_depth = '8'; f.compression = 15
    s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = -1

def run(s, name):
    """`-- still=10,90 pct=60` renders test stills; otherwise the full sequence (existing frames are kept)."""
    a = dict(x.split('=') for x in sys.argv[sys.argv.index('--') + 1:]) if '--' in sys.argv else {}
    s.render.use_overwrite = False
    if 'still' in a:
        s.render.use_overwrite = True; s.render.resolution_percentage = int(a.get('pct', 60)); os.makedirs(f'{W}/still', exist_ok=True)
        for f in map(int, a['still'].split(',')):
            s.frame_set(f); s.render.filepath = f'{W}/still/{name}_{f:04d}'; bpy.ops.render.render(write_still=True)
    else:
        os.makedirs(f'{W}/frames/{name}', exist_ok=True); s.render.filepath = f'{W}/frames/{name}/'; bpy.ops.render.render(animation=True)

def camera(s, loc, target):
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera = c
    c.data.sensor_fit = 'VERTICAL'; c.location = loc; c.rotation_euler = (Vector(loc) - Vector(target)).to_track_quat('Z', 'Y').to_euler(); return c, None

def area(s, loc, target, size, power, col=(1, 1, 1)):
    l = bpy.data.objects.new('area', bpy.data.lights.new('area', 'AREA')); s.collection.objects.link(l)
    l.data.energy = power; l.data.size = size; l.data.color = col; l.location = loc
    l.rotation_euler = (Vector(loc) - Vector(target)).to_track_quat('Z', 'Y').to_euler(); return l
