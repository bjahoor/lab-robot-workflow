import type { Act, ModelId } from "./scenes/model"

export type Setup = {
  id: ModelId
  name: string
  short: string
  /** Under the picture: what happens, and the best and worst thing about it. */
  text: string
  good: string
  bad: string
  /** Where each label sits on the picture, in percent. */
  labels: { left: number; top: number; names: ("Carries" | "Pipettes" | "Tool stand")[] }[]
  verdict: string
  why: string
  /** US dollars, for the robots only. `atLeast` is for a price that starts there. */
  price: number
  atLeast?: boolean
  /** The size of the bench in the 3D model, in centimeters. */
  bench: [number, number]
  /** Who does what during one run, and for how much of it. Without a name, they wait. */
  lanes: { who: string; steps: [name: string, share: number][] }[]
  /** Which step each lane is on at a moment of the 3D, from 0 to 1. */
  now: (t: number) => number[]
}

// The arm's price is from a reseller. The liquid handler is an Opentrons Flex with one pipette.
export const setups: Setup[] = [
  {
    id: "oneArm",
    name: "One arm that swaps tools",
    short: "One arm",
    text: "It moves the rack, then swaps to the syringe pump.",
    good: "One robot does the whole job",
    bad: "Has to swap tools, but only twice a run",
    labels: [{ left: 52.4, top: 87, names: ["Carries", "Pipettes"] }, { left: 77, top: 21, names: ["Tool stand"] }],
    verdict: "One robot does the whole job.",
    why: "Just two tool swaps a run, and no second machine.",
    price: 29000,
    bench: [102, 91],
    lanes: [{ who: "The arm", steps: [["Rack out", 16], ["Swap", 11], ["Empties every tube", 46], ["Swap", 11], ["Hand off", 16]] }],
    now: (t) => [t < 0.32 ? 0 : t < 0.54 ? 1 : 2],
  },
  {
    id: "twoArms",
    name: "Two arms",
    short: "Two arms",
    text: "One carries while the other pipettes.",
    good: "No tool swaps, and both can move at once",
    bad: "Not cost-effective: a second robot that mostly waits",
    labels: [{ left: 17.4, top: 69, names: ["Carries"] }, { left: 64.3, top: 87, names: ["Pipettes"] }],
    verdict: "Faster, but one arm mostly waits.",
    why: "Pipetting takes most of the run, so the rack arm sits idle.",
    price: 58000,
    bench: [130, 91],
    lanes: [
      { who: "Rack arm", steps: [["Rack out", 16], ["Next rack", 18], ["", 50], ["Hand off", 16]] },
      { who: "Syringe arm", steps: [["", 16], ["Empties every tube", 68], ["", 16]] },
    ],
    now: (t) => [t < 0.82 ? 1 : 2, 1],
  },
  {
    id: "armAndHandler",
    name: "One arm and a liquid handler",
    short: "Arm and handler",
    text: "The arm carries. A ready-made machine pipettes.",
    good: "Precise, and already proven",
    bad: "A second big machine to buy, and the arm still has to lift the rack in",
    labels: [{ left: 30.8, top: 77, names: ["Carries"] }, { left: 70, top: 9.5, names: ["Pipettes"] }],
    verdict: "Made for pipetting, but too much machine.",
    why: "Precise, but the arm has to lift a full rack of open tubes into it.",
    price: 58000,
    atLeast: true,
    bench: [162, 134],
    lanes: [
      { who: "Rack arm", steps: [["Rack in", 16], ["", 68], ["Hand off", 16]] },
      { who: "Handler", steps: [["", 16], ["Pipettes every tube", 68], ["", 16]] },
    ],
    now: (t) => (t < 0.61 ? [0, 0] : [1, 1]),
  },
]
/** The one I'd pick. */
export const PICK = 0

type Product = { name: string; price: string; url: string; papers?: string }
type Part = {
  id: ModelId
  name: string
  /** What the page says above and below the name, and where its number sits on the picture, in percent. */
  kind: string
  text: string
  spot: [left: number, top: number]
  lead: string
}

