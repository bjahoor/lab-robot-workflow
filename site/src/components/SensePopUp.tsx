import { Fragment } from "react"
import { picture } from "../pictures"
import type { Sense } from "../senseList"
import { skills } from "../skillList"
import { FeedTag, feeds } from "./Feed"
import { PopUp } from "./PopUp"

/** "Move the rack, draw liquid". */
const usedIn = (numbers: number[]) => {
  if (numbers.length === skills.length) return "Every skill"
  const names = numbers.map((number) => skills[number - 1].title).join(", ").toLowerCase()
  return names[0].toUpperCase() + names.slice(1)
}

/** One input: what it is, which skills use it, and what it gives the scripts, the learned skills and the skill checks. */
export function SensePopUp({ sense, group, onClose }: { sense: Sense; group: string; onClose: () => void }) {
  const { name, text, good, bad, main, gives, seen, ways } = sense
  const others = feeds.filter((feed) => gives[feed] && feed !== main)
  const readers = gives.checks ? "Scripts and skill checks read" : "Scripts read"
  return (
    <PopUp label={name} className="sense-popup" onClose={onClose} head={<div><p>{group}</p><h2>{name}</h2></div>}>
      <div className="sense-body">
        <img src={picture(sense.picture)} width="880" height="660" alt="" />
        <div className="sense-facts">
          <p>{text}</p>
          {ways && <dl className="sense-ways">{ways.map(([way, what]) => <Fragment key={way}><dt>{way}</dt><dd>{what}</dd></Fragment>)}</dl>}
          <dl>
            <dt>Used in</dt><dd>{usedIn(sense.skills)}</dd>
            <dt>Good</dt><dd>{good}</dd>
            <dt>Bad</dt><dd>{bad}</dd>
          </dl>
          <div className="sense-gives">
            {[{ title: "Matters most for", list: [main] }, { title: "Also used for", list: others }].map(({ title, list }) => list.length > 0 && (
              <Fragment key={title}>
                <h3>{title}</h3>
                {list.map((feed) => <Fragment key={feed}><FeedTag feed={feed} /><p>{gives[feed]}</p></Fragment>)}
              </Fragment>
            ))}
            {seen && <p className="sense-seen">{readers} this picture through vision code.</p>}
          </div>
        </div>
      </div>
    </PopUp>
  )
}
