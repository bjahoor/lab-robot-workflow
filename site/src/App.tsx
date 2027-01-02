import { Theme } from "@astryxdesign/core/theme"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"
import { Band } from "./components/Band"
import { Footer } from "./components/Footer"
import { Header } from "./components/Header"
import { Chaining } from "./sections/Chaining"
import { Decisions } from "./sections/Decisions"
import { Example } from "./sections/Example"
import { Failures } from "./sections/Failures"
import { Hardware } from "./sections/Hardware"
import { Learned } from "./sections/Learned"
import { OneArm } from "./sections/OneArm"
import { Opening } from "./sections/Opening"
import { Perception } from "./sections/Perception"
import { Scripted } from "./sections/Scripted"
import { Skills } from "./sections/Skills"
import { Task } from "./sections/Task"
import { theme } from "./theme"
import { useSmoothScroll } from "./useSmoothScroll"

const links = [
  { id: "task", label: "Task" },
  { id: "skills", label: "Skills" },
  { id: "hardware", label: "Hardware", also: "one-arm" },
  { id: "perception", label: "Perception" },
  { id: "chaining", label: "Chaining" },
  { id: "scripted", label: "Scripted" },
  { id: "learned", label: "Learned" },
  { id: "failures", label: "Failures" },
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
            <Skills />
            <Band color="orange" label="From skills to hardware" statement="Now I know the six skills. What’s the least hardware that can do them all?" />
            <Hardware />
            <OneArm />
            <Band color="dark" label="From hardware to perception" statement="An arm can only repeat itself. To adapt, it has to see, feel and know." />
            <Perception />
            <Chaining />
            <Scripted />
            <Learned />
            <Failures />
            <Decisions />
            <Example />
          </main>
          <Footer />
        </MotionConfig>
      </LazyMotion>
    </Theme>
  )
}
