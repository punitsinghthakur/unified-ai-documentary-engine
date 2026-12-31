"""Render a silent, reviewable clip from an existing pinned 2D Cartoon checkout.
Separate engines; original repository files are not modified.
"""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PIN="76e8c1c7f72e20626836f3bf5af7a4c727bcddbd"
def sha(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()
def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="command",required=True)
    r=sub.add_parser("render");r.add_argument("checkout",type=Path);r.add_argument("story",type=Path);r.add_argument("id");r.add_argument("--python",default="python3")
    a=sub.add_parser("approve");a.add_argument("id");a.add_argument("sha256");a.add_argument("review")
    args=p.parse_args()
    if not re.fullmatch(r"[a-z][a-z0-9_]{2,61}",args.id):raise ValueError("Invalid clip ID")
    draft=ROOT/"out"/"cartoon-clips"/args.id
    if args.command=="render":
        repo=args.checkout.resolve();story=args.story.resolve()
        commit=subprocess.check_output(["git","-C",str(repo),"rev-parse","HEAD"],text=True).strip()
        if commit!=PIN or subprocess.check_output(["git","-C",str(repo),"status","--porcelain"],text=True).strip():raise ValueError("Use a clean pinned Cartoon V0.6.16 checkout")
        draft.mkdir(parents=True,exist_ok=False)
        output=draft/"clip.mp4"
        subprocess.run([args.python,str(repo/"render.py"),str(story),"--output",str(output),"--width","1280","--height","720","--fps","24","--silent","--voice","none","--workers","2"],cwd=repo,check=True)
        if not output.is_file() or not output.stat().st_size:raise RuntimeError("Missing rendered clip")
        info={"source_commit":commit,"story_sha256":sha(story),"sha256":sha(output),"status":"draft"}
        (draft/"draft.json").write_text(json.dumps(info,indent=2)+"\n",encoding="utf8")
        print(json.dumps(info))
    else:
        if len(args.review.strip())<10:raise ValueError("Explicit visual review required")
        info=json.loads((draft/"draft.json").read_text())
        output=draft/"clip.mp4"
        if info.get("source_commit")!=PIN or args.sha256!=info.get("sha256") or sha(output)!=args.sha256:raise ValueError("Review hash mismatch")
        target=ROOT/"public"/"art"/"clips";target.mkdir(parents=True,exist_ok=True)
        dest=target/(args.id+".mp4");meta=target/(args.id+".json")
        if dest.exists() or meta.exists():raise FileExistsError("Use a new clip ID")
        shutil.copyfile(output,dest)
        meta.write_text(json.dumps({**info,"status":"approved","review":args.review},ensure_ascii=False,indent=2)+"\n",encoding="utf8")
if __name__=="__main__":main()
