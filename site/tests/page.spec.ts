import { expect, test, type Page } from "@playwright/test"

const laptops = [[1440, 900], [1366, 607], [1280, 680], [1093, 480]]
const others = [[1920, 945], [768, 1024], [390, 800]]

const open = async (page: Page, [width, height]: number[]) => {
  await page.setViewportSize({ width, height })
  await page.goto("/")
  await expect(page.locator("main h1")).toBeVisible()
}

/** Waits for the loading screen to go away. Test machines draw 3D slowly, so this can take a while. */
const loaded = (page: Page) => expect(page.locator("#loading")).toHaveCount(0, { timeout: 60_000 })

/** Some test machines have no graphics card, and then not every browser can draw in 3D. */
const canDraw3D = (page: Page) => page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))

test("every section loads without errors", async ({ page }) => {
  test.slow()
  const errors: string[] = [], logged: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => { if (message.type() === "error") logged.push(message.text()) })

  await open(page, [1280, 680])
  await loaded(page)
  const sections = page.locator("main > section")
  for (const section of await sections.all()) {
    await section.scrollIntoViewIfNeeded()
    await expect(section.locator("h1, h2").first()).toBeVisible()
  }
  for (const link of await page.locator(".header-links a").all()) {
    await expect(page.locator((await link.getAttribute("href"))!)).toHaveCount(1)
  }
  expect(errors).toEqual([])
  // Without 3D, each scene logs an error and stays empty, and the rest of the page still works.
  if (await canDraw3D(page)) expect(logged).toEqual([])
})

for (const size of [...laptops, ...others]) {
  test(`nothing scrolls sideways at ${size.join("x")}`, async ({ page }) => {
    await open(page, size)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}

for (const size of laptops) {
  test(`every section fits on one screen at ${size.join("x")}`, async ({ page }) => {
    await open(page, size)
    const tooTall = await page.evaluate(() => {
      const room = innerHeight - document.querySelector(".header")!.getBoundingClientRect().height
      return [...document.querySelectorAll<HTMLElement>(".section")]
        .filter((section) => section.querySelector<HTMLElement>(".content")!.offsetHeight > room)
        .map((section) => section.id)
    })
    expect(tooTall).toEqual([])
  })
}

test("the loading screen covers the page until every 3D scene is ready", async ({ page }) => {
  test.slow()
  // Holds back one model, so loading can't finish.
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route("**/hand-left.glb", async (route) => { await held; await route.continue() })
  await open(page, [1280, 680])
  test.skip(!await canDraw3D(page), "This browser can't draw in 3D here")
  await page.waitForTimeout(3000)
  await expect(page.locator("#loading")).toBeVisible()
  await expect(page.locator("#root")).toHaveAttribute("inert")
  release()
  await loaded(page)
  await expect(page.locator("#root")).not.toHaveAttribute("inert")
})

test("the page still opens when 3D can't run", async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith("webgl") ? null : real.call(this, type, ...rest)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await open(page, [1280, 680])
  await loaded(page)
})

test("the 3D scenes show, and the skills play one after another", async ({ page }) => {
  test.slow()
  await open(page, [1280, 680])
  test.skip(!await canDraw3D(page), "This browser can't draw in 3D here")
  await loaded(page)
  await page.locator("#task").scrollIntoViewIfNeeded()
  await expect(page.locator("#task canvas").first()).toBeVisible()
  await page.locator("#breakdown").scrollIntoViewIfNeeded()
  const playing = page.locator("#breakdown [aria-current] h3")
  await expect(playing).toContainText("Change the tool", { timeout: 20_000 })
  await expect(playing).toContainText("Change the tip", { timeout: 20_000 })
  await expect(page.locator("#breakdown li").first()).toHaveAttribute("data-done", "true")
})

test("nothing plays with reduced motion on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await open(page, [1280, 680])
  await page.locator("#breakdown").scrollIntoViewIfNeeded()
  await expect(page.locator("#breakdown li")).toHaveCount(6)
  await expect(page.locator("#breakdown [aria-current]")).toHaveCount(0)
})
