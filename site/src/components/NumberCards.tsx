import { Arrow } from "./Arrow"

export type NumberCard = { title: string; text: string; link: string; href: string }

/** Joined cards with a number and an orange line that grows across the top on hover. */
export function NumberCards({ cards }: { cards: readonly NumberCard[] }) {
  return (
    <div className="number-cards">
      {cards.map(({ title, text, link, href }, i) => (
        <article key={title}>
          <p className="number">{String(i + 1).padStart(2, "0")}</p>
          <h3>{title}</h3>
          <p className="card-text">{text}</p>
          <a className="go" href={href}><span className="text-link">{link}</span><Arrow /></a>
        </article>
      ))}
    </div>
  )
}
