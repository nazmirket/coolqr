import fs from 'node:fs'
import { createRequire } from 'node:module'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { dirname, join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
if (!process.env.COOLQR_DECODER_PATH)
	throw new Error('Set COOLQR_DECODER_PATH to a local jsQR 1.4.0 browser bundle')
const { chromium } = require(process.env.COOLQR_PLAYWRIGHT_MODULE || 'playwright')
const root = process.cwd()
// Bundle the actual CommonJS entry point so the probe follows internal imports.
const modules = new Map()
function collectModule(path) {
	if (modules.has(path)) return modules.get(path).id
	const id = modules.size
	const module = { id, source: fs.readFileSync(path, 'utf8') }
	modules.set(path, module)
	module.source = module.source.replace(
		/\brequire\("(\.\.?\/[^"\n]+)"\)/g,
		(_, specifier) => {
			const target = require.resolve(resolve(dirname(path), specifier))
			return `load(${collectModule(target)})`
		},
	)
	return id
}
const entry = collectModule(join(root, 'dist/index.js'))
const factories = [...modules.values()].map(
	({ source }) => `(exports, load) => {${source}\n}`,
)
const bundle = `(() => {
	const factories = [${factories.join(',')}];
	const cache = [];
	function load(id) {
		if (!cache[id]) {
			cache[id] = {};
			factories[id](cache[id], load);
		}
		return cache[id];
	}
	window.qr = load(${entry});
})();`
;(async () => {
	const output = join(root, '.work', 'temp', 'check-rendering')
	fs.mkdirSync(output, { recursive: true })
	const scratch = fs.mkdtempSync(join(output, 'run-'))
	let browser
	let imageNumber = 0
	try {
		browser = await chromium.launch({
			executablePath: process.env.COOLQR_BROWSER_PATH,
			headless: true,
		})
		const page = await browser.newPage()
		await page.exposeFunction('decodeFallback', async (dataUrl, expected) => {
			if (!process.env.COOLQR_ZBAR_PATH) return false
			const path = join(scratch, `${imageNumber++}.png`)
			fs.writeFileSync(path, Buffer.from(dataUrl.split(',')[1], 'base64'))
			try {
				const { stdout } = await promisify(execFile)(
					process.env.COOLQR_ZBAR_PATH,
					['--quiet', '--raw', path],
					{ timeout: 5000 },
				)
				return stdout === expected + '\n'
			} catch {
				return false
			} finally {
				fs.unlinkSync(path)
			}
		})
		await page.setContent('<html></html>')
		await page.addScriptTag({ content: bundle })
		await page.addScriptTag({ path: process.env.COOLQR_DECODER_PATH })
		const result = await page.evaluate(async full => {
			const failures = []
			let decoderFallbacks = 0
			let decoded = 0,
				pixelCases = 0
			const styles = [
				'square',
				'rounded',
				'circle',
				'diamond',
				'hexagon',
				'octagon',
				'squircle',
				'leaf',
				'horizontal',
				'vertical',
			]
			const svg = s => 'data:image/svg+xml,' + encodeURIComponent(s)
			const logos = [
				undefined,
				{
					src: svg(
						'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="30" fill="#127542"/></svg>',
					),
					padding: 0,
				},
				{
					src: svg(
						'<svg xmlns="http://www.w3.org/2000/svg" width="180" height="45"><rect width="180" height="45" fill="#294536"/></svg>',
					),
					padding: 3,
				},
			]
			for (const data of [
				'https://example.com/coolqr',
				'Hello, İstanbul 🌿',
				'0123456789012345678901234567890123456789',
			])
				for (const dotStyle of styles)
					for (const dotLayout of ['connected', 'isolated'])
						for (const logo of logos) {
							const canvas = await window.qr.renderQR(data, {
								size: 420,
								dotStyle,
								dotLayout,
								logo,
								background: '#f2f6e9',
							})
							const ctx = canvas.getContext('2d')
							const pixels = ctx.getImageData(0, 0, 420, 420).data
							const read = window.jsQR(pixels, 420, 420)
							if (read?.data !== data)
								failures.push({ data, dotStyle, dotLayout, logo: !!logo })
							else decoded++
							if (!logo) {
								const matrix = window.qr.encodeQR(data)
								const edge = i => Math.round((i * 420) / (matrix.size + 8))
								for (let r = 0; r < matrix.size; r++)
									for (let c = 0; c < matrix.size; c++) {
										const x = Math.floor((edge(c + 4) + edge(c + 5)) / 2),
											y = Math.floor((edge(r + 4) + edge(r + 5)) / 2)
										// Light cells must stay entirely clear, not merely retain a light center.
										if (!matrix.modules[r * matrix.size + c])
											for (let py = edge(r + 4); py < edge(r + 5); py++)
												for (let px = edge(c + 4); px < edge(c + 5); px++)
													if (pixels[(py * 420 + px) * 4] !== 242)
														throw Error('Ink entered a light cell: ' + dotStyle)
										const dark = pixels[(y * 420 + x) * 4] < 120
										if (dark !== !!matrix.modules[r * matrix.size + c])
											throw Error('Module center changed ' + dotStyle + ' ' + r + ',' + c)
									}
								pixelCases++
							}
						}
			// A transparent image must leave every pixel unchanged, including connected contours.
			const invisible = {
				src: svg('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>'),
				padding: 8,
			}
			const base = await window.qr.renderQR('transparent test', {
				errorCorrectionLevel: 'H',
				dotStyle: 'circle',
			})
			const clear = await window.qr.renderQR('transparent test', {
				logo: invisible,
				dotStyle: 'circle',
			})
			if (base.toDataURL() !== clear.toDataURL())
				throw Error('Transparent logo erased modules')
			// Full sweep crosses dot/layout choices with every finder frame/center pair.
			if (full) {
				let caseNumber = 0
				for (const data of [
					'https://example.com/portfolio',
					'Hello, İstanbul 🌿',
					'https://example.com/dense?' + 'abc123'.repeat(24),
				])
					for (const dotStyle of styles)
						for (const dotLayout of ['connected', 'isolated'])
							for (const finderStyle of ['square', 'rounded', 'circle'])
								for (const finderInnerStyle of ['square', 'rounded', 'circle', 'diamond'])
									for (const size of [320, 512]) {
										const pattern = ['solid', 'linear', 'radial', 'checker'][
											caseNumber++ % 4
										]
										const logo =
											caseNumber % 3 === 0
												? { ...logos[1], scale: 0.12, padding: 2 }
												: undefined
										const options = {
											size,
											dotStyle,
											dotLayout,
											finderStyle,
											finderInnerStyle,
											pattern,
											logo,
											foreground: '#20245d',
											accent: '#4549a3',
											background: '#f4f4ff',
											finderColor: '#20245d',
											finderInnerColor: '#4549a3',
										}
										const canvas = await window.qr.renderQR(data, options)
										const pixels = canvas
											.getContext('2d')
											.getImageData(0, 0, size, size).data
										if (window.jsQR(pixels, size, size)?.data === data) decoded++
										else if (await window.decodeFallback(canvas.toDataURL(), data)) {
											decoded++
											decoderFallbacks++
										} else failures.push({ data, ...options, logo: !!logo })
									}
				// Guard both sides of the pixel-density boundary: strengthening every
				// horizontal stroke fixed 320px but regressed the same symbol at 512px.
				for (const size of [319, 320, 321, 328, 384, 512]) {
					const data = 'https://example.com/dense?' + 'abc123'.repeat(24)
					const options = {
						size,
						dotStyle: 'horizontal',
						dotLayout: 'connected',
						finderStyle: 'circle',
						finderInnerStyle: 'square',
						foreground: '#20245d',
						accent: '#4549a3',
						background: '#f4f4ff',
						finderColor: '#20245d',
						finderInnerColor: '#4549a3',
					}
					const canvas = await window.qr.renderQR(data, options)
					const pixels = canvas.getContext('2d').getImageData(0, 0, size, size).data
					if (window.jsQR(pixels, size, size)?.data === data) decoded++
					else if (await window.decodeFallback(canvas.toDataURL(), data)) {
						decoded++
						decoderFallbacks++
					} else failures.push({ data, ...options, logo: false })
				}
			}
			return { decoded, decoderFallbacks, pixelCases, failures }
		}, process.argv.includes('--full'))
		process.stdout.write(JSON.stringify(result, null, 2) + '\n')
		assert.equal(result.failures.length, 0)
	} finally {
		try {
			await browser?.close()
		} finally {
			fs.rmSync(scratch, { recursive: true, force: true })
		}
	}
})()
