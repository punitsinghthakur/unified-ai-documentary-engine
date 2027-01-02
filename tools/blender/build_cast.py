"""Original, registry-driven reusable family rig. Blender 4.0+, CPU, no downloads.
The V1 generator and files are intentionally kept unchanged.
"""
import argparse
import hashlib
import json
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_character import mat

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = json.loads((ROOT / "asset-library/registry.json").read_text(encoding="utf8"))
RIG_VERSION = 2
SIDES = (("L", 1), ("R", -1))
MORPHS = ("SpeechOpen", "SpeechWide", "Blink", "Concern")
ACTIONS = ("Idle", "Walk", "Warn", "Talk", "Sit", "Reach", "Look", "Chop", "Fear", "Listen")

def mesh(name, verts, faces, material, rig, weights):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces); data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    for f in data.polygons: f.use_smooth = True
    groups = {}
    for i, ws in enumerate(weights):
        for bone, value in ws.items():
            if value <= 0: continue
            if bone not in groups: groups[bone] = obj.vertex_groups.new(name=bone)
            groups[bone].add([i], value, "REPLACE")
    obj.parent = rig
    mod = obj.modifiers.new("Shared character rig", "ARMATURE"); mod.object = rig
    return obj

def ring_mesh(name, rings, material, rig, n=20, uv=False):
    """Horizontal cross-sections. Each ring contains centre, radii and skin weights."""
    verts, weights = [], []
    for x,y,z,rx,ry,ws in rings:
        for j in range(n):
            a=2*math.pi*j/n
            verts.append((x+rx*math.cos(a), y+ry*math.sin(a), z))
            weights.append(ws)
    faces=[]
    for k in range(len(rings)-1):
        # All rings arranged bottom-to-top.
        for j in range(n):
            a=k*n+j; b=k*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    faces.extend((tuple(reversed(range(n))),tuple(range((len(rings)-1)*n,len(rings)*n))))
    obj=mesh(name,verts,faces,material,rig,weights)
    if uv:
        layer=obj.data.uv_layers.new(name="Cloth UV")
        lo,hi=rings[0][2],rings[-1][2]
        for poly in obj.data.polygons:
            js=[obj.data.loops[i].vertex_index%n for i in poly.loop_indices]
            seam=0 in js and n-1 in js
            for i in poly.loop_indices:
                v=obj.data.loops[i].vertex_index; j=v%n
                layer.data[i].uv=((n if seam and j==0 else j)/n,(verts[v][2]-lo)/max(.001,hi-lo))
    return obj

def weave(material, seed):
    # Original embedded 128px textile map; glTF-compatible, no file download.
    size=128
    image=bpy.data.images.new(material.name+" woven cotton",width=size,height=size,alpha=False)
    # Embedded PNG is sampled as sRGB by glTF; encode the linear base once.
    base=tuple(1.055*v**(1/2.4)-.055 if v>.0031308 else 12.92*v for v in material.diffuse_color[:3]);pixels=[]
    for y in range(size):
        for x in range(size):
            grain=.96+.035*math.sin(x*math.tau/4)+.035*math.sin(y*math.tau/4)+.045*math.sin(x*math.tau/32+math.sin(y*math.tau/64)+seed)
            pixels.extend([min(1,max(0,v*grain)) for v in base]+[1])
    image.pixels.foreach_set(pixels);image.pack()
    nodes=material.node_tree.nodes; tex=nodes.new("ShaderNodeTexImage");tex.image=image
    material.node_tree.links.new(tex.outputs["Color"],nodes.get("Principled BSDF").inputs["Base Color"])

def sphere(name, pos, scale, material, rig, bone, morphs=None, angle=0):
    # Use a local, modest-resolution sphere, with identity object transform.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=pos)
    o=bpy.context.object; o.name=name; o.scale=scale; o.rotation_euler.y=angle
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    o.data.materials.append(material)
    for f in o.data.polygons: f.use_smooth=True
    g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,"REPLACE")
    o.parent=rig; mod=o.modifiers.new("Shared character rig","ARMATURE");mod.object=rig
    if morphs:
        o.shape_key_add(name="Basis")
        for label, transform in morphs.items():
            key=o.shape_key_add(name=label)
            for vert in key.data: vert.co=transform(vert.co.copy())
    return o

