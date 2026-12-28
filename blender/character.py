"""Mini-me, built from bevelled blocks. Front faces -Y, feet at z=0.

blender -b --factory-startup --python character.py -- OUT_DIR STYLE [views]
STYLE: voxel | toy | slim
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

SKIN, SKIN_D = "D79A70", "C07F58"
HAIR, HAIR_L, HAIR_D = "5A3220", "8A5232", "3A1F14"
CREAM, CREAM_D = "F6EBDD", "E2D2BF"
CORAL, YELLOW = "FF6B57", "FFC24B"
DENIM, DENIM_D = "4356A8", "33438A"
INK, WHITE, BLUSH, LIP = "1D1420", "FFFFFF", "E8806A", "8E3B36"

STYLES = {
    # hw/hd/hh head size, leg length, body width, bevel
    "voxel": dict(hw=.80, hd=.70, hh=.72, leg=.44, bw=.54, bev=.006, tap=1.0),
    "toy": dict(hw=.82, hd=.70, hh=.74, leg=.46, bw=.56, bev=.030, tap=.90),
    # chosen: toy bevels, slim proportions
    "mini": dict(hw=.74, hd=.64, hh=.68, leg=.56, bw=.47, bev=.026, tap=.88),
    "slim": dict(hw=.62, hd=.56, hh=.62, leg=.72, bw=.46, bev=.018, tap=.86),
}


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


_mats = {}


def mat(h, rough=.62):
    if h not in _mats:
        m = bpy.data.materials.new("c_" + h)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = srgb(h)
        b.inputs["Roughness"].default_value = rough
        _mats[h] = m
    return _mats[h]


def box(name, size, loc, color, bone, bev=.01, taper=1.0, rot=None):
    """taper < 1 narrows the top, taper > 1 widens it."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = taper if v.co.z > 0 else 1
        v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1] * k, v.co.z * size[2]))
    b = min(bev, min(size) * .45)
    if b > .0015:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2 if min(size) > .06 else 1, profile=.6, affect="EDGES")
    if rot:
        bm.transform(Matrix.Rotation(math.radians(rot[1]), 4, rot[0]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.data.materials.append(mat(color))
    ob["bone"] = bone
    bpy.context.collection.objects.link(ob)
    return ob


def build(style):
    s = STYLES[style]
    B, hw, hd, hh = s["bev"], s["hw"], s["hd"], s["hh"]
    vox = style == "voxel"
    parts = []

    def add(*a, **k):
        k.setdefault("bev", B)
        parts.append(box(*a, **k))

    shoe, leg = .17, s["leg"]
    hip = shoe + leg
    torso_h = .46 if style != "slim" else .50
    sh = hip + torso_h          # shoulder height
    hz = sh + .035              # head base
    hc = hz + hh / 2
    bw = s["bw"]

    # legs and shoes
    for sd, x in (("L", bw * .25), ("R", -bw * .25)):
        w = bw * .43
        half = leg / 2
        add(f"thigh{sd}", (w * .90, .245, half + .05), (x, 0, shoe + leg * .75 + .005), DENIM, f"leg{sd}", taper=.90)
        add(f"calf{sd}", (w, .27, half + .03), (x, 0, shoe + leg * .25), DENIM, f"shin{sd}", taper=.895)
        add(f"cuff{sd}", (w + .03, .30, .075), (x, 0, shoe + .035), DENIM_D, f"shin{sd}")
        add(f"sole{sd}", (w + .05, .41, .055), (x, -.045, .0275), YELLOW, f"foot{sd}", bev=B * .5)
        add(f"shoe{sd}", (w + .02, .37, .115), (x, -.04, .11), CREAM, f"foot{sd}", taper=.88)
        add(f"toe{sd}", (w + .032, .10, .06), (x, -.205, .082), CORAL, f"foot{sd}", bev=B * .5)

    # hoodie: hem, body, pocket, collar
    add("hem", (bw + .05, .36, .075), (0, 0, hip + .035), CREAM_D, "spine")
    add("body", (bw + .07, .37, torso_h - .06), (0, 0, hip + .07 + (torso_h - .06) / 2), CREAM, "spine",
        taper=s["tap"])
    add("pocket", (bw * .60, .03, .13), (0, -.185, hip + .15), CREAM_D, "spine", bev=.008, taper=.8)
    add("hoodBack", (bw * .80, .15, .19), (0, .175, sh - .03), CREAM_D, "spine")
    add("collarL", (bw * .32, .09, .08), (bw * .17, -.145, sh - .012), CREAM_D, "spine", rot=("Y", 14))
    add("collarR", (bw * .32, .09, .08), (-bw * .17, -.145, sh - .012), CREAM_D, "spine", rot=("Y", -14))
    for x in (.05, -.05):
        add("string", (.018, .018, .13), (x, -.192, sh - .115), CORAL, "spine", bev=.003)
    add("neck", (.17, .16, .10), (0, 0, sh + .02), SKIN_D, "spine", bev=.01)

    # arms hang slightly out
    al = torso_h * .94
    for sd, m in (("L", 1), ("R", -1)):
        ax, tilt = m * (bw / 2 + .115), ("Y", -7 * m)
        add(f"arm{sd}", (.17, .20, al * .55), (ax - m * .02, 0, sh - .05 - al * .25), CREAM, f"arm{sd}", rot=tilt)
        add(f"stripe{sd}", (.182, .212, .05), (ax + m * .002, 0, sh - .05 - al * .48), CORAL, f"arm{sd}",
            bev=B * .5, rot=tilt)
        add(f"fore{sd}", (.185, .215, al * .40), (ax + m * .02, 0, sh - .05 - al * .70), CREAM, f"fore{sd}", rot=tilt)
        add(f"cuffA{sd}", (.165, .19, .05), (ax + m * .038, 0, sh - .05 - al * .90), CREAM_D, f"fore{sd}",
            bev=B * .5, rot=tilt)
        add(f"hand{sd}", (.13, .15, .12), (ax + m * .046, 0, sh - .05 - al * 1.04), SKIN, f"fore{sd}", rot=tilt)

    # head
    fy = -hd / 2
    add("head", (hw, hd, hh), (0, 0, hc), SKIN, "head", bev=max(B * 1.3, .012), taper=1.0 if vox else 1.07)

    # face
    ez, ex = hc - hh * .02, hw * .205
    for sd, m in (("L", 1), ("R", -1)):
        x = m * ex
        add(f"eye{sd}", (hw * .125, .022, hh * .205), (x, fy - .006, ez), INK, f"eye{sd}", bev=.012)
        add(f"glint{sd}", (hw * .052, .012, hh * .068), (x + hw * .022, fy - .021, ez + hh * .050), WHITE, f"eye{sd}",
            bev=.003)
        add(f"glint2{sd}", (hw * .026, .012, hh * .032), (x - hw * .026, fy - .021, ez - hh * .055), WHITE, f"eye{sd}",
            bev=.002)
        # outer lash flick
        add(f"lash{sd}", (hw * .060, .02, hh * .030), (x + m * hw * .083, fy - .010, ez + hh * .088), INK, f"eye{sd}",
            bev=.003, rot=("Y", -8 * m))
        add(f"brow{sd}", (hw * .155, .018, hh * .036), (x + m * hw * .010, fy - .020, ez + hh * .250), HAIR_D,
            f"brow{sd}", bev=.004, rot=("Y", -1 * m))
        add(f"blush{sd}", (hw * .120, .010, hh * .058), (m * hw * .325, fy - .010, ez - hh * .235), BLUSH, "head",
            bev=.004)
    # open smile: wide bar, tongue, raised corners
    mz = ez - hh * .285
    add("smile", (hw * .200, .020, hh * .055), (0, fy - .010, mz), LIP, "mouth", bev=.004)
    add("smileLow", (hw * .130, .020, hh * .045), (0, fy - .008, mz - hh * .040), LIP, "mouth", bev=.004)
    add("teeth", (hw * .160, .012, hh * .024), (0, fy - .020, mz + hh * .012), WHITE, "mouth", bev=.002)
    for m in (1, -1):
        add("smileC", (hw * .036, .020, hh * .040), (m * hw * .112, fy - .011, mz + hh * .034), LIP, "mouth", bev=.003)
    add("nose", (hw * .050, .030, hh * .040), (0, fy - .012, ez - hh * .150), SKIN_D, "head", bev=.007)

    # glasses: soft square frames, bridge, short arms that tuck under the hair
    gw, gh, gt = hw * .330, hh * .315, .021
    gy = fy - .046
    for m in (1, -1):
        x = m * hw * .212
        for dz in (gh / 2, -gh / 2):
            add("frameH", (gw + gt, .024, gt * (1.5 if dz > 0 else 1)), (x, gy, ez + dz), INK, "head", bev=.006)
        for dx in (gw / 2, -gw / 2):
            add("frameV", (gt, .024, gh), (x + dx, gy, ez), INK, "head", bev=.006)
        add("temple", (.014, .10, .020), (m * hw * .378, gy + .052, ez + gh * .34), INK, "head", bev=.004)
    add("bridge", (hw * .100, .022, gt), (0, gy, ez + gh * .20), INK, "head", bev=.004)

    # hair: crown, long layered back, face-framing locks over the shoulders
    t, top = .075, hz + hh
    W = hw * 1.07
    add("hairTop", (W + t * 1.5, hd + t * 1.6, .13), (0, .012, top + .005), HAIR, "head", bev=B * 1.7, taper=.93)
    add("hairCrown", (hw * .80, hd * .80, .075), (0, .03, top + .088), HAIR, "head", bev=B * 1.3, taper=.88)
    add("hairShine", (hw * .30, hd * .44, .018), (-hw * .16, 0, top + .124), HAIR_L, "head", bev=.005)
    drop = hh * 1.42
    add("hairBack", (W + t * 1.2, .18, drop), (0, hd / 2 + .02, top - drop / 2 + .03), HAIR, "hair", bev=B * 1.6,
        taper=.97)
    for i in range(5):
        x = (i - 2) * (W + t * .8) / 5
        d = [.10, .17, .22, .16, .10][i]
        add("tip", ((W + t) / 5 - .008, .16, d + .06), (x, hd / 2 + .02, top - drop - d / 2 + .06),
            HAIR_L if i % 2 else HAIR, "hair", bev=B, taper=1.15)
    for m in (1, -1):
        x = m * (W / 2 + t * .30)
        add("hairSide", (t * 1.3, hd * .74, hh * 1.06), (x, hd * .16, top - hh * .50), HAIR, "head", bev=B * 1.3)
        # locks: three steps, each a little lighter and further forward
        add("lock1", (t * 1.45, .17, hh * .80), (x, fy + .070, top - hh * .36), HAIR, "head", bev=B * 1.2)
        add("lock2", (t * 1.60, .155, hh * .46), (x - m * .012, fy + .060, top - hh * .92), HAIR, "lock" + "LR"[m < 0],
            bev=B * 1.2)
        add("lock3", (t * 1.35, .135, hh * .34), (x - m * .026, fy + .050, top - hh * 1.24), HAIR_L,
            "lock" + "LR"[m < 0], bev=B * 1.1, taper=1.25)
        add("earring", (.034, .034, .050), (m * hw * .487, fy - .002, ez - hh * .20), YELLOW, "head", bev=.008)
    # side-parted fringe that sweeps away from the clip
    x0, sweep = hw * .27, [(.24, .13), (.22, .19), (.20, .26), (.17, .36)]
    cur = x0
    for i, (wf, lf) in enumerate(sweep):
        w, L = hw * wf, hh * lf
        add("fringe", (w + .012, .100, L + .05), (cur - w / 2, fy - .022 - .008 * i, top - L / 2 + .035),
            HAIR_L if i == 2 else HAIR, "head", bev=B * .9)
        cur -= w
    add("fringeB", (hw * .27, .090, hh * .20), (x0 + hw * .125, fy - .020, top - hh * .06), HAIR, "head", bev=B * .9)
    # raised strands so the back is not one flat slab
    for i, (xo, l, c) in enumerate([(-.30, .74, HAIR_L), (-.08, .92, HAIR), (.16, .80, HAIR_L), (.34, .62, HAIR)]):
        add("strand", (hw * .17, .04, drop * l), (hw * xo, hd / 2 + .115, top - drop * l / 2 - .02), c, "hair", bev=.012)

    # keycap hair clip and a keycap badge on the hoodie
    cx, cz = hw * .425, top - hh * .085
    add("clip", (.135, .05, .125), (cx, fy - .085, cz), YELLOW, "head", bev=.016)
    add("clipTop", (.088, .02, .080), (cx, fy - .115, cz + .008), "FFD988", "head", bev=.008)
    bx, bz = bw * .27, hip + torso_h * .66
    add("badge", (.105, .03, .10), (bx, -.190, bz), CORAL, "spine", bev=.014)
    for m in (1, -1):
        add("badgeV", (.014, .012, .058), (bx + m * .013, -.210, bz), WHITE, "spine", bev=.002, rot=("Y", 24 * m))
    return parts, top


def studio(top, res=900):
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = 48
    sc.render.resolution_x, sc.render.resolution_y = int(res * .82), res
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = srgb("3A2742")
    w.node_tree.nodes["Background"].inputs[1].default_value = .9
    # one cream keycap to stand on
    k = box("cap", (1.35, 1.35, .34), (0, 0, -.17), CREAM, "none", bev=.09, taper=.84)
    k.data.materials[0] = mat("EFE2D3")
    box("desk", (300, 300, .1), (0, 0, -.45), "2A1A33", "none", bev=0)

    def area(loc, col, e, size):
        d = bpy.data.lights.new("a", "AREA")
        d.color, d.energy, d.size = srgb(col)[:3], e, size
        o = bpy.data.objects.new("a", d)
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)
    area((-2.4, -3.6, 3.6), "FFF3E6", 270, 2.6)
    area((3.4, -1.6, 1.6), "FF9AB0", 110, 2)
    area((1.8, 3.2, 2.8), "7FD8FF", 150, 2)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 70
    sc.collection.objects.link(cam)
    sc.camera = cam
    return cam


VIEWS = {"hero": (-26, 10), "front": (-6, 4), "side": (-90, 4), "back": (155, 10)}


def shoot(cam, top, out, style, views):
    for v in views:
        az, el = (math.radians(a) for a in VIEWS[v])
        d = top * 3.05
        tgt = Vector((0, 0, top * .47))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d
        cam.location = p
        cam.rotation_euler = (tgt - p).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.render.filepath = os.path.join(out, f"{style}_{v}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    out, style = args[0], args[1]
    views = args[2].split(",") if len(args) > 2 else ["hero"]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    _, top = build(style)
    shoot(studio(top), top, out, style, views)
