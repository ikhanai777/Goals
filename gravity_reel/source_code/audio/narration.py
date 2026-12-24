"""Neural narration (Kokoro-82M, Apache-2.0): custom blend of two male voices, British English phonemes.
Fits each line to its scene, then aligns words with Whisper for subtitle timing and as an intelligibility check."""
import os, json, difflib, re, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
W = os.environ.get('REEL_WORK', '/opt/w')
# start (s), latest end (s), spoken text, displayed text
LINES = [
 (0.30, 4.95, "Imagine waking up tomorrow... and discovering Earth's gravity has doubled.", "Imagine waking up tomorrow... and discovering Earth's gravity has doubled."),
 (5.15, 10.95, "Gravity would jump from nine point eight one, to nineteen point six two metres per second squared.", "Gravity would jump from 9.81 to 19.62 metres per second squared."),
 (11.20, 18.85, "Your body wouldn't gain mass, but your weight would double. Even jumping fifty centimetres would become just twenty-five.", "Your body wouldn't gain mass, but your weight would double. Even jumping 50 centimetres would become just 25."),
 (19.25, 26.85, "Buildings would face twice the gravitational loading. Structures with insufficient safety margins could fail.", "Buildings would face twice the gravitational loading. Structures with insufficient safety margins could fail."),
 (28.75, 33.8, "Deep underwater, pressure would double at the same depth.", "Deep underwater, pressure would double at the same depth."),
 (34.20, 40.9, "The atmosphere would become more compressed, with its scale height approximately halved, if temperature stayed constant.", "The atmosphere would become more compressed, with its scale height approximately halved if temperature stayed constant."),
 (41.35, 48.9, "Rockets would need more thrust to lift off. Escape velocity would increase by approximately forty-one percent.", "Rockets would need more thrust to lift off. Escape velocity would increase by approximately 41 percent."),
 (49.35, 56.7, "But here's the biggest question... what if humans had evolved on a planet with twice Earth's gravity, from the beginning?", "But here's the biggest question... what if humans had evolved on a planet with twice Earth's gravity from the beginning?"),
]
if __name__ == '__main__':
    k = Kokoro(f'{W}/dl/kokoro.onnx', f'{W}/dl/voices.bin')
    voice = (.42 * k.get_voice_style('bm_george') + .58 * k.get_voice_style('am_onyx')).astype(np.float32)
    from faster_whisper import WhisperModel
    wm = WhisperModel('base.en', device='cpu', compute_type='int8'); meta = []
    for i, (t0, t1, say, show) in enumerate(LINES, 1):
        sp = .94
        for _ in range(6):
            a, sr = k.create(say, voice=voice, speed=sp, lang='en-gb'); e = np.abs(a) > .004
            a = a[max(0, e.argmax() - 200): len(a) - e[::-1].argmax() + 1200]
            if len(a) / sr <= t1 - t0: break
            sp *= max(len(a) / sr / (t1 - t0), 1.01) * 1.005
        sf.write(f'{W}/vo/line{i}.wav', a, sr)
        words = [w for s in wm.transcribe(resample_poly(a, 2, 3).astype(np.float32), word_timestamps=True)[0] for w in s.words]
        meta.append(dict(i=i, start=t0, dur=round(len(a) / sr, 3), speed=round(sp, 3), text=show, say=say, heard=''.join(w.word for w in words).strip(), words=[[w.word.strip(), round(w.start, 2), round(w.end, 2)] for w in words]))
        print(i, meta[-1]['dur'], meta[-1]['speed'], '|', meta[-1]['heard'], flush=True)
    json.dump(meta, open(f'{W}/vo/meta.json', 'w'), indent=1)