def make_rig():
    arm=bpy.data.armatures.new("FamilySkeletonV2")
    rig=bpy.data.objects.new("FamilyRigV2",arm);bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    def b(name,head,tail,parent=None):
        bone=arm.edit_bones.new(name);bone.head=head;bone.tail=tail
        if parent: bone.parent=arm.edit_bones[parent]
    b("Root",(0,0,.90),(0,0,1.03))
    b("Torso",(0,0,.97),(0,0,1.42),"Root")
    b("Neck",(0,0,1.43),(0,0,1.56),"Torso")
    b("Head",(0,0,1.55),(0,0,1.92),"Neck")
    for s,d in SIDES:
        b("UpperArm."+s,(d*.245,0,1.40),(d*.307,0,1.12),"Torso")
        b("Forearm."+s,(d*.307,0,1.12),(d*.333,0,.87),"UpperArm."+s)
        b("Hand."+s,(d*.333,0,.87),(d*.345,0,.77),"Forearm."+s)
        b("Thigh."+s,(d*.125,0,.90),(d*.125,0,.49),"Root")
        b("Shin."+s,(d*.125,0,.49),(d*.125,0,.105),"Thigh."+s)
        b("Foot."+s,(d*.125,0,.105),(d*.125,-.16,.065),"Shin."+s)
        b("Eye."+s,(d*.083,-.195,1.78),(d*.083,-.195,1.84),"Head")
    bpy.ops.object.mode_set(mode="OBJECT")
    for bone in rig.pose.bones:bone.rotation_mode="XYZ"
    return rig

