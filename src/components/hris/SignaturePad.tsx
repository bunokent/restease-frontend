import { useEffect, useRef, useState } from "react"
import type { PointerEvent as ReactPointerEvent } from "react"
import { Button } from "@/components/ui/button"
import { Eraser, PenLine } from "lucide-react"
import { cn } from "@/lib/utils"

interface SignaturePadProps {
  /** Existing signature as a PNG data URL (painted on mount). */
  value?: string | null
  /** Called with the PNG data URL after each stroke, or null when cleared. */
  onChange: (dataUrl: string | null) => void
  disabled?: boolean
  invalid?: boolean
  className?: string
}

/**
 * A dependency-free signature pad. It draws on a canvas (sized for the device
 * pixel ratio), reports the signature as a PNG data URL, and can be cleared.
 * The parent remounts it (key) when it needs a fresh pad.
 */
export function SignaturePad({
  value,
  onChange,
  disabled = false,
  invalid = false,
  className,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const drawing = useRef(false)
  const lastPoint = useRef<{ x: number; y: number } | null>(null)
  const initialValue = useRef(value ?? null)

  const [hasInk, setHasInk] = useState<boolean>(Boolean(value))

  // ── Size the canvas and paint the initial signature (mount only) ──
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    // Layout size (ignores the dialog's open-animation transform, which would
    // otherwise leave the canvas smaller than its container once it settles).
    const width = wrap.offsetWidth
    const height = wrap.offsetHeight

    canvas.width = Math.max(1, Math.floor(width * dpr))
    canvas.height = Math.max(1, Math.floor(height * dpr))
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`

    ctx.scale(dpr, dpr)
    ctx.lineWidth = 2
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#111827"

    const initial = initialValue.current
    if (initial) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, width, height)
      }
      img.src = initial
    }
  }, [])

  const pointFromEvent = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ) => {
    if (disabled) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    canvas.setPointerCapture(event.pointerId)
    drawing.current = true
    lastPoint.current = pointFromEvent(event)
  }

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ) => {
    if (!drawing.current || disabled) return
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx || !lastPoint.current) return

    const point = pointFromEvent(event)
    ctx.beginPath()
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
    lastPoint.current = point
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    drawing.current = false
    lastPoint.current = null

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    setHasInk(true)
    onChange(canvasRef.current?.toDataURL("image/png") ?? null)
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasInk(false)
    onChange(null)
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div
        ref={wrapRef}
        className={cn(
          "relative h-40 w-full overflow-hidden rounded-lg border bg-white",
          invalid && "border-red-400 ring-1 ring-red-300",
          disabled && "opacity-60"
        )}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full cursor-crosshair touch-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />

        {!hasInk && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <PenLine className="h-4 w-4" />
            Sign here
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Draw the employee's signature with the mouse or finger.
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="cursor-pointer text-muted-foreground"
          disabled={disabled || !hasInk}
          onClick={handleClear}
        >
          <Eraser className="mr-1.5 h-3.5 w-3.5" />
          Clear
        </Button>
      </div>
    </div>
  )
}

export default SignaturePad
