import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const [width, height] of [
    [1440, 940],
    [1280, 800],
    [390, 844],
    [320, 700],
  ]) {
    if (process.env.WIDTH && width !== +process.env.WIDTH) continue
    const mobile = width < 900
    const pg = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
    })
    pg.setDefaultTimeout(4800)
    const errors = []
    pg.on('pageerror', (err) => {
      errors.push(err.message)
      console.log(err)
    })
    pg.on('console', (msg) => {
      if (['warning', 'error'].includes(msg.type()))
        console.log(msg.text().slice(0, 200))
    })
    await pg.goto(process.env.URL || 'http://127.0.0.1:5173/')
    await pg.waitForSelector('.element')
    await pg.evaluate(() => document.fonts.ready)
    await pg.waitForTimeout(500)
    if (process.env.CAPTURE)
      await pg.screenshot({ path: '../scratch/' + width + '.png' })
    const click = async (locator) => (mobile ? locator.tap() : locator.click())
    const btn = (name) => pg.getByRole('button', { name, exact: true }).first()
    const item = (name) => pg.locator('[data-item="' + name + '"]').first()

    const menu = pg.locator('.floatButton')
    const tools = pg.locator('.floatingMenu')
    const openMenu = async () => {
      if (mobile && !(await tools.isVisible())) await click(menu)
    }
    const command = async (name) => {
      await openMenu()
      await click(btn(name))
    }
    if (mobile) {
      const size = await pg.locator('.screen').boundingBox()
      assert(
        Math.abs(size.width - width) < 0.1 &&
          Math.abs(size.height - height) < 0.1,
      )
      assert.equal(
        await pg.locator('header,.dock,.deviceRow,.status').count(),
        0,
      )
      await click(menu)
      assert(await tools.isVisible())
      await click(menu)
      assert(!(await tools.isVisible()))
      await click(menu)
      await pg.touchscreen.tap(26, 104)
      assert(!(await tools.isVisible()))
      assert.equal(await pg.locator('.selected').count(), 0)
      const c = await pg.context().newCDPSession(pg)
      const box = await menu.boundingBox()
      for (const [type, points] of [
        ['touchStart', [{ x: box.x + 25, y: box.y + 25 }]],
        ['touchMove', [{ x: 48, y: 138 }]],
        ['touchEnd', []],
      ]) {
        await pg.waitForTimeout(100)
        await c.send('Input.dispatchTouchEvent', { type, touchPoints: points })
      }
      await c.detach()
      await pg.waitForTimeout(250)
      assert(!(await tools.isVisible()), 'drag must not open the menu')
      assert(Math.abs((await menu.boundingBox()).x - 23) < 1)
      await pg.reload()
      await pg.waitForSelector('.element')
      await pg.waitForTimeout(230)
      assert(
        Math.abs((await menu.boundingBox()).x - 23) < 1,
        'restores the menu position',
      )
      await pg.setViewportSize({ width: 932, height: width })
      await pg.waitForTimeout(220)
      const rotated = await menu.boundingBox()
      assert(
        rotated.x >= 0 &&
          rotated.y >= 0 &&
          rotated.x + 50 <= 932 &&
          rotated.y + 50 <= width,
      )
      await pg.setViewportSize({ width, height })
      await pg.waitForTimeout(220)
      await click(menu)
      await click(btn('Apuviivat'))
      assert.equal(await btn('Apuviivat').getAttribute('aria-pressed'), 'false')
      await click(btn('Apuviivat'))
      await click(menu)
    }

    const close = () => click(btn('Sulje'))
    const focus = () => pg.locator('.selected')
    await click(item('Reinebringen'))
    const edit = pg.getByLabel('Pikamuokkaus')
    await edit.fill('Lofootit')
    await click(btn('Hyväksy'))
    await item('Lofootit').waitFor()
    await pg.keyboard.press('Control+z')
    await item('Reinebringen').waitFor()
    await command('Esikatsele')
    await click(item('Näytä reitti'))
    await item('Takaisin').waitFor()
    await click(item('Takaisin'))
    await item('Näytä reitti').waitFor()
    await click(btn('Lopeta esikatselu'))
    await openMenu()
    await click(pg.locator('.project'))
    await click(btn('Uusi tyhjä projekti'))
    if (mobile) {
      // Check the actual overlay, not just the coordinates returned by the solver.
      await command('Lisää elementti (A)')
      await click(btn('Muoto'))
      await click(btn('Soikio'))
      const ellipse = await focus().boundingBox()
      const grip = await pg.locator('.handles .e').boundingBox()
      await pg.mouse.move(grip.x + 5, grip.y + 5)
      await pg.mouse.down()
      await pg.mouse.move(
        grip.x + 5 - ellipse.width + ellipse.height + 2,
        grip.y + 5,
        { steps: 7 },
      )
      await pg.locator('.ratio.round').waitFor()
      assert(
        (await pg.locator('.measure.dimensions').textContent()).includes(
          'Ympyrä',
        ),
      )
      if (process.env.CAPTURE)
        await pg.screenshot({ path: '../scratch/round.png' })
      await pg.mouse.up()
      const circle = await focus().boundingBox()
      assert(Math.abs(circle.width - circle.height) < 0.1)
      await pg.keyboard.press('Delete')
      await pg.keyboard.press('b')
      const button = await focus().boundingBox()
      await pg.mouse.move(
        button.x + button.width / 2,
        button.y + button.height / 2,
      )
      await pg.mouse.down()
      await pg.mouse.move(width / 2, height * 0.25 + 2, { steps: 6 })
      await pg.getByText('¼', { exact: true }).first().waitFor()
      await pg.mouse.up()
      const top = await focus().boundingBox()
      assert(Math.abs(top.y + top.height / 2 - height * 0.25) < 1)
      await pg.keyboard.press('Control+d')
      const second = await focus().boundingBox()
      await pg.mouse.move(
        second.x + second.width / 2,
        second.y + second.height / 2,
      )
      await pg.mouse.down()
      await pg.mouse.move(width / 2, height * 0.75, { steps: 7 })
      await pg.locator('.equalWidth.equalHeight').first().waitFor()
      assert(
        (await pg.locator('.dimensions').textContent()).includes('Sama koko'),
      )
      assert((await pg.locator('.axis.vx').count()) >= 3)
      if (process.env.CAPTURE)
        await pg.screenshot({ path: '../scratch/equal.png' })
      await pg.mouse.up()
      assert.equal(await pg.locator('.guides').count(), 0)
      await pg.keyboard.press('Delete')
      await click(item('Painike'))
      await close()
      await pg.keyboard.press('Delete')
    }
    await command('Lisää alapalkki')
    await click(item('Haku'))
    if (mobile) {
      await pg.waitForTimeout(400)
      if (process.env.CAPTURE)
        await pg.screenshot({ path: '../scratch/link.png' })
      const box = await item('Haku').boundingBox(),
        dialog = await pg.locator('.dialog').boundingBox()
      assert(box.y + box.height < dialog.y)
    }
    await click(btn('Luo ja avaa uusi sivu'))
    await pg.waitForTimeout(500)
    await command('Lisää teksti (T)')
    await pg.waitForTimeout(200)
    const from = await focus().boundingBox()
    const x = from.x + from.width / 2,
      y = from.y + from.height / 2
    if (mobile) {
      const c = await pg.context().newCDPSession(pg)
      for (const [type, points] of [
        ['touchStart', [{ x, y }]],
        ['touchMove', [{ x: x + 23, y: y - 102 }]],
        ['touchEnd', []],
      ]) {
        await pg.waitForTimeout(100)
        await c.send('Input.dispatchTouchEvent', { type, touchPoints: points })
      }
      await c.detach()
    } else {
      await pg.mouse.move(x, y)
      await pg.mouse.down()
      await pg.mouse.move(x + 22, y - 100, { steps: 10 })
      await pg.mouse.up()
    }
    await pg.waitForTimeout(200)
    const to = await focus().boundingBox()
    assert(to.y < from.y - 70, 'drag')
    assert(Math.abs(to.height - from.height) < 1, 'drag keeps the layer height')
    const grip = pg.locator('.handles .e')
    const r = await grip.boundingBox()
    if (mobile) {
      const c = await pg.context().newCDPSession(pg)
      for (const [type, points] of [
        ['touchStart', [{ x: r.x + 4, y: r.y + 4 }]],
        ['touchMove', [{ x: r.x + 50, y: r.y + 4 }]],
        ['touchEnd', []],
      ]) {
        await pg.waitForTimeout(100)
        await c.send('Input.dispatchTouchEvent', { type, touchPoints: points })
      }
      await c.detach()
    } else {
      await pg.mouse.move(r.x + 3, r.y + 3)
      await pg.mouse.down()
      await pg.mouse.move(r.x + 48, r.y + 3, { steps: 6 })
      await pg.mouse.up()
    }
    await pg.waitForTimeout(150)
    assert((await focus().boundingBox()).width > from.width + 30, 'resize')
    if (mobile) await command('Muotoilu')
    await pg.locator('textarea').fill('Hakusivu')
    if (mobile) await close()
    await command('Esikatsele')
    await click(item('Koti'))
    assert.equal(await item('Hakusivu').count(), 0)
    await click(item('Haku'))
    await item('Hakusivu').waitFor()
    await click(btn('Lopeta esikatselu'))
    await pg.reload()
    await item('Haku').waitFor()
    await command('Esikatsele')
    await click(item('Haku'))
    await item('Hakusivu').waitFor()
    await click(btn('Lopeta esikatselu'))
    await pg.keyboard.press('b')
    await pg.keyboard.press('l')
    await click(btn('Sivu 2'))
    await pg.waitForTimeout(300)
    await command('Lisää elementti (A)')
    await click(btn('Muoto'))
    await click(btn('Tähti'))
    await pg.keyboard.press('s')
    await click(btn('Lisää sisälle'))
    await click(btn('Teksti'))
    await pg.locator('[data-item="Tähti"] [data-item="Teksti"]').waitFor()
    await pg.keyboard.press('Control+z')
    assert.equal(
      await pg.locator('[data-item="Tähti"] [data-item="Teksti"]').count(),
      0,
    )
    await pg.keyboard.press('Control+Shift+z')
    await pg.locator('[data-item="Tähti"] [data-item="Teksti"]').waitFor()
    await pg.keyboard.press('Escape')
    await openMenu()
    await click(pg.locator('.project'))
    await click(
      pg.locator('.dialog .choice').filter({ hasText: 'Vie projekti' }),
    )
    const pending = pg.waitForEvent('download')
    await click(btn('Lataa projekti (.json)'))
    const file = await pending
    await pg.locator('input[type=file]').setInputFiles([])
    await openMenu()
    await click(pg.locator('.project'))
    const chooser = pg.waitForEvent('filechooser')
    await click(btn('Tuo projekti'))
    await (await chooser).setFiles(await file.path())
    await pg.locator('.dialog').waitFor({ state: 'hidden' })
    await item('Painike').waitFor()
    await pg.keyboard.press('Escape')
    await command('Sivun asetukset')
    await pg.getByLabel('Vierityssuunta').selectOption('y')
    if (mobile) await close()
    const scrolled = await pg.locator('.scroll').evaluate((el) => {
      el.scrollTo(200, 340)
      return [el.scrollLeft, el.scrollTop]
    })
    assert.deepEqual(scrolled, [0, 340])
    await pg.keyboard.press('a')
    const svg = pg.waitForEvent('filechooser')
    await click(pg.locator('.gridMenu').getByText('Kuva', { exact: true }))
    await (
      await svg
    ).setFiles({
      name: 'logo.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="44" fill="red"/></svg>',
      ),
    })
    await item('logo.svg').waitFor()
    await pg.keyboard.press('s')
    await click(btn('Pintatyylit'))
    await click(btn('Neon'))
    await close()
    await pg.keyboard.press('s')
    await click(btn('Väripaletit'))
    assert.equal(await pg.locator('.swatches').count(), 32)
    await click(pg.locator('.swatches button').first())
    await close()
    if (mobile) await command('Laitteen koko')
    else await click(pg.locator('.deviceRow').getByText('iPhone 15 Pro'))
    await click(pg.locator('.choice').filter({ hasText: 'Pixel 9' }))
    if (mobile) {
      const after = await pg.locator('.screen').boundingBox()
      assert(
        Math.abs(after.width - width) < 0.1 &&
          Math.abs(after.height - height) < 0.1,
      )
    } else {
      assert.deepEqual(
        await pg
          .locator('.frame')
          .evaluate((el) => [el.offsetWidth, el.offsetHeight]),
        [434, 945],
      )
    }
    await pg.keyboard.press('n')
    await click(
      pg.locator('.dialog .nodeName').filter({ hasText: 'Alapalkki' }).first(),
    )
    if (!mobile) await close()
    await click(btn('Lisää valikkopainike'))
    await item('Valikko').waitFor()
    assert.deepEqual(errors, [])
    console.log('OK', width)
    await pg.close()
  }
} finally {
  await browser.close()
}
