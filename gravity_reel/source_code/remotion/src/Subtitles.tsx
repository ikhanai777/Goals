import {useCurrentFrame} from 'remotion';
import caps from './captions.json';
import {C, FPS, ramp, shadow} from './lib';
export const Subtitles = () => {
  const t = useCurrentFrame() / FPS; const c = caps.find((q) => t >= q.s && t < q.e); if (!c) return null;
  return <div style={{position: 'absolute', left: 70, right: 70, top: 1490, textAlign: 'center', fontFamily: 'Archivo', fontWeight: 700, fontStretch: '102%', fontSize: 56, lineHeight: 1.14, letterSpacing: '-.005em', textShadow: '0 2px 18px rgba(0,4,16,.95), 0 0 4px rgba(0,4,16,.9), 0 0 40px rgba(0,4,16,.6)'}}>
    {c.words.map((w, i) => { const k = ramp(t, w.s - 0.06, w.s + 0.1); return <span key={i} style={{color: '#fff', opacity: 0.5 + 0.5 * k}}>{w.w}{i < c.words.length - 1 ? ' ' : ''}</span>; })}
  </div>;
};
