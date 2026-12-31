import { Arrow } from "./Arrow"
import { Icon, type IconName } from "./Icon"

type FooterLink = { label: string; href: string; icon: IconName }

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Creator",
    links: [
      { label: "Portfolio", href: "https://bjahoor.github.io/", icon: "briefcase" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/bjahoor/", icon: "linkedin" },
    ],
  },
  {
    title: "Project",
    links: [{ label: "Code on GitHub", href: "https://github.com/bjahoor/lab-robot-workflow", icon: "github" }],
  },
]

const tools: FooterLink[] = [
  { label: "Claude Code", href: "https://claude.com/product/claude-code", icon: "claudeCode" },
  { label: "React", href: "https://react.dev", icon: "react" },
  { label: "TypeScript", href: "https://www.typescriptlang.org", icon: "typescript" },
  { label: "three.js", href: "https://threejs.org", icon: "three" },
  { label: "Motion", href: "https://motion.dev", icon: "motion" },
]

export function Footer() {
  return (
    <footer className="dark footer">
      <div className="content">
        <div className="footer-top">
          <div className="footer-about">
            <p className="footer-name">Robotic Sample Transfer Workflow</p>
            <p className="footer-note">A design exercise in automating lab work with robot learning.</p>
          </div>
          {columns.map(({ title, links }) => (
            <div key={title}>
              <h2 className="label plain">{title}</h2>
              <ul>
                {links.map(({ label, href, icon }) => <li key={label}><a href={href}><Icon name={icon} /> {label}</a></li>)}
                {title === "Project" && <li><a href="#top"><Arrow to="up" /> Back to top</a></li>}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="footer-end">
        <div className="content">
          <p>Designed and built by <a href="https://bjahoor.github.io/">Brandon Jahoor</a></p>
          <div className="footer-tools">
            <p>Built with</p>
            <ul>
              {tools.map(({ label, href, icon }) => <li key={label}><a href={href}><Icon name={icon} /> {label}</a></li>)}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  )
}
