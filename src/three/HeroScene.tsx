import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'

/**
 * Abstract, original automotive sculpture: a chrome multi-spoke wheel with brake
 * disc and caliper, floating in a dark studio with moving light streaks.
 * `progress` (0..1) is driven by scroll (GSAP ScrollTrigger) for a camera dolly.
 */

export interface SceneProgress { current: number }

const SPOKES = 10

function Wheel({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)

  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e6e8eb', metalness: 1, roughness: 0.14 }), [])
  const darkMetal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: 0.9, roughness: 0.35 }), [])
  const rubber = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0c0d0f', metalness: 0.1, roughness: 0.75 }), [])
  const disc = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7d8188', metalness: 0.95, roughness: 0.45 }), [])
  const caliper = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c8102e', metalness: 0.3, roughness: 0.35 }), [])

  // Twin-spoke shape, extruded once and reused
  const spokeGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.07, 0.32)
    s.lineTo(0.07, 0.32)
    s.lineTo(0.16, 1.48)
    s.lineTo(-0.02, 1.48)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3 })
    g.translate(0, 0, -0.06)
    return g
  }, [])

  useFrame((_, dt) => {
    if (spin.current && !reduced) spin.current.rotation.z -= dt * 0.35
  })

  return (
    <group ref={group} rotation={[0, -0.55, 0]}>
      {/* brake disc + caliper do not rotate */}
      <mesh material={disc} position={[0, 0, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.18, 1.18, 0.08, 96]} />
      </mesh>
      <mesh material={caliper} position={[0.86, 0.62, -0.2]} rotation={[0, 0, -0.62]}>
        <boxGeometry args={[0.36, 0.72, 0.26]} />
      </mesh>
      <group ref={spin}>
        {/* tyre */}
        <mesh material={rubber}>
          <torusGeometry args={[1.86, 0.36, 48, 160]} />
        </mesh>
        {/* rim lip */}
        <mesh material={chrome} position={[0, 0, 0.06]}>
          <torusGeometry args={[1.56, 0.07, 24, 160]} />
        </mesh>
        <mesh material={darkMetal} position={[0, 0, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.52, 1.52, 0.3, 96, 1, true]} />
        </mesh>
        {/* spokes */}
        {Array.from({ length: SPOKES }).map((_, i) => (
          <mesh key={i} geometry={spokeGeo} material={i % 2 ? chrome : darkMetal} rotation={[0, 0, (i / SPOKES) * Math.PI * 2]} position={[0, 0, 0.02]} />
        ))}
        {/* hub */}
        <mesh material={chrome} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.06]}>
          <cylinderGeometry args={[0.36, 0.42, 0.2, 48]} />
        </mesh>
        <mesh material={darkMetal} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.18]}>
          <cylinderGeometry args={[0.16, 0.16, 0.06, 32]} />
        </mesh>
      </group>
    </group>
  )
}

/** Horizontal light streaks flowing past – a sense of speed */
function Streaks({ count, reduced }: { count: number; reduced: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(
    () => Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * 30,
      y: (Math.random() - 0.5) * 7,
      z: -3 - Math.random() * 8,
      len: 0.6 + Math.random() * 2.4,
      speed: 2 + Math.random() * 5,
    })),
    [count],
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame((_, dt) => {
    const m = ref.current
    if (!m) return
    data.forEach((d, i) => {
      if (!reduced) {
        d.x += d.speed * dt
        if (d.x > 15) d.x = -15
      }
      dummy.position.set(d.x, d.y, d.z)
      dummy.scale.set(d.len, 0.012, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color="#cfd3d8" transparent opacity={0.35} depthWrite={false} />
    </instancedMesh>
  )
}

function Rig({ progress, reduced }: { progress: SceneProgress; reduced: boolean }) {
  const target = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, pointer }, dt) => {
    const p = progress.current
    // mouse-responsive depth + scroll dolly
    const mx = reduced ? 0 : pointer.x
    const my = reduced ? 0 : pointer.y
    target.set(mx * 0.6, 0.15 + my * 0.35 + p * 1.2, 7.2 - p * 2.4)
    camera.position.lerp(target, Math.min(1, dt * 2.2))
    camera.lookAt(0, p * 0.6, 0)
  })
  return null
}

export default function HeroScene({ progress, reduced, mobile }: { progress: SceneProgress; reduced: boolean; mobile: boolean }) {
  const [dpr, setDpr] = useState(mobile ? 1.25 : 1.75)
  return (
    <Canvas
      dpr={dpr}
      frameloop={reduced ? 'demand' : 'always'}
      camera={{ position: [0, 0.15, 7.2], fov: 34 }}
      gl={{ antialias: !mobile, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <group position={mobile ? [0.35, 1.15, 0] : [2.15, 0.1, 0]} scale={mobile ? 0.5 : 0.8}>
        <Wheel reduced={reduced} />
      </group>
      <Streaks count={mobile ? 24 : 60} reduced={reduced} />
      <ContactShadows position={mobile ? [0.35, -0.1, 0] : [2.15, -1.85, 0]} opacity={0.65} scale={9} blur={2.6} far={3} resolution={mobile ? 256 : 512} frames={1} />
      <ambientLight intensity={0.15} />
      <spotLight position={[4, 6, 5]} angle={0.4} penumbra={1} intensity={60} color="#ffffff" />
      <pointLight position={[-4, -1, 2]} intensity={8} color="#c8102e" distance={9} />
      {/* Studio lighting built from light panels – no external HDR file needed */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4} position={[0, 4, -2]} scale={[12, 1.2, 1]} />
        <Lightformer form="rect" intensity={2.4} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[8, 0.5, 1]} />
        <Lightformer form="rect" intensity={2.4} position={[5, -1, 1]} rotation-y={-Math.PI / 2} scale={[8, 0.4, 1]} />
        <Lightformer form="ring" intensity={1.2} position={[0, 0, 6]} scale={3} />
      </Environment>
      <Rig progress={progress} reduced={reduced} />
    </Canvas>
  )
}
