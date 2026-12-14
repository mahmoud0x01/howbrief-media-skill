# Coffee & Sleep

The agent-assisted case study brings scientific source data, 3D assets, narration, compositing and a timed export together in one editable project. The saved inputs and a locked Node dependency tree let a reviewer reproduce the workflow without a model API or downloads of additional media assets.

## Reproduce

From this directory, with Node.js 20+, Python 3.9+ and FFmpeg on PATH:

```sh
npm ci
npx playwright install chromium
./build.sh
```

On Linux, use `npx playwright install --with-deps chromium` if Chromium's OS dependencies are missing. `CHROME_BIN` selects a local compatible Chrome binary. `ANGLE_BACKEND=swiftshader` is useful on Linux runners without a GPU. The final file is `renders/coffee.mp4`.

For a quick pipeline smoke test, run `W=360 H=640 SECONDS_TO_RENDER=2 ./build.sh`. For visual review, run `W=540 H=960 node render.mjs checks 0.5,10,20,29,40,49` and inspect the stills under `renders/`. The full delivery profile applies only to the 50-second output.

```sh
git clone https://github.com/mahmoud0x01/render-qc.git /tmp/render-qc
python3 /tmp/render-qc/render_qc.py renders/coffee.mp4 \
  --profile /tmp/render-qc/profiles/howbrief.json --json
```

The [original QC report](demo/original-qc.json) and [full rebuild report](demo/rebuilt-qc.json) both pass the delivery profile. The full rebuild used local Chrome with ANGLE Metal. A separate clean checkout rendered and decoded the 60-frame smoke test with Playwright's own Chromium. Pixel output can vary with Chromium builds and graphics backends. [Original export notes](QA.md) include frame sampling and caption caveats.

## How it works

- `world.js` loads assets and advances the camera, molecular graphics and text from the same time input. `render.mjs` calls `window.seek()` once per output frame and streams Chrome captures into FFmpeg.
- `beats.json` captures the sentence slots and measured narration, and `captions.srt` holds sentence-level subtitles. Local Kokoro narration is bundled. To regenerate it, install `kokoro-onnx` and `soundfile`, and pass a folder with Kokoro v1.0 ONNX and its voice pack to `make_voice_local.py`. The script reuses existing clips.
- `mix_audio.py` combines narration and credited effects, measures the first pass, and normalizes the master on a second pass. `build.sh` muxes the picture with AAC and retains the color metadata.
- See [asset provenance](ASSET-LEDGER.md) and [scientific constraints](SCIENCE.md). No model weights are bundled. Third-party asset terms are listed in the ledger.
