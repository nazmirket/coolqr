const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } = require('node:fs')
const { createRequire } = require('node:module')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const test = require('node:test')

test('the npm archive works for Node and TypeScript consumers', async t => {
	const dir = mkdtempSync(join(tmpdir(), 'coolqr-'))
	t.after(() => rmSync(dir, { recursive: true, force: true }))
	const [archive] = JSON.parse(
		execFileSync('npm', [
			'pack',
			'--ignore-scripts',
			'--json',
			'--pack-destination',
			dir,
		]),
	)
	const files = archive.files.map(file => file.path)
	const expected = ['package.json', 'README.md', 'LICENSE', 'Changelog.md']
	for (const entry of readdirSync('dist', { recursive: true, withFileTypes: true })) {
		if (entry.isFile())
			expected.push(join(entry.parentPath, entry.name).replaceAll('\\', '/'))
	}
	assert.deepEqual(files.sort(), expected.sort())

	// Resolve by package name outside the checkout, so missing exports cannot fall back to dist/.
	const pkg = join(dir, 'node_modules', 'coolqr')
	mkdirSync(pkg, { recursive: true })
	execFileSync('tar', [
		'-xzf',
		join(dir, archive.filename),
		'--strip-components=1',
		'-C',
		pkg,
	])
	const consumer = createRequire(join(dir, 'index.cjs'))
	const { encodeQR, renderQR } = consumer('coolqr')
	const qr = encodeQR('https://example.com')
	assert.equal(qr.size, 21 + 4 * (qr.version - 1))
	assert.equal(qr.modules.length, qr.size * qr.size)
	assert.equal(qr.functionModules.length, qr.size * qr.size)
	await assert.rejects(renderQR('https://example.com'), /requires a browser/)
	copyFileSync('tests/consumer.ts', join(dir, 'consumer.ts'))
	execFileSync(
		process.execPath,
		[
			require.resolve('typescript/bin/tsc'),
			'--ignoreConfig',
			'--strict',
			'--noEmit',
			'--module',
			'node16',
			'--target',
			'es2020',
			'consumer.ts',
		],
		{ cwd: dir, stdio: 'inherit' },
	)
})
