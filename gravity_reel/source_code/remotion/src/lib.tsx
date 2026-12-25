import React from 'react';
import {AbsoluteFill, Easing, OffthreadVideo, continueRender, delayRender, interpolate, staticFile, useCurrentFrame} from 'remotion';

// ---------- type ----------
const faces: [string, string, FontFaceDescriptors][] = [
  ['Archivo', 'archivo.woff2', {weight: '100 900', stretch: '62% 125%'}],
  ['Plex', 'ibm-plex-mono-latin-500-normal.woff2', {weight: '500'}],
  ['Plex', 'ibm-plex-mono-latin-600-normal.woff2', {weight: '600'}],
  ['Stix', 'stix-two-text-latin-500-normal.woff2', {weight: '500'}],
  ['Stix', 'stix-two-text-latin-500-italic.woff2', {weight: '500', style: 'italic'}],
];
const h = delayRender('fonts');
Promise.all(faces.map(([n, f, d]) => new FontFace(n, `url(${staticFile('fonts/' + f)})`, d).load().then((x) => document.fonts.add(x)))).then(() => continueRender(h));

export const C = {ice: '#eaf4ff', blue: '#58b4ff', amber: '#ff9a45', red: '#ff5a3c', dim: 'rgba(214,232,255,.78)', ink: 'rgba(3,8,20,'};
export const shadow = '0 2px 22px rgba(0,6,20,.75), 0 0 3px rgba(0,6,20,.8)';
export const FPS = 30;
export const useT = () => useCurrentFrame() / FPS;                    // seconds inside the current Sequence
export const ramp = (t: number, a: number, b: number, from = 0, to = 1, e = Easing.bezier(0.2, 0.7, 0.2, 1)) =>
  interpolate(t, [a, b], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
/** same quintic as ease() in the shaders, so overlays move in lock-step with the plates */
export const quint = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };

// ---------- the shader camera, mirrored so labels track the 3D ----------
type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
export const cam = (ro: V, ta: V, roll: number, f: number) => {
  const w = norm(sub(ta, ro)), u = norm(cross(w, [Math.sin(roll), Math.cos(roll), 0])), v = cross(u, w);
  return {
    project: (p: V) => { const d = sub(p, ro), z = dot(d, w); return {x: 540 + (960 * f * dot(d, u)) / z, y: 960 - (960 * f * dot(d, v)) / z}; },
    /** closest approach of the pixel's view ray to the origin (planet centre) */
    impact: (x: number, y: number) => { const px = (x - 540) / 960, py = (960 - y) / 960; const r = norm([0, 1, 2].map((i) => px * u[i] + py * v[i] + f * w[i]) as V); return Math.hypot(...cross(ro, r)); },
  };
};

