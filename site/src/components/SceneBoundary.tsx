import { Component, type ReactNode } from "react"
import { setLoaded } from "../loading"

type Props = { scene: Parameters<typeof setLoaded>[0]; children: ReactNode }

/** If a 3D scene can't run, its place stays empty, and the page opens without it. */
export class SceneBoundary extends Component<Props> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch() { setLoaded(this.props.scene, 1) }
  render() { return this.state.failed ? null : this.props.children }
}
