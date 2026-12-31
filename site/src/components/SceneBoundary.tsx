import { Component, type ReactNode } from "react"

/** If a 3D scene can't run, its place stays empty and the rest of the page still works. */
export class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() { return this.state.failed ? null : this.props.children }
}
