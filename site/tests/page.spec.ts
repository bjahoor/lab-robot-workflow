import { expect, test, type Page } from "@playwright/test"

const laptops = [[1440, 900], [1366, 607], [1280, 680], [1000, 600], [1093, 480]]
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

for (const size of laptops) {
  test(`a section shows in full when you jump to it at ${size.join("x")}`, async ({ page }) => {
    test.slow()
    await open(page, size)
    await loaded(page)
    for (const id of ["task", "skills", "hardware", "one-arm", "perception"]) {
      const { above, below } = await page.evaluate((id) => {
        const section = document.getElementById(id)!
        section.scrollIntoView({ behavior: "instant" })
        const { top, bottom } = section.querySelector(".content")!.getBoundingClientRect()
        return { above: top - document.querySelector(".header")!.getBoundingClientRect().bottom, below: innerHeight - bottom }
      }, id)
      expect.soft(above, `${id}, above`).toBeGreaterThanOrEqual(0)
      expect.soft(below, `${id}, below`).toBeGreaterThanOrEqual(0)
    }
  })
}

test("the words in a color band all come in without more scrolling", async ({ page }) => {
  test.slow()
  await open(page, [1280, 680])
  await loaded(page)
  for (const band of await page.locator(".band").all()) {
    const words = band.locator(".statement span")
    await expect(words.first()).toHaveCSS("opacity", "0")
    await band.evaluate((band) => band.scrollIntoView({ behavior: "instant" }))
    for (const word of await words.all()) await expect(word).toHaveCSS("opacity", "1")
  }
})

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
  await page.locator("#skills").scrollIntoViewIfNeeded()
  const playing = page.locator("#skills [aria-current] h3")
  await expect(playing).toContainText("Change the tool", { timeout: 20_000 })
  await expect(playing).toContainText("Get a clean syringe", { timeout: 20_000 })
  await expect(page.locator("#skills li").first()).toHaveAttribute("data-done", "true")
})

/** Opens the first skill. */
const openSkill = async (page: Page, size: number[]) => {
  await open(page, size)
  await loaded(page)
  await page.locator("#skills li button").first().click()
  // Waits until it has risen into place.
  await page.locator(".popup-sheet").evaluate((sheet) => Promise.all(sheet.getAnimations().map(({ finished }) => finished)))
}

for (const size of [...laptops, ...others]) {
  test(`the skill pop-up stays in place at ${size.join("x")}`, async ({ page }) => {
    test.slow()
    await openSkill(page, size)
    const places = new Set<string>(), titles: string[] = []
    // One more click than there are skills, because the last one must not go around.
    for (let i = 0; i < 7; i++) {
      const { box, back, next, hidden } = await page.evaluate(() => {
        const sheet = document.querySelector(".popup-sheet")!
        const [box, back, next] = [".popup-sheet", ".popup-arrow.back", ".popup-arrow.next"].map((name) => {
          const { left, right, top, bottom } = document.querySelector<HTMLElement>(name)!.getBoundingClientRect()
          return { left, right, top, bottom }
        })
        return { box, back, next, hidden: sheet.scrollHeight - sheet.clientHeight }
      })
      places.add(JSON.stringify([box, back, next]))
      titles.push((await page.locator("#popup-title").textContent())!)
      // Beside the box on computers, and below it on smaller screens, just as far on both sides.
      if (size[0] > 900) {
        expect(box.left - back.right).toBeCloseTo(next.left - box.right, 0)
        expect(box.left - back.right).toBeGreaterThan(0)
      } else {
        expect(back.top).toBeGreaterThan(box.bottom)
        expect(back.left - box.left).toBeCloseTo(box.right - next.right, 0)
      }
      if (size[0] > 1000 && size[1] > 600) expect(hidden).toBeLessThanOrEqual(1)
      await page.locator(".popup-arrow.next").click({ force: true })
    }
    expect(places.size).toBe(1)
    expect(new Set(titles).size).toBe(6)
    expect(titles[6]).toBe(titles[5])
  })
}

test("the skill pop-up opens, switches and closes", async ({ page }) => {
  test.slow()
  await openSkill(page, [1280, 680])
  const shown = page.locator(".popup-body:not(.holder)")
  await expect(shown.getByText("Policy", { exact: true })).toHaveCount(0)
  await shown.getByRole("button", { name: "Learned" }).click()
  await expect(shown.getByText("Policy", { exact: true })).toHaveCount(1)
  if (await canDraw3D(page)) await expect(shown.locator(".popup-steps [data-on]")).toHaveCount(1)
  await page.keyboard.press("ArrowRight")
  await expect(page.locator("#popup-title")).toContainText("Change the tool")

  // The page behind stays where it was.
  const before = await page.evaluate(() => scrollY)
  await page.mouse.move(20, 300)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => scrollY)).toBe(before)

  await page.keyboard.press("Escape")
  await expect(page.locator(".popup")).toHaveCount(0)
  await page.locator("#skills li button").last().click()
  await page.mouse.click(5, 300)
  await expect(page.locator(".popup")).toHaveCount(0)
})

test("nothing plays with reduced motion on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await open(page, [1280, 680])
  await page.locator("#skills").scrollIntoViewIfNeeded()
  await expect(page.locator("#skills li")).toHaveCount(6)
  await expect(page.locator("#skills [aria-current]")).toHaveCount(0)
  await loaded(page)
  await page.locator("#skills li button").first().click()
  await expect(page.locator(".popup-sheet")).toBeVisible()
  await expect(page.locator(".popup animateMotion")).toHaveCount(0)
})

const setupButtons = "#hardware .setup-text button", partButtons = "#one-arm .parts button"

