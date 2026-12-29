import { Theme } from "@astryxdesign/core/theme"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"
import { Header } from "./components/Header"
import { Reveal } from "./components/Reveal"
import { Opening } from "./sections/Opening"
import { theme } from "./theme"

// Placeholders. Each one becomes its own file in sections/.
const upcoming = [
  { id: "skills", label: "Skills" },
  { id: "full-run", label: "Full run" },
  { id: "failures", label: "Failures" },
  { id: "choices", label: "Choices" },
]

export function App() {
  return (
    <Theme theme={theme} mode="light">
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>
          <a className="skip" href="#main">Skip to content</a>
          <Header links={upcoming} />
          <main id="main">
            <Opening />
            {upcoming.map(({ id, label }, i) => (
              <section key={id} id={id} className={i % 2 ? "section" : "section tint"}>
                <div className="content">
                  <Reveal>
                    <h2>{label}</h2>
                    <p className="intro">Coming soon.</p>
                  </Reveal>
                </div>
              </section>
            ))}
          </main>
        </MotionConfig>
      </LazyMotion>
    </Theme>
  )
}
