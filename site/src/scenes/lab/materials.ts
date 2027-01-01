import { Color, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial } from "three"

export const INK = "#1d1f26"
export const ORANGE = "#ff5a1f"

/** Fades both hands in and out. */
export const handFade = { value: 1 }

type Rim = { color: string; edgeColor?: string; glow: number; middle: number; edge: number; power: number; wrist?: boolean }

/** See-through in the middle and stronger at the edges, like glass. `wrist` also fades a hand out at its wrist. */
function rim({ color, edgeColor = color, glow, middle, edge, power, wrist = false }: Rim) {
  const material = new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow, transparent: true, depthWrite: false })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uMiddle: { value: middle },
      uEdge: { value: edge },
      uPower: { value: power },
      uEdgeColor: { value: new Color(edgeColor) },
      uFade: wrist ? handFade : { value: 1 },
    })
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vWrist;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvWrist = ${wrist ? "1. - smoothstep(.02, .078, position.y)" : "1."};`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uMiddle, uEdge, uPower, uFade;\nuniform vec3 uEdgeColor;\nvarying float vWrist;")
      .replace("#include <opaque_fragment>", `
        float rimEdge = pow(1. - abs(dot(normalize(vViewPosition), normalize(normal))), uPower);
        outgoingLight = mix(outgoingLight, uEdgeColor, rimEdge);
        diffuseColor.a = mix(uMiddle, uEdge, rimEdge) * vWrist * uFade;
        #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => `rim-${wrist}`
  return material
}

/** Written into the depth buffer only, so the fingers at the back don't show through the ones in front. */
function hidden() {
  const material = new MeshBasicMaterial({ colorWrite: false })
  // The faded wrist shouldn't hide what is behind it.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vHeight;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHeight = position.y;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vHeight;")
      .replace("#include <opaque_fragment>", "if (vHeight > .03) discard;\n#include <opaque_fragment>")
  }
  return material
}

const solid = (color: string) => new MeshLambertMaterial({ color, side: DoubleSide })
const metal = (color: string, roughness: number) => new MeshStandardMaterial({ color, roughness, metalness: 0.5, side: DoubleSide })

/** Colors from the real machine and rack. */
export const materials = {
  dark: solid("#2d2f36"),
  darkest: solid("#212329"),
  rack: solid("#8d9096"),
  casing: solid("#c5c7cb"),
  tray: metal("#b9b7b0", 0.35),
  screen: solid("#46505c"),
  label: solid("#86cfae"),
  button: solid("#b3222c"),
  white: solid("#f4f3f0"),
  brass: metal("#c99a3c", 0.4),
  mat: solid("#d3cec6"),
  holder: solid("#5d6068"),
  pale: solid("#c9cdd2"),
  black: solid("#33353d"),
  board: solid("#b98a5e"),
  clip: metal("#aeb2b8", 0.35),
  listed: new MeshLambertMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.45 }),
  ring: new MeshBasicMaterial({ color: ORANGE, polygonOffset: true, polygonOffsetFactor: -2 }),
  glass: rim({ color: "#6d8496", glow: 0.55, middle: 0.07, edge: 0.75, power: 1.6 }),
  vial: rim({ color: "#dfe9f0", edgeColor: "#a9c0d0", glow: 0.5, middle: 0.13, edge: 0.95, power: 1.3 }),
  hand: rim({ color: "#dfe8f0", edgeColor: "#5f7386", glow: 0.3, middle: 0.66, edge: 0.96, power: 2.3, wrist: true }),
  handDepth: hidden(),
}
