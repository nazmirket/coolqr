import fs from 'node:fs'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const resolveModule = createRequire(import.meta.url).resolve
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
			const target = resolveModule(resolve(dirname(path), specifier))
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
const browser = await chromium.launch({ executablePath: process.env.COOLQR_BROWSER_PATH })
try {
	const page = await browser.newPage()
	await page.exposeFunction('decodeFallback', (dataUrl, expected) => {
		const scan = spawnSync(
			process.env.COOLQR_ZBAR_PATH || 'zbarimg',
			['--quiet', '--raw', '-'],
			{
				input: Buffer.from(dataUrl.split(',')[1], 'base64'),
				encoding: 'utf8',
				timeout: 5000,
			},
		)
		if (scan.error) throw scan.error
		if (scan.status === 4) return false // No symbol found.
		assert.equal(scan.status, 0, scan.stderr)
		return scan.stdout === expected + '\n'
	})
	await page.addScriptTag({ content: bundle })
	await page.addScriptTag({ path: resolveModule('jsqr') })
	await assert.rejects(
		page.evaluate(() =>
			window.qr.renderQR('invalid logo', { logo: { src: 'data:image/png,broken' } }),
		),
		/Unable to load logo image/,
	)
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
						if (canvas.width !== 420 || canvas.height !== 420)
							throw Error('Incorrect canvas size')
						const pixels = ctx.getImageData(0, 0, 420, 420).data
						const read = window.jsQR(pixels, 420, 420)
						if (read?.data !== data)
							failures.push({ data, dotStyle, dotLayout, logo: !!logo })
						else decoded++
						if (!logo) {
							const matrix = window.qr.encodeQR(data)
							const edge = i => Math.round((i * 420) / (matrix.size + 8))
							// Include the four-module quiet zone on every side.
							for (let r = -4; r < matrix.size + 4; r++)
								for (let c = -4; c < matrix.size + 4; c++) {
									const ink =
										r >= 0 &&
										c >= 0 &&
										r < matrix.size &&
										c < matrix.size &&
										!!matrix.modules[r * matrix.size + c]
									const x = Math.floor((edge(c + 4) + edge(c + 5)) / 2),
										y = Math.floor((edge(r + 4) + edge(r + 5)) / 2)
									// Light cells must stay entirely clear, not merely retain a light center.
									if (!ink)
										for (let py = edge(r + 4); py < edge(r + 5); py++)
											for (let px = edge(c + 4); px < edge(c + 5); px++) {
												const i = (py * 420 + px) * 4
												if (
													pixels[i] !== 242 ||
													pixels[i + 1] !== 246 ||
													pixels[i + 2] !== 233 ||
													pixels[i + 3] !== 255
												)
													throw Error(
														`Ink entered a light cell: ${dotStyle} at ${r},${c}`,
													)
											}
									const dark = pixels[(y * 420 + x) * 4] < 120
									if (dark !== ink)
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
			async function check(data, options) {
				const { size, logo } = options
				const canvas = await window.qr.renderQR(data, options)
				const pixels = canvas.getContext('2d').getImageData(0, 0, size, size).data
				const read = window.jsQR(pixels, size, size)
				if (read?.data === data) decoded++
				else if (!read && (await window.decodeFallback(canvas.toDataURL(), data))) {
					decoded++
					decoderFallbacks++
				} else failures.push({ data, ...options, logo: !!logo })
			}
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
									await check(data, options)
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
				await check(data, options)
			}
		}
		return { decoded, decoderFallbacks, pixelCases, failures }
	}, process.argv.includes('--full'))
	process.stdout.write(JSON.stringify(result, null, 2) + '\n')
	assert.equal(result.failures.length, 0)
} finally {
	await browser.close()
}
