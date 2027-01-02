import { useEffect, type RefObject } from "react"

const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]

/** Opens a pop-up when it is added. The page behind stays still, and only the sheet scrolls, when it doesn't fit. */
export function useDialog(dialog: RefObject<HTMLDialogElement>, sheet: RefObject<HTMLElement>) {
  useEffect(() => {
    const box = dialog.current
    if (!box.open) box.showModal()
    const hold = (event: Event) => {
      const fits = sheet.current.scrollHeight <= sheet.current.clientHeight
      if (fits || !sheet.current.contains(event.target as Node)) event.preventDefault()
    }
    const holdKeys = (event: KeyboardEvent) => { if (SCROLL_KEYS.includes(event.key)) hold(event) }
    box.addEventListener("wheel", hold, { passive: false })
    box.addEventListener("touchmove", hold, { passive: false })
    box.addEventListener("keydown", holdKeys)
    return () => {
      box.removeEventListener("wheel", hold)
      box.removeEventListener("touchmove", hold)
      box.removeEventListener("keydown", holdKeys)
    }
  }, [dialog, sheet])
}
