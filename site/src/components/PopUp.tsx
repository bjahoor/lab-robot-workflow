import { useRef, type ReactNode } from "react"
import { useDialog } from "../useDialog"

type Props = {
  /** What it is about, for screen readers. */
  label: string
  className: string
  /** Goes to the left of the close button. */
  head: ReactNode
  onClose: () => void
  children: ReactNode
}

/** A big sheet over the page. It opens when it is added. The X, Escape and a click outside close it. */
export function PopUp({ label, className, head, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null!), sheet = useRef<HTMLDivElement>(null!)
  useDialog(dialog, sheet)
  return (
    <dialog
      ref={dialog}
      className={`popup big ${className}`}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close() }}
    >
      <div ref={sheet} className="popup-sheet">
        <div className="popup-head">
          {head}
          <button type="button" aria-label="Close" onClick={() => dialog.current.close()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