def character(ident, look, revision=2):
    bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
    # Purge prior orphan animation actions/materials so each GLB is self-contained.
    for action in list(bpy.data.actions): bpy.data.actions.remove(action)
    rig=make_rig()
    female=look["style"]=="bun";child=look["age"]=="child";cinematic=revision==4
    def color(key,default): return mat(key,look.get(key,default).lstrip("#"))
    skin=color("skin","a96e46"); cloth=color("clothes","bca47f")
    pants=color("pants","766747");hair=color("hair","22201e")
    dark=mat("Sandal leather","4b3427");thread=mat("Seam and piping","d1be94")
    white=mat("Warm sclera","eddfce");iris=mat("Brown iris","59392b");black=mat("Pupil","151312")
    lips=mat("Lip shading","854b43");open_mouth=mat("Mouth interior","492c27")
    gold=mat("Brass detail","bd944b")
    if cinematic:
        weave(cloth,1);weave(pants,2)
    single=lambda bone:{bone:1}
    def e(n,p,s,m,b,mo=None,angle=0):return sphere(n,p,s,m,rig,b,mo,angle)
    def rings(n,rs,m):return ring_mesh(n,rs,m,rig,n=28 if cinematic else 20,uv=cinematic)
    def torso_ring(z,x,y,bone="Torso"):return (0,0,z,x,y,single(bone))
    # Tailored torso, continuous waist to shoulder with no balloon-like joints.
    width=.215 if female else .245 if not child else .222
    rings("Tailored tunic",[
        torso_ring(.89,width*.80,.118,"Root"),torso_ring(.95,width*.91,.142,"Root"),
        (0,0,1.02,width*.83,.135,{"Root":.45,"Torso":.55}),
        torso_ring(1.15,width*.86,.145),torso_ring(1.30,width,.154),
        torso_ring(1.40,width*.96,.125),torso_ring(1.46,.105,.086)],cloth)
    if cinematic:
        # Tailored front placket, split seams and restrained cloth folds.
        rings("Front placket",[(0,-.133,.98,.022,.012,single("Root")),
          (0,-.157,1.21,.023,.010,single("Torso")),(0,-.122,1.43,.020,.012,single("Torso"))],cloth)
        for d in (-1,1):
            e("Waist fabric fold",(d*.125,-.106,1.035),(.055,.016,.125),cloth,"Torso",angle=d*.35)
        if not female:
            e("Chest pocket",(-.12,-.146,1.265),(.067,.011,.066),cloth,"Torso")
            e("Pocket seam",(-.12,-.160,1.322),(.064,.008,.009),thread,"Torso")
    e("Neck",(0,0,1.495),(.085,.080,.135),skin,"Neck")
    # Collar, buttons and garment edge; separate original costumes.
    for d in (-1,1):
        e("Collar edge",(d*.063,-.101,1.416),(.047,.015,.072),thread,"Torso",angle=d*.46)
    for z in (1.33,1.24,1.15):
        e("Tunic button",(0,-.153,z),(.012,.009,.012),gold,"Torso")
    if female:
        # Anchored shoulder scarf, wide at shoulder and tapered below, not cloth simulation.
        rings("Shoulder scarf",[
            (.14,-.12,.93,.075,.015,single("Root")), (.096,-.155,1.07,.078,.018,single("Torso")),
            (.04,-.168,1.23,.095,.020,single("Torso")),(-.13,-.118,1.43,.098,.028,single("Torso"))],mat("Dupatta","9b9a52"))
    # Full mesh legs, tapered through the knee with normalized blended skin weights.
    for s,d in SIDES:
        x=d*.125;th="Thigh."+s;sh="Shin."+s
        rings("Trousers."+s,[
            (x,0,.115,.063,.061,single(sh)),(x,0,.23,.075,.078,single(sh)),
            (x,0,.40,.078,.084,{th:.13,sh:.87}),(x,0,.49,.083,.086,{th:.5,sh:.5}),
            (x,0,.58,.091,.092,{th:.87,sh:.13}),(x,0,.75,.103,.104,single(th)),
            (x,0,.94,.105,.115,single(th))],pants)
        e("Sandal sole."+s,(x,-.057,.043),(.083,.144,.041),dark,"Foot."+s)
        e("Sandal upper."+s,(x,-.057,.079),(.072,.110,.045),skin,"Foot."+s)
        e("Sandal strap."+s,(x,-.095,.104),(.074,.035,.022),dark,"Foot."+s)
        up="UpperArm."+s;fore="Forearm."+s;hand="Hand."+s
        rings("Sleeve."+s,[(d*.29,0,1.23,.068,.071,single(up)),
             (d*.268,0,1.34,.078 if cinematic else .083,.082 if cinematic else .088,single(up)),(d*.242,0,1.42,.074 if cinematic else .085,.075 if cinematic else .080,single(up)),(d*.227,0,1.465,.040,.038,single(up))],cloth)
        rings("Arm."+s,[(d*.333,0,.86,.040,.039,single(fore)),(d*.325,0,.98,.051,.050,single(fore)),
             (d*.312,0,1.08,.052,.052,{up:.20,fore:.80}),(d*.307,0,1.12,.052,.053,{up:.5,fore:.5}),
             (d*.297,0,1.18,.058,.057,{up:.85,fore:.15}),(d*.280,0,1.25,.062,.061,single(up))],skin)
        e("Palm."+s,(d*.342,0,.824),(.048,.030,.064),skin,hand)
        # Four short continuous fingers and an opposing thumb (rigged as one hand).
        for j in range(4):
            e("Finger."+s+str(j),(d*.342+(j-1.5)*.018,-.003,.767+abs(j-1.5)*.006),(.012,.018,.037),skin,hand)
        e("Thumb."+s,(d*.305,-.016,.827),(.018,.024,.043),skin,hand,angle=d*.45)
        if female: e("Bangle."+s,(d*.333,0,.871),(.045,.045,.014),gold,fore)
    # More human-like face proportions: tapered jaw, cheekbones, narrower eyes.
    profile=[(1.55,.064,.084,-.01),(1.60,.104,.117,-.015),(1.66,.143,.145,-.011),
             (1.73,.175,.162,0),(1.80,.184,.168,.003),(1.88,.172,.158,.005),
             (1.95,.132,.125,.01),(1.99,.045,.045,.01)]
    if cinematic:
        profile=[(1.55,.063,.076,-.01),(1.575,.084,.102,-.018),(1.61,.116,.125,-.014),
          (1.655,.145,.148,-.008),(1.70,.163,.158,-.003),(1.75,.176,.166,0),
          (1.80,.179,.167,.006),(1.85,.174,.161,.008),(1.90,.157,.147,.01),
          (1.95,.122,.115,.012),(1.99,.045,.045,.013)]
    if child: profile=[(z,rx*1.10,ry*1.04,y) for z,rx,ry,y in profile]
    if female: profile=[(z,rx*(.94 if z<1.74 else 1),ry,y) for z,rx,ry,y in profile]
    rings("Sculpted face",[(0,y,z,rx,ry,single("Head")) for z,rx,ry,y in profile],skin)
    e("Nose bridge",(0,-.158,1.745),(.026,.042,.061) if cinematic else (.032,.049,.064),skin,"Head")
    e("Nose tip",(0,-.192,1.710),(.031,.030,.025) if cinematic else (.037,.035,.025),skin,"Head")
    if cinematic:
        for d in (-1,1):
            e("Nose wing",(d*.022,-.180,1.702),(.016,.016,.013),skin,"Head")

    for s,d in SIDES:
        e("Ear."+s,(d*.177,0,1.754),(.038,.032,.056),skin,"Head")
        if female:e("Earring."+s,(d*.181,-.006,1.704),(.021,.022,.027),gold,"Head")
        blink={"Blink":lambda v:Vector((v.x,v.y,v.z*.055))}
        # The eyes are slightly inset in the face, not oversized spheres.
        if cinematic:
            e("Eye rim."+s,(d*.080,-.147,1.775),(.048,.022,.023),mat("Eye socket","67412f"),"Head",blink)
            e("Sclera."+s,(d*.080,-.155,1.775),(.043,.018,.019),white,"Head",blink)
            e("Iris."+s,(d*.080,-.171,1.775),(.017,.007,.018),iris,"Eye."+s,blink)
            e("Pupil."+s,(d*.080,-.177,1.775),(.0085,.004,.010),black,"Eye."+s,blink)
            e("Catchlight."+s,(d*.080-.004,-.180,1.781),(.0028,.002,.0028),white,"Eye."+s,blink)
        else:
            e("Sclera."+s,(d*.080,-.146,1.775),(.054,.029,.028),white,"Head",blink)
            e("Iris."+s,(d*.080,-.173,1.775),(.023,.010,.024),iris,"Eye."+s,blink)
            e("Pupil."+s,(d*.080,-.181,1.775),(.012,.007,.014),black,"Eye."+s,blink)
            e("Catchlight."+s,(d*.080-.005,-.187,1.782),(.0035,.003,.0035),white,"Eye."+s,blink)
        e("Brow."+s,(d*.081,-.148,1.823),(.058,.017,.011),hair,"Head",
          {"Concern":lambda v,d=d:Vector((v.x,v.y,v.z+.20*d*v.x+.009))},angle=d*.10)
    # Lip contour and shadow. Two independent speech morphs are envelope driven.
    lip_shapes={"SpeechOpen":lambda v:Vector((v.x*.92,v.y,v.z*1.75)),"SpeechWide":lambda v:Vector((v.x*1.26,v.y,v.z*.90))}
    mouth_shapes={"SpeechOpen":lambda v:Vector((v.x*.88,v.y,v.z*4.2)),"SpeechWide":lambda v:Vector((v.x*1.30,v.y,v.z*.9))}
    if revision>=3:
        # Real separate round target for Hindi उ/ऊ/ओ, not a negative wide weight.
        lip_shapes["SpeechRound"]=lambda v:Vector((v.x*.64,v.y-.009,v.z*1.16))
        mouth_shapes["SpeechRound"]=lambda v:Vector((v.x*.61,v.y-.010,v.z*1.55))
    e("Lip contour",(0,-.133,1.646),(.064,.023,.019),lips,"Head",lip_shapes)
    e("Mouth opening",(0,-.156,1.646),(.047,.010,.007),open_mouth,"Head",mouth_shapes)
    if ident=="arjun" or cinematic and ident=="worker":
        for d in (-1,1):e("Trimmed moustache",(d*.030,-.157,1.673),(.033,.012,.009),hair,"Head",angle=d*.12)
    if female:
        e("Bindi",(0,-.16,1.844),(.012,.006,.012),mat("Bindi","ae3934"),"Head")
    # Crown and side locks, not an opaque sphere covering the eyes.
    rings("Hair crown",[(0,.035,1.859,.178,.141,single("Head")),
                         (0,.025,1.922,.180,.163,single("Head")),
                         (0,.018,1.984,.139,.135,single("Head")),
                         (0,.014,2.018,.058,.062,single("Head"))],hair)
    for d in (-1,1):e("Side hair",(d*.151,.037,1.841),(.044,.092,.100),hair,"Head")
    if female:
        e("Hair bun",(0,.170,1.89),(.130,.120,.145),hair,"Head")
    else:
        e("Swept fringe",(-.062,-.111,1.938),(.106,.063,.050),hair,"Head",angle=-.20)
    if cinematic:
        highlight=mat("Hair strands","332b25")
        for j in range(7):
            x=-.115+j*.037
            e("Swept hair lock "+str(j),(x,-.087,1.947+.017*math.cos(j*.6)),(.029,.073,.036),highlight if j%3==0 else hair,"Head",angle=-.32)
        if ident=="worker":
            # Original tool is bound to the right hand, so it follows the rig.
            e("Axe wood handle",(-.344,-.20,.817),(.022,.31,.024),mat("Axe timber","745137"),"Hand.R")
            verts=[(-.43,-.47,.77),(-.26,-.47,.77),(-.24,-.60,.77),(-.45,-.60,.77),
                   (-.43,-.47,.86),(-.26,-.47,.86),(-.24,-.60,.88),(-.45,-.60,.88)]
            mesh("Axe iron head",verts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat("Axe iron","606364"),rig,[single("Hand.R")]*8)
    for material in bpy.data.materials:
        if material.use_nodes:
            material.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value = .56 if material==hair else .79
    return rig

