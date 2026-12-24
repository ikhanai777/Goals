import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { World } from '@/types'
import { Mat, Move, Swarm, TAU, Torus, Wire, circle, rnd, type V3 } from '@/three/kit'
import { gearShape } from '@/visuals/models'
import { NOISE } from './sky'

const STYLE: Record<string, { s: number; a: string; b: string; c: string }> = {
  science: { s: 0, a: '#1d4a94', b: '#8ec5ff', c: '#e8f4ff' }, engineering: { s: 1, a: '#4b2c22', b: '#c9774a', c: '#ffd2ae' }, business: { s: 2, a: '#4a3a12', b: '#c79f45', c: '#ffeab8' }, mind: { s: 3, a: '#33174f', b: '#a56be0', c: '#f0d4ff' },
  technology: { s: 4, a: '#08302f', b: '#1f7f78', c: '#a8fff0' }, nature: { s: 5, a: '#0f3d63', b: '#4f9a55', c: '#e9ffe6' }, history: { s: 6, a: '#5a2620', b: '#c8786c', c: '#ffdccf' }, mathematics: { s: 7, a: '#1c2468', b: '#6673e0', c: '#e4e8ff' },
}
function Surface({ id, r, low }: { id: string; r: number; low: boolean }) {
  const y = STYLE[id], mat = useMemo(() => new THREE.ShaderMaterial({
    defines: { OCT: low ? 3 : 5 }, uniforms: { A: { value: new THREE.Color(y.a) }, B: { value: new THREE.Color(y.b) }, C: { value: new THREE.Color(y.c) }, t: { value: 0 } },
    vertexShader: 'varying vec3 p,n,v;void main(){p=normalize(position);n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform vec3 A,B,C;uniform float t;varying vec3 p,n,v;${NOISE}
    float line(float x,float w){float f=abs(fract(x)-.5);return smoothstep(.5-w,.5,f);}
    void main(){float k,glow=0.,spec=.25;
    ${[
      'float q=fbm(p*2.2+vec3(t*.02));k=fbm(vec3(p.x*1.4,p.y*7.+q*2.6,p.z*1.4)+q);k=smoothstep(.18,.82,k);float st=smoothstep(.10,.0,length(vec2(p.y+.28,(atan(p.z,p.x)-.8)*.5)));k=mix(k,1.,st*.8);',
      'vec2 g=vec2(atan(p.z,p.x)*3.8197,asin(p.y)*5.);vec2 id=floor(g);float e=max(line(g.x+floor(g.y)*.5,.05),line(g.y,.05));float hh=h31(vec3(floor(g.x+id.y*.5),id.y,2.));k=.22+.55*hh*fbm(p*7.)+.25*hh;k*=1.-e*.75;glow=step(.86,hh)*.5*(1.-e);spec=.7;',
      'float q=fbm(p*2.1+4.);float l=q*13.;k=floor(l)/13.*1.15;k+=line(l,.12)*.26;spec=.6;',
      'float q=fbm(p*2.6);float rd=abs(fbm(p*4.6+q*2.4)-.47)*5.;k=smoothstep(.0,.9,rd)*.72+.08;glow=smoothstep(.16,.0,rd)*.45*(.6+.4*sin(t*1.2+p.y*9.));',
      'vec2 g=vec2(atan(p.z,p.x)*6.3662,asin(p.y)*9.);vec2 id=floor(g);float hh=h31(vec3(id,5.));float e=hh<.5?line(g.x,.07):line(g.y,.07);k=.12+.3*fbm(p*3.)+.2*hh;glow=e*.55*step(.25,h31(vec3(id,9.)))+step(.93,hh)*.7*(.5+.5*sin(t*2.+hh*90.));spec=.6;',
      'float q=fbm(p*2.4+1.7);k=smoothstep(.485,.52,q)*(.42+.5*fbm(p*8.));float ice=smoothstep(.80,.92,abs(p.y)+.12*fbm(p*6.));float cl=smoothstep(.52,.74,fbm(vec3(p.x*2.6+t*.02,p.y*4.6,p.z*2.6)+q));k=max(k,ice);k=mix(k,1.,cl*.72);spec=.5*(1.-step(.05,k));',
      'float q=fbm(p*3.);float l=p.y*7.+q*2.4;k=.25+.45*h31(vec3(floor(l),1.,1.))+.25*fbm(p*9.);k*=.75+.25*smoothstep(.0,.15,fract(l));float cr=smoothstep(.62,.7,fbm(p*4.+8.));k=mix(k,.1,cr*.6);',
      'vec3 a=p*5.5;float w=sin(a.x*2.)*cos(a.y*2.)+sin(a.y*2.)*cos(a.z*2.)+sin(a.z*2.)*cos(a.x*2.);float c=abs(w);k=.25+.3*smoothstep(-1.5,1.5,w);glow=smoothstep(.13,.0,c)*.55;spec=.5;',
    ][y.s]}
    vec3 col=k<.5?mix(A,B,k*2.):mix(B,C,(k-.5)*2.);vec3 N=normalize(n),L=normalize(vec3(-.55,.62,.62));float d=dot(N,L);
    float lit=smoothstep(-.28,1.,d);float f=pow(1.-max(0.,dot(N,normalize(v))),3.);
    vec3 o=col*(.045+1.12*lit)+C*glow*(.35+.65*lit);o+=spec*pow(max(0.,dot(reflect(-L,N),normalize(v))),26.)*.5;o+=mix(B,C,.35)*f*(.18+.95*lit);
    gl_FragColor=vec4(o,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
  }), [id, low])
  useEffect(() => () => mat.dispose(), [mat])
  useFrame((_, dt) => { mat.uniforms.t.value += Math.min(dt, 0.05) })
  return <mesh material={mat}><sphereGeometry args={[r, low ? 48 : 80, low ? 32 : 56]} /></mesh>
}
function Atmosphere({ color, r }: { color: string; r: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;varying vec3 n,v;void main(){float f=max(0.,dot(normalize(-n),normalize(v)));float l=smoothstep(-.5,.9,dot(normalize(n),normalize(vec3(-.55,.62,.3))));gl_FragColor=vec4(c,pow(f,3.2)*(.16+.75*l));}' }), [color])
  useEffect(() => () => mat.dispose(), [mat])
  return <mesh material={mat} scale={r * 1.16}><sphereGeometry args={[1, 48, 32]} /></mesh>
}

const GearRing = ({ c }: { c: string }) => {
  const g = useMemo(() => new THREE.ExtrudeGeometry(gearShape(44, 2.32), { depth: 0.12, bevelEnabled: false, curveSegments: 60 }), []), k = 2.7 / 2.64
  useEffect(() => () => g.dispose(), [g])
  return <group rotation={[1.32, 0.18, 0]}><Move f={(o, t) => { o.rotation.z = t * 0.12 }}><mesh geometry={g} scale={[k, k, 1]}><Mat c={c} metal={0.75} rough={0.35} /></mesh></Move></group>
}
/** Each world carries one structure that says what it is about. */
function Emblem({ id, c }: { id: string; c: string }) {
  switch (id) {
    case 'science': return <>{[0, 1, 2].map(k => <group key={k} rotation={[1.25, 0, (k * TAU) / 6]}><Wire pts={circle(2.35).map(([x, , z]) => [x, z * 0.42, 0] as V3)} c={c} o={0.55} w={1.2} /><Swarm n={2} glow f={(o, i, t) => { const a = t * (0.7 + k * 0.17) + i * Math.PI + k; o.x = Math.cos(a) * 2.35; o.y = Math.sin(a) * 0.99; o.s = 0.065; o.c.set('#fff') }} /></group>)}</>
    case 'engineering': return <GearRing c="#e0a27c" />
    case 'business': return <group rotation={[0.35, 0, 0.2]}><Swarm n={54} shape="cyl" metal={0.85} rough={0.25} f={(o, i, t) => { const a = (i / 54) * TAU + t * 0.07, h = 0.08 + 0.55 * (0.5 + 0.5 * Math.sin(i * 0.7 + 1)) * (0.4 + 0.6 * rnd(i)); o.x = Math.cos(a) * 2.2; o.z = Math.sin(a) * 2.2; o.y = -0.25 + h / 2; o.sx = o.sz = 0.085; o.sy = h; o.c.set(c) }} /></group>
    case 'mind': { const p = Array.from({ length: 46 }, (_, i): V3 => { const y = 1 - (2 * (i + 0.5)) / 46, r = Math.sqrt(1 - y * y), a = i * 2.4, q = 2.02 + rnd(i) * 0.3; return [Math.cos(a) * r * q, y * q, Math.sin(a) * r * q] }); const e: V3[][] = []; p.forEach((x, i) => { const n = p.map((y, j) => [Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]), j]).sort((a, b) => a[0] - b[0]); for (const [, j] of n.slice(1, 3)) if (j > i) e.push([x, p[j]]) }); return <Move f={(g, t) => { g.rotation.y = t * 0.08 }}>{e.map((x, i) => <Wire key={i} pts={x} c={c} o={0.35} w={1} />)}<Swarm n={46} glow f={(o, i, t) => { [o.x, o.y, o.z] = p[i]; o.s = 0.035 + 0.035 * Math.max(0, Math.sin(t * 1.6 + i * 1.7)) ** 6; o.c.set('#f3ddff') }} /></Move> }
    case 'technology': return <>{[0.5, -0.7, 1.5].map((r, k) => <group key={k} rotation={[r, 0, k * 0.9]}><Wire pts={circle(2.05 + k * 0.13)} c={c} o={0.35} w={1} /><Swarm n={7} shape="box" glow f={(o, i, t) => { const a = t * (0.35 - k * 0.09) + (i / 7) * TAU; o.x = Math.cos(a) * (2.05 + k * 0.13); o.z = Math.sin(a) * (2.05 + k * 0.13); o.ry = -a; o.s = 0.055; o.sz = 2; o.c.set('#d6fff8') }} /></group>)}</>
    case 'nature': return <group rotation={[0.25, 0, -0.3]}><Swarm n={70} shape="cone" f={(o, i, t) => { const a = rnd(i) * TAU + t * (0.16 + rnd(i, 1) * 0.05), r = 2.1 + rnd(i, 2) * 0.35; o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = (rnd(i, 3) - 0.5) * 0.4 + Math.sin(t + i) * 0.04; o.rx = Math.PI / 2; o.rz = a; o.sx = 0.03; o.sz = 0.014; o.sy = 0.11; o.c.set('#dcf7d8') }} /></group>
    case 'history': return <group rotation={[0.28, 0.4, 0.1]}><Swarm n={36} shape="cyl" rough={0.9} f={(o, i, t) => { const a = (i / 36) * TAU + t * 0.045; o.x = Math.cos(a) * 2.2; o.z = Math.sin(a) * 2.2; o.sx = o.sz = 0.06; o.sy = 0.44; o.c.set('#ffd9cc') }} /><Torus p={[0, 0.25, 0]} r={[Math.PI / 2, 0, 0]} a={2.2} b={0.055} c="#f0b8aa" rough={0.9} /><Torus p={[0, -0.25, 0]} r={[Math.PI / 2, 0, 0]} a={2.2} b={0.055} c="#f0b8aa" rough={0.9} /></group>
    default: return <><Move f={(g, t) => { g.rotation.set(t * 0.06, t * 0.09, 0) }}><mesh><icosahedronGeometry args={[2.3, 0]} /><meshBasicMaterial color={c} wireframe transparent opacity={0.55} /></mesh></Move><Move f={(g, t) => { g.rotation.set(-t * 0.05, t * 0.07, 0.4) }}><mesh><dodecahedronGeometry args={[2.02, 0]} /><meshBasicMaterial color="#fff" wireframe transparent opacity={0.13} /></mesh></Move></>
  }
}
export function Planet({ world, r, low, onClick, onHover }: { world: World; r: number; low: boolean; onClick?: () => void; onHover?: (h: boolean) => void }) {
  return (
    <group scale={r / 1.55}>
      <mesh onClick={e => { e.stopPropagation(); if (e.delta < 6) onClick?.() }} onPointerOver={e => { e.stopPropagation(); onHover?.(true); document.body.style.cursor = onClick ? 'pointer' : '' }} onPointerOut={() => { onHover?.(false); document.body.style.cursor = '' }}><sphereGeometry args={[2.05, 16, 12]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      <Move f={(g, t) => { g.rotation.y = t * 0.05 }}><Surface id={world.id} r={1.55} low={low} /></Move><Atmosphere color={world.color} r={1.55} /><Emblem id={world.id} c={world.color} />
    </group>
  )
}
