"use client"

import { useEffect, useRef, useState, useCallback } from "react"

export interface TiltVector {
  x: number
  y: number
}

interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  requestPermission?: () => Promise<"granted" | "denied">
}

/**
 * Provides a zero-re-render ref ({ x, y } in [-1, 1]) driven by:
 * - Gyroscope / DeviceOrientation on touch devices (auto on Android, opt-in on iOS 13+)
 * - Pointer position parallax on desktop devices
 * Automatically respects prefers-reduced-motion.
 */
export function useDeviceTilt() {
  const tiltRef = useRef<TiltVector>({ x: 0, y: 0 })
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const [motionSupported, setMotionSupported] = useState(false)
  const [motionActive, setMotionActive] = useState(false)
  const [needsPermission, setNeedsPermission] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const coarseQuery = window.matchMedia("(pointer: coarse)")
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")

    const updateFlags = () => {
      setIsTouchDevice(coarseQuery.matches || navigator.maxTouchPoints > 0)
      setReducedMotion(motionQuery.matches)
    }
    updateFlags()

    coarseQuery.addEventListener("change", updateFlags)
    motionQuery.addEventListener("change", updateFlags)

    const hasOrientation = typeof window !== "undefined" && "DeviceOrientationEvent" in window
    setMotionSupported(hasOrientation)

    if (hasOrientation) {
      const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventiOS
      if (typeof ctor?.requestPermission === "function") {
        setNeedsPermission(true)
      } else if (coarseQuery.matches || navigator.maxTouchPoints > 0) {
        setMotionActive(true)
      }
    }

    return () => {
      coarseQuery.removeEventListener("change", updateFlags)
      motionQuery.removeEventListener("change", updateFlags)
    }
  }, [])

  // Desktop pointer parallax
  useEffect(() => {
    if (reducedMotion || isTouchDevice) return

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = -(e.clientY / window.innerHeight) * 2 + 1
      tiltRef.current = { x: nx, y: ny }
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true })
    return () => window.removeEventListener("pointermove", handlePointerMove)
  }, [isTouchDevice, reducedMotion])

  // Mobile gyroscope parallax
  useEffect(() => {
    if (reducedMotion || !motionActive) {
      if (isTouchDevice) tiltRef.current = { x: 0, y: 0 }
      return
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return
      // gamma: left/right tilt [-90, 90]; beta: front/back tilt around natural ~45deg hold
      const x = Math.max(-1, Math.min(1, e.gamma / 30))
      const y = Math.max(-1, Math.min(1, (e.beta - 45) / 30))
      tiltRef.current = { x, y: -y }
    }

    window.addEventListener("deviceorientation", handleOrientation, { passive: true })
    return () => window.removeEventListener("deviceorientation", handleOrientation)
  }, [motionActive, reducedMotion, isTouchDevice])

  const toggleMotion = useCallback(async () => {
    if (motionActive) {
      setMotionActive(false)
      tiltRef.current = { x: 0, y: 0 }
      return
    }

    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventiOS
    if (typeof ctor?.requestPermission === "function") {
      try {
        const res = await ctor.requestPermission()
        if (res === "granted") {
          setNeedsPermission(false)
          setMotionActive(true)
        }
      } catch {
        // User dismissed or browser blocked permission
      }
    } else {
      setMotionActive(true)
    }
  }, [motionActive])

  return {
    tiltRef,
    isTouchDevice,
    motionSupported: isTouchDevice && motionSupported && !reducedMotion,
    motionActive,
    needsPermission,
    toggleMotion,
  }
}
