"""Optional CPU-only WhisperX QA for a finished Unified Engine video.
No subtitles are created, no private audio is sent to remote inference, no diarization.
"""
import argparse
import json
import math
import time
import re
import unicodedata
from pathlib import Path

def words(text):
    text = unicodedata.normalize("NFKC", text).casefold()
    return "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in text).split()

def edit_distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        next_row = [i]
        for j, y in enumerate(b, 1):
            next_row.append(min(next_row[-1] + 1, row[j] + 1, row[j-1] + (x != y)))
        row = next_row
    return row[-1]

def token_edits(reference, recognized):
    """Levenshtein backtrace for a single utterance, not a phonetic verdict."""
    n, m = len(reference), len(recognized)
    matrix = [[0] * (m+1) for _ in range(n+1)]
    for i in range(n+1): matrix[i][0] = i
    for j in range(m+1): matrix[0][j] = j
    for i in range(1,n+1):
        for j in range(1,m+1):
            matrix[i][j] = min(matrix[i-1][j]+1, matrix[i][j-1]+1,
                               matrix[i-1][j-1]+(reference[i-1]!=recognized[j-1]))
    i,j=n,m
    missing,added,substituted=[],[],[]
    while i or j:
        if i and j and matrix[i][j] == matrix[i-1][j-1]+(reference[i-1]!=recognized[j-1]):
            if reference[i-1]!=recognized[j-1]:
                substituted.append({"expected":reference[i-1],"recognized":recognized[j-1]})
            i-=1; j-=1
        elif i and matrix[i][j]==matrix[i-1][j]+1:
            missing.append(reference[i-1]); i-=1
        else:
            added.append(recognized[j-1]); j-=1
    return {"possibleMissingWords":missing[::-1],"possibleExtraWords":added[::-1],
            "possibleSubstitutions":substituted[::-1]}

def expected_lines(plan):
    result = []
    for scene in plan["scenes"]:
        start = scene["startSeconds"]
        for line in scene["lines"]:
            result.append({"start": start + line["start"], "end": start + line["end"],
                           "speaker": line.get("speaker") or "narrator", "text": line["text"],
                           "spokenText": line.get("spokenText",line["text"]),
                           "voice": line.get("voice"), "audioLevel": line.get("audioLevel")})
    if not result:
        raise ValueError("No expected script")
    return result

def report(plan, recognized_segments, aligned):
    expected = expected_lines(plan)
    actual = " ".join(x["text"] for x in recognized_segments)
    reference = " ".join(x["spokenText"] for x in expected)
    a, b = words(reference), words(actual)
    all_words = aligned.get("word_segments", [])
    timed = [w for w in all_words if all(isinstance(w.get(k), (int,float)) and math.isfinite(w[k]) for k in ("start","end")) and w["end"]>=w["start"] and isinstance(w.get("word"),str)]
    details = []
    for line in expected:
        heard = " ".join(w["word"] for w in timed if line["start"] <= (w["start"]+w["end"])/2 < line["end"])
        ref_tokens = words(line["spokenText"])
        score = edit_distance(ref_tokens, words(heard)) / max(1,len(ref_tokens))
        details.append({**line,"recognized":heard,"wordErrorRate":round(score,3),**token_edits(ref_tokens,words(heard)), "review":not heard or score>.30})
    return {"language":"hi","reference":reference,"transcript":actual,"wordErrorRate":round(edit_distance(a,b)/max(1,len(a)),3),
            "characterErrorRate":round(edit_distance(list("".join(a)),list("".join(b)))/max(1,len("".join(a))),3),
            "timedWordCount":len(timed),"alignedWordCount":len(all_words),
            "timingCoverage":round(len(timed)/max(1,len(all_words)),3),"lines":details,
            "wordTimestamps":timed,
            "notes":"ASR estimates only; punctuation ignored, numeric spellings and Hindi variants may raise WER. Speaker labels come from the render plan, not diarization. Possible token errors and flagged lines require listening; no captions are produced."}

