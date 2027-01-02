import { useEffect, useState } from "react"
import { BuyPopUp } from "../components/BuyPopUp"
import { MakePopUp } from "../components/MakePopUp"
import { Plus } from "../components/Plus"
import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"
import { partsToBuy, partsToMake } from "../hardwareList"
import { waitFor } from "../loading"
import { loadPicture, picture } from "../pictures"

const parts = [...partsToBuy, ...partsToMake], MAKE = partsToBuy.length
/** The whole setup, and then one picture for each part, with only that part in it. */
const pictures = ["one-arm", ...parts.map((_, i) => `one-arm-${i + 1}`)]

export function OneArm() {
  const [lit, setLit] = useState<number | null>(null), [open, setOpen] = useState<number | null>(null)
  const light = (part: number) => ({ onPointerEnter: () => setLit(part), onPointerLeave: () => setLit(null) })
  const close = () => setOpen(null)

  useEffect(() => waitFor("oneArm", pictures.map(loadPicture)), [])

  const list = (title: string, from: number, to: number) => (
    <div className="parts">
      <h3>{title}</h3>
      <ol start={from + 1}>
        {parts.slice(from, to).map(({ id, kind, name, text }, i) => {
          const part = from + i
          return (
            <li key={id} data-on={part === lit || undefined} {...light(part)} onFocus={() => setLit(part)} onBlur={() => setLit(null)}>
              <span className="part-number" aria-hidden="true">{part + 1}</span>
              <div>
                <p className="part-kind">{kind}</p>
                <h4><button type="button" aria-haspopup="dialog" onClick={() => setOpen(part)}>{name}</button></h4>
                <p>{text}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )

  return (
    <Section id="one-arm" question="What’s in my pick?" title="One arm is enough" intro="Two arms are faster, and a liquid handler is more precise. This job needs neither." tint>
      <Reveal className="one-arm">
        {list("What I’d buy", 0, MAKE)}
        <div className="frame-box">
          <div className="parts-picture" data-lit={lit !== null || undefined}>
            {pictures.map((name, i) => (
              <img key={name} src={picture(name)} width="1280" height="1080" alt={i ? "" : "The one-arm setup, with its eight parts numbered"} data-on={i - 1 === lit || undefined} />
            ))}
            {parts.map(({ id, spot: [left, top] }, part) => (
              <button
                key={id}
                type="button"
                className="part-number"
                tabIndex={-1}
                aria-hidden="true"
                data-on={part === lit || undefined}
                style={{ left: `${left}%`, top: `${top}%` }}
                onClick={() => setOpen(part)}
                {...light(part)}
              >
                {part + 1}
              </button>
            ))}
          </div>
          <p className="view-3d" aria-hidden="true">Click any part to see it in 3D<Plus /></p>
          <i /><i /><i /><i />
        </div>
        {list("What I’d make", MAKE, parts.length)}
      </Reveal>
      {open !== null && (open < MAKE ? <BuyPopUp part={partsToBuy[open]} onClose={close} /> : <MakePopUp part={partsToMake[open - MAKE]} onClose={close} />)}
    </Section>
  )
}
