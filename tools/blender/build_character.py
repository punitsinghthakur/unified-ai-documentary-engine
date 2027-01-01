"""Offline original Raktvan Arjun asset, Blender 4.3+, no external assets.
Run: blender -b -t 2 -P tools/blender/build_character.py -- --out out/assets
"""
import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

def arguments():
    p = argparse.ArgumentParser()
    p.add_argument("--out", type=Path, default=Path("out/assets"))
    p.add_argument("--demo", action="store_true", help="render short local Workbench motion proof")
    return p.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])

def mat(name, hexcode):
    m = bpy.data.materials.new(name)
    m.diffuse_color = tuple(((int(hexcode[i:i+2],16)/255+.055)/1.055)**2.4 if int(hexcode[i:i+2],16)/255>.04045 else int(hexcode[i:i+2],16)/255/12.92 for i in (0,2,4))+(1,)
    m.use_nodes = True
    m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = m.diffuse_color
    return m

def ellipsoid(name, pos, scale, material, bone=None, rig=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=pos)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    for poly in o.data.polygons:
        poly.use_smooth = True
    if bone:
        # A genuine armature modifier with rigid weights per piece, not image panning.
        vg = o.vertex_groups.new(name=bone)
        vg.add(list(range(len(o.data.vertices))), 1, "REPLACE")
        modifier = o.modifiers.new("Arjun skeleton", "ARMATURE")
        modifier.object = rig
        o.parent = rig
    return o

