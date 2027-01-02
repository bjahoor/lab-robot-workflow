import { useState } from "react"
import type { PartToBuy } from "../hardwareList"
import { PopUp } from "./PopUp"
import { Viewer } from "./Viewer"

const fit = () => ({ width: 0.84, height: 0.86 })

/** Why I'd buy a part, and how it compares to the others. */
export function BuyPopUp({ part: { id, name, lead, why, catch: drawback, product, rivals }, onClose }: { part: PartToBuy; onClose: () => void }) {
  const [sizes, setSizes] = useState(true)
  const counted = !!product.papers
  return (
    <PopUp label={name} className="buy-popup" onClose={onClose} head={<div><h2>{name}</h2><p>{lead}</p></div>}>
      <div className="buy-body">
        <Viewer id={id} name={name} sizes={sizes} onSizes={setSizes} fit={fit} />
        <section className="buy-why">
          <h3>Why I’d pick it</h3>
          <ul>{why.map(([title, text]) => <li key={title}><b>{title}</b>{text}</li>)}</ul>
          <table>
            <thead><tr><th scope="col"><h3>How it compares</h3></th>{counted && <th scope="col">Papers</th>}<th scope="col">Price</th></tr></thead>
            <tbody>
              {[{ ...product, reason: "", runnerUp: false }, ...rivals].map(({ name, url, price, papers, reason, runnerUp }, i) => (
                <tr key={name} aria-current={i === 0 || undefined}>
                  <th scope="row">
                    <a className="text-link" href={url} target="_blank" rel="noopener">{name}<span className="sr-only"> (opens in a new tab)</span></a>
                    {i === 0 && <span className="method ink">My pick</span>}
                    {runnerUp && <span className="method">Runner-up</span>}
                    {reason && <p>{reason}</p>}
                  </th>
                  {counted && <td>{papers}</td>}
                  <td>{price}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {counted && <p className="buy-source">Papers: robot-learning papers since 2025 that mention this arm or others in its family, rounded.</p>}
        </section>
        <section className="buy-catch"><h3>The catch</h3><p>{drawback}</p></section>
      </div>
    </PopUp>
  )
}
