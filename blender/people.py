"""Builds Vishakha and her five versions from the MPFB human generator, then poses, lights, animates and renders them.
  blender -b --python blender/people.py -- <who> <all | frame,frame>     who: lead dev robot boss biker nerd
Needs MPFB 2 installed in Blender, and these variables: ASSETS (MakeHuman clothes, hair, skins), MPFB (its folder),
OUT (frames land in OUT/seq/<who>), and optionally W, H, SPP. Then run blender/pack.py."""
import bpy, sys, os, math, json, glob
from mathutils import Vector as V, Matrix as M, Quaternion as Q
A = os.environ['ASSETS'].replace('\\', '/'); OUT = os.environ.get('OUT', '.')
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
TARGETS = os.environ['MPFB'].replace('\\', '/') + '/data/targets/'

# ---------- body ----------
FACE = [('eyes/l-eye-scale-incr', .35), ('eyes/r-eye-scale-incr', .35), ('chin/chin-triangle', .35), ('chin/chin-width-decr', .25), ('head/head-oval', .4),
        ('nose/nose-width3-decr', .4), ('nose/nose-point-width-decr', .35), ('nose/nose-scale-vert-decr', .15), ('nose/nose-hump-decr', .2),
        ('mouth/mouth-upperlip-volume-incr', .35), ('mouth/mouth-lowerlip-volume-incr', .4), ('mouth/mouth-scale-horiz-incr', .1),
        ('cheek/l-cheek-bones-incr', .45), ('cheek/r-cheek-bones-incr', .45), ('cheek/l-cheek-volume-decr', .15), ('cheek/r-cheek-volume-decr', .15), ('neck/neck-scale-vert-incr', .25), ('neck/neck-scale-horiz-decr', .25)]

def target(b, name, w):
    p = TARGETS + name + '.target.gz'
    if os.path.exists(p): T.load_target(b, p, weight=w, name=name.split('/')[-1])
    else: print('MISSING', p)

def img(folder, *keys):
    for f in sorted(os.listdir(folder)):
        if f.lower().endswith(('.png', '.jpg')) and any(k in f.lower() for k in keys): return f'{folder}/{f}'

def cloth_mat(name, folder, tex=None, nrm=None, color=(1, 1, 1), mix=1, rough=.75, metal=0, sheen=0, coat=0, bump=1, alpha=False, gain=1, hair=False, spec=.5, detail=0, glow=None, grey=True):
    """One material recipe for everything she wears: texture detail kept, colour replaced."""
    m = bpy.data.materials.new(name); m.use_fake_user = True; m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; P = N['Principled BSDF']
    P.inputs['Roughness'].default_value = rough; P.inputs['Metallic'].default_value = metal; P.inputs['Coat Weight'].default_value = coat; P.inputs['Coat Roughness'].default_value = .15
    P.inputs['Sheen Weight'].default_value = sheen; P.inputs['Specular IOR Level'].default_value = spec
    P.inputs['Base Color'].default_value = (*color, 1)
    if tex:
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex, check_existing=True)
        src = t.outputs['Color']
        if grey:
            bw = N.new('ShaderNodeRGBToBW'); L.new(src, bw.inputs[0]); g = N.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = gain; g.use_clamp = True; L.new(bw.outputs[0], g.inputs[0]); src = g.outputs[0]
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*color, 1); L.new(src, mx.inputs[6]); L.new(mx.outputs[2], P.inputs['Base Color'])
        if alpha: L.new(t.outputs['Alpha'], P.inputs['Alpha'])
    last = None
    if nrm:
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(nrm, check_existing=True); t.image.colorspace_settings.name = 'Non-Color'
        n = N.new('ShaderNodeNormalMap'); n.inputs[0].default_value = bump; L.new(t.outputs[0], n.inputs[1]); last = n.outputs[0]
    if detail:
        tc = N.new('ShaderNodeTexCoord'); no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 420; no.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], no.inputs[0])
        b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = detail; b.inputs['Distance'].default_value = .002; L.new(no.outputs[0], b.inputs['Height'])
        if last: L.new(last, b.inputs['Normal'])
        last = b.outputs[0]
    if last: L.new(last, P.inputs['Normal'])
    if hair: P.inputs['Anisotropic'].default_value = .8
    if glow: P.inputs['Emission Color'].default_value = (*glow[0], 1); P.inputs['Emission Strength'].default_value = glow[1]
    return m

