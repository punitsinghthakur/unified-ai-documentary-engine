"""Cold CPU thread A/B, original Hindi adapter and exact authored narration.
Separate fresh processes, fixed voice/preset/seed; no production cache writes.
No automatic promotion of a different take even if the benchmark is faster.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import resource
import subprocess
import sys
import time

ROOT=Path("out/dev4b4-tts")
STORY=Path("inbox/raktvan-v2-dev4b4-poc.json")

def worker(threads):
    import numpy as np
    import soundfile as sf
    sys.path.insert(0,str(Path("unified").resolve()))
    from chatterbox_voice import HindiVoice
    os.environ["CHATTERBOX_THREADS"]=str(threads)
    # Use the same first authored narrator line and unchanged preset.
    text=json.loads(STORY.read_text(encoding="utf-8"))["scenes"][0]["speech"][0]["text"]
    start=time.monotonic()
    model=HindiVoice()
    load=time.monotonic()-start
    dest=ROOT/f"threads-{threads}.wav"
    start=time.monotonic()
    model.synthesize(text,str(dest),speaker="documentary")
    infer=time.monotonic()-start
    y,sr=sf.read(dest)
    if not len(y) or not np.isfinite(y).all(): raise RuntimeError("Invalid audio")
    result={"threads":threads,"voice":"chatterbox:documentary","text":text,"modelLoadSeconds":load,
            "inferenceSeconds":infer,"seconds":len(y)/sr,"sampleRate":sr,"peak":float(np.max(np.abs(y))),
            "rms":float(np.sqrt(np.mean(y*y))),"peakRssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
            "sha256":hashlib.sha256(dest.read_bytes()).hexdigest(),"wav":str(dest)}
    (ROOT/f"threads-{threads}.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print("ttsThreadBenchmark",json.dumps(result,ensure_ascii=False),flush=True)

def main():
    p=argparse.ArgumentParser();p.add_argument("--worker",type=int,choices=[2,4]);a=p.parse_args()
    ROOT.mkdir(parents=True,exist_ok=True)
    if a.worker:
        worker(a.worker);return
    results=[]
    for threads in (2,4):
        env={**os.environ,"OMP_NUM_THREADS":str(threads),"CHATTERBOX_THREADS":str(threads)}
        start=time.monotonic()
        subprocess.run([sys.executable,__file__,"--worker",str(threads)],env=env,check=True)
        r=json.loads((ROOT/f"threads-{threads}.json").read_text(encoding="utf-8"))
        r["wallSeconds"]=time.monotonic()-start;results.append(r)
    report={"results":results,"inferenceSpeedup":results[0]["inferenceSeconds"]/results[1]["inferenceSeconds"],
            "identicalWav":results[0]["sha256"]==results[1]["sha256"],"productionThreads":2,
            "notes":"One exact authored Hindi line per fresh process. No production cache writes or automatic thread promotion; listening and QA required."}
    (ROOT/"benchmark.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print("ttsThreadComparison",json.dumps(report,ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
