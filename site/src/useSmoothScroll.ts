import { useEffect } from "react"

// How quickly the page catches up with the wheel. Higher is snappier.
const speed = 6

/** True if something under the pointer, like a text box or the open menu, can scroll by itself. */
function scrollsInside(event: WheelEvent) {
  return event.composedPath().some((node) => {
    if (!(node instanceof HTMLElement) || node === document.body || node === document.documentElement) return false
    return node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY)
  })
}

/** Lets the page glide briefly after the wheel stops. Touch, keys and the scrollbar are left alone. */
export function useSmoothScroll() {
  useEffect(() => {
    const page = document.documentElement
    const still = matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    let last = 0
    let position = 0
    let target = 0

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    const step = (now: number) => {
      // Something else moved the page, so let it.
      if (Math.abs(window.scrollY - position) > 2) return stop()
      // A frame can be stamped slightly before the wheel event that started it.
      const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05)
      last = now
      position += (target - position) * (1 - Math.exp(-speed * seconds))
      const arrived = Math.abs(target - position) < 0.5
      if (arrived) position = target
      window.scrollTo({ top: position, behavior: "instant" })
      frame = arrived ? 0 : requestAnimationFrame(step)
    }

    const onWheel = (event: WheelEvent) => {
      const sideways = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)
      if (event.defaultPrevented || event.ctrlKey || sideways || still.matches || scrollsInside(event)) return
      if (getComputedStyle(page).overflowY === "hidden") return
      event.preventDefault()
      if (!frame) {
        position = target = window.scrollY
        last = performance.now()
        frame = requestAnimationFrame(step)
      }
      const unit = event.deltaMode === 1 ? 100 / 6 : event.deltaMode === 2 ? window.innerHeight : 1
      const end = page.scrollHeight - window.innerHeight
      target = Math.round(Math.max(0, Math.min(end, target + event.deltaY * unit)))
    }

    window.addEventListener("wheel", onWheel, { passive: false })
    for (const type of ["pointerdown", "keydown", "click"]) window.addEventListener(type, stop)
    return () => {
      stop()
      window.removeEventListener("wheel", onWheel)
      for (const type of ["pointerdown", "keydown", "click"]) window.removeEventListener(type, stop)
    }
  }, [])
}