def bone_rig():
    arm = bpy.data.armatures.new("ArjunSkeleton")
    rig = bpy.data.objects.new("ArjunRig", arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    def make(name, head, tail, parent=None):
        b = arm.edit_bones.new(name)
        b.head, b.tail = head, tail
        if parent: b.parent = arm.edit_bones[parent]
    make("Root", (0,0,0), (0,0,.24))
    make("Torso", (0,0,.88), (0,0,1.42), "Root")
    make("Head", (0,0,1.48), (0,0,1.94), "Torso")
    for name, side in (("L",1),("R",-1)):
        make("UpperArm."+name, (.27*side,0,1.42), (.36*side,0,1.13), "Torso")
        make("Forearm."+name, (.36*side,0,1.13), (.40*side,0,.84), "UpperArm."+name)
        make("Thigh."+name, (.13*side,0,.92), (.13*side,0,.49), "Root")
        make("Shin."+name, (.13*side,0,.49), (.13*side,0,.09), "Thigh."+name)
    bpy.ops.object.mode_set(mode="OBJECT")
    for b in rig.pose.bones: b.rotation_mode = "XYZ"
    return rig

def model():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    rig = bone_rig()
    skin, shirt, pants, hair, shoes, eye, pupil, mouth = [mat(n,c) for n,c in (
        ("Skin","a96e46"),("Shirt","bca47f"),("Trousers","766747"),("Hair","22201e"),
        ("Shoes","342720"),("Eyes","f5e5d0"),("Pupils","151315"),("Mouth","693b32"))]
    def add(n,p,s,m,b): return ellipsoid(n,p,s,m,b,rig)
    add("Shirt",(0,0,1.20),(.29,.20,.37),shirt,"Torso")
    add("Waist",(0,0,.90),(.25,.18,.15),pants,"Root")
    add("Neck",(0,0,1.48),(.11,.11,.15),skin,"Torso")
    add("Face",(0,0,1.77),(.33,.27,.35),skin,"Head")
    add("Hair",(0,.02,1.95),(.335,.275,.195),hair,"Head")
    add("Nose",(0,-.258,1.76),(.054,.065,.067),skin,"Head")
    add("Moustache",(0,-.253,1.68),(.092,.026,.025),hair,"Head")
    # Mouth is a separate skinned object with a named morph target.
    lips=add("SpeechMouth",(0,-.252,1.625),(.083,.025,.016),mouth,"Head")
    lips.shape_key_add(name="Basis")
    opened=lips.shape_key_add(name="SpeechOpen")
    for v in opened.data: v.co.z *= 3.6
    for n,d in (("L",1),("R",-1)):
        add("Ear."+n,(d*.319,0,1.77),(.066,.065,.095),skin,"Head")
        add("Eye."+n,(d*.112,-.245,1.82),(.080,.028,.045),eye,"Head")
        add("Pupil."+n,(d*.112,-.273,1.82),(.030,.012,.033),pupil,"Head")
        add("Brow."+n,(d*.112,-.247,1.89),(.082,.019,.016),hair,"Head")
        add("Sleeve."+n,(d*.31,0,1.275),(.095,.09,.174),shirt,"UpperArm."+n)
        add("Forearm."+n,(d*.38,0,.99),(.061,.064,.15),skin,"Forearm."+n)
        add("Hand."+n,(d*.40,0,.825),(.062,.05,.078),skin,"Forearm."+n)
        add("ThighMesh."+n,(d*.13,0,.70),(.106,.105,.23),pants,"Thigh."+n)
        add("ShinMesh."+n,(d*.13,0,.285),(.087,.095,.22),pants,"Shin."+n)
        add("Shoe."+n,(d*.13,-.055,.075),(.097,.15,.074),shoes,"Shin."+n)
    return rig

def animate(rig):
    rig.animation_data_create()
    clips = []
    def clip(name, frames, pose):
        for b in rig.pose.bones: b.rotation_euler = (0,0,0); b.location=(0,0,0)
        action=bpy.data.actions.new(name)
        rig.animation_data.action=action
        for f in frames:
            for b in rig.pose.bones: b.rotation_euler=(0,0,0); b.location=(0,0,0)
            pose(f)
            for b in rig.pose.bones:
                b.keyframe_insert(data_path="rotation_euler",frame=f,group=b.name)
                b.keyframe_insert(data_path="location",frame=f,group=b.name)
        clips.append(action)
        rig.animation_data.action=None
        track=rig.animation_data.nla_tracks.new(); track.name=name
        track.strips.new(name,1,action)
        track.mute=True
    def idle(f):
        a=math.sin((f-1)/24*math.tau)*.035
        rig.pose.bones["Torso"].rotation_euler.x=a
        rig.pose.bones["Head"].rotation_euler.z=a
    def walk(f):
        phase=(f-1)/24*math.tau
        for n, sign in (("L",1),("R",-1)):
            v=math.sin(phase)*sign
            rig.pose.bones["Thigh."+n].rotation_euler.x=.45*v
            rig.pose.bones["Shin."+n].rotation_euler.x=-.35*max(0,-v)
            rig.pose.bones["UpperArm."+n].rotation_euler.x=-.34*v
        rig.pose.bones["Torso"].rotation_euler.x=.04
    def warn(f):
        amount=math.sin(math.pi*(f-1)/48)
        rig.pose.bones["UpperArm.R"].rotation_euler.x=-1.1*amount
        rig.pose.bones["Forearm.R"].rotation_euler.x=-.6*amount
        rig.pose.bones["Head"].rotation_euler.z=.12*amount
    clip("Idle",[1,7,13,19,25],idle)
    clip("Walk",[1,7,13,19,25],walk)
    clip("Warn",[1,13,25,37,49],warn)
    for t in rig.animation_data.nla_tracks: t.mute=False
    return clips

def showcase(rig, clips, out):
    # Local diagnostic render; no narration or music, not a production episode.
    for track in rig.animation_data.nla_tracks: track.mute=True
    rig.animation_data.action=clips[1]
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.007))
    floor=bpy.context.object
    floor.data.materials.append(mat("ForestFloor","5c6758"))
    bpy.ops.object.camera_add(location=(3.2,-5.5,2.35))
    cam=bpy.context.object
    cam.rotation_euler=(Vector((0,0,1.05))-cam.location).to_track_quat("-Z","Y").to_euler()
    scene=bpy.context.scene
    scene.camera=cam
    scene.render.engine="BLENDER_WORKBENCH"
    scene.display.shading.light="STUDIO"
    scene.display.shading.studiolight_rotate_z=.6
    scene.display.shading.color_type="MATERIAL"
    scene.display.shading.show_shadows=True
    scene.display.shading.show_cavity=True
    scene.display.shading.background_type="WORLD"
    scene.world.color=(.12,.15,.19)
    scene.frame_start=1; scene.frame_end=25
    scene.render.resolution_x=360; scene.render.resolution_y=640
    scene.render.resolution_percentage=100; scene.render.fps=12
    scene.render.image_settings.file_format="PNG"
    frames=out/"demo_frames";frames.mkdir(exist_ok=True)
    scene.render.filepath=str(frames.resolve())+"/"
    bpy.ops.render.render(animation=True)

def main():
    args=arguments(); out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    bpy.context.scene.render.fps=24
    rig=model();clips=animate(rig)
    target=out/"arjun-blender-v1.glb"
    bpy.context.scene.frame_set(1)
    bpy.ops.export_scene.gltf(filepath=str(target),export_format="GLB",export_animations=True,
                             export_animation_mode="NLA_TRACKS",export_yup=True,export_morph=True)
    manifest={"id":"arjun-blender-v1","character":"arjun","filename":target.name,
              "sha256":hashlib.sha256(target.read_bytes()).hexdigest(),
              "generator":"tools/blender/build_character.py","blender":bpy.app.version_string,
              "license":"Original asset authored for this project","clips":["Idle","Walk","Warn"]}
    (out/"arjun-blender-v1.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf8")
    print("ASSET",json.dumps(manifest),flush=True)
    if args.demo: showcase(rig,clips,out)

if __name__=="__main__": main()
