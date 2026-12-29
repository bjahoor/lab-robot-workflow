import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@astryxdesign/core/reset.css"
import "@astryxdesign/core/astryx.css"
import "./src/styles.css"
import { App } from "./src/App"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
