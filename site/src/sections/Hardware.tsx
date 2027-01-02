import { useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"
import { Plus } from "../components/Plus"
import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"
import { SetupPopUp } from "../components/SetupPopUp"
import { PICK, setups } from "../hardwareList"
import { waitFor } from "../loading"
import { loadPicture, picture } from "../pictures"

const looks = { Carries: "method ink", Pipettes: "method orange", "Tool stand": "method plain" }

export function Hardware() {
  const [open, setOpen] = useState<number | null>(null)
  const still = useReducedMotion() ?? false
  const names = setups.map((_, i) => `setup-${i + 1}${still ? "-still" : ""}`)

  // The pop-ups' 3D is fetched here too, so each one opens right away.
  useEffect(() => waitFor("hardware", [import("../scenes/ModelScene").then(({ armReady }) => armReady), ...names.map(loadPicture)]), [])

  return (
    <Section id="hardware" question="What does it run on?" title="Three ways I could set it up" intro="The skills come first, because they decide what the hardware must do. Click a setup to walk around it.">
      <Reveal>
        <ul className="setups">
          {setups.map(({ id, name, text, good, bad, labels }, i) => (
            <li key={id} className={i === PICK ? "pick" : undefined}>
              <div className="setup-picture">
                <div>
                  <img src={picture(names[i])} width="760" height="620" alt="" />
                  {labels.map(({ left, top, names }) => (
                    <span key={names[0]} className="setup-label" style={{ left: `${left}%`, top: `${top}%` }}>
                      {names.map((label) => <span key={label} className={looks[label]}>{label}</span>)}
                    </span>
                  ))}
                </div>
                <p className="view-3d" aria-hidden="true">View in 3D<Plus /></p>
              </div>
              <div className="setup-text">
                <h3><button type="button" aria-haspopup="dialog" onClick={() => setOpen(i)}>{name}</button>{i === PICK && <span className="method ink">My pick</span>}</h3>
                <p>{text}</p>
                <ul>
                  <li><span className="sr-only">Good: </span>{good}</li>
                  <li className="bad"><span className="sr-only">Bad: </span>{bad}</li>
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
      {open !== null && <SetupPopUp first={open} onClose={() => setOpen(null)} />}
    </Section>
  )
}
