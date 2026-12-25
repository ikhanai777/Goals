import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Arrow, C, CX, Eq, Frac, Heavy, In, Label, Num, Plate, Scrim, Svg, cam, mix, quint, ramp, useT} from './lib';

export const Hook = () => {
  const t = useT();
  return <AbsoluteFill><Plate src="s1" punch={0} /><Scrim top={820} a={0.5 * ramp(t, 1.5, 3.2)} />
    <div style={{position: 'absolute', top: 232, ...CX}}>
      <Heavy at={-0.3} size={78} weight={700} width={104}>WHAT IF EARTH’S</Heavy>
      <Heavy at={-0.3} size={176} weight={850} width={108}>GRAVITY</Heavy>
      <Heavy at={0.32} size={162} g={2} weight={900} width={112} color={C.blue}>DOUBLED</Heavy>
      <Heavy at={1.15} drop={-46} size={78} weight={700} width={104}>TOMORROW?</Heavy>
    </div></AbsoluteFill>;
};

export const Physics = () => {
  const t = useT(), k = quint(2.2, 3.5, t), g = 9.81 * (1 + k);
  return <AbsoluteFill><Plate src="s2" /><Scrim top={520} bottom={820} a={0.62} />
    <div style={{position: 'absolute', left: 190, top: 1150, width: 700, height: 340, opacity: ramp(t, 0.9, 1.3), background: 'radial-gradient(closest-side, rgba(2,5,14,.93) 0%, rgba(2,5,14,.86) 45%, rgba(2,5,14,0) 100%)'}} />
    <In at={0.15} style={{top: 205, ...CX}}><Label size={38}>Surface gravity</Label></In>
    <In at={0.2} style={{top: 252, ...CX}}><Num size={150} color={mix(k)} v={g.toFixed(2)} unit={<>m/s<sup style={{fontSize: '.62em', lineHeight: 0}}>2</sup></>} style={{transform: `scale(${1 + 0.09 * Math.exp(-Math.max(t - 3.5, 0) * 6) * (t > 3.5 ? 1 : 0)})`}} /></In>
    <In at={0.9} style={{top: 1222, ...CX}}><Eq size={78}><i>g</i> = <Frac n={<><i>G</i><span style={{color: mix(k)}}>{k > 0.5 ? '(2' : ''}<i>M</i>{k > 0.5 ? ')' : ''}</span></>} d={<><i>R</i><sup style={{fontSize: '.6em', lineHeight: 0}}>2</sup></>} /></Eq></In>
    <In at={3.6} style={{top: 1412, ...CX}}><Label size={35}>Hypothetical: twice the mass, same radius</Label></In>
  </AbsoluteFill>;
};

// Ballistics identical to blender/s3_jump.py
const V0 = Math.sqrt(2 * 9.81 * 0.5), SLOW = 3.2, T0 = 3.9, GY = 1400, PPM = 400;
const height = (t: number, g: number) => { const u = (t - T0) / SLOW; return u <= 0 || u >= (2 * V0) / g ? 0 : V0 * u - (g * u * u) / 2; };
const Side: React.FC<{x0: number; g: number}> = ({x0, g}) => {
  const t = useT(), two = g > 10, k = two ? quint(0.8, 1.7, t) : 0, col = two ? mix(k) : C.blue, hh = height(t, g), apexT = T0 + (V0 / g) * SLOW, apex = (V0 * V0) / (2 * g), best = t >= apexT ? apex : hh;
  const rx = x0 + 492, y = (m: number) => GY - m * PPM, on = ramp(t, 3.0, 3.5);
  return <>
    <div style={{position: 'absolute', left: x0, width: 540, top: 212, textAlign: 'center'}}>
      <Num size={104} color={col} v={two ? (1 + k).toFixed(k > 0 && k < 1 ? 1 : 0) : '1'} unit={<i style={{fontFamily: 'Stix', fontWeight: 500}}>g</i>} />
      <Label size={33} style={{marginTop: 4}}>{two ? 'Double gravity' : 'Normal gravity'}</Label>
    </div>
    <In at={0.45} out={3.15} style={{left: x0 + 48, width: 444, top: 408}}>
      {[['Mass', '70', 'kg', C.ice], ['Weight', Math.round(70 * 9.81 * (1 + k)).toLocaleString('en-US'), 'N', col]].map(([a, b, u, c]) => <div key={a} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '2px solid rgba(170,210,255,.28)', padding: '9px 0 10px'}}><Label size={33}>{a}</Label><Num size={52} v={b} unit={u} color={c} /></div>)}
    </In>
    {t > T0 ? <div style={{position: 'absolute', left: x0 + 26, top: y(best) - 92, opacity: ramp(t, T0, T0 + 0.15)}}><Num size={80} v={(best * 100).toFixed(0)} unit="cm" color={col} /></div> : null}
    <Svg><g opacity={on} stroke="rgba(214,232,255,.8)" strokeWidth={3}>
      <line x1={rx} x2={rx} y1={y(0)} y2={y(0.6)} />{[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={rx - (i % 5 ? 12 : 24)} x2={rx} y1={y(i / 10)} y2={y(i / 10)} />)}</g>
      {t > T0 ? <g><line x1={x0 + 26} x2={rx} y1={y(best)} y2={y(best)} stroke={col} strokeWidth={5} strokeDasharray={t >= apexT ? undefined : '14 10'} style={{filter: `drop-shadow(0 0 10px ${col})`}} /></g> : null}
      <Arrow x={x0 + 78} y={930} len={100 * (1 + k) * ramp(t, 0.5, 1)} color={col} w={14} o={ramp(t, 3.1, 3.4, 1, 0)} />
    </Svg></>;
};
export const Body = () => <AbsoluteFill><Plate src="s3" punch={0} /><Scrim top={760} a={0.42} /><Side x0={0} g={9.81} /><Side x0={540} g={19.62} />
  {[0, 540].map((x) => <In key={x} at={3.4} style={{top: 1424, left: x, width: 540, textAlign: 'center'}}><Label size={34} color={C.ice}>{x ? 'Shown in slow motion' : 'Same take-off speed'}</Label></In>)}</AbsoluteFill>;