def line_diagnostics(plan, global_report, final_audio, dry_audio, model, limit, sample_rate=16000):
    """Re-use WhisperX's existing faster-whisper model, no second weights.
    Exact planned intervals plus synthetic *silence* padding, independent
    decoding with VAD off; global WER and word timestamps stay unchanged.
    """
    import numpy as np
    if not 0 <= limit <= 30:
        raise ValueError("Line diagnostics limit must be 0..30")
    if dry_audio is not None and abs(len(dry_audio)-len(final_audio)) > sample_rate * .05:
        raise ValueError("Speech stem and final audio duration mismatch")
    lines = expected_lines(plan)
    flagged = [i for i,l in enumerate(global_report["lines"]) if l["review"]]
    # First recover absent lines, then largest errors, bounded for long films.
    order = sorted(flagged, key=lambda i:(bool(global_report["lines"][i]["recognized"]),-global_report["lines"][i]["wordErrorRate"],i))
    started = time.monotonic()
    def check(audio,line):
        if not (math.isfinite(line["start"]) and math.isfinite(line["end"]) and 0 <= line["start"] < line["end"] <= len(audio)/sample_rate+.05):
            raise ValueError("Invalid line interval")
        a,b=round(line["start"]*sample_rate),min(len(audio),round(line["end"]*sample_rate))
        y=np.asarray(audio[a:b],dtype=np.float32)
        if not len(y) or not np.isfinite(y).all():
            raise ValueError("Invalid speech slice")
        rms=float(np.sqrt(np.mean(y*y)))
        peak=float(np.max(np.abs(y)))
        padded=np.pad(y,(sample_rate//5,sample_rate//5))
        segments,_=model.transcribe(padded,language="hi",beam_size=5,vad_filter=False,condition_on_previous_text=False)
        recognized=" ".join(s.text.strip() for s in segments if s.text.strip())
        ref,heard=words(line["spokenText"]),words(recognized)
        return {"recognized":recognized,"wordErrorRate":round(edit_distance(ref,heard)/max(1,len(ref)),3),
                "rmsDbFS":round(20*math.log10(max(rms,1e-9)),2),"peakDbFS":round(20*math.log10(max(peak,1e-9)),2),
                **token_edits(ref,heard)}
    results=[]
    for i in order[:limit]:
        line=lines[i]
        mixed=check(final_audio,line)
        dry=check(dry_audio,line) if dry_audio is not None else None
        if mixed["wordErrorRate"] <= .3:
            hint="global-context-or-vad-review"
        elif dry is not None and dry["wordErrorRate"] <= .3:
            hint="mix-or-encoding-review"
        else:
            hint="speech-or-asr-review"
        results.append({"index":i,"voice":line["voice"],"speaker":line["speaker"],"start":line["start"],"end":line["end"],
                        "globalWordErrorRate":global_report["lines"][i]["wordErrorRate"],"final":mixed,"speechOnly":dry,"hint":hint,
                        "requiresListening":True})
    return {"flaggedCount":len(flagged),"checkedCount":len(results),"uncheckedIndices":sorted(order[limit:]),
            "speechStem":dry_audio is not None,"elapsedSeconds":round(time.monotonic()-started,3),"lines":results,
            "notes":"Independent VAD-free ASR is diagnostic only. No automatic pronunciation approval or audio replacement."}

def packaged_silero():
    """Use official wheel's bundled model, not torch.hub's live GitHub API.
    WhisperX 3.8.6 supports injecting a Vad instance into load_model.
    Inherit its call/merge/preprocess behavior, only replace model initialization.
    """
    from silero_vad import load_silero_vad, get_speech_timestamps, read_audio
    from whisperx.vads.silero import Silero
    from whisperx.vads.vad import Vad

    class PackagedSilero(Silero):
        def __init__(self):
            Vad.__init__(self, .5)
            self.vad_onset = .5
            self.chunk_size = 30
            self.vad_pipeline = load_silero_vad(onnx=False)
            self.get_speech_timestamps = get_speech_timestamps
            self.read_audio = read_audio

    return PackagedSilero()

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--video",type=Path,required=True)
    p.add_argument("--plan",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--speech-stem",type=Path)
    p.add_argument("--diagnose-lines",type=int,default=0)
    args = p.parse_args()
    if not args.video.is_file() or not args.plan.is_file(): raise SystemExit("Missing video or matching plan")
    if args.speech_stem and not args.speech_stem.is_file(): raise SystemExit("Missing speech-only stem")
    if not 0 <= args.diagnose_lines <= 30: raise SystemExit("diagnose-lines must be 0..30")
    plan=json.loads(args.plan.read_text(encoding="utf-8"))
    import torch
    import whisperx
    torch.set_num_threads(4)
    audio=whisperx.load_audio(str(args.video))
    asr=whisperx.load_model("small","cpu",compute_type="int8",language="hi",vad_model=packaged_silero(),threads=4)
    result=asr.transcribe(audio,batch_size=4)
    import gc
    if not args.diagnose_lines:
        del asr
        gc.collect()
    align_model,metadata=whisperx.load_align_model(language_code="hi",device="cpu")
    aligned=whisperx.align(result["segments"],align_model,metadata,audio,"cpu",return_char_alignments=False)
    output=report(plan,result["segments"],aligned)
    del align_model
    gc.collect()
    if args.diagnose_lines:
        dry=whisperx.load_audio(str(args.speech_stem)) if args.speech_stem else None
        output["lineDiagnostics"]=line_diagnostics(plan,output,audio,dry,asr.model,args.diagnose_lines)
        print("Independent line QA:",json.dumps({k:output["lineDiagnostics"][k] for k in ("flaggedCount","checkedCount","elapsedSeconds")}))
    if args.diagnose_lines:
        del asr
        gc.collect()
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(output,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Hindi audio review:",json.dumps({k:output[k] for k in ("wordErrorRate","characterErrorRate","timedWordCount","alignedWordCount")}))
    print("Lines for listening:",sum(l["review"] for l in output["lines"]),"of",len(output["lines"]))

if __name__=="__main__":
    main()
