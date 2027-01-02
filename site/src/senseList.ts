/** What an input can feed. */
export type Feed = "scripted" | "learned" | "checks"

export type Sense = {
  name: string
  /** Its picture, in public/pictures. */
  picture: string
  /** One line, for when it is pointed at. */
  short: string
  text: string
  good: string
  bad: string
  /** The skills that use it, counted from 1. */
  skills: number[]
  /** Where it matters most, and what it gives each feed. */
  main: Feed
  gives: Partial<Record<Feed, string>>
  /** It is a picture, so scripts and skill checks need vision code to read it. */
  seen?: boolean
  /** The different ways it works. */
  ways?: [name: string, text: string][]
}

export const senses: { group: string; items: Sense[] }[] = [
  {
    group: "See",
    items: [
      {
        name: "Wrist camera",
        picture: "sense-wrist-camera",
        short: "Finds the tube’s opening.",
        text: "A camera beside the needle looks down at the tubes. Right: what it sees as the needle lines up.",
        good: "Tubes can lean, so the robot has to look.",
        bad: "Clear glass is hard to see.",
        skills: [3, 4],
        main: "learned",
        gives: {
          scripted: "Where the opening is, to line up the needle.",
          learned: "The policy watches the needle go in.",
          checks: "The new needle is on straight.",
        },
        seen: true,
      },
      {
        name: "Fixed camera",
        picture: "sense-fixed-camera",
        short: "Watches the whole scene.",
        text: "A camera on a pole sees every rack at once. The corner shows its view.",
        good: "Sees what the wrist camera can’t.",
        bad: "The arm can block it, and it’s too far from the vials today.",
        skills: [1, 6],
        main: "learned",
        gives: {
          scripted: "If anything is in the way.",
          learned: "The policy sees the whole rack as it slides.",
          checks: "Every rack is where it should be.",
        },
        seen: true,
      },
      {
        name: "Depth",
        picture: "sense-depth",
        short: "Measures distance.",
        text: "Left: a normal picture. Right: the same scene by distance, bright for near and dark for far.",
        good: "Comes with the cameras already picked.",
        bad: "Clear glass confuses it.",
        skills: [1, 6],
        main: "scripted",
        gives: {
          scripted: "How far away the rack is.",
          learned: "Distance, along with each picture.",
          checks: "The rack sits flat.",
        },
      },
      {
        name: "AprilTags / ArUco markers",
        picture: "sense-tags",
        short: "Gives the rack’s exact spot.",
        text: "A printed square on the rack. One photo gives its position and tilt.",
        good: "Nearly free and proven.",
        bad: "Solvent can damage it. It can’t show a leaning tube.",
        skills: [1, 4, 6],
        main: "scripted",
        gives: {
          scripted: "Where the rack is.",
          checks: "The rack is in the right spot, and not tilted.",
        },
      },
      {
        name: "Syringe camera",
        picture: "sense-syringe-camera",
        short: "Sees liquid and bubbles.",
        text: "Right: what it sees. Clear liquid flips the black and white card behind it. Air doesn’t.",
        good: "Shows clear liquid and where the air starts.",
        bad: "The robot has to stop there after each draw.",
        skills: [4],
        main: "checks",
        gives: {
          scripted: "When to draw again, if there’s air.",
          checks: "The right amount is drawn, with no air.",
        },
        seen: true,
      },
    ],
  },
  {
    group: "Feel",
    items: [
      {
        name: "Joint encoders",
        picture: "sense-joint-encoders",
        short: "Knows where the arm is, and if it’s stuck.",
        text: "Each ring is a joint that reports its angle. Orange is where the arm should be, so a gap means it’s stuck.",
        good: "Free, precise and built in.",
        bad: "Can’t say what it’s stuck on. Learned skills can lean on it too much.",
        skills: [1, 2, 3, 4, 5, 6],
        main: "scripted",
        gives: {
          scripted: "Where the arm is on its path.",
          learned: "Where the arm is, along with each picture.",
          checks: "The needle was over the right vial.",
        },
      },
      {
        name: "Joint torque",
        picture: "sense-joint-torque",
        short: "Feels pushing and pulling.",
        text: "As the arm pulls a rack, its joints feel how hard.",
        good: "Free and built in. Notices a jammed rack.",
        bad: "Too rough for the needle.",
        skills: [1, 6],
        main: "learned",
        gives: {
          scripted: "When to stop, if the rack is stuck.",
          learned: "How hard the rack pulls back.",
        },
      },
      {
        name: "Wrist force sensor",
        picture: "sense-wrist-force",
        short: "Feels light touches.",
        text: "The orange ring between arm and tool feels a push from any side.",
        good: "Much finer than the arm’s own sensing.",
        bad: "Needs a reset after each tool change.",
        skills: [2, 4],
        main: "learned",
        gives: {
          scripted: "When to stop, if the needle touches glass.",
          learned: "Which way to move after a touch.",
          checks: "The new tool’s weight is there.",
        },
      },
      {
        name: "Pump encoder",
        picture: "sense-pump-encoder",
        short: "Knows how much was drawn, and feels clogs.",
        text: "It shows how far the plunger has moved. The motor’s current shows how hard it’s pulling.",
        good: "Two readings from a motor that’s already there.",
        bad: "Counts air as liquid, and can miss small changes in force.",
        skills: [4, 5],
        main: "checks",
        gives: {
          scripted: "When to stop the plunger.",
          learned: "Where the plunger is, like a gripper’s position.",
          checks: "How much was drawn.",
        },
      },
      {
        name: "Scale",
        picture: "sense-scale",
        short: "Weighs what arrived.",
        text: "The vials sit on a scale, so each drop adds weight.",
        good: "Works even on clear liquid.",
        bad: "You have to know the solvent to turn weight into volume.",
        skills: [5],
        main: "checks",
        gives: {
          scripted: "When to add more, if a vial is short.",
          learned: "Grades each practice try by what arrived.",
          checks: "How much reached the vial.",
        },
      },
    ],
  },
  {
    group: "Know",
    items: [
      {
        name: "The machine’s file",
        picture: "sense-machine-file",
        short: "Lists which tubes to empty.",
        text: "The machine saves each run. Each peak is a sample.",
        good: "The robot knows which tubes matter before it starts.",
        bad: "I haven’t confirmed that it lists every tube.",
        skills: [4],
        main: "scripted",
        gives: {
          scripted: "Which tubes to empty.",
        },
      },
      {
        name: "Rack buttons",
        picture: "sense-rack-buttons",
        short: "Knows the rack is in place.",
        text: "The rack presses two buttons when it’s all the way in.",
        good: "A simple yes or no.",
        bad: "One button isn’t enough, because a rack can sit crooked.",
        skills: [1, 6],
        main: "checks",
        gives: {
          scripted: "When to stop sliding the rack.",
          learned: "Shows that a practice try worked.",
          checks: "The rack is all the way in.",
        },
      },
      {
        name: "Tool lock sensors",
        picture: "sense-tool-lock",
        short: "Knows the tool is locked.",
        text: "Two sensors check that the tool is there and locked.",
        good: "The tool changer can come with one.",
        bad: "The lock can close with no tool on, so it needs both.",
        skills: [2],
        main: "checks",
        gives: {
          scripted: "When it’s safe to move away.",
          checks: "The new tool is locked on.",
        },
      },
      {
        name: "Syringe sensor",
        picture: "sense-syringe-sensor",
        short: "Knows a syringe is there.",
        text: "The syringe breaks a beam of light.",
        good: "Shows that a used syringe really came off.",
        bad: "Clear plastic is easy to miss.",
        skills: [3],
        main: "checks",
        gives: {
          scripted: "When to try again, if it’s missing.",
          checks: "The old syringe is off and a new one is on.",
        },
      },
      {
        name: "Run record",
        picture: "sense-run-record",
        short: "Tracks what’s done.",
        text: "A checklist of which tube went into which vial.",
        good: "Free, and always knows what’s next.",
        bad: "Wrong if a step isn’t really checked.",
        skills: [4, 5],
        main: "scripted",
        gives: {
          scripted: "Which tube and vial come next.",
        },
      },
    ],
  },
  {
    group: "Understand",
    items: [
      {
        name: "Vision code and models",
        picture: "sense-vision",
        short: "Turns pictures into positions.",
        text: "Simple code where things always look the same. A trained model where they don’t.",
        good: "No AI where simple code works.",
        bad: "The model needs training on photos of this glass.",
        skills: [1, 3, 4, 6],
        main: "scripted",
        gives: {
          scripted: "Where the right tube’s opening is.",
          learned: "Which tube to aim for.",
          checks: "Nothing tipped or spilled.",
        },
        ways: [
          ["Simple code", "Reads the tags and the liquid level."],
          ["Trained model", "Finds tube openings, spills and tipped racks. For openings, I’d try simple circle detection first."],
          ["Together", "The tag says where the rack is, then the wrist camera finds the opening."],
        ],
      },
      {
        name: "Confidence",
        picture: "sense-confidence",
        short: "Knows when it’s unsure.",
        text: "Each line is a guess at where the needle should go. How much they spread goes back in as an input.",
        good: "It can slow down, look again or ask for help.",
        bad: "AI can be sure and still be wrong.",
        skills: [1, 4, 6],
        main: "learned",
        gives: {
          learned: "When to slow down or look again.",
        },
      },
      {
        name: "World model",
        picture: "sense-world-model",
        short: "Imagines what happens next.",
        text: "The AI pictures the move first and sees the rack tip. That goes back to the robot, so it can pick a better move.",
        good: "In one study, real success went up 14%.",
        bad: "Early research. Not proven for spills.",
        skills: [1, 6],
        main: "learned",
        gives: {
          learned: "Which moves would end badly.",
        },
      },
    ],
  },
  {
    group: "Experiment",
    items: [
      {
        name: "Polarized camera",
        picture: "sense-polarized-camera",
        short: "Makes glass stand out.",
        text: "Left: a normal camera. Right: how it could bring out clear glass.",
        good: "Helps with the hardest thing to see.",
        bad: "About $2,500. Doesn’t show liquid level.",
        skills: [4],
        main: "learned",
        gives: {
          scripted: "Where the glass is.",
          learned: "A clearer view of the glass.",
        },
        seen: true,
      },
      {
        name: "Short-wave infrared camera",
        picture: "sense-infrared-camera",
        short: "Makes clear liquid dark.",
        text: "Left: a normal camera. Right: some clear liquids turn dark.",
        good: "Could show liquid that nobody can see.",
        bad: "The sensor can cost $10,000. Mostly untested on these solvents.",
        skills: [4, 5],
        main: "checks",
        gives: {
          scripted: "How far to lower the needle.",
          learned: "Where the liquid is, to keep the needle under it.",
          checks: "How much clear liquid is there.",
        },
        seen: true,
      },
    ],
  },
]