export type PartToBuy = Part & {
  product: Product
  why: [title: string, text: string][]
  catch: string
  rivals: (Product & { reason: string; runnerUp?: boolean })[]
}

// "papers" is how many robot-learning papers since 2025 mention it, from a full-text search on OpenAlex in January 2027, rounded.
export const partsToBuy: PartToBuy[] = [
  {
    id: "arm",
    name: "Franka Research 3",
    kind: "Arm",
    text: "The most used in robot learning",
    spot: [64.1, 50.4],
    lead: "The arm that carries both tools.",
    product: { name: "Franka Research 3", price: "About $29,000", url: "https://franka.de/franka-research-3-cobot-arm", papers: "3,100" },
    why: [
      ["The robot-learning favorite", "In more papers than any other arm here."],
      ["A fine touch", "It can feel force in all seven joints."],
      ["A good price", "About $9,000 less than the UR7e."],
    ],
    catch: "It only carries 3 kg, so my tools have to stay light. I expect them to weigh about half that.",
    rivals: [
      { name: "UR7e", price: "About $38,000", url: "https://www.universal-robots.com/products/ur7e-920/", papers: "1,800", runnerUp: true, reason: "An industry standard that carries 7.5 kg, but its touch is coarser." },
      { name: "Flexiv Rizon 4", price: "About $27,000+", url: "https://www.flexiv.com/product/rizon", papers: "160", reason: "Also has a fine touch, but far fewer people use it." },
      { name: "UFACTORY xArm 7", price: "About $10,000", url: "https://www.shop.ufactory.cc/products/xarm-7", papers: "470", reason: "The best value, but a force sensor costs extra." },
      { name: "Kinova Gen3", price: "About €35,000+", url: "https://unchainedrobotics.de/en/products/robot/kinova-gen3-7-axis", papers: "430", reason: "Carries only 2 kg at full reach." },
      { name: "KUKA LBR iiwa 14", price: "Quote only", url: "https://www.kuka.com/en-de/products/robot-systems/industrial-robots/lbr-iiwa", papers: "300", reason: "Strong and sensitive, but used far less." },
    ],
  },
  {
    id: "changer",
    name: "ATI QC-7",
    kind: "Tool changer",
    text: "Locks tools on with compressed air",
    spot: [27.5, 22.5],
    lead: "Lets the arm swap between the rack fork and the syringe pump.",
    product: { name: "ATI QC-7", price: "Quote only", url: "https://ati.novanta.com/product/qc-7/" },
    why: [
      ["Hands-free", "The robot swaps tools by itself."],
      ["Knows it’s locked", "A sensor checks before the arm moves."],
      ["Ready-made kit", "Made for the Franka’s mounting size."],
    ],
    catch: "It needs compressed air, and I still have to work out how to power the pump through it.",
    rivals: [
      { name: "SCHUNK SWS-007", price: "Quote only", url: "https://schunk.com/us/en/automation-technology/tool-changer/sws/swk-007-000-000-in03/p/000000000001405836", runnerUp: true, reason: "Plates and plugs are sold separately." },
      { name: "TripleA WINGMAN", price: "About €1,700+", url: "https://www.universal-robots.com/marketplace/products/01tP40000071NjMIAU/", reason: "Needs no air, but I found no lock sensor." },
      { name: "SMARTSHIFT", price: "About €2,900+", url: "https://vention.com/parts/smartshift-automatic-electric-and-pneumatic-tool-changer-for-ur-and-fanuc-crx-robot-and-tool-sides-2106", reason: "Its safety sensor is sold separately." },
      { name: "OnRobot Quick Changer", price: "About £1,260 a pair", url: "https://onrobot.com/en/products/quick-changer", reason: "A person makes every swap." },
    ],
  },
  {
    id: "camera",
    name: "RealSense D405",
    kind: "Two cameras",
    text: "One on the wrist, one on a pole",
    spot: [24.4, 29.2],
    lead: "I’d buy two: one for the wrist, one on a pole that watches the racks.",
    product: { name: "RealSense D405", price: "$325 each", url: "https://www.realsenseai.com/products/d405-series/" },
    why: [
      ["The industry staple", "RealSense leads robot-learning papers."],
      ["Made for close-up", "Works best from 7 to 50 cm away."],
      ["Small", "42 mm wide, so it fits on the wrist."],
    ],
    catch: "Clear glass can fool its depth, so I’d use its color picture.",
    rivals: [
      { name: "Orbbec Gemini 305", price: "$229", url: "https://store.orbbec.com/products/gemini-305", runnerUp: true, reason: "The same size and close range, but too new to be a staple." },
      { name: "Luxonis OAK-D SR", price: "$329", url: "https://shop.luxonis.com/products/oak-d-sr", runnerUp: true, reason: "Also made for close-up work, but used far less." },
      { name: "Stereolabs ZED Mini", price: "€399", url: "https://www.stereolabs.com/en-at/store/products/zed-mini", reason: "Popular on wrists, but three times as wide." },
      { name: "RealSense D435i", price: "$399", url: "https://store.realsenseai.com/buy-realsense-depth-camera-d435i.html", reason: "The more common model, but made for farther away." },
    ],
  },
]

