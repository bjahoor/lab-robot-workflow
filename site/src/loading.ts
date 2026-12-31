/** How much of each 3D scene is ready, from 0 to 1. */
const loaded = { task: 0, skills: 0 }

/** Fills the loading screen in index.html. It opens the page once everything is ready, and never before. */
export function setLoaded(scene: keyof typeof loaded, amount: number) {
  loaded[scene] = Math.max(loaded[scene], amount)
  const total = (loaded.task + loaded.skills) / 2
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
