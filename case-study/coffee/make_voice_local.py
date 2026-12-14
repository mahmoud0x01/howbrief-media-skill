"""Local Kokoro voice fallback; uses the already installed model, no downloads."""
import json, os, subprocess, sys
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro
timeline = json.loads((Path(__file__).parent / 'beats.json').read_text())
BEATS = [(beat['start'], beat['slot_end'], beat['text']) for beat in timeline['beats']]
TOTAL = timeline['total']


def stamp(seconds):
    millis = round(seconds * 1000)
    return f'{millis//3600000:02}:{millis//60000%60:02}:{millis//1000%60:02},{millis%1000:03}'



ROOT=Path(__file__).parent
MODEL=Path(sys.argv[1])
engine=Kokoro(str(MODEL/'kokoro-v1.0.onnx'),str(MODEL/'voices-v1.0.bin'))
(ROOT / 'voice').mkdir(exist_ok=True)
beats=[];subs=[]
for i,(start,end,text) in enumerate(BEATS):
    f=ROOT/f'voice/local{i}.wav'
    if not f.exists():
        samples,sr=engine.create(text,voice='am_michael',speed=1.06,lang='en-us')
        sf.write(f,samples,sr)
    duration=sf.info(f).duration
    if duration>end-start-.12:
        ratio=duration/(end-start-.15);tmp=f.with_suffix('.tmp.wav')
        subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'),'-v','error','-y','-i',str(f),'-af',f'atempo={ratio}',str(tmp)],check=True)
        tmp.replace(f);duration=sf.info(f).duration
    beats.append({'start':start,'end':start+duration,'duration':duration,'slot_end':end,'text':text,'file':str(f.relative_to(ROOT))})
    subs.append(f'{i+1}\n{stamp(start)} --> {stamp(start+duration)}\n{text}\n')
    print(i,round(duration,2),text,flush=True)
(ROOT/'beats.json').write_text(json.dumps({'total':TOTAL,'voice':'Kokoro am_michael, local synthetic narration','beats':beats},indent=2))
(ROOT/'captions.srt').write_text('\n'.join(subs))
