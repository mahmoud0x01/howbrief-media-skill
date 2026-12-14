"""Single final audio master: local narration + recorded CC0 effects."""
import json, os, subprocess
from pathlib import Path
ROOT=Path(__file__).parent
FF=os.environ.get('FFMPEG', 'ffmpeg')
beats=json.loads((ROOT/'beats.json').read_text())['beats']
cmd=[FF,'-hide_banner','-y']
for b in beats:cmd+=['-i',str(ROOT/b['file'])]
cmd+=['-i',str(ROOT/'assets/audio/whoosh.ogg'),'-i',str(ROOT/'assets/audio/click.ogg')]
filters=[];tracks=[]
for i,b in enumerate(beats):
    filters.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={round(b["start"]*1000)}:all=1[v{i}]');tracks.append(f'[v{i}]')
whoosh_times=[6.12,7.0,18.45,24.3,38.0,43.0]
click_times=[6.45,24.55,37.95]
filters.append(f'[{len(beats)}:a]asplit={len(whoosh_times)}'+''.join(f'[w{i}]' for i in range(len(whoosh_times))))
for i,t in enumerate(whoosh_times):
    filters.append(f'[w{i}]aresample=48000,aformat=channel_layouts=stereo,volume=.11,adelay={round(t*1000)}:all=1[wx{i}]');tracks.append(f'[wx{i}]')
filters.append(f'[{len(beats)+1}:a]asplit={len(click_times)}'+''.join(f'[c{i}]' for i in range(len(click_times))))
for i,t in enumerate(click_times):
    filters.append(f'[c{i}]aresample=48000,aformat=channel_layouts=stereo,volume=.16,adelay={round(t*1000)}:all=1[cx{i}]');tracks.append(f'[cx{i}]')
filters.append(''.join(tracks)+f'amix=inputs={len(tracks)}:normalize=0,apad,atrim=0:50,afade=t=out:st=49:d=1[raw]')
base=';'.join(filters)
probe=subprocess.run(cmd+['-filter_complex',base+';[raw]loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json[out]','-map','[out]','-f','null','-'],capture_output=True,text=True,check=True)
raw=probe.stderr;stats=json.loads(raw[raw.rfind('{'):raw.rfind('}')+1])
(ROOT/'loudness-input.json').write_text(json.dumps(stats,indent=2))
norm=f'loudnorm=I=-14:TP=-1.5:LRA=9:measured_I={stats["input_i"]}:measured_TP={stats["input_tp"]}:measured_LRA={stats["input_lra"]}:measured_thresh={stats["input_thresh"]}:offset={stats["target_offset"]}:linear=true'
subprocess.run(cmd+['-filter_complex',base+f';[raw]{norm},aresample=48000[out]','-map','[out]','-c:a','pcm_s16le',str(ROOT/'mix.wav')],capture_output=True,check=True)
(ROOT/'cues.json').write_text(json.dumps([{'t':t,'type':'camera/brand transition','file':'whoosh.ogg'} for t in whoosh_times]+[{'t':t,'type':'brand/binding emphasis','file':'click.ogg'} for t in click_times],indent=2))
print('Mixed 50s stereo master, two-pass target -14 LUFS / -1.5 dBTP; verify the AAC export separately.')