/** The side drawings in src/components/IdeaDrawing.tsx. */
export type Idea =
  | "handPipette" | "heldPipette" | "separatePump"
  | "gripper" | "hook" | "magnet"
  | "bareTray" | "rollers" | "belt"
  | "foldedSteel" | "metalBlock" | "readyRack"
  | "cameraOnly" | "grid" | "spring"

export type Note = {
  title: string
  text: string
  side: "left" | "right"
  row: 1 | 2
  /** What the 3D does when the note is picked, and the words that offer it. */
  act?: Act
  watch?: string
}

export type PartToMake = Part & {
  optional?: string
  /** One for each pin on its model in src/scenes/parts.tsx, in the same order. */
  notes: Note[]
  /** How much to show around a pin, compared with a close-up. */
  room: number
  /** A tall part needs more space at the top. */
  tall?: boolean
  check: [title: string, text: string]
  ideas: { name: string; drawing: Idea; text: string; first?: boolean }[]
}

export const partsToMake: PartToMake[] = [
  {
    id: "fork",
    name: "Rack fork",
    kind: "Skills 1 and 6",
    text: "Drops over a handle and drags the rack",
    spot: [73.5, 36.7],
    lead: "Drops over a handle and drags the rack, without letting it twist.",
    room: 1.5,
    tall: true,
    notes: [
      { title: "Tapered mouth", text: "Centers itself, even about 5 mm off.", side: "left", row: 1, act: "pull", watch: "Watch it drag a rack" },
      { title: "No moving parts", text: "Nothing to jam, power or wear out.", side: "right", row: 1 },
      { title: "Clip-on handle", text: "One flat wall, the same on both racks.", side: "left", row: 2 },
      { title: "No drilling", text: "It hooks through the rack’s slot. Two screws close it.", side: "right", row: 2 },
    ],
    check: ["I’d measure first", "The rack’s real handle. I sized this from a video."],
    ideas: [
      { name: "Gripper", drawing: "gripper", text: "Two fingers can slip or twist" },
      { name: "Hook", drawing: "hook", text: "Has to fit under the rack’s handle" },
      { name: "Magnet", drawing: "magnet", text: "Every rack needs a steel plate" },
    ],
  },
  {
    id: "pump",
    name: "Syringe pump",
    kind: "Skills 3, 4 and 5",
    text: "Empties a full tube in one go",
    spot: [27.1, 36.2],
    lead: "Empties a full tube in one go, with a clean syringe every time.",
    room: 1.3,
    tall: true,
    notes: [
      { title: "Always clean", text: "Liquid only touches the throwaway syringe and needle.", side: "left", row: 1 },
      { title: "Thin needle", text: "Reaches the bottom of the tube.", side: "left", row: 2 },
      { title: "Clips, not magnets", text: "They hold firmly up and down, and only let go sideways.", side: "right", row: 2, act: "swap", watch: "Watch it swap a syringe" },
      { title: "Built-in pump", text: "A motor pulls the plunger. It needs a safety check near solvents.", side: "right", row: 1, act: "draw", watch: "Watch it empty a tube" },
    ],
    check: ["I’d test first", "500 syringe swaps in a row, with nobody helping. This is the riskiest part."],
    ideas: [
      { name: "5 mL pipette", drawing: "handPipette", text: "About four trips a tube" },
      { name: "Gripper holds a pipette", drawing: "heldPipette", text: "Can shift in the fingers" },
      { name: "Separate pump", drawing: "separatePump", text: "One hose touches every sample" },
    ],
  },
  {
    id: "shelf",
    name: "Three-lane shelf",
    kind: "Skills 1 and 6",
    text: "Racks slide, so they stay level",
    spot: [19.9, 62.9],
    lead: "Racks slide straight out of the machine, so the open tubes stay level.",
    room: 1,
    notes: [
      { title: "Slippery strips", text: "Static-safe, and easy to replace.", side: "left", row: 2 },
      { title: "Straight rails", text: "Keep each rack in its lane.", side: "left", row: 1 },
      { title: "Level with the machine", text: "No step to catch on.", side: "right", row: 1 },
      { title: "Handoff spot", text: "The vials always end up here.", side: "right", row: 2 },
    ],
    check: ["I’d test first", "Sliding a full rack over the join, without a spill."],
    ideas: [
      { name: "Bare metal tray", drawing: "bareTray", text: "Wears out the rack" },
      { name: "Roller track", drawing: "rollers", text: "Bumps over each roller" },
      { name: "Belt conveyor", drawing: "belt", text: "Can’t pull a rack out" },
    ],
  },
  {
    id: "vialRack",
    name: "Vial rack",
    kind: "Skills 5 and 6",
    text: "Same handle as the tube rack",
    spot: [48.1, 55.2],
    lead: "Holds the vials steady, and slides like the tube rack.",
    room: 0.8,
    notes: [
      { title: "Same handle", text: "One fork moves both racks.", side: "left", row: 1 },
      { title: "Open sides", text: "Easy to see how full each vial is.", side: "right", row: 2 },
      { title: "Shallow pockets", text: "Keep the vials from leaning.", side: "left", row: 2 },
      { title: "Numbers", text: "Show which sample went where.", side: "right", row: 1 },
    ],
    check: ["I’d test first", "Sliding it full 100 times, without a spill."],
    ideas: [
      { name: "Folded steel", drawing: "foldedSteel", text: "Can chip the glass" },
      { name: "Solid metal block", drawing: "metalBlock", text: "Hides the liquid" },
      { name: "Ready-made rack", drawing: "readyRack", text: "Too wide for the lane" },
    ],
  },
  {
    id: "funnel",
    name: "Funnel plate",
    kind: "Optional, skill 4",
    text: "Guides the needle, just in case",
    spot: [51.1, 83.8],
    lead: "Guides the needle in if the camera alone isn’t enough.",
    optional: "Optional backup",
    room: 1.5,
    notes: [
      { title: "Wide mouth", text: "Catches a needle up to about 9 mm off.", side: "left", row: 1, act: "guide", watch: "Watch it guide a needle" },
      { title: "Narrow neck", text: "Steers it into the tube.", side: "left", row: 2, act: "guide" },
      { title: "One funnel per tube", text: "All 75 go on at once.", side: "right", row: 1 },
      { title: "Why it’s a backup", text: "Lifting it off could drip between samples.", side: "right", row: 2 },
    ],
    check: ["I’d test first", "75 tubes with just the camera. If the needle touches glass, I’d add this."],
    ideas: [
      { name: "Just the camera", drawing: "cameraOnly", text: "I’d start here", first: true },
      { name: "Grid that holds tubes", drawing: "grid", text: "Hard to fit over 75 tubes" },
      { name: "Springy mount", drawing: "spring", text: "Only helps after a touch" },
    ],
  },
]
