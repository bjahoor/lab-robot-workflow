import { defineTheme } from "@astryxdesign/core/theme"

const ink = "#1d1f26"
const ground = "#edeae6"
const panel = "#f5f3f0"
const orange = "#ff5a1f"

const font = { family: "Instrument Sans", fallbacks: "Arial, sans-serif" }
const inkFill = { backgroundColor: ink, color: ground, borderColor: ink }

export const theme = defineTheme({
  name: "lab-robot-workflow",
  typography: { scale: { base: 16, ratio: 1.25 }, body: font, heading: { ...font, weight: "medium" } },
  radius: { base: 3, multiplier: 1 },
  tokens: {
    "--color-accent": orange,
    "--color-on-accent": ink,
    "--color-text-accent": ink,
    "--color-text-primary": ink,
    "--color-background-body": ground,
    "--color-background-surface": ground,
    "--color-background-card": panel,
    "--color-background-popover": panel,
    "--color-border-emphasized": ink,
    "--radius-inner": "3px",
    "--radius-element": "3px",
    "--radius-container": "3px",
  },
  components: {
    button: {
      base: { fontWeight: "500", fontSize: "15px", lineHeight: "1.2", letterSpacing: "-.005em" },
      "size:lg": { height: "48px", paddingInline: "1.5em" },
      "size:md": { height: "40px", paddingInline: "1.1em", fontSize: "14px" },
      "variant:primary": { border: `1px solid ${orange}`, ":hover": inkFill },
      "variant:secondary": { backgroundColor: "transparent", border: `1px solid ${ink}`, ":hover": inkFill },
    },
    badge: {
      base: {
        height: "auto",
        padding: "7px 11px",
        border: "1px solid transparent",
        borderRadius: "3px",
        fontSize: "12px",
        fontWeight: "500",
        lineHeight: "1.2",
        letterSpacing: ".08em",
        textTransform: "uppercase",
      },
      "variant:success": inkFill,
      "variant:orange": { backgroundColor: orange, color: ink, borderColor: orange },
      "variant:neutral": { backgroundColor: "transparent", color: ink, borderColor: "color-mix(in lab, #1d1f26 26%, transparent)" },
      "variant:error": inkFill,
    },
  },
})
