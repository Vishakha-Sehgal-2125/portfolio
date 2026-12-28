"""Rig, animate and export mini-me.

blender -b --factory-startup --python rig.py -- OUT_GLB [RENDER_DIR]
Every bone points straight up, so in pose space:
  X+ leans the top forward (a hanging limb swings back)
  Z+ swings a hanging limb towards her left (+X world)
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import character as ch  # noqa: E402

HIP, KNEE, ANKLE, SH = .73, .45, .17, 1.19
HC = SH + .035 + .34
BONES = {  # name: (parent, pivot)
    "root": (None, (0, 0, 0)), "hips": ("root", (0, 0, HIP)),
    "spine": ("hips", (0, 0, HIP)), "head": ("spine", (0, 0, SH + .02)),
    "hair": ("head", (0, .30, HC + .20)), "mouth": ("head", (0, -.33, HC - .20)),
}
for sd, m in (("L", 1), ("R", -1)):
    BONES[f"arm{sd}"] = ("spine", (m * .31, 0, SH - .07))
    BONES[f"fore{sd}"] = (f"arm{sd}", (m * .345, 0, SH - .27))
    BONES[f"leg{sd}"] = ("hips", (m * .1175, 0, HIP))
    BONES[f"shin{sd}"] = (f"leg{sd}", (m * .1175, 0, KNEE))
    BONES[f"foot{sd}"] = (f"shin{sd}", (m * .1175, 0, ANKLE))
    BONES[f"eye{sd}"] = ("head", (m * .152, -.32, HC - .014))
    BONES[f"brow{sd}"] = ("head", (m * .16, -.33, HC + .16))
    BONES[f"lock{sd}"] = ("head", (m * .41, -.26, HC - .10))


def make_rig(parts):
    mt = bpy.data.materials.new("mini")
    mt.use_nodes = True
    nt = mt.node_tree
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    bsdf = nt.nodes["Principled BSDF"]
    nt.links.new(vc.outputs[0], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = .62
    for ob in parts:
        col = ob.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
        a = ob.data.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
        for d in a.data:
            d.color = col
        ob.data.materials[0] = mt
        ob.vertex_groups.new(name=ob["bone"]).add(range(len(ob.data.vertices)), 1, "REPLACE")
        assert ob["bone"] in BONES, ob["bone"]
    with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts, object=parts[0]):
        bpy.ops.object.join()
    body = parts[0]
    body.name = body.data.name = "Mini"
    body.data.transform(body.matrix_world)
    body.matrix_world.identity()

    arm = bpy.data.objects.new("Rig", bpy.data.armatures.new("Rig"))
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for n, (_, p) in BONES.items():
        b = arm.data.edit_bones.new(n)
        b.head, b.tail, b.roll = p, (p[0], p[1], p[2] + .12), 0
    for n, (pa, _) in BONES.items():
        if pa:
            arm.data.edit_bones[n].parent = arm.data.edit_bones[pa]
    bpy.ops.object.mode_set(mode="OBJECT")
    body.parent = arm
    body.modifiers.new("Rig", "ARMATURE").object = arm
    for pb in arm.pose.bones:
        pb.rotation_mode = "XYZ"
    return arm, body


def P(crouch=0, squash=1, up=0, lean=0, twist=0, head=(0, 0, 0), armL=(0, 0), armR=(0, 0), foreL=(0, 0), foreR=(0, 0),
      legs=None, blink=1, brow=0, mouth=1, hair=0, shift=0):
    """One full pose. Angles in degrees. arm=(forward, out), fore=(bend, in)."""
    a = crouch
    drop = -.56 * (1 - math.cos(math.radians(a)))
    d = {
        "root": dict(s=(squash ** -.5, squash, squash ** -.5)),
        "hips": dict(p=(shift, drop + up, 0)),
        "spine": dict(r=(lean + a * .42, twist, 0)),
        "head": dict(r=(head[0] - a * .30, head[1], head[2])),
        "hair": dict(r=(hair, 0, 0)),
        "mouth": dict(s=(1, mouth, 1)),
    }
    for sd, m, ar, fo in (("L", 1, armL, foreL), ("R", -1, armR, foreR)):
        d[f"arm{sd}"] = dict(r=(-ar[0], 0, m * ar[1]))
        d[f"fore{sd}"] = dict(r=(-fo[0], 0, -m * fo[1]))
        f, k = (a, 2 * a) if legs is None else legs[m < 0]
        d[f"leg{sd}"] = dict(r=(-f, 0, 0))
        d[f"shin{sd}"] = dict(r=(k, 0, 0))
        d[f"foot{sd}"] = dict(r=(f - k if legs is None else (f - k) * .35, 0, 0))
        d[f"eye{sd}"] = dict(s=(1, blink, 1))
        d[f"brow{sd}"] = dict(p=(0, brow, 0))
        d[f"lock{sd}"] = dict(r=(hair * .7, 0, 0))
    return d


T0 = P()
ACTIONS = {
    "idle": (72, [(0, P(armL=(0, 3), armR=(0, 3))), (18, P(up=.008, armL=(2, 5), armR=(-2, 5), head=(-2, 3, 1), hair=1)),
                  (36, P(armL=(0, 3), armR=(0, 3), head=(0, 5, 2))), (46, P(up=.004, armL=(-1, 4), armR=(1, 4), head=(0, 1, 1))),
                  (48, P(up=.005, armL=(-1, 4), armR=(1, 4), blink=.08)), (50, P(up=.006, armL=(-1, 5), armR=(1, 5))),
                  (58, P(up=.008, armL=(-2, 5), armR=(2, 5), head=(-1, -3, -1), hair=1)), (72, P(armL=(0, 3), armR=(0, 3)))]),
    "jump": (24, [(0, T0), (5, P(crouch=46, squash=.93, armL=(-48, 10), armR=(-48, 10), brow=.012, hair=-4)),
                  (8, P(squash=1.10, armL=(120, 18), armR=(120, 18), legs=((-8, 6), (-14, 16)), head=(-10, 0, 0), brow=.03, mouth=1.3, hair=-12)),
                  (14, P(squash=1.02, armL=(70, 72), armR=(70, 72), legs=((58, 92), (30, 84)), lean=8, brow=.035, mouth=1.5, hair=14)),
                  (20, P(squash=1.06, armL=(60, 95), armR=(60, 95), legs=((16, 14), (6, 12)), head=(8, 0, 0), brow=.03, mouth=1.3, hair=26)),
                  (24, P(squash=1.05, armL=(40, 85), armR=(40, 85), legs=((4, 4), (2, 4)), head=(8, 0, 0), brow=.02, mouth=1.2, hair=24))]),
    "land": (20, [(0, P(squash=1.03, armL=(40, 80), armR=(40, 80), hair=22, head=(8, 0, 0))),
                  (3, P(crouch=56, squash=.84, armL=(30, 46), armR=(30, 46), blink=.2, hair=-10, head=(6, 0, 0))),
                  (6, P(crouch=50, squash=.90, armL=(8, 30), armR=(8, 30), blink=.5, hair=-12)),
                  (12, P(squash=1.05, up=.02, armL=(-10, 14), armR=(-10, 14), brow=.02, mouth=1.3, hair=8)),
                  (16, P(squash=.985, armL=(4, 2), armR=(4, 2), hair=-3)), (20, P(armL=(0, 3), armR=(0, 3)))]),
    "wave": (60, [(0, T0), (10, P(armR=(14, 96), foreR=(0, -14), head=(0, 0, -6), brow=.02, mouth=1.3, armL=(0, 6))),
                  (18, P(armR=(14, 104), foreR=(0, -52), head=(0, 0, -7), brow=.02, mouth=1.3, armL=(0, 6), shift=.01)),
                  (26, P(armR=(14, 96), foreR=(0, -14), head=(0, 0, -5), brow=.02, mouth=1.3, armL=(0, 6))),
                  (34, P(armR=(14, 104), foreR=(0, -52), head=(0, 0, -7), brow=.02, mouth=1.3, armL=(0, 6), shift=.01)),
                  (42, P(armR=(14, 96), foreR=(0, -14), head=(0, 0, -5), brow=.02, mouth=1.2, armL=(0, 6))), (60, T0)]),
    "type": (32, [(i * 4, P(lean=7, head=(10, 0, 0), brow=-.008, armL=(34, 2), armR=(34, 2),
                           foreL=(50 + (16 if i % 2 else 0), 12), foreR=(50 + (0 if i % 2 else 16), 12),
                           up=.004 * (i % 2))) for i in range(9)]),
    "think": (72, [(f, P(head=(-6, 10 + h, 7), twist=4, armR=(62, -4), foreR=(74 + h, 22), armL=(12, -4), foreL=(70, 34),
                        brow=.022, mouth=.7, blink=b)) for f, h, b in ((0, 0, 1), (30, 3, 1), (33, 3, .08), (36, 3, 1), (72, 0, 1))]),
    "happy": (44, [(0, T0), (6, P(crouch=34, squash=.93, armL=(10, 20), armR=(10, 20))),
                   (12, P(squash=1.08, up=.20, armL=(24, 100), armR=(24, 100), foreL=(0, -58), foreR=(0, -58), legs=((30, 60), (12, 50)), brow=.035, mouth=1.6, hair=10, blink=.25)),
                   (18, P(crouch=26, squash=.92, armL=(24, 86), armR=(24, 86), foreL=(0, -40), foreR=(0, -40), mouth=1.4, blink=.25, hair=-8)),
                   (25, P(squash=1.06, up=.14, armL=(24, 104), armR=(24, 104), foreL=(0, -62), foreR=(0, -62), legs=((12, 50), (30, 60)), brow=.035, mouth=1.6, hair=8, blink=.25)),
                   (31, P(crouch=24, squash=.94, armL=(20, 70), armR=(20, 70), foreL=(0, -20), foreR=(0, -20), mouth=1.3, hair=-6)), (44, T0)]),
}


def animate(arm):
    arm.animation_data_create()
    for name, (_, keys) in ACTIONS.items():
        act = bpy.data.actions.new(name)
        act.use_fake_user = True
        arm.animation_data.action = act
        for f, pose in keys:
            for bn, t in pose.items():
                pb = arm.pose.bones[bn]
                pb.location = t.get("p", (0, 0, 0))
                pb.rotation_euler = [math.radians(x) for x in t.get("r", (0, 0, 0))]
                pb.scale = t.get("s", (1, 1, 1))
                for ch_ in ("location", "rotation_euler", "scale"):
                    pb.keyframe_insert(ch_, frame=f)
    return arm


SHOTS = [("idle", 18), ("jump", 5), ("jump", 8), ("jump", 14), ("land", 3), ("wave", 18), ("type", 4), ("think", 10), ("happy", 12)]


def use(arm, name):
    arm.animation_data.action = bpy.data.actions[name]
    arm.animation_data.action_slot = bpy.data.actions[name].slots[0]


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    bpy.context.scene.render.fps = 30
    parts, top = ch.build("mini")
    arm, body = make_rig(parts)
    animate(arm)
    print("TRIS", sum(len(p.vertices) - 2 for p in body.data.polygons))
    use(arm, "idle")
    os.makedirs(os.path.dirname(os.path.abspath(args[0])), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(args[0]), export_format="GLB", export_animation_mode="ACTIONS",
                              export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True,
                              export_morph=False, export_yup=True)
    if len(args) > 1:
        cam = ch.studio(top, 460)
        bpy.context.scene.eevee.taa_render_samples = 12
        for i, (n, f) in enumerate(SHOTS):
            use(arm, n)
            bpy.context.scene.frame_set(f)
            ch.shoot(cam, top * 1.12, args[1], f"pose{i}", ["hero"])
