"""Word-aligned captions: maps the display text onto Whisper word timings -> subtitles.srt + captions.json for Remotion."""
import json, os, re, difflib
W = os.environ.get('REEL_WORK', '/opt/w'); HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../..')
nz = lambda s: re.sub(r'[^a-z0-9.]', '', s.lower().replace('meters', 'metres')).strip('.')
BREAKS = ["Imagine waking up tomorrow...|and discovering|Earth's gravity has doubled.", "Gravity would jump|from 9.81 to 19.62|metres per second squared.",
 "Your body wouldn't gain mass,|but your weight would double.|Even jumping 50 centimetres|would become just 25.", "Buildings would face twice|the gravitational loading.|Structures with insufficient|safety margins could fail.",
 "Deep underwater,|pressure would double|at the same depth.", "The atmosphere would become|more compressed,|with its scale height|approximately halved|if temperature stayed constant.",
 "Rockets would need|more thrust to lift off.|Escape velocity would increase|by approximately 41 percent.", "But here's the biggest question...|what if humans had evolved|on a planet with|twice Earth's gravity|from the beginning?"]
caps = []
for l in json.load(open(f'{W}/vo/meta.json')):
    D = l['text'].split(); H = l['words']; t = [None] * len(D)
    for a, b, n in difflib.SequenceMatcher(None, [nz(x) for x in D], [nz(h[0]) for h in H], autojunk=False).get_matching_blocks():
        for k in range(n): t[a + k] = [H[b + k][1], H[b + k][2]]
    for i in range(len(D)):
        if t[i] is None:
            lo = next((t[j][1] for j in range(i - 1, -1, -1) if t[j]), 0.); hi = next((t[j][0] for j in range(i + 1, len(D)) if t[j]), l['dur'])
            m = next((j for j in range(i, len(D)) if t[j]), len(D)); s = (hi - lo) / (m - i + 0.0001); t[i] = [lo, lo + max(s, .12)]
    w = [dict(w=D[i], s=round(l['start'] + t[i][0], 3), e=round(l['start'] + min(t[i][1], l['dur']), 3)) for i in range(len(D))]
    parts = BREAKS[l['i'] - 1].split('|'); assert ' '.join(parts) == l['text']; groups = []; i = 0
    for p in parts: n = len(p.split()); groups.append(w[i:i + n]); i += n
    for g in groups: caps.append(dict(s=max(g[0]['s'] - .04, 0), e=g[-1]['e'], words=g, line=l['i']))
for a, b in zip(caps, caps[1:]): a['e'] = round(min(b['s'], a['e'] + .30), 3)
caps[-1]['e'] = round(caps[-1]['e'] + .3, 3)
f = lambda t: '%02d:%02d:%02d,%03d' % (t // 3600, t // 60 % 60, t % 60, round(t % 1 * 1000) % 1000)
open(f'{OUT}/subtitles.srt', 'w').write('\n'.join(f"{i}\n{f(c['s'])} --> {f(c['e'])}\n{' '.join(q['w'] for q in c['words'])}\n" for i, c in enumerate(caps, 1)))
json.dump(caps, open(f'{HERE}/../remotion/src/captions.json', 'w'), indent=0)
