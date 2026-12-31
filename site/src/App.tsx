import { Theme } from "@astryxdesign/core/theme"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"
import { Footer } from "./components/Footer"
import { Header } from "./components/Header"
import { Breakdown } from "./sections/Breakdown"
import { Chaining } from "./sections/Chaining"
import { Decisions } from "./sections/Decisions"
import { Example } from "./sections/Example"
import { Failures } from "./sections/Failures"
import { Hardware } from "./sections/Hardware"
import { Opening } from "./sections/Opening"
import { Perception } from "./sections/Perception"
import { Skills } from "./sections/Skills"
import { Task } from "./sections/Task"
import { theme } from "./theme"
import { useSmoothScroll } from "./useSmoothScroll"

const links = [
  { id: "task", label: "Task" },
  { id: "breakdown", label: "Breakdown" },
  { id: "skills", label: "Skills" },
  { id: "chaining", label: "Chaining" },
  { id: "perception", label: "Perception" },
  { id: "failures", label: "Failures" },
  { id: "hardware", label: "Hardware" },
  { id: "decisions", label: "Decisions" },
  { id: "example", label: "Example" },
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
            <Task />
            <Breakdown />
            <Skills />
            <Chaining />
            <Perception />
            <Failures />
            <Hardware />
            <Decisions />
            <Example />
          </main>
          <Footer />
        </MotionConfig>
      </LazyMotion>
    </Theme>
  )
}
