import { useEffect, useState, type CSSProperties } from "react"
import { FeedTag, feedNames, feeds } from "../components/Feed"
import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"
import { SensePopUp } from "../components/SensePopUp"
import { waitFor } from "../loading"
import { loadPicture, picture } from "../pictures"
import { senses, type Feed, type Sense } from "../senseList"

const all = senses.flatMap(({ items }) => items)
const fed: Record<Feed, string> = { scripted: "the scripts", learned: "the learned skills", checks: "the skill checks" }

export function Perception() {
  const [open, setOpen] = useState<{ sense: Sense; group: string } | null>(null)
  const [picked, setPicked] = useState<Feed | null>(null), [over, setOver] = useState<Feed | null>(null)
  const [pointed, setPointed] = useState<Sense | null>(null)
  const lit = over ?? picked

  useEffect(() => waitFor("perception", all.map(({ picture }) => loadPicture(picture))), [])

  const filters = (
    <div className="sense-feeds" role="group" aria-label="Light up what feeds">
      <span>Feeds</span>
      {feeds.map((feed) => (
        <FeedTag key={feed} feed={feed} on={picked === feed} off={!!lit && lit !== feed} onPick={() => setPicked(picked === feed ? null : feed)} onPoint={(over) => setOver(over ? feed : null)} />
      ))}
    </div>
  )

  return (
    <Section
      id="perception"
      question="What does it need to sense?"
      title="Everything the robot perceives"
      intro={`These ${all.length} inputs feed the scripts and the learned skills.\nThey also tell the robot when each skill is done.`}
      aside={filters}
    >
      <Reveal>
        <div className="senses">
          {senses.map(({ group, items }) => (
            <section key={group} style={{ "--count": items.length } as CSSProperties}>
              <h3>{group}</h3>
              <ul>
                {items.map((sense) => {
                  const uses = feeds.filter((feed) => sense.gives[feed])
                  return (
                    <li key={sense.name}>
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        data-off={(lit && !sense.gives[lit]) || undefined}
                        onClick={() => setOpen({ sense, group })}
                        onPointerEnter={() => setPointed(sense)}
                        onPointerLeave={() => setPointed(null)}
                        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setPointed(sense) }}
                        onBlur={() => setPointed(null)}
                      >
                        <img src={picture(sense.picture)} width="880" height="660" alt="" />
                        <span className="sense-name">{sense.name}</span>
                        <span className="sense-marks">
                          <span className="sr-only">Feeds {uses.map((feed) => feedNames[feed]).join(", ")}</span>
                          {uses.map((feed) => <i key={feed} className={feed} />)}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
        <p className="sense-say">
          {pointed
            ? <><b>{pointed.name}.</b> {pointed.short}</>
            : lit
              ? `${all.filter(({ gives }) => gives[lit]).length} of the ${all.length} feed ${fed[lit]}.`
              : "Click any picture to see what it does and how it’s used."}
        </p>
        <p className="sense-still">Changing tools and moving to a vial don’t need a camera, because the tools and rack always sit in the same spot.</p>
      </Reveal>
      {open && <SensePopUp {...open} onClose={() => setOpen(null)} />}
    </Section>
  )
}
