"use client"

import { useMemo } from "react"
import { useThree } from "@react-three/fiber"
import * as THREE from "three"
import { useShapeLifecycle } from "./use-shape-lifecycle"

export interface Shape {
  id: number
  x: number
  y: number
  type: number
  isCapybara?: boolean
}

interface GeometricShapesProps {
  shapes: Shape[]
  theme: "dark" | "light"
}

function useShapeColor(theme: "dark" | "light") {
  return useMemo(
    () => (theme === "dark" ? new THREE.Color(0x55dd88) : new THREE.Color(0xff9955)),
    [theme],
  )
}

function CapybaraShape({
  shape,
  theme,
  position,
  baseScale,
}: {
  shape: Shape
  theme: "dark" | "light"
  position: [number, number, number]
  baseScale: number
}) {
  const groupRef = useShapeLifecycle<THREE.Group>((g) => {
    g.rotation.y += 0.012
  }, baseScale)

  const color = useShapeColor(theme)
  const mat = <meshStandardMaterial color={color} wireframe transparent opacity={0.34} />

  return (
    <group ref={groupRef} position={position}>
      {/* Body */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.2, 0.7, 0.8]} />
        {mat}
      </mesh>
      {/* Head */}
      <mesh position={[0.7, 0.1, 0]}>
        <boxGeometry args={[0.6, 0.5, 0.6]} />
        {mat}
      </mesh>
      {/* Ears */}
      <mesh position={[0.8, 0.4, -0.15]}>
        <tetrahedronGeometry args={[0.12]} />
        {mat}
      </mesh>
      <mesh position={[0.8, 0.4, 0.15]}>
        <tetrahedronGeometry args={[0.12]} />
        {mat}
      </mesh>
      {/* Legs */}
      {(
        [
          [-0.3, -0.5, -0.3],
          [-0.3, -0.5, 0.3],
          [0.3, -0.5, -0.3],
          [0.3, -0.5, 0.3],
        ] as const
      ).map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.2, 0.4, 0.2]} />
          {mat}
        </mesh>
      ))}
    </group>
  )
}

function AnimatedShape({
  shape,
  theme,
  position,
  baseScale,
}: {
  shape: Shape
  theme: "dark" | "light"
  position: [number, number, number]
  baseScale: number
}) {
  const meshRef = useShapeLifecycle<THREE.Mesh>((m) => {
    m.rotation.x += 0.018
    m.rotation.y += 0.02
  }, baseScale)

  const color = useShapeColor(theme)

  return (
    <mesh ref={meshRef} position={position}>
      {shape.type === 0 && <boxGeometry args={[0.7, 0.7, 0.7]} />}
      {shape.type === 1 && <tetrahedronGeometry args={[0.6]} />}
      {shape.type === 2 && <octahedronGeometry args={[0.6]} />}
      {shape.type === 3 && <torusGeometry args={[0.4, 0.15, 16, 32]} />}
      {shape.type === 4 && <icosahedronGeometry args={[0.5]} />}
      <meshStandardMaterial color={color} wireframe transparent opacity={0.34} />
    </mesh>
  )
}

export function GeometricShapes({ shapes, theme }: GeometricShapesProps) {
  const viewport = useThree((state) => state.viewport)
  // Scale shapes gently on narrow portrait phones so they stay crisp inside the frame
  const baseScale = viewport.width < 5.5 ? 0.68 : viewport.width < 8 ? 0.85 : 1

  return (
    <>
      {shapes.map((shape) => {
        const position: [number, number, number] = [
          shape.x * (viewport.width / 2),
          shape.y * (viewport.height / 2),
          0,
        ]
        return shape.isCapybara ? (
          <CapybaraShape key={shape.id} shape={shape} theme={theme} position={position} baseScale={baseScale} />
        ) : (
          <AnimatedShape key={shape.id} shape={shape} theme={theme} position={position} baseScale={baseScale} />
        )
      })}
    </>
  )
}