def wear(b, kind, path, mat=None, **k):
    f = glob.glob(f'{A}/{path}/*.mhclo')[0]
    o = H.add_mhclo_asset(f, b, asset_type=kind, subdiv_levels=k.pop('sub', 1), material_type='MAKESKIN')
    o.name = path.split('/')[-1]
    if mat: o.data.materials.clear(); o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    return o

TOP = 1.7
def person(expr=()):
    global TOP
    b = H.create_human(macro_detail_dict={'gender': 0.0, 'age': .43, 'muscle': .5, 'weight': .4, 'proportions': .68, 'height': .58, 'cupsize': .36, 'firmness': .6, 'race': {'asian': .27, 'caucasian': .65, 'african': .08}})
    for n, w in FACE: target(b, n, w)
    for n, w in expr: target(b, 'expression/units/caucasian/' + n, w)
    T.bake_targets(b)
    TOP = max(v.co.z for v in b.data.vertices if v.index < 13380); print('TOP', TOP)
    rig = H.add_builtin_rig(b, 'default')
    H.set_character_skin(glob.glob(f'{A}/skins/{SKIN}/*.mhmat')[0], b, skin_type='ENHANCED_SSS')
    b.modifiers.new('Subdivision', 'SUBSURF').render_levels = 1
    wear(b, 'Eyes', 'eyes/high-poly', eye_mat(), sub=1)
    wear(b, 'Eyebrows', 'eyebrows/eyebrow001', cloth_mat('brow', '', f'{A}/eyebrows/eyebrow001/eyebrow001.png', color=(.012, .007, .005), alpha=True, gain=3), sub=0)
    wear(b, 'Eyelashes', 'eyelashes/eyelashes02', cloth_mat('lash', '', f'{A}/eyelashes/eyelashes02/eyelashes02.png', color=(.004, .003, .003), alpha=True), sub=0)
    wear(b, 'Teeth', 'teeth/teeth_base', None, sub=0)
    return b, rig
SKIN = os.environ.get('SKIN', 'cutoff3d_indian_female_skin')

def eye_mat():
    m = cloth_mat('eye', '', f'{A}/eyes/materials/brownlight_eye.png', rough=.08, coat=1, spec=.8, grey=False, color=(1, .92, .88), alpha=True); return m

HAIR = {'long': ('hair/culturalibre_hair_01', 'diffuse_black', 'normals'), 'wave': ('hair/elvs_ashley_may_hair', '80shairtex', '80snormal'), 'loose': ('hair/elvs_hazel_hair', 'tex', 'norm'),
        'side': ('hair/o4saken_long01', 'long01.png', 'nrm'), 'pony': ('hair/ponytail01', 'diffuse', 'zz'), 'bun': ('hair/rehmanpolanski_hair_bun_brown', 'bun_brown', 'zz')}
def hair(b, kind, color=(.09, .045, .03), gain=1.6):
    p, d, n = HAIR[kind]; f = f'{A}/{p}'
    return wear(b, 'Hair', p, cloth_mat('hair', f, img(f, d), img(f, n), color=color, rough=.34, alpha=True, gain=gain, hair=True, spec=.7), sub=1)

