import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium, expect } from '@playwright/test'

const browser = await chromium.launch({
  executablePath: process.env.SC_CHROMIUM || undefined,
  args: ['--no-sandbox'],
})
const url = pathToFileURL(resolve('dist-demo/SmartCare-MVP-Demo.html')).href
try {
  for (const viewport of [{width: 1280, height: 800}, {width: 390, height: 844}]) {
    const context = await browser.newContext({ viewport, offline: true })
    const page = await context.newPage()
    const unexpected = []
    page.on('request', request => {
      if (/^https?:/.test(request.url())) unexpected.push(request.url())
    })
    page.on('pageerror', error => unexpected.push(error.message))
    try {
      await page.goto(url)
      await expect(page.getByRole('heading', {name: 'From booking to follow-up'})).toBeVisible()
      await page.getByRole('button', {name: '11:30'}).click()
      await page.getByRole('button', {name: 'Book visit'}).click()
      await expect(page.getByRole('status')).toHaveText('Requested')
      await page.getByRole('button', {name: 'Doctor', exact: true}).click()
      await expect(page.getByRole('heading', {name: 'Sam Rivera · 11:30'})).toBeVisible()
      await page.getByRole('button', {name: 'Confirm visit'}).click()
      await expect(page.getByRole('status')).toHaveText('Confirmed')
      await page.getByRole('button', {name: 'Patient', exact: true}).click()
      await expect(page.getByRole('status')).toHaveText('Confirmed')
      await page.getByRole('button', {name: 'Doctor', exact: true}).click()
      await page.getByRole('button', {name: 'Complete visit'}).click()
      await expect(page.getByRole('status')).toHaveText('Completed')
      await page.getByRole('button', {name: 'Patient', exact: true}).click()
      await page.getByText('Open example visit summary').click()
      await expect(page.getByText(/Fictional note:/)).toBeVisible()
      if (process.env.SC_SCREENSHOT && viewport.width === 1280) {
        await page.screenshot({path: process.env.SC_SCREENSHOT, fullPage: true})
      }
      await page.getByRole('button', {name: 'Admin', exact: true}).click()
      await page.getByRole('button', {name: 'Verify sample doctor'}).click()
      await expect(page.getByRole('status')).toHaveText(/Verified/)
      await page.getByRole('button', {name: 'Restart demo'}).click()
      await expect(page.getByRole('status')).toHaveText('Available')
      await page.getByRole('button', {name: 'Admin', exact: true}).click()
      await expect(page.getByRole('status')).toHaveText(/Under review/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
      expect(unexpected).toEqual([])
      console.log(`PASS: ${viewport.width}px offline workflow, summary, review, and reset`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
