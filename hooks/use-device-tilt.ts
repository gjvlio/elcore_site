"use client"

import { useEffect, useRef, useState, useCallback } from "react"

export interface TiltVector {
  x: number
  y: number
}

export type MotionStatus = "idle" | "needs-permission" | "active" | "denied" | "insecure" | "no-sensor"

interface DeviceOrientationEventiOS {
  requestPermission?: () => Promise<"granted" | "denied">
}

function getScreenAngle(): number {
  if (typeof window === "undefined") return 0
  if (window.screen?.orientation && typeof window.screen.orientation.angle === "number") {
    return window.screen.orientation.angle
  }
  const legacy = (window as unknown as { orientation?: number }).orientation
  return typeof legacy === "number" ? legacy : 0
}

/**
 * Provides a zero-re-render ref ({ x, y } in [-1, 1]) driven by:
 * - Gyroscope / DeviceOrientation on touch devices (auto-calibrated to holding posture,
 *   handling iOS 13+ requestPermission, screen rotation, and secure-context checks)
 * - Pointer position parallax on desktop devices
 * Automatically respects prefers-reduced-motion.
 */
export function useDeviceTilt() {
  const tiltRef = useRef<TiltVector>({ x: 0, y: 0 })
  const baselineRef = useRef<{ beta: number; gamma: number } | null>(null)
  const receivedSensorRef = useRef(false)

  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const [motionSupported, setMotionSupported] = useState(false)
  const [motionActive, setMotionActive] = useState(false)
  const [motionStatus, setMotionStatus] = useState<MotionStatus>("idle")
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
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
      if (!window.isSecureContext) {
        setMotionStatus("insecure")
      } else if (typeof ctor?.requestPermission === "function") {
        setMotionStatus("needs-permission")
      } else if (coarseQuery.matches || navigator.maxTouchPoints > 0) {
        setMotionActive(true)
        setMotionStatus("active")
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

  // Mobile gyroscope parallax with posture auto-calibration
  useEffect(() => {
    if (reducedMotion || !motionActive) {
      baselineRef.current = null
      receivedSensorRef.current = false
      if (isTouchDevice) tiltRef.current = { x: 0, y: 0 }
      return
    }

    baselineRef.current = null
    receivedSensorRef.current = false

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return

      // Calibrate to whatever angle the user is currently holding the phone
      if (!baselineRef.current) {
        baselineRef.current = { beta: e.beta, gamma: e.gamma }
      }

      if (!receivedSensorRef.current) {
        receivedSensorRef.current = true
        setMotionStatus("active")
        setStatusMessage(null)
      }

      const dGamma = e.gamma - baselineRef.current.gamma
      const dBeta = e.beta - baselineRef.current.beta

      // Map deltas according to portrait vs landscape screen orientation
      const angle = getScreenAngle()
      let rawX = dGamma
      let rawY = dBeta
      if (angle === 90) {
        rawX = dBeta
        rawY = -dGamma
      } else if (angle === -90 || angle === 270) {
        rawX = -dBeta
        rawY = dGamma
      } else if (angle === 180) {
        rawX = -dGamma
        rawY = -dBeta
      }

      // ~22 deg of comfortable wrist tilt reaches full parallax range
      const x = Math.max(-1, Math.min(1, rawX / 22))
      const y = Math.max(-1, Math.min(1, -rawY / 22))

      // Gently recenter baseline very slowly so posture changes stay natural
      baselineRef.current.gamma += dGamma * 0.004
      baselineRef.current.beta += dBeta * 0.004

      tiltRef.current = { x, y }
    }

    window.addEventListener("deviceorientation", handleOrientation, { passive: true })
    window.addEventListener("deviceorientationabsolute" as keyof WindowEventMap, handleOrientation as EventListener, {
      passive: true,
    })

    // Detect if the browser/device silently blocks orientation events
    const checkTimer = window.setTimeout(() => {
      if (!receivedSensorRef.current) {
        setMotionStatus("no-sensor")
        setStatusMessage("No motion sensor data — ensure HTTPS & Motion Access are enabled")
      }
    }, 1800)

    return () => {
      window.clearTimeout(checkTimer)
      window.removeEventListener("deviceorientation", handleOrientation)
      window.removeEventListener(
        "deviceorientationabsolute" as keyof WindowEventMap,
        handleOrientation as EventListener,
      )
    }
  }, [motionActive, reducedMotion, isTouchDevice])

  const toggleMotion = useCallback(async () => {
    if (motionActive) {
      setMotionActive(false)
      setStatusMessage(null)
      setMotionStatus("idle")
      tiltRef.current = { x: 0, y: 0 }
      return
    }

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setMotionStatus("insecure")
      setStatusMessage("3D Tilt requires HTTPS (works on the live site)")
      return
    }

    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventiOS
    if (typeof ctor?.requestPermission === "function") {
      try {
        const res = await ctor.requestPermission()
        if (res === "granted") {
          setStatusMessage(null)
          setMotionStatus("active")
          setMotionActive(true)
        } else {
          setMotionStatus("denied")
          setStatusMessage("Motion permission denied — reload or allow Motion Access in browser settings")
        }
      } catch {
        setMotionStatus("denied")
        setStatusMessage("Browser blocked motion permission — try opening in Safari over HTTPS")
      }
    } else {
      setStatusMessage(null)
      setMotionStatus("active")
      setMotionActive(true)
    }
  }, [motionActive])

  return {
    tiltRef,
    isTouchDevice,
    motionSupported: isTouchDevice && motionSupported && !reducedMotion,
    motionActive,
    motionStatus,
    statusMessage,
    reducedMotion,
    toggleMotion,
  }
}
