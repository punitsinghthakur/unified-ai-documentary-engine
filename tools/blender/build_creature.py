"""Original reusable forest guardian: shared 18-joint contact rig, new sculpt and clips.
Headless Blender; all geometry/materials authored here; no external content.
"""
import argparse, hashlib, json, math, sys
from pathlib import Path
import bpy
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_cast import make_rig, ring_mesh, sphere, SIDES
from build_character import mat

ID="raktvan-guardian-blender-v1"
CLIPS=("Idle","Walk","Loom","Talk","Listen")
MORPHS=("SpeechOpen","SpeechWide","SpeechRound","Blink","Concern","Snarl")
LICENSE="Original asset authored for this project"

def construct():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    rig=make_rig()
    bark=mat("Weathered forest stone","545e52"); dark=mat("Obsidian joints","303a38")
    ridge=mat("Slate ridges","8c9278"); moss=mat("Moss","64704b"); claw=mat("Pale stone tips","d1c7a1")
    black=mat("Deep eye sockets","151d1c"); amber=mat("Amber eye glow","e5a533")
    shader=amber.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Emission Color"].default_value=(.92,.33,.035,1)
    shader.inputs["Emission Strength"].default_value=.9
    single=lambda b:{b:1}
    def e(n,p,s,m,b,mo=None,angle=0): return sphere(n,p,s,m,rig,b,mo,angle)
    def rings(n,rows,m,nseg=12): return ring_mesh(n,rows,m,rig,nseg)
    def row(z,rx,ry,b="Torso",x=0,y=0):return (x,y,z,rx,ry,single(b))
    rings("Stone bark torso",[row(.88,.22,.17,"Root"),row(.99,.25,.18,"Root"),
        (0,0,1.07,.22,.19,{"Root":.45,"Torso":.55}),row(1.24,.31,.22),
        row(1.38,.35,.20),row(1.48,.19,.13)],bark)
    e("Throat",(0,0,1.48),(.115,.11,.16),dark,"Neck")
    for s,d in SIDES:
        th="Thigh."+s; sh="Shin."+s; foot="Foot."+s
        up="UpperArm."+s; fore="Forearm."+s; hand="Hand."+s
        x=d*.125
        rings("Rootbound leg "+s,[(x,0,.105,.075,.074,single(sh)),(x,0,.27,.085,.092,single(sh)),
            (x,0,.40,.095,.092,{th:.15,sh:.85}),(x,0,.49,.103,.106,{th:.5,sh:.5}),
            (x,0,.60,.111,.12,{th:.9,sh:.1}),(x,0,.87,.122,.125,single(th))],dark)
        e("Stone foot "+s,(x,-.065,.051),(.095,.17,.049),bark,foot)
        for j in range(3):
            e("Toe ridge "+s+str(j),(x+(j-1)*.047,-.181,.046),(.025,.053,.033),claw,foot)
        e("Shoulder plate "+s,(d*.28,0,1.39),(.15,.17,.15),ridge,up)
        rings("Long segmented arm "+s,[(d*.335,0,.86,.064,.063,single(fore)),
            (d*.326,0,.98,.084,.079,single(fore)),(d*.312,0,1.08,.078,.08,{up:.20,fore:.8}),
            (d*.307,0,1.12,.075,.08,{up:.5,fore:.5}),(d*.29,0,1.24,.10,.095,single(up)),
            (d*.25,0,1.40,.105,.105,single(up))],bark)
        e("Palm "+s,(d*.346,0,.815),(.080,.059,.095),dark,hand)
        for j in range(3):
            e("Long finger "+s+str(j),(d*.348+(j-1)*.043,-.012,.711),(.023,.027,.088),ridge,hand)
            e("Claw "+s+str(j),(d*.348+(j-1)*.043,-.025,.635),(.014,.022,.042),claw,hand)
        for z in (1.12,1.25,1.36):
            e("Chest ridge "+s,(d*.12,-.18,z),(.13,.07,.045),ridge,"Torso",angle=d*.25)
        # Branch-like asymmetrical crown, not a borrowed character silhouette.
        rings("Crown branch "+s,[(d*.12,.04,1.88,.063,.064,single("Head")),
            (d*.17,.04,2.03,.052,.052,single("Head")),
            (d*.23,.055,2.14,.040,.038,single("Head")),
            (d*.25,.07,2.25+(.06 if d>0 else 0),.008,.008,single("Head"))],ridge,8)
        e("Temple moss "+s,(d*.16,.04,1.83),(.064,.07,.11),moss,"Head")
    rings("Tapered mask",[row(1.55,.09,.08,"Head"),row(1.62,.12,.13,"Head"),
        row(1.73,.18,.17,"Head"),row(1.84,.19,.175,"Head"),row(1.96,.15,.13,"Head"),row(2.02,.07,.075,"Head")],bark)
    for s,d in SIDES:
        e("Eye socket "+s,(d*.09,-.153,1.805),(.074,.047,.049),black,"Head")
        blink={"Blink":lambda v:Vector((v.x,v.y,v.z*.06))}
        e("Living amber eye "+s,(d*.09,-.188,1.805),(.038,.016,.025),amber,"Eye."+s,blink)
        e("Stone eyebrow "+s,(d*.09,-.174,1.86),(.078,.032,.023),ridge,"Head",
          {"Concern":lambda v,d=d:Vector((v.x,v.y,v.z+.22*d*v.x+.012)),
           "Snarl":lambda v,d=d:Vector((v.x,v.y,v.z-.30*d*v.x-.012))},angle=-d*.14)
    e("Mask ridge",(0,-.175,1.754),(.042,.052,.077),ridge,"Head")
    mouth={"SpeechOpen":lambda v:Vector((v.x*.87,v.y,v.z*3.1)),
           "SpeechWide":lambda v:Vector((v.x*1.25,v.y,v.z*.88)),
           "SpeechRound":lambda v:Vector((v.x*.63,v.y-.009,v.z*1.6)),
           "Snarl":lambda v:Vector((v.x*1.16,v.y,v.z*1.9))}
    e("Dark mouth",(0,-.142,1.657),(.077,.035,.020),black,"Head",mouth)
    for d in (-1,1):
        e("Pale fang",(d*.056,-.172,1.649),(.012,.017,.027),claw,"Head")
    for material in bpy.data.materials:
        if material.use_nodes: material.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value=.86
    return rig

