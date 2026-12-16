import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createInterface } from 'node:readline'
import { chromium } from 'playwright-core'

const server = spawn(process.execPath, ['demo/.output/server/index.mjs'], {
	env: { NITRO_HOST: '127.0.0.1', NITRO_PORT: '0' },
	stdio: ['ignore', 'pipe', 'inherit'],
})
const lines = createInterface({ input: server.stdout })
const startup = setTimeout(() => server.kill(), 15000)
let browser
try {
	let url
	for await (const line of lines) {
		url = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
		if (url) break
	}
	clearTimeout(startup)
	assert.ok(url, 'Demo did not start on loopback')
	browser = await chromium.launch({ executablePath: process.env.COOLQR_BROWSER_PATH })
	const page = await browser.newPage()
	const link = page.getByRole('link', { name: 'Download PNG' })
	const input = page.getByLabel('URL or text')
	await page.goto(url)
	await link.waitFor()
	await input.fill('')
	await page.getByText('No content').waitFor()
	assert.ok(await page.getByRole('button', { name: 'Download PNG' }).isDisabled())

	// Hold just one completed export until a newer one is ready.
	await page.evaluate(() => {
		const original = HTMLCanvasElement.prototype.toBlob
		HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
			HTMLCanvasElement.prototype.toBlob = original
			original.call(
				this,
				blob => {
					window.releaseExport = () => callback(blob)
				},
				...args,
			)
		}
	})
	await input.fill('superseded')
	await page.waitForFunction(() => window.releaseExport !== undefined)
	await page.getByRole('button', { name: 'Portfolio' }).click()
	await link.waitFor()
	const current = await link.getAttribute('href')
	await page.evaluate(() => window.releaseExport())
	assert.equal(await page.getByAltText('Generated QR code').getAttribute('src'), current)
	assert.equal(await link.getAttribute('href'), current)

	const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
	const png = await readFile(await download.path())
	await page.addScriptTag({ path: createRequire(import.meta.url).resolve('jsqr') })
	const decoded = await page.evaluate(
		async bytes => {
			const image = await createImageBitmap(new Blob([new Uint8Array(bytes)]))
			const { width, height } = image
			const ctx = new OffscreenCanvas(width, height).getContext('2d')
			ctx.drawImage(image, 0, 0)
			const pixels = ctx.getImageData(0, 0, width, height).data
			return window.jsQR(pixels, width, height)?.data
		},
		[...png],
	)
	assert.equal(decoded, 'https://example.com/portfolio')
	process.stdout.write(
		'Preview recovery, out-of-order completion and PNG download passed\n',
	)
} finally {
	clearTimeout(startup)
	server.kill()
	await browser?.close()
}