// Opening all eleven takes a while, so this only covers the extremes.
for (const size of [[1440, 900], [1366, 607], [1093, 480], [390, 800]]) {
  test(`every hardware pop-up fits at ${size.join("x")}`, async ({ page }) => {
    test.slow()
    await open(page, size)
    await loaded(page)
    const buttons = [...await page.locator(setupButtons).all(), ...await page.locator(partButtons).all()]
    expect(buttons).toHaveLength(11)
    for (const button of buttons) {
      await button.click()
      const sheet = page.locator(".popup-sheet")
      // It slides in first. Without a graphics card, the first 3D drawing holds that up for a few seconds.
      await expect(async () => {
        const { edge, sideways, hidden } = await sheet.evaluate((sheet) => {
          const { left, right, top, bottom } = sheet.getBoundingClientRect()
          return { edge: Math.min(left, top, innerWidth - right, innerHeight - bottom), sideways: sheet.scrollWidth - sheet.clientWidth, hidden: sheet.scrollHeight - sheet.clientHeight }
        })
        expect(edge).toBeGreaterThan(0)
        expect(sideways).toBeLessThanOrEqual(0)
        if (size[0] > 1000 && size[1] > 600) expect(hidden).toBeLessThanOrEqual(1)
      }).toPass({ timeout: 20_000 })
      await page.getByRole("button", { name: "Close", exact: true }).click()
      await expect(page.locator(".popup")).toHaveCount(0)
    }
  })
}

test("the setup pop-up switches, stops at both ends and closes", async ({ page }) => {
  test.slow()
  await open(page, [1280, 680])
  await loaded(page)
  await page.locator(setupButtons).first().click()
  const shown = page.getByRole("tab", { selected: true })
  for (const name of ["Two arms", "One arm and a liquid handler", "One arm and a liquid handler"]) {
    await shown.press("ArrowRight")
    await expect(shown).toContainText(name)
  }
  await page.getByRole("tab", { name: "One arm that swaps tools" }).click()
  await shown.press("ArrowLeft")
  await expect(shown).toContainText("One arm that swaps tools")
  await page.keyboard.press("Escape")
  await expect(page.locator(".popup")).toHaveCount(0)
  await page.locator(partButtons).first().click()
  await page.mouse.click(4, 300)
  await expect(page.locator(".popup")).toHaveCount(0)
})

test("the notes on a part I'd make can be picked and let go", async ({ page }) => {
  test.slow()
  await open(page, [1280, 680])
  await loaded(page)
  await page.locator(partButtons).nth(4).click()
  const picked = page.locator(".make-notes [aria-pressed='true']")
  for (const note of await page.locator(".make-notes button").all()) {
    await note.click()
    await expect(picked).toHaveCount(1)
  }
  await page.getByRole("button", { name: "Reset" }).click()
  await expect(picked).toHaveCount(0)
})

test("every product link opens a page of its own", async ({ page }) => {
  test.slow()
  await open(page, [1280, 680])
  await loaded(page)
  const links: string[] = []
  for (const button of (await page.locator(partButtons).all()).slice(0, 3)) {
    await button.click()
    for (const link of await page.locator(".popup a").all()) {
      await expect(link).toHaveAttribute("target", "_blank")
      links.push((await link.getAttribute("href"))!)
    }
    await page.keyboard.press("Escape")
    await expect(page.locator(".popup")).toHaveCount(0)
  }
  expect(links).toHaveLength(16)
  expect(new Set(links).size).toBe(16)
  for (const link of links) expect(link).toMatch(/^https:\/\/\S+$/)
})

test("picking a feed lights up the inputs that feed it", async ({ page }) => {
  test.slow()
  await open(page, [1280, 680])
  await loaded(page)
  const inputs = page.locator(".senses button"), faded = page.locator(".senses [data-off]")
  await expect(inputs).toHaveCount(20)
  await expect(faded).toHaveCount(0)
  for (const [name, count] of [["Scripted", 18], ["Learned", 14], ["Skill checks", 14]] as const) {
    const feed = page.locator(".sense-feeds").getByRole("button", { name })
    await feed.click()
    await expect(feed).toHaveAttribute("aria-pressed", "true")
    await expect(faded).toHaveCount(20 - count)
    await expect(page.locator(`.sense-marks .${{ Scripted: "scripted", Learned: "learned", "Skill checks": "checks" }[name]}`)).toHaveCount(count)
  }
  await page.locator(".sense-feeds").getByRole("button", { name: "Skill checks" }).click()
  await page.mouse.move(5, 300)
  await expect(faded).toHaveCount(0)
})

for (const size of [[1440, 900], [1366, 607], [1093, 480], [390, 800]]) {
  test(`every input's pop-up fits at ${size.join("x")}`, async ({ page }) => {
    test.slow()
    await open(page, size)
    await loaded(page)
    for (const button of await page.locator(".senses button").all()) {
      await button.click()
      const sheet = page.locator(".popup-sheet")
      await expect(async () => {
        const { edge, sideways, hidden, picture } = await sheet.evaluate((sheet) => {
          const { left, right, top, bottom } = sheet.getBoundingClientRect()
          return { edge: Math.min(left, top, innerWidth - right, innerHeight - bottom), sideways: sheet.scrollWidth - sheet.clientWidth, hidden: sheet.scrollHeight - sheet.clientHeight, picture: sheet.querySelector("img")!.naturalWidth }
        })
        expect(edge).toBeGreaterThan(0)
        expect(sideways).toBeLessThanOrEqual(0)
        expect(picture).toBeGreaterThan(0)
        if (size[0] > 1000 && size[1] > 600) expect(hidden).toBeLessThanOrEqual(1)
      }).toPass({ timeout: 20_000 })
      await page.getByRole("button", { name: "Close", exact: true }).click()
      await expect(page.locator(".popup")).toHaveCount(0)
    }
  })
}
