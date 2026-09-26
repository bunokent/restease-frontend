import * as React from "react"

type ScrollbarState = "idle" | "scrolling"

/**
 * Auto-hide scrollbar controller.
 *
 * - Adds `data-scrolling="true"` on the element while the user is scrolling
 *   or hovering, and removes it after a short idle delay.
 * - Uses the native `scrollend` event when available for precise detection,
 *   falling back to a debounced timer otherwise.
 * - Cleans up listeners and timers on unmount or element change.
 *
 * Usage:
 *   const ref = useAutoHideScrollbar<HTMLDivElement>()
 *   <div ref={ref} data-scrollbar="fancy" className="overflow-y-auto" />
 */
export function useAutoHideScrollbar<T extends HTMLElement>(
    idleDelay = 800,
) {
    const ref = React.useRef<T>(null)

    React.useEffect(() => {
        const el = ref.current
        if (!el) return

        let timer: ReturnType<typeof setTimeout> | null = null
        let state: ScrollbarState = "idle"

        const clearTimer = () => {
            if (timer !== null) {
                clearTimeout(timer)
                timer = null
            }
        }

        const setIdle = () => {
            state = "idle"
            el.removeAttribute("data-scrolling")
        }

        const setScrolling = () => {
            if (state === "scrolling") {
                // Already scrolling — just reset the idle timer.
                clearTimer()
            } else {
                state = "scrolling"
                el.setAttribute("data-scrolling", "true")
            }
        }

        const scheduleIdle = () => {
            clearTimer()
            timer = setTimeout(setIdle, idleDelay)
        }

        const onScroll = () => {
            setScrolling()
            scheduleIdle()
        }

        // `scrollend` is supported in modern Chromium + Firefox. When
        // available, it gives us an exact "scrolling stopped" signal and
        // avoids the timer entirely.
        const supportsScrollEnd =
            typeof window !== "undefined" && "onscrollend" in window

        const onScrollEnd = () => setIdle()

        el.addEventListener("scroll", onScroll, { passive: true })
        if (supportsScrollEnd) {
            el.addEventListener("scrollend", onScrollEnd, { passive: true })
        }

        return () => {
            el.removeEventListener("scroll", onScroll)
            if (supportsScrollEnd) {
                el.removeEventListener("scrollend", onScrollEnd)
            }
            clearTimer()
            // Reset attribute in case the element is reused.
            el.removeAttribute("data-scrolling")
        }
    }, [idleDelay])

    return ref
}