def animate(rig):
    rig.animation_data_create()
    def put(n,axis,v):rig.pose.bones[n].rotation_euler[axis]=v
    def pose(name,p):
        phase=p*math.tau; wave=math.sin(phase); rise=.5-.5*math.cos(phase)
        put("Torso",0,.075+.023*wave);put("Head",2,.045*wave)
        if name=="Walk":
            for s,d in SIDES:
                k=wave*d
                put("Thigh."+s,0,.40*k);put("Shin."+s,0,-.58*max(0,-k));put("Foot."+s,0,.12*k)
                put("UpperArm."+s,0,-.16-.36*k);put("Forearm."+s,0,-.28-.22*max(0,k))
            put("Torso",0,.12);put("Torso",1,.085*math.cos(phase))
        else:
            for s,d in SIDES:
                put("UpperArm."+s,2,-d*(.12+(.47*rise if name=="Loom" else .08)))
                put("UpperArm."+s,0,-.14-(.68*rise if name=="Loom" else .24*rise if name=="Talk" else 0))
                put("Forearm."+s,0,-.24-(.55*rise if name=="Loom" else .18*rise))
                put("Hand."+s,1,d*.28*rise)
            if name=="Loom":put("Torso",0,.12+.19*rise);put("Head",0,-.10*rise)
            elif name=="Listen":put("Head",2,.13*wave)
    for name in CLIPS:
        length=48 if name not in ("Walk","Loom") else 32 if name=="Walk" else 72
        action=bpy.data.actions.new(name);rig.animation_data.action=action
        for f in range(1,length+2,4):
            for b in rig.pose.bones:b.rotation_euler=(0,0,0);b.location=(0,0,0)
            pose(name,(f-1)/length)
            for b in rig.pose.bones:
                b.keyframe_insert(data_path="rotation_euler",frame=f,group=b.name)
                b.keyframe_insert(data_path="location",frame=f,group=b.name)
        rig.animation_data.action=None
        track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,1,action);track.mute=True
    for track in rig.animation_data.nla_tracks:track.mute=False

def main():
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,default=Path("out/assets"))
    args=p.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    out=args.out.resolve();out.mkdir(parents=True,exist_ok=True);bpy.context.scene.render.fps=24
    rig=construct();animate(rig);bpy.context.scene.frame_set(1)
    target=out/(ID+".glb")
    bpy.ops.export_scene.gltf(filepath=str(target),export_format="GLB",export_animations=True,
                             export_animation_mode="NLA_TRACKS",export_yup=True,export_morph=True)
    manifest={"id":ID,"character":"raktvan-guardian","filename":target.name,"sha256":hashlib.sha256(target.read_bytes()).hexdigest(),
        "generator":"tools/blender/build_creature.py","blender":bpy.app.version_string,"license":LICENSE,
        "rigVersion":3,"rigKind":"creature-v1","clips":list(CLIPS),"morphs":list(MORPHS)}
    (out/(ID+".json")).write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf8")
    print("ASSET",json.dumps(manifest),flush=True)
if __name__=="__main__":main()