// ---------- building blocks ----------
export const Plate: React.FC<{src: string; punch?: number}> = ({src, punch = 0.035}) => {
  const f = useCurrentFrame(); const s = 1 + punch * Math.exp(-f / 5);
  return <AbsoluteFill style={{transform: `scale(${s})`}}><OffthreadVideo muted src={staticFile(`plates/${src}.mp4`)} style={{width: 1080, height: 1920}} /></AbsoluteFill>;
};
export const Scrim: React.FC<{top?: number; bottom?: number; a?: number}> = ({top = 0, bottom = 0, a = 0.6}) => (
  <AbsoluteFill style={{background: `linear-gradient(180deg, ${C.ink}${top ? a : 0}) 0px, ${C.ink}${top ? a * 0.8 : 0}) ${top * 0.55}px, ${C.ink}0) ${top}px, ${C.ink}0) ${1920 - bottom}px, ${C.ink}${bottom ? a : 0}) ${1920 - bottom * 0.55}px, ${C.ink}${bottom ? a : 0}) 1920px)`}} />
);
/** Words that behave as if they had weight: they drop, squash on contact and settle. g=2 lands twice as hard. */
export const Heavy: React.FC<{children: string; at: number; size: number; g?: number; drop?: number; weight?: number; width?: number; color?: string; track?: number}> = ({children, at, size, g = 1, drop = 90, weight = 800, width = 112, color = C.ice, track = -0.02}) => {
  const t = useT() - at; if (t < 0) return <div style={{height: size * 0.96}} />;
  const fall = 0.2 / Math.sqrt(g), k = Math.min(t / fall, 1), y = -drop * (1 - k * k), s = Math.max(t - fall, 0);
  const sq = 0.17 * g * Math.exp(-s * 8.5) * Math.cos(s * 21) * (t > fall ? 1 : 0);
  return <div style={{fontFamily: 'Archivo', fontWeight: weight, fontStretch: `${width}%`, fontSize: size, lineHeight: 0.96, letterSpacing: `${track}em`, color, textShadow: shadow, transformOrigin: '50% 100%', opacity: Math.min(1, t / 0.07), transform: `translateY(${y}px) scale(${1 + sq * 0.35},${1 - sq})`, whiteSpace: 'nowrap'}}>{children}</div>;
};
export const In: React.FC<{at: number; out?: number; children: React.ReactNode; style?: React.CSSProperties; dy?: number}> = ({at, out = 999, children, style, dy = 18}) => {
  const t = useT(); const o = ramp(t, at, at + 0.35) * ramp(t, out, out + 0.25, 1, 0); if (o <= 0) return null;
  return <div style={{position: 'absolute', opacity: o, transform: `translateY(${(1 - ramp(t, at, at + 0.45)) * dy}px)`, ...style}}>{children}</div>;
};
export const Label: React.FC<{children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties}> = ({children, size = 34, color = C.dim, style}) => (
  <div style={{fontFamily: 'Archivo', fontWeight: 600, fontStretch: '104%', fontSize: size, lineHeight: 1.2, color, textShadow: shadow, ...style}}>{children}</div>
);
export const Num: React.FC<{v: string; unit?: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties}> = ({v, unit, size = 92, color = C.ice, style}) => (
  <div style={{fontFamily: 'Archivo', fontWeight: 700, fontStretch: '100%', fontSize: size, lineHeight: 1, color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-.02em', textShadow: shadow, whiteSpace: 'nowrap', ...style}}>
    {v}{unit ? <span style={{fontSize: Math.max(size * 0.44, 36), fontWeight: 600, letterSpacing: 0, marginLeft: size * 0.13, opacity: 0.92}}>{unit}</span> : null}
  </div>
);
/** Equation set in STIX: <i> = variables (italic), upright = numerals/operators */
export const Eq: React.FC<{children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties}> = ({children, size = 64, color = C.ice, style}) => (
  <div style={{fontFamily: 'Stix', fontWeight: 500, fontSize: size, lineHeight: 1.1, color, textShadow: shadow, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '.24em', ...style}}>{children}</div>
);
export const Frac: React.FC<{n: React.ReactNode; d: React.ReactNode}> = ({n, d}) => (
  <span style={{display: 'inline-flex', flexDirection: 'column', alignItems: 'center', fontSize: '.86em', lineHeight: 1.12}}><span style={{padding: '0 .15em'}}>{n}</span><span style={{borderTop: '.05em solid currentColor', padding: '0 .15em'}}>{d}</span></span>
);
/** Force arrow; length is proportional to force. (x,y) = tail, dir = +1 down / -1 up */
export const Arrow: React.FC<{x: number; y: number; len: number; dir?: 1 | -1; color: string; w?: number; o?: number}> = ({x, y, len, dir = 1, color, w = 12, o = 1}) => {
  if (len < 4) return null; const hd = Math.min(w * 2.7, len), e = y + dir * len;
  return <g opacity={o} style={{filter: `drop-shadow(0 0 12px ${color})`}}><rect x={x - w / 2} y={dir > 0 ? y : e + hd * 0.9} width={w} height={Math.max(len - hd * 0.9, 0)} fill={color} /><path d={`M${x - w * 1.55} ${e - dir * hd}L${x + w * 1.55} ${e - dir * hd}L${x} ${e}Z`} fill={color} /></g>;
};
export const Svg: React.FC<{children: React.ReactNode}> = ({children}) => <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>{children}</svg>;
export const CX: React.CSSProperties = {left: 0, width: 1080, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'};
export const mix = (k: number) => { const a = [88, 180, 255], b = [255, 154, 69]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };
