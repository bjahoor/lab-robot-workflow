export type Route = {
  /** How I'd build it, and a smaller line about when it works. */
  build: string
  note?: string
  data: string
}

export type Skill = {
  title: string
  /** What must be true before the next skill starts, short and as a full sentence. */
  check: string
  ready: string
  never: string
  /** Each step, and the moment it ends, from 0 to 1. The moments match the movement in src/scenes/skills.tsx. */
  steps: [step: string, end: number][]
  /** Why there is no learned route. */
  why?: string
  scripted: Route
  /** A policy does some of the steps, counted from 0, and a script does the rest. `why` is what makes learning worth it. */
  learned?: Route & { why: string; policySteps: number[]; starts: string; ends: string }
}

const EXACT = "Things have to be exactly where they’re expected."

export const skills: Skill[] = [
  {
    title: "Move the rack",
    check: "Rack sits flat in the staging area",
    ready: "The rack sits flat in the staging area.",
    never: "a broken tube, a spill, or tilting past 5°",
    steps: [["Move to the handle", 0.17], ["Hook it, lift it off its seat", 0.36], ["Slide it onto the shelf", 0.86], ["Let go", 1]],
    scripted: {
      build: "Lift it off its seat, then slide it out along one fixed path.",
      note: EXACT,
      data: "Measured positions of the machine and the shelf.",
    },
    learned: {
      why: "Every rack is filled differently, so its weight and balance change.",
      policySteps: [1],
      build: "The policy hooks the handle and eases the rack off its seat.",
      starts: "just in front of the handle",
      ends: "the rack is off its seat",
      data: "100–500 demos, with the rack full, half full and a little stuck.",
    },
  },
  {
    title: "Change the tool",
    check: "New tool is locked on",
    ready: "The new tool is locked on.",
    never: "a dropped tool",
    steps: [["Move to the dock", 0.2], ["Let go of the old tool", 0.37], ["Lock onto the new one", 0.72], ["Move away", 1]],
    why: "The dock never moves, so there’s nothing to learn.",
    scripted: {
      build: "Go to fixed spots, because the tools always park in the same place.",
      data: "Measured positions of the dock.",
    },
  },
  {
    title: "Get a clean syringe",
    check: "Clean syringe is on",
    ready: "A clean syringe is clipped in.",
    never: "a used syringe in a new sample",
    steps: [["Move over the bin", 0.13], ["Drop the old syringe", 0.3], ["Pick up a clean one", 0.75], ["Move to the tube", 1]],
    why: "Every syringe’s spot is known, so there’s nothing to learn.",
    scripted: {
      build: "Count through the clean syringes, one per tube.",
      data: "Measured positions of the clean syringes and the bin.",
    },
  },
  {
    title: "Draw liquid",
    check: "Right amount is drawn",
    ready: "The right amount is drawn, with no air.",
    never: "touching the glass hard, or mixing samples",
    steps: [["Move above the tube", 0.2], ["Guide the needle in", 0.46], ["Draw as it drops", 0.74], ["Lift straight out", 1]],
    scripted: {
      build: "Go straight down the middle of the tube.",
      note: "The tubes stand close to straight, so a straight path works.",
      data: "Measured tube positions and depths, and how fast the liquid drops.",
    },
    learned: {
      why: "Tubes lean and liquid levels differ, so no two are the same.",
      policySteps: [1],
      build: "The policy guides the needle in. If the tube leans, it adjusts to follow it.",
      starts: "just above the chosen tube",
      ends: "the needle is just under the liquid",
      data: "100–500 demos, with different tubes, tilts and liquid levels.",
    },
  },
  {
    title: "Release liquid",
    check: "Right amount in the right vial",
    ready: "The right amount is in the right vial.",
    never: "the wrong vial",
    steps: [["Move above the vial", 0.28], ["Lower the needle", 0.43], ["Let the liquid out", 0.76], ["Lift clear", 1]],
    why: "Every vial’s spot is known, so there’s nothing to learn.",
    scripted: {
      build: "Go to the vial’s fixed spot, because the rack always sits the same way.",
      data: "Measured vial positions, and which vial each tube gets.",
    },
  },
  {
    title: "Hand off the vials",
    check: "Rack sits flat in the handoff spot",
    ready: "The rack sits flat in the handoff spot.",
    never: "a spill, since the vials are open",
    steps: [["Move to the handle", 0.2], ["Hook it", 0.37], ["Slide it to the handoff spot", 0.82], ["Let go", 1]],
    scripted: {
      build: "Slide it slowly along one level path.",
      note: EXACT,
      data: "Measured positions, and how fast it can move before liquid spills.",
    },
    learned: {
      why: "Fill levels differ, and one jerk can spill an open vial.",
      policySteps: [1, 2],
      build: "The policy hooks the handle, then slides the rack gently so nothing spills.",
      starts: "just in front of the handle",
      ends: "the rack is in the handoff spot",
      data: "The model from skill 1, plus extra demos of sliding open vials.",
    },
  },
]
