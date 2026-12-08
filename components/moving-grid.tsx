"use client"

import type React from "react"
import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import type { TiltVector } from "@/hooks/use-device-tilt"

interface MovingGridProps {
  theme: "dark" | "light"
  tiltRef?: React.RefObject<TiltVector>
}

export function MovingGrid({ theme, tiltRef }: MovingGridProps) {
  const gridRef = useRef<THREE.GridHelper>(null)

  useFrame((state) => {
    const tilt = tiltRef?.current ?? { x: 0, y: 0 }

    // Smooth camera parallax driven by phone gyroscope or desktop cursor
    const targetCamX = tilt.x * 0.55
    const targetCamY = tilt.y * 0.35
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetCamX, 0.06)
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetCamY, 0.06)
    state.camera.lookAt(0, 0, 0)

    if (gridRef.current) {
      gridRef.current.position.x = Math.sin(state.clock.elapsedTime * 0.3) * 1 + tilt.x * 0.35
      gridRef.current.rotation.z = THREE.MathUtils.lerp(gridRef.current.rotation.z, -tilt.x * 0.06, 0.06)
    }
  })

  const { gridColor, centerColor } = useMemo(
    () => ({
      gridColor: theme === "dark" ? new THREE.Color(0x22cc66) : new THREE.Color(0xff7744),
      centerColor: theme === "dark" ? new THREE.Color(0x44ff88) : new THREE.Color(0xffaa66),
    }),
    [theme],
  )

  return (
    <gridHelper
      ref={gridRef}
      args={[50, 50, centerColor, gridColor]}
      position={[0, -2, -3]}
      material-opacity={0.25}
      material-transparent={true}
    />
  )
}
