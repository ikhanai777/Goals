# What if Earth's gravity suddenly doubled?

A 60-second vertical science film for Instagram Reels. Every shot is original: there is no stock footage and no generative video.

| File | Contents |
|---|---|
| `final_reel.mp4` | Finished reel: 1080 × 1920, 30 fps, 60.0 s, H.264, stereo AAC |
| `voiceover_script.txt` | Narration as recorded, with timecodes |
| `subtitles.srt` | Captions timed to the narration (also burned into the video) |
| `storyboard.md` | Shot list, graphics and sound for all eight scenes |
| `source_code/` | Everything needed to rebuild the film |
| `assets/` | Textures, fonts and audio stems |

## How it was made

| Stage | Tool | Source |
|---|---|---|
| Earth, city, ocean, atmosphere, rocket, 2 *g* world | GLSL ray tracing and ray marching in headless Chromium (WebGL2), several sub-frames per frame for motion blur | `source_code/shaders`, `pipeline/render.js` |
| Humans | Blender 4.5 Cycles, MakeHuman/MPFB body and rig, procedural animation | `source_code/blender` |
| Type, equations, gauges, captions, edit | Remotion, React, TypeScript | `source_code/remotion` |
| Narration | Kokoro-82M neural text-to-speech, word-aligned with Whisper | `source_code/audio/narration.py`, `subtitles.py` |
| Music and sound effects | Synthesised from scratch in NumPy/SciPy, mastered to −14 LUFS | `source_code/audio/sound.py` |

**Differences from the preferred tools.** The environment shots use WebGL shaders directly instead of Three.js, because each one is a single full-screen shader. Blender is used only for the humans: the machine had no GPU, and a full Cycles render would have taken roughly 17 hours.

## The science

This is a hypothetical. The film assumes Earth's mass doubles while its radius stays the same.

| Claim | Basis |
|---|---|
| 9.81 → 19.62 m/s² | *g* = *GM*/*R*² with 2*M* |
| Mass unchanged, weight doubled | *W* = *mg*; 70 kg weighs 687 N, then 1,373 N |
| 50 cm jump becomes 25 cm | *h* = *v*²/2*g* at the same take-off speed, 3.13 m/s. The animation uses this equation, and the 50 cm peak was checked in the rendered pixels. |
| Pressure doubles at the same depth | *P* = *ρgh* with constant density 1,025 kg/m³: about 1,100 and 2,190 bar at 10,900 m. Seawater's slight compressibility is ignored. |
| Scale height halves | *H* = *k*ᴮ*T*/*mg* at constant temperature: about 8.5 and 4.25 km. The drawing exaggerates the vertical scale; the 2:1 ratio is exact. |
| Escape velocity +41% | *v* = √(2*gR*), so a factor of √2: 11.2 → 15.8 km/s |

Illustrative rather than measured:

- **Safety margins.** The two bars in scene 4 are examples, not data for real buildings.
- **Rocket thrust-to-weight.** 1.50 at 1 *g* is a typical value. At 2 *g* the same rocket has 0.75 and cannot lift off; it leaves the pad only after thrust is raised by 60%.
- **Gravity well.** A visual metaphor, not a simulation of spacetime.
- **The 2 *g* human.** Speculation, and labelled that way on screen. It depicts long-term evolution, separate from the immediate physical effects in scenes 2 to 7.

## Rebuild

```bash
source_code/pipeline/setup.sh     # downloads Blender, MPFB, the voice model and the human assets
source_code/pipeline/build.sh     # voice, sound, humans, plates, edit, master
```

This needs Linux x64, Node 22, Python 3.11 or later, FFmpeg and a Chromium that Playwright can launch. Set `CHROME` to a headless-shell binary and `REEL_WORK` to change the working folder. Allow about two hours on four CPU cores.

To preview one frame of a shot: `node source_code/pipeline/render.js s5 still=120`.

## Credits and licences

- **Cloud map and Milky Way:** [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0. **Attribution is required, so include it in the post caption.**
- **Earth day and night maps:** NASA Blue Marble and Black Marble, public domain.
- **Human body, skin, hair and suit:** MakeHuman community assets, CC0.
- **Voice model:** Kokoro-82M, Apache 2.0. The narrator is synthetic.
- **Fonts:** Archivo, IBM Plex Mono and STIX Two Text, SIL Open Font License.
- **Music and sound effects:** original to this project.

Remotion is free for individuals and small companies; larger companies need a [Remotion licence](https://www.remotion.dev/license).
