# how.brief media skill

An agent workflow for narrated, vertical 3D explainers. AI assists with research, scripting and scene iteration. Three.js and Playwright turn the timeline into rendered frames. FFmpeg mixes, encodes and measures the finished media. The coffee case study used local Kokoro narration and runs with bundled narration, without paid API calls.

[how.brief on Instagram](https://www.instagram.com/how.brief/) · [Agent skill](SKILL.md) · [Reviewer checks](https://github.com/mahmoud0x01/render-qc)

## Coffee & Sleep

[![Coffee reel preview](case-study/coffee/demo/poster.jpg)](https://github.com/mahmoud0x01/howbrief-media-skill/raw/refs/heads/main/case-study/coffee/demo/coffee-excerpt.mp4)

[Watch the 10-second excerpt](https://github.com/mahmoud0x01/howbrief-media-skill/raw/refs/heads/main/case-study/coffee/demo/coffee-excerpt.mp4) · [Rebuild the reel](case-study/coffee/README.md) · [Run evidence](case-study/coffee/demo/original-qc.json)

The 50-second export contains 1,500 decoded frames at 1080 × 1920 and 30 fps. It uses H.264 with BT.709 tags and 48 kHz stereo AAC. The encoded output measured −14.24 LUFS integrated and −1.43 dBTP. The visual scene uses sourced glTF props and caffeine receptor geometry derived from a deposited structure.

To use the skill, clone the repo and point your agent at [SKILL.md](SKILL.md), or place the checkout under a skills directory of your agent client. See the [Agent Skills specification](https://agentskills.io/specification) for the portable format.
