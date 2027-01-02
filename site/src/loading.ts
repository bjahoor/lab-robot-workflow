/** How much of each part of the page is ready, from 0 to 1. */
const loaded = { task: 0, skills: 0, hardware: 0, oneArm: 0, perception: 0 }

/** Fills the loading screen in index.html. It opens the page once everything is ready, and never before. */
export function setLoaded(part: keyof typeof loaded, amount: number) {
  loaded[part] = Math.max(loaded[part], amount)
  const parts = Object.values(loaded), total = parts.reduce((sum, amount) => sum + amount, 0) / parts.length
  const screen = document.getElementById("loading")
  if (!screen || screen.dataset.done) return
  const percent = `${Math.round(total * 100)}%`
  screen.style.setProperty("--loaded", percent)
  screen.querySelector("p")!.textContent = `Loading ${percent}`
  if (total < 1) return
  screen.dataset.done = "true"
  document.getElementById("root")!.inert = false
  // By now it has faded out.
  setTimeout(() => screen.remove(), 1200)
}

/** Reports a part as loaded once all of these are done. One that fails doesn't hold up the page. */
export function waitFor(part: keyof typeof loaded, things: Promise<unknown>[]) {
  let done = 0
  const count = () => setLoaded(part, ++done / things.length)
  for (const thing of things) thing.then(count, count)
}
