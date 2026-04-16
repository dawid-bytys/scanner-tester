import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'

const MODIFIER_KEYS = new Set([
  'Alt',
  'AltGraph',
  'CapsLock',
  'Control',
  'Fn',
  'Meta',
  'NumLock',
  'ScrollLock',
  'Shift',
  'Symbol',
])

type UseScannerOptions = {
  enabled?: boolean
  minLength?: number
  maxInterKeyDelay?: number
  idleFinalizeDelay?: number
  ignoreWhenFocusedOnEditable?: boolean
}

export type ScannerResult = {
  id: number
  value: string
  hasTerminator: boolean
  terminatorKey: string | null
  startedAt: string
  completedAt: string
  durationMs: number
  characterCount: number
}

type ScannerState = {
  lastScan: ScannerResult | null
  currentValue: string
  isScanning: boolean
  scanCount: number
  reset: () => void
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export function useScanner({
  enabled = true,
  minLength = 3,
  maxInterKeyDelay = 45,
  idleFinalizeDelay = 90,
  ignoreWhenFocusedOnEditable = true,
}: UseScannerOptions = {}): ScannerState {
  const [lastScan, setLastScan] = useState<ScannerResult | null>(null)
  const [currentValue, setCurrentValue] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [scanCount, setScanCount] = useState(0)

  const bufferRef = useRef('')
  const startedAtRef = useRef<number | null>(null)
  const lastKeyAtRef = useRef<number | null>(null)
  const timeoutRef = useRef<number | null>(null)
  const nextScanIdRef = useRef(1)

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }, [])

  const clearBuffer = useCallback(() => {
    bufferRef.current = ''
    startedAtRef.current = null
    lastKeyAtRef.current = null
    setCurrentValue('')
    setIsScanning(false)
    clearTimer()
  }, [clearTimer])

  const finalizeScan = useEffectEvent((terminatorKey: string | null) => {
    const value = bufferRef.current

    if (value.length < minLength) {
      clearBuffer()
      return
    }

    const startedAt = startedAtRef.current ?? Date.now()
    const completedAt = Date.now()

    setLastScan({
      id: nextScanIdRef.current,
      value,
      hasTerminator: terminatorKey !== null,
      terminatorKey,
      startedAt: new Date(startedAt).toLocaleTimeString(),
      completedAt: new Date(completedAt).toLocaleTimeString(),
      durationMs: completedAt - startedAt,
      characterCount: value.length,
    })
    setScanCount((count) => count + 1)
    nextScanIdRef.current += 1
    clearBuffer()
  })

  const scheduleIdleFinalize = useEffectEvent(() => {
    clearTimer()
    timeoutRef.current = window.setTimeout(() => {
      finalizeScan(null)
    }, idleFinalizeDelay)
  })

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!enabled) {
      return
    }

    if (ignoreWhenFocusedOnEditable && isEditableTarget(event.target)) {
      return
    }

    const now = Date.now()
    const key = event.key
    const lastKeyAt = lastKeyAtRef.current
    const hasBuffer = bufferRef.current.length > 0
    const gap = lastKeyAt === null ? 0 : now - lastKeyAt
    const isPrintable = key.length === 1

    if (isPrintable) {
      if (hasBuffer && gap > maxInterKeyDelay) {
        finalizeScan(null)
      }

      if (bufferRef.current.length === 0) {
        startedAtRef.current = now
        setIsScanning(true)
      }

      bufferRef.current += key
      lastKeyAtRef.current = now
      setCurrentValue(bufferRef.current)
      scheduleIdleFinalize()
      return
    }

    if (!hasBuffer || MODIFIER_KEYS.has(key)) {
      return
    }

    if (gap > maxInterKeyDelay) {
      finalizeScan(null)
      return
    }

    lastKeyAtRef.current = now
    clearTimer()

    if (bufferRef.current.length >= minLength) {
      event.preventDefault()
      finalizeScan(key)
      return
    }

    clearBuffer()
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      handleKeyDown(event)
    }

    window.addEventListener('keydown', listener)

    return () => {
      window.removeEventListener('keydown', listener)
      clearTimer()
    }
  }, [clearTimer])

  return {
    lastScan,
    currentValue,
    isScanning,
    scanCount,
    reset: clearBuffer,
  }
}
