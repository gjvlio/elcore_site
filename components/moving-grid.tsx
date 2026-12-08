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

    // Responsive 3D camera parallax driven by phone gyroscope or desktop cursor
    const targetCamX = tilt.x * 1.45
    const targetCamY = tilt.y * 0.95
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetCamX, 0.1)
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetCamY, 0.1)
    state.camera.lookAt(tilt.x * 0.3, tilt.y * 0.2, 0)

    if (gridRef.current) {
      const targetX = Math.sin(state.clock.elapsedTime * 0.3) * 0.8 + tilt.x * 1.35
      gridRef.current.position.x = THREE.MathUtils.lerp(gridRef.current.position.x, targetX, 0.1)
      gridRef.current.rotation.z = THREE.MathUtils.lerp(gridRef.current.rotation.z, -tilt.x * 0.16, 0.1)
      gridRef.current.rotation.x = THREE.MathUtils.lerp(gridRef.current.rotation.x, tilt.y * 0.12, 0.1)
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
      material-opacity={0.32}
      material-transparent={true}
    />
  )
}