def animate(rig,cinematic=False):
    rig.animation_data_create()
    def put(name,axis,value):rig.pose.bones[name].rotation_euler[axis]=value
    def clip(name,length,fn):
        action=bpy.data.actions.new(name);rig.animation_data.action=action
        for frame in range(1,length+2,4):
            for b in rig.pose.bones:b.rotation_euler=(0,0,0);b.location=(0,0,0)
            fn((frame-1)/length)
            for b in rig.pose.bones:
                b.keyframe_insert(data_path="rotation_euler",frame=frame,group=b.name)
                b.keyframe_insert(data_path="location",frame=frame,group=b.name)
        rig.animation_data.action=None
        track=rig.animation_data.nla_tracks.new();track.name=name
        track.strips.new(name,1,action);track.mute=True
    def idle(p):
        put("Torso",0,.025*math.sin(p*math.tau));put("Head",2,.018*math.sin(p*math.tau))
    def walk(p):
        phase=p*math.tau
        for s,d in SIDES:
            q=math.sin(phase)*d
            put("Thigh."+s,0,.50*q)
            put("Shin."+s,0,-.68*max(0,-q))
            put("Foot."+s,0,.15*q)
            put("UpperArm."+s,0,-.35*q)
            put("Forearm."+s,0,-.10-.16*max(0,q))
        put("Torso",0,.045);put("Torso",1,.065*math.cos(phase))
        if cinematic:
            put("Torso",2,.028*math.sin(phase));put("Head",2,-.035*math.cos(phase))
            for s,d in SIDES:put("Hand."+s,0,.09*math.sin(phase)*d)
    def gesture(p, kind):
        rise=.5-.5*math.cos(p*math.tau)
        if kind=="Talk":
            put("UpperArm.R",0,-.55*rise);put("Forearm.R",0,-.72*rise)
            put("Hand.R",1,.25*rise);put("Head",0,.045*math.sin(p*math.tau))
        elif kind=="Warn":
            put("UpperArm.R",0,-.90*rise);put("Forearm.R",0,-.48*rise);put("Hand.R",0,-.16*rise)
            put("UpperArm.L",0,-.22*rise)
        elif kind=="Reach":
            put("UpperArm.R",0,-1.21*rise);put("Forearm.R",0,-.26*rise)
        elif kind=="Sit":
            for s,d in SIDES:
                put("Thigh."+s,0,-1.38);put("Shin."+s,0,1.50);put("UpperArm."+s,0,-.44);put("Forearm."+s,0,-.30)
        elif kind=="Chop":
            for s,d in SIDES:
                put("UpperArm."+s,0,-.9-1.12*rise);put("Forearm."+s,0,-.55)
            put("Torso",0,.19*rise)
        elif kind=="Fear":
            for s,d in SIDES:
                put("UpperArm."+s,0,-.38);put("Forearm."+s,0,-1.05)
            put("Head",0,-.10)
        elif kind=="Listen":put("Head",2,.06*math.sin(p*math.tau));put("Neck",0,.065)
        elif kind=="Look":put("Head",1,.45*rise)
        if cinematic and kind=="Fear":
            put("UpperArm.L",0,-.49-.08*rise);put("Forearm.L",0,-.82-.13*rise)
            put("UpperArm.R",0,-.32-.10*rise);put("Forearm.R",0,-1.01+.09*rise)
            put("Head",2,.055*math.sin(p*math.tau))
        idle_value=.015*math.sin(p*math.tau)
        if kind not in ("Chop","Look"):put("Torso",2,idle_value)
    clip("Idle",48,idle);clip("Walk",24,walk)
    for name in ACTIONS[2:]:clip(name,48,lambda p,n=name:gesture(p,n))
    for track in rig.animation_data.nla_tracks:track.mute=False