export const City = () => {
  const t = useT(), k = quint(0.7, 1.7, t), a = ramp(t, 0.1, 0.5);
  return <AbsoluteFill><Plate src="s4a" /><Scrim top={620} a={0.55} />
    <In at={0.12} style={{top: 208, ...CX}}><Label size={38}>Gravitational load</Label><Num size={140} color={mix(k)} v={`×${(1 + k).toFixed(1)}`} style={{marginTop: 8}} /></In>
    <Svg>{[118, 330, 540, 752, 962].map((x, i) => <Arrow key={x} x={x} y={430 + (i % 2) * 30 + 8 * Math.sin(t * 5 + i)} len={92 * (1 + k) * a} color={mix(k)} w={15} o={0.95} />)}</Svg></AbsoluteFill>;
};

const Bar: React.FC<{name: string; cap: number; d: number; at: number}> = ({name, cap, d, at}) => {
  const over = d > cap, px = 212, c = over ? C.red : mix(Math.max(0, d - 1));
  return <In at={at} style={{position: 'relative', width: 900, marginBottom: 22}}><div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 7}}><Label size={34} color={C.ice}>{name}</Label><Label size={34} color={over ? C.red : C.blue}>{over ? 'Could fail' : 'Holds'}</Label></div>
    <div style={{position: 'relative', height: 26, background: 'rgba(160,205,255,.16)', width: 900}}><div style={{position: 'absolute', inset: 0, width: (d * 900) / 3, background: c, boxShadow: `0 0 22px ${c}`}} /><div style={{position: 'absolute', left: (cap * 900) / 3 - 3, top: -9, width: 6, height: 44, background: '#fff'}} /></div></In>;
};
export const Cutaway = () => {
  const t = useT(), d = 1 + quint(1.3, 2.5, t); // demand follows the plate's stress ramp
  return <AbsoluteFill><Plate src="s4b" /><Scrim top={440} bottom={900} a={0.72} />
    <In at={0.5} style={{top: 208, ...CX}}><Label size={38} color={C.ice}>Axial load in the columns</Label>
      <div style={{width: 560, height: 16, marginTop: 14, background: 'linear-gradient(90deg,#1450ff,#28d8f2 34%,#ff9e1c 67%,#ff2a10)'}} /><div style={{width: 560, display: 'flex', justifyContent: 'space-between', marginTop: 6}}><Label size={34}>Low</Label><Label size={34}>High</Label></div></In>
    <div style={{position: 'absolute', left: 90, top: 1212}}><Bar at={0.7} name="Generous safety margin" cap={2.6} d={d} /><Bar at={0.85} name="Insufficient safety margin" cap={1.6} d={d} /></div>
    <In at={1.0} style={{top: 1412, ...CX}}><Label size={33}>White line: load the structure can carry (illustrative)</Label></In></AbsoluteFill>;
};

