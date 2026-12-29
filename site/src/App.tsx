import { Theme } from "@astryxdesign/core/theme"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"
import { Footer } from "./components/Footer"
import { Header } from "./components/Header"
import { Cards } from "./sections/Cards"
import { Colors } from "./sections/Colors"
import { Forms } from "./sections/Forms"
import { Lists } from "./sections/Lists"
import { Opening } from "./sections/Opening"
import { Parts } from "./sections/Parts"
import { Points } from "./sections/Points"
import { Statement } from "./sections/Statement"
import { Type } from "./sections/Type"
import { theme } from "./theme"

// Every section below Opening is a placeholder that shows the page's elements in use.
const links = [
  { id: "colors", label: "Colors" },
  { id: "type", label: "Type" },
  { id: "parts", label: "Parts" },
  { id: "cards", label: "Cards" },
  { id: "lists", label: "Lists" },
  { id: "forms", label: "Forms" },
  { id: "points", label: "Points" },
]

export function App() {
  return (
    <Theme theme={theme} mode="light">
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>
          <a className="skip" href="#main">Skip to content</a>
          <Header links={links} />
          <main id="main">
            <Opening />
            <Colors />
            <Type />
            <Parts />
            <Cards />
            <Lists />
            <Forms />
            <Points />
            <Statement />
          </main>
          <Footer />
        </MotionConfig>
      </LazyMotion>
    </Theme>
  )
}
