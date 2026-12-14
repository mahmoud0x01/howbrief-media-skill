---
name: howbrief-media-skill
description: Plan, render, and quality-check narrated vertical explainer reels using an agent, an explicit shot timeline, Three.js, Playwright, local text-to-speech, and FFmpeg. Use for agent-assisted reel production or to reproduce the how.brief coffee case study.
---

# how.brief media workflow

Use the agent for the brief, evidence gathering, story beats, scene iteration and review. Use executable code for timing, frame capture, mix, encode and measured checks. The case study provides real inputs and a working Three.js renderer.

1. Define the duration, aspect ratio, target FPS, delivery audio limits and what the viewer should understand. Write scene, caption and narration timings before polishing motion.
2. Keep the shot clock authoritative. Preview the scene at arbitrary timestamps through `window.seek(seconds)`. Generate frame n at `start + n / fps`. Record the renderer and dependencies with the output.
3. For each narration clip, record its measured duration and intended slot. Shorten lines that overrun, then refresh captions and mix cues from the same timeline. Use available free agents and local TTS for generation. The included Kokoro WAVs let the coffee demo render without provider keys or model downloads.
4. Save any external factual sources and asset credits. Render representative frames around cut points and dense captions. Review the picture and sound together before committing to a full deliverable.
5. Mix narration and effects, encode and verify the actual delivered MP4. Run [Render QC](https://github.com/mahmoud0x01/render-qc) with the export profile. Fix failed measurements and rerun before sharing the deliverable.
6. Deliver the playable clip, source, timeline, captions and the QA report. Record which checks required human judgment. Stream timestamps can catch mux offsets. Use visual and listening review for content sync and intelligibility.

Read the [case study and reproduction commands](case-study/coffee/README.md) to reproduce the coffee reel. Use the same control and failure-fixture approach when adding a new delivery profile.
