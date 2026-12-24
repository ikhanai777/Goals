import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { rnd } from '@/three/kit'

export const NOISE = /* glsl */ `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`

/** Nebula painted once into a cube map, so it costs nothing per frame. */
export function Nebula() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const rt = new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.1, 10, rt)
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, defines: { OCT: 5 }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;${NOISE}
      void main(){vec3 p=normalize(d);float w=fbm(p*1.6+3.);float n=fbm(p*2.3+w*1.7);float band=exp(-pow((p.y+.18*p.x+.1)*2.1,2.));
      vec3 c=mix(vec3(.0045,.0075,.021),vec3(.010,.016,.045),smoothstep(.2,.8,n));
      float m=smoothstep(.46,.86,n)*band;
      c+=m*mix(vec3(.030,.055,.16),vec3(.12,.040,.13),smoothstep(.35,.65,w));
      c+=smoothstep(.62,.95,fbm(p*3.4+9.))*band*vec3(.09,.055,.035);
      c*=1.-.45*smoothstep(.5,.8,fbm(p*4.+20.))*band;
      gl_FragColor=vec4(c,1.);}` })
    const m = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), mat), s = new THREE.Scene(); s.add(m)
    cam.update(gl, s); scene.background = rt.texture
    m.geometry.dispose(); mat.dispose()
    return () => { scene.background = null; rt.dispose() }
  }, [gl, scene])
  return null
}
export function Stars({ n = 2600, still }: { n?: number; still?: boolean }) {
  const ref = useRef<THREE.Points>(null!)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), C = new THREE.Color()
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * rnd(i), r = Math.sqrt(1 - y * y), a = rnd(i, 1) * Math.PI * 2, d = 45 + rnd(i, 2) * 40, m = rnd(i, 3) ** 6
      p.set([Math.cos(a) * r * d, y * d, Math.sin(a) * r * d], i * 3); C.set(['#cfdcff', '#ffffff', '#ffe9cf', '#dccfff'][i % 4]).multiplyScalar(0.35 + 0.65 * m + rnd(i, 4) * 0.25); c.set([C.r, C.g, C.b], i * 3); s[i] = 0.9 + m * 3.2
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('size', new THREE.BufferAttribute(s, 1)); return g
  }, [n])
  const mat = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { k: { value: 1 } }, vertexShader: 'attribute float size;varying vec3 c;uniform float k;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*k*(60./-m.z)*1.1;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.05,d));}' }), [])
  const dpr = useThree(s => s.viewport.dpr); mat.uniforms.k.value = dpr
  useEffect(() => () => { geo.dispose(); mat.dispose() }, [geo, mat])
  useFrame((_, dt) => { if (!still) ref.current.rotation.y += Math.min(dt, 0.05) * 0.003 })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}
/** Soft additive light, used for the core and halos. */
export function Glow({ color, size, strength = 1, position }: { color: string; size: number; strength?: number; position?: [number, number, number] }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, k: { value: strength }, s: { value: size } }, vertexShader: 'uniform float s;varying vec2 u;void main(){u=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*s;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 u;void main(){float d=length(u);float a=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(c*a*k,a);}' }), [color, size, strength])
  useEffect(() => () => mat.dispose(), [mat])
  return <mesh position={position} material={mat} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>
}