export const Ocean = () => {
  const t = useT(), depth = interpolate(t, [1.25, 6.1], [0, 10900], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.45, 0.05, 0.35, 1)}), bar = (g: number) => (1025 * g * depth) / 1e5;
  const f = (v: number) => (Math.round(v / 10) * 10).toLocaleString('en-US'); const p1 = bar(9.81), p2 = bar(19.62), W = 900;
  return <AbsoluteFill><Plate src="s5" /><Scrim top={560} bottom={860} a={0.58 * ramp(t, 1.2, 2.2)} />
    <In at={1.45} style={{top: 208, ...CX}}><Label size={38}>Depth</Label><Num size={132} v={f(depth)} unit="m" style={{marginTop: 4}} /></In>
    <In at={1.75} style={{left: 90, width: W, top: 1190}}>
      {([['1', p1, C.blue], ['2', p2, C.amber]] as const).map(([n, p, c]) => <div key={n} style={{marginBottom: 14}}><div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}><Label size={38} color={C.ice}>Pressure at {n}<i style={{fontFamily: 'Stix', fontWeight: 500, marginLeft: 6}}>g</i></Label><Num size={64} v={`≈ ${f(p)}`} unit="bar" color={c} /></div><div style={{height: 16, marginTop: 4, width: Math.max((p / 2192) * W, 2), background: c, boxShadow: `0 0 20px ${c}`}} /></div>)}
    </In>
    <In at={2.6} style={{top: 1418, ...CX}}><Eq size={52}><i>P</i> = <i>ρ</i> <i style={{color: C.amber}}>g</i> <i>h</i></Eq></In></AbsoluteFill>;
};

export const Atmosphere = () => {
  const t = useT(), k = quint(2.0, 4.3, t), H = 0.064 - 0.032 * k, c = cam([0.1 - 0.02 * t, 1.02 + 0.012 * t, 1.85], [0.02, 1.035, 0], 0.13, 3.5);
  const yAt = (x: number, r: number) => { let lo = 100, hi = 1500; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; c.impact(x, m) > r ? (lo = m) : (hi = m); } return lo; };
  const x = 700, y0 = yAt(x, 1), y1 = yAt(x, 1 + H), a = ramp(t, 1.0, 1.5), col = mix(k), km = 8.5 * (1 - k / 2);
  return <AbsoluteFill><Plate src="s6" /><Scrim top={600} bottom={900} a={0.5} />
    <In at={0.3} style={{top: 208, ...CX}}><Label size={38}>Atmospheric scale height</Label><Num size={140} color={col} v={`≈ ${k > 0.995 ? '4.25' : km.toFixed(1)}`} unit="km" style={{marginTop: 4}} /></In>
    <In at={0.9} style={{top: 420, ...CX}}><Eq size={66}><i>H</i> = <Frac n={<><i>k</i><sub style={{fontSize: '.6em', lineHeight: 0}}>B</sub><i>T</i></>} d={<><i>m</i><i style={{color: col, marginLeft: 6}}>g</i></>} /></Eq></In>
    <Svg><g opacity={a} stroke={col} strokeWidth={6} style={{filter: `drop-shadow(0 0 10px ${col})`}}><line x1={x} x2={x} y1={y0} y2={y1} /><line x1={x - 20} x2={x + 20} y1={y0} y2={y0} /><line x1={x - 20} x2={x + 20} y1={y1} y2={y1} /></g></Svg>
    <div style={{position: 'absolute', left: x + 34, top: (y0 + y1) / 2 - 44, opacity: a}}><Eq size={76} color="#fff">{k > 0.95 ? '½ ' : ''}<i>H</i></Eq></div>
    <In at={3.5} style={{top: 590, ...CX}}><Label size={34}>Lines mark 1, 2 and 3 scale heights<br />Vertical scale exaggerated</Label></In></AbsoluteFill>;
};

