import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { OrbitControls as Controls } from 'three-stdlib'
import * as THREE from 'three'
import type { Part } from '@/types'
import { useUi } from '@/store/ui'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import { Icon } from '@/ui/Icon'
import { AutoQuality, Html, StageTime, type V3 } from './kit'

export const hasWebGL = (() => { let v: boolean | undefined; return () => (v ??= (() => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } })()) })()

function Clock({ time }: { time: { t: number } }) {
  const { paused, calm } = useUi()
  useFrame((_, dt) => { if (!paused) time.t += Math.min(dt, 0.05) * (calm ? 0.35 : 1) }, -1)
  return null
}
/** Local studio lighting; no image files are fetched. */
export function Lights({ low }: { low: boolean }) {
  return (
    <>
      <hemisphereLight args={['#c9d8ff', '#1a1838', low ? 1.5 : 0.7]} /><directionalLight position={[4, 6, 5]} intensity={low ? 2.2 : 1.5} color="#fff3e2" /><directionalLight position={[-6, 2, -4]} intensity={0.9} color="#8ea8ff" />
      {!low && <Environment resolution={128} frames={1}><color attach="background" args={['#10182f']} /><Lightformer position={[0, 5, 2]} rotation-x={-Math.PI / 2} scale={[8, 5, 1]} intensity={2.2} color="#e6edff" /><Lightformer position={[5, 1, 3]} rotation-y={-Math.PI / 2} scale={[5, 3, 1]} intensity={1.6} color="#ffe6cc" /><Lightformer position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[5, 3, 1]} intensity={1.4} color="#a9b8ff" /></Environment>}
    </>
  )
}
/** Frames the exhibit for any aspect ratio, with keyboard rotation and zoom. */
function Rig({ distance, focus, api, elevate }: { distance: number; focus: V3 | null; api: React.RefObject<{ key(k: string): boolean; home(): void } | null>; elevate: number }) {
  const ref = useRef<Controls>(null), { camera, size } = useThree(), user = useRef(false), calm = useUi(s => s.calm)
  const fit = distance * Math.max(1, 1.28 / (size.width / size.height)), want = useMemo(() => new THREE.Vector3(), [])
  const home = () => { user.current = false; const d = new THREE.Vector3(0.28, elevate, 1).normalize().multiplyScalar(fit); camera.position.copy(d); ref.current?.target.set(0, 0, 0); ref.current?.update() }
  useEffect(() => { if (!user.current) home() }, [fit])
  useEffect(() => {
    api.current = {
      home, key(k) {
        const c = ref.current; if (!c) return false
        const s = 0.14
        if (k === 'ArrowLeft') c.setAzimuthalAngle(c.getAzimuthalAngle() - s); else if (k === 'ArrowRight') c.setAzimuthalAngle(c.getAzimuthalAngle() + s)
        else if (k === 'ArrowUp') c.setPolarAngle(c.getPolarAngle() - s); else if (k === 'ArrowDown') c.setPolarAngle(c.getPolarAngle() + s)
        else if (k === '+' || k === '=' || k === '-') { const o = camera.position.clone().sub(c.target).multiplyScalar(k === '-' ? 1.12 : 0.89); if (o.length() > fit * 0.35 && o.length() < fit * 1.9) camera.position.copy(c.target).add(o) } else return false
        user.current = true; c.update(); return true
      },
    }
  })
  useFrame((_, dt) => {
    const c = ref.current; if (!c) return
    want.set(...(focus ?? [0, 0, 0])).multiplyScalar(focus ? 0.4 : 1)
    if (c.target.distanceTo(want) > 0.005) { c.target.lerp(want, calm ? 1 : 1 - Math.exp(-dt * 4)); c.update() }
  })
  return <OrbitControls ref={ref} makeDefault enablePan={false} minDistance={fit * 0.35} maxDistance={fit * 1.9} maxPolarAngle={Math.PI * 0.86} rotateSpeed={0.7} onStart={() => { user.current = true }} />
}