def main():
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,default=Path("out/assets"))
    p.add_argument("--character",choices=("arjun","gauri","kishan","worker","all"),default="all")
    p.add_argument("--revision",type=int,choices=(2,3,4),default=2)
    args=p.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    bpy.context.scene.render.fps=24
    if args.character=="worker" and args.revision!=4:p.error("worker requires visual revision 4")
    ids=(("arjun","gauri","kishan","worker") if args.revision==4 else ("arjun","gauri","kishan")) if args.character=="all" else (args.character,)
    for ident in ids:
        rig=character(ident,REGISTRY["characters"][ident],args.revision);animate(rig,args.revision==4)
        stem=ident+"-blender-v"+str(args.revision);target=out/(stem+".glb")
        bpy.context.scene.frame_set(1)
        bpy.ops.export_scene.gltf(filepath=str(target),export_format="GLB",export_animations=True,
                          export_animation_mode="NLA_TRACKS",export_yup=True,export_morph=True)
        manifest={"id":stem,"character":ident,"filename":target.name,
                  "sha256":hashlib.sha256(target.read_bytes()).hexdigest(),
                  "generator":"tools/blender/build_cast.py","blender":bpy.app.version_string,
                  "license":"Original asset authored for this project","rigVersion":min(args.revision,3),
                  "clips":list(ACTIONS),"morphs":list(MORPHS)+(["SpeechRound"] if args.revision>=3 else [])}
        if args.revision==4:manifest["visualRevision"]=4
        (out/(stem+".json")).write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf8")
        print("ASSET",json.dumps(manifest),flush=True)
if __name__=="__main__":main()