export const Rocket = () => {
  const t = useT(), g2 = quint(0.5, 1.4, t), thrust = 1.5 * (1 + 0.6 * quint(3.2, 4.3, t)), tw = thrust / (1 + g2), up = tw >= 1, esc = ramp(t, 3.95, 4.35), v = 11.2 * (1 + (Math.SQRT2 - 1) * quint(4.2, 5.4, t)), col = up ? C.blue : C.amber;
  const L = 150, o = ramp(t, 0.5, 0.9) * (1 - esc);
  const col1: React.CSSProperties = {left: 630, width: 420, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}; // clear of the vehicle
  const G = () => <i style={{fontFamily: 'Stix', fontWeight: 500, marginLeft: 6}}>g</i>;
  return <AbsoluteFill><Plate src="s7" /><Scrim top={600} a={0.4} />
    <In at={0.2} out={3.95} style={{top: 214, ...col1}}><Label size={38}>Thrust ÷ weight<br />at {g2 > 0.5 ? 2 : 1}<G /></Label><Num size={136} color={t < 0.6 ? C.ice : col} v={tw.toFixed(2)} style={{marginTop: 8}} /></In>
    <In at={1.5} out={3.15} style={{top: 456, ...col1}}><Label size={39} color={C.amber}>Below 1:<br />stays on the pad</Label></In>
    <In at={3.3} out={3.95} style={{top: 456, ...col1}}><Label size={39} color={up ? C.blue : C.amber}>More thrust</Label></In>
    <In at={4.2} style={{top: 214, ...col1}}><Label size={38}>Escape velocity</Label><Num size={118} color={mix(quint(4.2, 5.4, t))} v={v.toFixed(1)} unit="km/s" style={{marginTop: 8}} /></In>
    <In at={4.6} style={{top: 404, ...col1}}><Eq size={58}><span><i>v</i><sub style={{fontSize: '.5em', lineHeight: 0}}>esc</sub></span> = <span>√<span style={{borderTop: '.05em solid currentColor', padding: '0 .08em'}}>2<i>g</i><i>R</i></span></span></Eq></In>
    <In at={5.2} style={{top: 492, ...col1}}><Num size={104} v="+41%" color={C.amber} /></In>
    <Svg><Arrow x={840} y={890} len={((L * thrust) / 1.5) * ramp(t, 0.5, 0.9)} dir={-1} color={C.blue} w={18} o={o} /><Arrow x={840} y={920} len={(L / 1.5) * (1 + g2) * ramp(t, 0.5, 0.9)} color={C.amber} w={18} o={o} /></Svg>
    <div style={{position: 'absolute', left: 740, width: 200, textAlign: 'center', top: 920 + (L / 1.5) * (1 + g2) + 10, opacity: o}}><Label size={36} color={C.amber}>Weight</Label></div>
    <div style={{position: 'absolute', left: 740, width: 200, textAlign: 'center', top: 890 - (L * thrust) / 1.5 - 54, opacity: o}}><Label size={36} color={C.blue}>Thrust</Label></div>
  </AbsoluteFill>;
};

export const Sunrise = () => <AbsoluteFill><Plate src="s8a" /></AbsoluteFill>;

export const Evolve = () => {
  const f = useCurrentFrame(), t = f / 30, k = quint(1.35, 3.05, t), Y1 = 1525 - 1.877 * 564.7, Y2 = 1525 - 1.437 * 564.7, y = Y1 + (Y2 - Y1) * k, END = 3.75, end = ramp(t, END, END + 0.4), lo = 1 - end;
  return <AbsoluteFill style={{opacity: ramp(t, 0, 0.45, 0, 1, Easing.linear)}}><Plate src="s8b" punch={0} /><Scrim top={760} bottom={560} a={0.35 + 0.4 * end} />
    <In at={0.5} out={END - 0.15} style={{top: 214, ...CX}}><Label size={40} color={C.ice}>Speculative: evolved at 2<i style={{fontFamily: 'Stix', fontWeight: 500, marginLeft: 6}}>g</i></Label></In>
    <Svg><g opacity={ramp(t, 0.6, 1.0) * lo}><line x1={140} x2={940} y1={Y1} y2={Y1} stroke={C.ice} strokeOpacity={0.75} strokeWidth={3} strokeDasharray="12 12" /><line x1={140} x2={940} y1={y} y2={y} stroke={C.amber} strokeWidth={5} opacity={k > 0.01 ? 1 : 0} /></g></Svg>
    <div style={{position: 'absolute', left: 140, top: Y1 - 50, opacity: ramp(t, 0.6, 1.0) * lo}}><Label size={33} color={C.ice}>Human today</Label></div>
    {[['Shorter', 1.95, 760, 780], ['Thicker bones', 2.35, 760, 1130], ['More muscle', 2.7, 74, 980]].map(([s, at, x, yy]) => <In key={s as string} at={(at as number) - 0.2} out={END - 0.15} style={{left: x as number, top: yy as number}}><Label size={36} color={C.ice}>{s}</Label></In>)}
    <div style={{position: 'absolute', top: 236, ...CX, opacity: t >= END ? 1 : 0}}>
      <Heavy at={END} size={104} weight={750} width={106}>WOULD WE</Heavy><Heavy at={END + 0.14} size={104} weight={750} width={106}>STILL LOOK</Heavy><Heavy at={END + 0.34} g={2} size={184} weight={900} width={110} color={C.amber}>HUMAN?</Heavy></div>
    <In at={5.0} style={{top: 1428, ...CX}}><Label size={62} color="#fff" style={{fontWeight: 800, lineHeight: 1.08}}>FOLLOW FOR MORE<br />IMPOSSIBLE SCIENCE.</Label></In></AbsoluteFill>;
};
