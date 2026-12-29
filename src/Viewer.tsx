import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { makeMachine } from './machine'
import type { Part } from './search'

export type ViewProps = {
  selected: Part
  select: (part: Part) => void
  exploded: boolean
  zoom: number
  reset: number
  onReady: () => void
  pin: RefObject<HTMLDivElement | null>
}
const explodedPoints: Record<Part, [number, number, number]> = {
  head: [-0.18, 0.85, -0.16],
  feed: [0, 0.15, 1.04],
  control: [0.88, 0.19, -0.55],
  sensor: [-1.08, 0.55, 0.09],
  all: [0, -0.43, 0],
}
const targets: Record<Part, [number, number, number]> = {
  head: [0.62, 3.58, 0.61],
  sensor: [-1.98, 2.4, 0.35],
  control: [2.08, 3.18, -0.1],
  feed: [1.72, 1.64, 1.17],
  all: [0, 2, 0],
}
const anchor = new T.Vector3()
const origin = new T.Vector3()
const point = new T.Vector3()
const highlight = new T.Color('#f38c11')
function World({ selected, select, exploded, zoom, reset, onReady, pin }: ViewProps) {
  const objects = useMemo(makeMachine, [])
  const { gl, camera, size, scene, invalidate } = useThree()
  const orbit = useRef<OrbitControls | null>(null)
  const factor = useRef(0)
  const angle = useRef(new T.Vector3(5.7, 6.65, 11.15))
  useEffect(() => {
    const env = new RoomEnvironment(),
      generator = new T.PMREMGenerator(gl)
    const texture = generator.fromScene(env, 0.025)
    scene.environment = texture.texture
    scene.environmentIntensity = 0.76
    env.dispose()
    generator.dispose()
    const controls = new OrbitControls(camera, gl.domElement)
    orbit.current = controls
    controls.target.set(0, 2, 0)
    controls.enableDamping = true
    controls.dampingFactor = 0.13
    controls.minPolarAngle = 0.28
    controls.maxPolarAngle = 1.55
    controls.enablePan = false
    controls.enableZoom = false
    controls.addEventListener('change', () => invalidate())
    controls.addEventListener('start', () => invalidate())
    controls.update()
    onReady()
    return () => {
      controls.dispose()
      texture.dispose()
      scene.environment = null
    }
  }, [gl, scene, camera, invalidate])
  useEffect(() => {
    camera.position.copy(angle.current)
    orbit.current?.update()
    invalidate()
  }, [reset])
  useEffect(() => {
    for (const [id, obj] of Object.entries(objects)) {
      for (const child of obj.children as T.Mesh[]) {
        const original = (child.userData.original ??= child.material)
        if (child.material !== original) (child.material as T.Material).dispose()
        if (id === selected && selected !== 'all' && original.isMeshStandardMaterial) {
          const m = original.clone() as T.MeshStandardMaterial
          m.emissive.copy(highlight)
          m.emissiveIntensity = 0.048
          child.material = m
        } else child.material = original
      }
    }
    invalidate()
  }, [selected, objects])
  useEffect(() => {
    invalidate()
  }, [zoom, exploded, size])
  useEffect(
    () => () => {
      for (const g of Object.values(objects))
        for (const m of g.children as T.Mesh[]) {
          m.geometry.dispose()
          const mat = m.material as T.MeshBasicMaterial
          mat.map?.dispose()
          mat.dispose()
          m.userData.original?.dispose()
        }
    },
    [objects],
  )
  useFrame((_, dt) => {
    orbit.current?.update()
    factor.current = T.MathUtils.damp(factor.current, Number(exploded), 6, Math.min(0.09, dt))
    const k = factor.current
    for (const id of Object.keys(objects) as Part[])
      objects[id].position.lerpVectors(origin, point.set(...explodedPoints[id]), k)
    const target = Math.min(size.width / 8.68, size.height / 6.38) * zoom * (1 - k * 0.117)
    const delta = target - camera.zoom
    camera.zoom =
      Math.abs(delta) < 0.05 ? target : T.MathUtils.damp(camera.zoom, target, 9, Math.min(0.09, dt))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (pin.current) {
      anchor
        .set(...targets[selected])
        .add(objects[selected].position)
        .project(camera)
      const px = ((anchor.x + 1) * size.width) / 2,
        py = ((1 - anchor.y) * size.height) / 2
      pin.current.style.left = px + 'px'
      pin.current.style.top = py + 'px'
      pin.current.dataset.flipped = px > size.width - 203 ? 'yes' : 'no'
      pin.current.dataset.down = py < 108 ? 'yes' : 'no'
    }
    if (Math.abs(delta) > 0.05 || Math.abs(k - Number(exploded)) > 0.001) invalidate()
  })
  return (
    <>
      <hemisphereLight args={['#fffaf2', '#a1b4d4', 0.85]} />
      <directionalLight position={[-5, 7, 4]} intensity={1.65} color="#fff6e1" />
      <directionalLight position={[4, 5, -7]} intensity={2.15} color="#b9d8ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <planeGeometry args={[8.9, 4.9]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader="varying vec2 tuv;void main(){tuv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
          fragmentShader="varying vec2 tuv;void main(){vec2 v=abs(tuv-.5)*2.;float a=1.-smoothstep(.12,1.,pow(v.x,3.)+pow(v.y,2.));gl_FragColor=vec4(.01,.016,.02,.70*a);}"
        />
      </mesh>
      {Object.entries(objects).map(([id, obj]) => (
        <primitive
          key={id}
          object={obj}
          onPointerOver={() => (gl.domElement.style.cursor = 'pointer')}
          onPointerOut={() => (gl.domElement.style.cursor = 'grab')}
          onClick={(e: { stopPropagation: () => void; delta: number }) => {
            e.stopPropagation()
            if (e.delta < 5) select(id as Part)
          }}
        />
      ))}
    </>
  )
}
export default function Viewer(props: ViewProps) {
  return (
    <Canvas
      orthographic
      frameloop="demand"
      dpr={[1, 1.65]}
      camera={{ position: [5.7, 6.65, 11.15], near: 0.1, far: 80, zoom: 92 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <World {...props} />
    </Canvas>
  )
}