export interface MarkerProps { parts?: Part[]; mode?: 'names' | 'numbers' | 'off'; focus?: number | null; seen?: string[]; onPart?: (i: number) => void }
function Markers({ parts = [], mode = 'names', focus, seen = [], onPart }: MarkerProps) {
  if (mode === 'off') return null
  return <>{parts.map(([name, , p], i) => (
    <Html key={name} position={p} zIndexRange={[20, 10]}>
      <button type="button" className={`marker ${focus === i ? 'on' : ''} ${mode === 'names' && seen.includes(name) ? 'seen' : ''}`} onClick={() => onPart?.(i)} aria-label={mode === 'names' ? `Inspect ${name}` : `Marker ${i + 1}`}>
        <i>{i + 1}</i>{mode === 'names' && focus === i && <span>{name}</span>}
      </button>
    </Html>
  ))}</>
}

/** Reports loading to the page. Overlay elements inside a canvas fallback can outlive their parent. */
function Pending({ set }: { set: (v: boolean) => void }) { useEffect(() => { set(true); return () => set(false) }, []); return null }
export function Stage({ children, distance = 8.2, elevate = 0.42, label, controls, ...m }: MarkerProps & { children: ReactNode; distance?: number; elevate?: number; label: string; controls?: ReactNode }) {
  const quality = useUi(s => s.quality), paused = useUi(s => s.paused), set = useUi(s => s.set), time = useMemo(() => ({ t: 0 }), []), api = useRef<{ key(k: string): boolean; home(): void } | null>(null), [lost, setLost] = useState(false), [loading, setLoading] = useState(false)
  const low = quality === 'low', focus = m.focus != null && m.parts?.[m.focus] ? m.parts[m.focus][2] : null
  if (!hasWebGL() || lost) return (
    <div className="grid h-full place-items-center p-8 text-center"><div className="max-w-md"><h2 className="text-xl">{lost ? 'The 3D view was interrupted' : '3D is not available here'}</h2>
      <p className="mt-2 text-muted">{lost ? 'The graphics driver released this scene. Reload it to continue.' : 'This browser has WebGL switched off. Explanations, controls, charts and challenges all still work.'}</p>{lost && <button className="btn mt-4" onClick={() => setLost(false)}>Reload the scene</button>}</div></div>
  )
  return (
    <div className="stage relative h-full w-full" data-testid="stage">
      <div className="absolute inset-0" tabIndex={0} role="application" aria-label={`${label}. 3D view. Arrow keys rotate, plus and minus zoom.`} onKeyDown={e => { if (e.target === e.currentTarget && api.current?.key(e.key)) { e.preventDefault(); e.stopPropagation() } }}>
        <ErrorBoundary k={label}>
          <Canvas dpr={low ? 1 : [1, 1.75]} camera={{ fov: 42, near: 0.1, far: 120, position: [2, 4, 8] }} gl={{ antialias: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => { gl.toneMappingExposure = 1.08; gl.domElement.addEventListener('webglcontextlost', e => { if (gl.domElement.isConnected) { e.preventDefault(); setLost(true) } }) }}>
            <StageTime.Provider value={time}>
              <Clock time={time} /><AutoQuality /><Lights low={low} /><Rig distance={distance} focus={focus} api={api} elevate={elevate} />
              <Suspense fallback={<Pending set={setLoading} />}>{children}<Markers {...m} /></Suspense>
            </StageTime.Provider>
          </Canvas>
        </ErrorBoundary>
      </div>
      {loading && <p className="pointer-events-none absolute inset-0 grid place-items-center text-muted" role="status">Preparing the exhibit…</p>}
      <div className="absolute bottom-3 left-3 z-30 flex gap-2">
        <button className="btn glass btn-sm" onClick={() => set({ paused: !paused })} aria-label={paused ? 'Play motion' : 'Pause motion'}><Icon n={paused ? 'play' : 'pause'} s={18} /></button>
        <button className="btn glass btn-sm" onClick={() => api.current?.home()} aria-label="Reset the view"><Icon n="reset" s={18} /></button>{controls}
      </div>
    </div>
  )
}
