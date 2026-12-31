import { Theme } from "@astryxdesign/core/theme"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"
import { Footer } from "./components/Footer"
import { Header } from "./components/Header"
import { Chaining } from "./sections/Chaining"
import { Decisions } from "./sections/Decisions"
import { Example } from "./sections/Example"
import { Failures } from "./sections/Failures"
import { Hardware } from "./sections/Hardware"
import { Opening } from "./sections/Opening"
import { Perception } from "./sections/Perception"
import { Problem } from "./sections/Problem"
import { Skills } from "./sections/Skills"
import { theme } from "./theme"
import { useSmoothScroll } from "./useSmoothScroll"

const links = [
  { id: "problem", label: "Problem" },
  { id: "hardware", label: "Hardware" },
  { id: "skills", label: "Skills" },
  { id: "perception", label: "Perception" },
  { id: "chaining", label: "Chaining" },
  { id: "example", label: "Example" },
  { id: "failures", label: "Failures" },
  { id: "decisions", label: "Decisions" },
]

export function App() {
  useSmoothScroll()
  return (
    <Theme theme={theme} mode="light">
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>
          <a className="skip" href="#main">Skip to content</a>
          <Header links={links} />
          <main id="main">
            <Opening />
            <Problem />
            <Hardware />
            <Skills />
            <Perception />
            <Chaining />
            <Example />
            <Failures />
            <Decisions />
          </main>
          <Footer />
        </MotionConfig>
      </LazyMotion>
    </Theme>
  )
}