# ---------- pose ----------
class Pose:
    def __init__(s, rig): s.r = rig; s.p = rig.pose.bones; bpy.context.view_layer.update()
    def up(s): bpy.context.view_layer.update()
    def turn(s, name, axis, deg):
        """Rotate a bone around a world axis through its head."""
        b = s.p[name]; s.up(); m = b.matrix.copy(); h = m.translation.copy()
        b.matrix = M.Translation(h) @ M.Rotation(math.radians(deg), 4, V(axis)) @ M.Translation(-h) @ m; s.up()
    def arm(s, side, hand, elbow, fingers, palm, curl=20, thumb=10, shoulder=0):
        """Reach the wrist to `hand` with the elbow pulled toward `elbow`; fingers and palm are directions."""
        S = '.' + side
        if shoulder: s.turn('clavicle' + S, (0, 1, 0), shoulder * (-1 if side == 'L' else 1))
        t = bpy.data.objects.new('t' + S, None); e = bpy.data.objects.new('e' + S, None)
        for o, c in ((t, hand), (e, elbow)): bpy.context.collection.objects.link(o); o.location = c
        for n in ('upperarm02', 'lowerarm02'):
            for a in 'xyz': setattr(s.p[n + S], 'lock_ik_' + a, True)
        c = s.p['lowerarm02' + S].constraints.new('IK'); c.target = t; c.pole_target = e; c.chain_count = 4; c.iterations = 200
        best = None
        for ang in range(-180, 180, 15):
            c.pole_angle = math.radians(ang); s.up()
            d = (s.p['lowerarm01' + S].head - V(elbow)).length
            if best is None or d < best[0]: best = (d, ang)
        c.pole_angle = math.radians(best[1]); s.up()
        mats = {n: s.p[n + S].matrix.copy() for n in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02')}
        miss = (s.p['wrist' + S].head - V(hand)).length
        if miss > .02: print('REACH', side, round(miss, 3))
        s.p['lowerarm02' + S].constraints.remove(c)
        for n in mats: s.p[n + S].matrix = mats[n]; s.up()
        # hand frame
        R = s.r.data.bones; w = R['wrist' + S]; f0 = (R['finger3-1' + S].head_local - w.head_local).normalized()
        across = (R['finger2-1' + S].head_local - R['finger5-1' + S].head_local)
        n0 = f0.cross(across).normalized() * (1 if side == 'R' else -1)
        def frame(f, n): f = f.normalized(); n = (n - f * n.dot(f)).normalized(); return M((f, n, f.cross(n))).transposed()
        rot = frame(V(fingers), V(palm)) @ frame(f0, n0).inverted()
        h = s.p['wrist' + S].matrix.translation.copy()
        # spread the twist along the forearm
        s.p['wrist' + S].matrix = M.Translation(h) @ (rot @ w.matrix_local.to_3x3()).to_4x4(); s.up()
        ax = f0.cross(n0).normalized()
        close = {}
        for i in (2, 4, 5):   # bring the fingers together
            d = (R[f'finger{i}-1{S}'].tail_local - R[f'finger{i}-1{S}'].head_local).normalized(); m3 = (R['finger3-1' + S].tail_local - R['finger3-1' + S].head_local).normalized()
            close[i] = math.degrees(math.atan2(d.cross(m3).dot(n0), d.dot(m3))) * .8
        for i in (2, 3, 4, 5):
            for j in (1, 2, 3):
                n = f'finger{i}-{j}{S}'; loc = R[n].matrix_local.to_3x3().inverted() @ ax
                cv = curl[i - 2] if isinstance(curl, (list, tuple)) else curl
                s.p[n].rotation_mode = 'QUATERNION'; s.p[n].rotation_quaternion = Q(R[n].matrix_local.to_3x3().inverted() @ n0, math.radians(close.get(i, 0) if j == 1 else 0)) @ Q(loc, math.radians(cv * (1 if j == 1 else 1.1)))
        for j in (1, 2, 3):
            n = f'finger1-{j}{S}'; loc = R[n].matrix_local.to_3x3().inverted() @ (n0.lerp(ax, .5)).normalized()
            s.p[n].rotation_mode = 'QUATERNION'; s.p[n].rotation_quaternion = Q(loc, math.radians(thumb))
        s.up()

# ---------- stage ----------
def light(name, loc, aim, power, color, size=(1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = color; l.shape = 'RECTANGLE'; l.size, l.size_y = size
    o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (V(aim) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def stage(rim, rim2, w=900, h=1100, key=34, look=(0, 0, 1.2), dist=4.6, lens=70, cam=(0, 0, 0)):
    s = bpy.context.scene; s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    c = s.cycles; c.device = 'GPU'; c.samples = int(os.environ.get('SPP', 96)); c.use_denoising = True; c.denoiser = 'OPTIX'; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.max_bounces = 8; c.transparent_max_bounces = 24
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = True; s.render.use_persistent_data = True
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.012, .013, .018, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = 1
    light('key', (-1.1, -2.6, 2.7), (0, 0, 1.45), key, (1, .93, .87), (.7, .9))
    light('eyes', (-.15, -2.4, 1.5), (0, 0, 1.5), 5, (1, .95, .92), (.35, .35))
    light('fill', (1.6, -2.8, 1.3), (0, 0, 1.2), key * .16, (.75, .82, 1), (1.4, 1.4))
    light('rimL', (-1.5, 1.3, 2.0), (0, 0, 1.25), 150, rim, (.35, 2.2))
    light('rimR', (1.5, 1.2, 1.9), (0, 0, 1.2), 150, rim2, (.35, 2.2))
    light('top', (0, .9, 3.0), (0, 0, 1.5), 9, (1, 1, 1), (.8, .4))
    cd = bpy.data.cameras.new('cam'); cd.lens = lens; co = bpy.data.objects.new('cam', cd); bpy.context.collection.objects.link(co); s.camera = co
    co.location = V(look) + V((cam[0], -dist, cam[2])); co.rotation_euler = (V(look) - co.location).to_track_quat('-Z', 'Y').to_euler()
    return co

# ---------- wardrobe: every version is always fully dressed ----------
C = f'{A}/clothes'
def trim(o, z):
    """Cut away everything above a height (hoods, collars)."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if (o.matrix_world @ v.co).z > z], context='VERTS'); bm.to_mesh(o.data); bm.free(); return o
def outfit(b, who):
    def w(folder, tex, nrm, **k):
        f = f'{C}/{folder}'; return wear(b, 'Clothes', f'clothes/{folder}', cloth_mat(folder, f, img(f, tex) if tex else None, img(f, nrm) if nrm else None, **k), sub=1)
    under = lambda c=(.012, .012, .015), r=.6: w('matcreator_mc-skinsuit_2022', None, 'normal', color=c, rough=r, sheen=.3, bump=.6)
    worn = []
    if who == 'dev': worn += [w('elvs_racing_fire_suit_female1', None, None, color=(.04, .045, .058), rough=.88, sheen=.4, detail=.25)]
    if who == 'boss': worn += [w('toigo_female_double-breasted_suit', 'db-suit-fem.png', 'norm', color=(.42, .42, .47), rough=.72, sheen=.4, detail=.15, grey=False)]
    if who == 'lead': worn += [w('elvs_racing_fire_suit_female1', None, None, color=(.022, .022, .026), rough=.42, detail=.5)]
    if who == 'biker': worn += [w('elvs_racing_fire_suit_female1', 'clean_red', None, color=(1, 1, 1), rough=.42, detail=.5, grey=False), w('toigo_gloves_short', None, None, color=(.012, .012, .014), rough=.4)]
    if who == 'nerd': worn += [w('female_elegantsuit01', 'diffuse', 'normal', color=(.55, .62, .75), rough=.8, sheen=.3, gain=1.5)]
    if who == 'robot': worn += [under((.006, .006, .008), .4), w('joachip_cyborg_suit', 'diffuse', 'normal', color=(1.5, 1.5, 1.6), rough=.28, metal=.85, coat=.4, grey=False)]; trim(worn[1], TOP * .868); worn += [w('toigo_gloves_short', None, None, color=(.25, .25, .28), rough=.25, metal=.9)]
    if not worn: raise SystemExit('No outfit for ' + who + '. Refusing to go on.')
    return worn

# ---------- props ----------
def solid(name, color, rough=.4, metal=0, glow=None, coat=0): return cloth_mat(name, '', color=color, rough=rough, metal=metal, glow=glow, coat=coat)
def box(name, size, mat, bevel=.004, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = name; o.scale = size; bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; o.data.materials.append(mat)
    if parent: o.parent = parent
    o.location = loc; o.rotation_euler = rot; return o
def empty(loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new('prop', None); bpy.context.collection.objects.link(e); e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; return e
def text(body, size, mat, parent, loc, rot=(0, 0, 0), font=None):
    c = bpy.data.curves.new('txt', 'FONT'); c.body = body; c.size = size; c.extrude = .0006; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('txt', c); bpy.context.collection.objects.link(o)
    o.data.materials.append(mat); o.parent = parent; o.location = loc; o.rotation_euler = rot; return o

def laptop(loc, rot, glow):
    e = empty(loc, rot); dark = solid('lap', (.012, .012, .014), .3, .7)
    box('base', (.34, .235, .016), dark, parent=e)
    keys = []
    for r in range(5):
        for c in range(13):
            u = (r * 13 + c) / 65; g = tuple(max(0, .5 + .5 * math.cos(6.283 * (c / 13 * .8 + o))) for o in (0, .33, .67))
            box('k', (.0205, .0205, .004), solid(f'k{r}{c}', (.02, .02, .02), .5, glow=(g, 1.6)), .002, e, (-.147 + c * .0245, .068 - r * .0255, .0095))
    lid = empty((0, .117, .008), (0, 0, 0)); lid.parent = e; lid.rotation_euler = (math.radians(-14), 0, 0)
    box('lid', (.34, .008, .225), dark, parent=lid, loc=(0, 0, .112))
    box('screen', (.32, .001, .2), solid('scr', (0, 0, 0), .2, glow=((.35, .6, 1), 5)), .0005, lid, (0, -.0048, .114))
    text('V', .07, solid('v', (0, 0, 0), glow=(glow, 9)), lid, (0, .0046, .115), (math.radians(90), 0, math.radians(180)))
    box('bar', (.3, .002, .003), solid('barm', (0, 0, 0), glow=(glow, 14)), .0005, e, (0, .1185, -.004))
    return e
def papers(loc, rot):
    e = empty(loc, rot); w = solid('paper', (.62, .62, .6), .9)
    box('board', (.235, .007, .32), solid('board', (.02, .02, .022), .5), parent=e); box('clip', (.08, .016, .025), solid('clip', (.4, .4, .42), .25, 1), parent=e, loc=(0, -.006, .15))
    ink = solid('ink', (.03, .03, .035), .9); acc = solid('acc', (0, 0, 0), glow=(MAIN['nerd'], 1.2)); k = .0125
    for i in range(15):
        if i in (5, 6, 7, 8): continue
        box('ln', (.17 - .05 * (i % 4 == 3) - .06 * (i == 0), .0006, .003 + .004 * (i == 0)), ink, .0001, e, (-.03 * (i == 0) - .025 * (i % 4 == 3), k, .125 - i * .0175))
    for i, h in enumerate((.02, .034, .027, .048, .06)): box('bar', (.018, .0006, h), acc, .0001, e, (-.06 + i * .03, k, -.018 + h / 2))
    for i in range(6): box('p', (.21, .0008, .297), w, .0002, e, (.004 * math.sin(i * 2), .005 + i * .0012, -.004), (0, math.radians(2.2 * math.sin(i * 3.1)), 0))
    return e
def pen(loc, rot, glow):
    e = empty(loc, rot); bpy.ops.mesh.primitive_cylinder_add(radius=.0045, depth=.14); o = bpy.context.object; o.data.materials.append(solid('pen', (.02, .02, .02), .25, .6)); o.parent = e
    bpy.ops.mesh.primitive_cylinder_add(radius=.0047, depth=.02); o = bpy.context.object; o.data.materials.append(solid('pen2', (0, 0, 0), glow=(glow, 6))); o.parent = e; o.location = (0, 0, .03); return e
def core(loc, glow):
    """The little model floating above the robot's palm."""
    e = empty(loc); m = solid('core', (0, 0, 0), glow=(glow, 10))
    for r, sub, t in ((.075, 2, .0011), (.035, 1, .0016)):
        bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=sub); o = bpy.context.object; w = o.modifiers.new('w', 'WIREFRAME'); w.thickness = t; o.data.materials.append(m); o.parent = e
    l = bpy.data.lights.new('coreL', 'POINT'); l.energy = 3.5; l.color = glow; l.shadow_soft_size = .06; o = bpy.data.objects.new('coreL', l); bpy.context.collection.objects.link(o); o.parent = e
    return e

RIM = {'lead': ((.12, .3, 1), (1, .04, .3)), 'dev': ((.05, .45, 1), (.1, .2, 1)), 'robot': ((.0, .85, .9), (.25, .2, 1)), 'boss': ((1, .5, .1), (1, .18, .05)), 'biker': ((1, .03, .06), (1, .05, .25)), 'nerd': ((.55, .12, 1), (1, .08, .7))}
MAIN = {'dev': (.05, .45, 1), 'robot': (0, .9, 1), 'boss': (1, .45, .08), 'biker': (1, .03, .06), 'nerd': (.6, .15, 1), 'lead': (1, .04, .3)}
SERIOUS = [('eyebrows-left-down', .18), ('eyebrows-right-down', .18), ('eye-left-slit', .06), ('eye-right-slit', .06), ('mouth-compression', .15)]
SMIRK = [('eyebrows-left-down', .15), ('eyebrows-right-extern-up', .35), ('mouth-corner-puller', .3), ('eye-left-slit', .15), ('eye-right-slit', .15)]
CALM = [('eyebrows-left-inner-up', .1), ('mouth-corner-puller', .22)]
LOOK = {'lead': ('long', SERIOUS), 'dev': ('long', SERIOUS), 'boss': ('long', SMIRK), 'biker': ('long', SERIOUS), 'nerd': ('long', CALM), 'robot': (None, [])}

def helmet(b, mat):
    h = wear(b, 'Clothes', 'clothes/culturalibre_motorcycle_helmet', mat, sub=1); return h
def follow(o, rig, bone):
    """Keep a prop in the hand that holds it."""
    bpy.context.view_layer.update(); w = o.matrix_world.copy(); o.parent = rig; o.parent_type = 'BONE'; o.parent_bone = bone
    bpy.context.view_layer.update(); o.matrix_world = w; bpy.context.view_layer.update()

def build(who):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    hr, ex = LOOK[who]; b, rig = person(ex); outfit(b, who)
    if hr: hair(b, hr)
    P = Pose(rig); g = MAIN[who]
    if who == 'lead':      # arms crossed
        P.arm('L', (-.105, -.21, 1.155), (.30, -.10, 1.08), (-.72, .5, .45), (.45, .88, 0), 44, 10)
        P.arm('R', (.03, -.175, 1.085), (-.30, -.10, 1.06), (.86, .5, .05), (-.4, .9, 0), 8, -8)
        P.turn('head', (1, 0, 0), 12)
    if who == 'dev':
        lp = laptop((.0, -.37, 1.0), (4, 0, 180), g)
        P.arm('L', (.13, -.25, .955), (.36, -.02, 1.0), (-.5, -.85, .05), (0, 0, 1), 8, 5)
        P.arm('R', (-.11, -.235, 1.055), (-.38, -.02, 1.03), (.25, -.95, -.12), (0, 0, -1), 20, 8)
        follow(lp, rig, 'wrist.L'); hs = wear(b, 'Clothes', 'clothes/punkduck_wireless_headset', solid('hs', (.012, .012, .014), .3, .3, coat=.4), sub=1)
        P.turn('neck02', (1, 0, 0), 9); P.turn('head', (1, 0, 0), 9)
    if who == 'boss':      # fixing a cuff
        P.arm('L', (-.02, -.27, 1.07), (.36, -.06, 1.06), (-.92, -.3, .1), (0, .5, -1), 24, 8)
        P.arm('R', (-.13, -.33, 1.10), (-.38, -.08, 1.05), (.9, .1, -.12), (.1, .75, -.7), 48, 26)
        P.turn('head', (0, 0, 1), -8); P.turn('head', (1, 0, 0), -5)
    if who == 'biker':
        P.arm('L', (.33, -.17, .98), (.50, .14, 1.12), (-.35, -.85, -.35), (-.75, .1, .6), 26, 5)
        P.arm('R', (-.30, -.06, .86), (-.42, .15, 1.1), (.05, -.12, -1), (1, .1, 0), 30, 8)
        P.turn('head', (0, 0, 1), 10)
        h = wear(b, 'Clothes', 'clothes/culturalibre_motorcycle_helmet', None, sub=1)
        h.data.materials.clear(); h.data.materials.append(solid('helm', (.012, .012, .014), .22, 0, coat=1))
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(h.evaluated_get(dg)); mw = h.matrix_world.copy(); bpy.data.objects.remove(h)
        h = bpy.data.objects.new('helmet', me); bpy.context.collection.objects.link(h); me.transform(mw)
        c = sum((V(q) for q in h.bound_box), V()) / 8; me.transform(M.Translation(-c)); print('helmet', tuple(h.dimensions))
        h.location = (.24, -.17, 1.08); h.rotation_euler = (math.radians(-8), math.radians(-6), math.radians(18)); h.scale = (.95,) * 3; follow(h, rig, 'wrist.L')
    if who == 'nerd':
        pp = papers((.07, -.215, 1.17), (10, -6, 184))
        P.arm('L', (.17, -.24, 1.06), (.36, .02, 1.05), (-.95, -.12, .2), (0, 1, .1), 18, 5)
        P.arm('R', (-.17, -.24, 1.33), (-.33, -.10, 1.08), (.25, -.05, 1), (.75, .55, .1), [42, 66, 84, 88], 34)
        bpy.context.view_layer.update(); tip = (P.p['finger2-3.R'].tail + P.p['finger1-3.R'].tail) / 2
        pn = pen(tip + V((.012, -.004, .035)), (12, 20, 0), g); follow(pn, rig, 'wrist.R'); follow(pp, rig, 'wrist.L')
        P.turn('head', (0, 1, 0), -5); P.turn('head', (0, 0, 1), -6)
        gl = wear(b, 'Clothes', 'clothes/kwnet_at_optical_glasses', cloth_mat('frame', '', f'{C}/kwnet_at_optical_glasses/m_opticals01.png', color=(.01, .01, .012), rough=.25, coat=.5, alpha=True), sub=1); s = gl.modifiers.new('t', 'SOLIDIFY'); s.thickness = .0016; s.offset = 0
    if who == 'robot':
        P.arm('R', (-.20, -.38, 1.13), (-.36, -.05, 1.05), (.1, -.95, .1), (0, 0, 1), 16, 5)
        P.arm('L', (.31, -.05, .86), (.42, .16, 1.1), (0, -.12, -1), (-1, .1, 0), 22, 8)
        h = helmet(b, solid('rhelm', (.02, .02, .024), .18, .4, coat=1))
        bpy.context.view_layer.update(); bb = [h.matrix_world @ V(q) for q in h.bound_box]; lo = V(map(min, *bb)); hi = V(map(max, *bb)); print('RH', tuple(lo), tuple(hi))
        cu = bpy.data.curves.new('visor', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0035; sp = cu.splines.new('POLY'); n = 25; sp.points.add(n - 1)
        cx = (lo + hi) / 2; rx = (hi.x - lo.x) / 2 * .93; ry = (hi.y - lo.y) / 2 * 1.0
        for i in range(n): a = math.radians(-52 + 104 * i / (n - 1)); sp.points[i].co = (cx.x + rx * math.sin(a), cx.y - ry * math.cos(a) - .002, lo.z + (hi.z - lo.z) * .56, 1)
        vo = bpy.data.objects.new('visor', cu); bpy.context.collection.objects.link(vo); vo.data.materials.append(solid('vis', (0, 0, 0), glow=(g, 14))); follow(vo, rig, 'head')
        co = core((-.19, -.47, 1.26), g); follow(co, rig, 'wrist.R')
    return b, rig, P

# ---------- motion ----------
def ease(t): t = max(0, min(1, t)); return t * t * t * (t * (6 * t - 15) + 10)
FROM = {'dev': -1, 'nerd': -1, 'robot': 1, 'boss': 1, 'biker': 1}     # which side of the lead she comes out on
LENGTH = {'lead': 44, 'dev': 28, 'nerd': 28, 'robot': 28, 'boss': 28, 'biker': 28}

class Motion:
    def __init__(s, who):
        s.who = who; s.b, s.rig, s.P = build(who)
        s.root = bpy.data.objects.new('root', None); bpy.context.collection.objects.link(s.root); s.rig.parent = s.root
        for o in list(bpy.data.objects):
            if o.parent is None and o is not s.root and not o.name.startswith(('t.', 'e.')): o.parent = s.root
        s.base = {n: s.rig.pose.bones[n].rotation_quaternion.copy() for n in ('spine03', 'spine02', 'neck01', 'neck02', 'head')}
        for n in s.base: s.rig.pose.bones[n].rotation_mode = 'QUATERNION'
        stage(*RIM[who], int(os.environ.get('W', 800)), int(os.environ.get('H', 1000)), look=(0, -.05, 1.055), dist=2.4)
        s.power = {n: bpy.data.lights[n].energy for n in ('key', 'eyes', 'fill', 'rimL', 'rimR', 'top')}
    def bend(s, name, axis, deg):
        """Turn a bone from its posed rotation around an upright-world axis."""
        r = s.rig.data.bones[name].matrix_local.to_3x3().inverted() @ V(axis)
        s.rig.pose.bones[name].rotation_quaternion = s.rig.pose.bones[name].rotation_quaternion @ Q(r, math.radians(deg))
    def at(s, f):
        n = LENGTH[s.who] - 1; t = f / n
        for k, q in s.base.items(): s.rig.pose.bones[k].rotation_quaternion = q.copy()
        if s.who == 'lead':                     # head bowed in the dark, lights come on, she looks up
            up = ease((t - .16) / .62); s.bend('neck01', (1, 0, 0), 17 * (1 - up)); s.bend('head', (1, 0, 0), 22 * (1 - up)); s.bend('spine02', (1, 0, 0), 5 * (1 - up))
            s.root.rotation_euler.z = math.radians(-9 * (1 - ease(t)))
            on = lambda a, b: ease((t - a) / (b - a))
            for k, v in (('rimL', on(0, .28)), ('rimR', on(.1, .4)), ('key', .1 + .9 * on(.25, .8)), ('eyes', on(.35, .85)), ('fill', on(.2, .7)), ('top', on(.1, .5))): bpy.data.lights[k].energy = s.power[k] * v
        else:                                   # steps out sideways, body first, eyes last
            d = FROM[s.who]; body = ease(t / .85); eyes = ease((t - .2) / .8)
            s.root.rotation_euler = (0, math.radians(4 * d * (1 - body)), math.radians(d * (62 * (1 - body) + 7)))
            s.bend('spine02', (0, 0, 1), -d * 12 * (1 - body)); s.bend('neck01', (0, 0, 1), d * 10 * (body - eyes) - d * 3); s.bend('head', (0, 0, 1), d * 16 * (body - eyes) - d * 4)
            s.root.location.z = -.018 * math.sin(t * math.pi * 2) * (1 - t)
        bpy.context.view_layer.update()

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; who = a[0]; m = Motion(who); N = LENGTH[who]; d = f'{OUT}/seq/{who}'; os.makedirs(d, exist_ok=True)
    fr = range(N) if a[1] == 'all' else [int(x) if int(x) >= 0 else N + int(x) for x in a[1].split(',')]
    for f in fr:
        p = f'{d}/{f:03d}.png'
        if a[1] == 'all' and os.path.exists(p) and os.path.getsize(p) > 1000: continue
        m.at(f); bpy.context.scene.render.filepath = p; bpy.ops.render.render(write_still=True)
