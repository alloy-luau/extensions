// Checks which server the extension starts, against stand-in binaries
// on a PATH of their own. `alloy lsp` is the server since alloy 0.3; a
// machine with alloy 0.2 has `alloy-lsp` and an `alloy` with no `lsp`
// command, and must still get a server.
//
// Usage: npm test
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { findServer } from '../out/server.js'

if (process.platform === 'win32') {
	console.log('server: the stand-ins are shell scripts; skipped on Windows')
	process.exit(0)
}

// What each stand-in does with its arguments, as the real one does.
const NEW_ALLOY =
	'[ "$1" = lsp ] && [ "$2" = --version ] && echo "alloy lsp 0.3.0" && exit 0\nexit 1\n'
const OLD_ALLOY = 'echo "error: unknown command \\`$1\\`" >&2\nexit 1\n'
const OLD_SERVER = 'echo "alloy-lsp 0.2.1 (alloy 0.2.1)"\n'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'alloy-server-'))

/** A folder of stand-ins, and the environment that has only it on PATH. */
function machine(name, binaries) {
	const dir = path.join(root, name)
	fs.mkdirSync(dir)
	for (const [file, body] of Object.entries(binaries)) {
		fs.writeFileSync(path.join(dir, file), `#!/bin/sh\n${body}`, {
			mode: 0o755,
		})
	}
	return { dir, where: { env: { PATH: dir } } }
}

const fresh = machine('fresh', { alloy: NEW_ALLOY })
const old = machine('old', { alloy: OLD_ALLOY, 'alloy-lsp': OLD_SERVER })
const mixed = machine('mixed', { alloy: NEW_ALLOY, 'alloy-lsp': OLD_SERVER })
const empty = machine('empty', {})

try {
	// alloy 0.3 on PATH and no alloy-lsp anywhere.
	assert.deepEqual(await findServer('', fresh.where), {
		command: 'alloy',
		lead: ['lsp'],
		version: 'alloy lsp 0.3.0',
	})

	// An old alloy and its alloy-lsp: the old server starts as before.
	assert.deepEqual(await findServer('', old.where), {
		command: 'alloy-lsp',
		lead: [],
		version: 'alloy-lsp 0.2.1 (alloy 0.2.1)',
	})

	// A new alloy beside an alloy-lsp that an old install left behind.
	assert.equal((await findServer('', mixed.where))?.command, 'alloy')

	// Nothing installed.
	assert.equal(await findServer('', empty.where), undefined)

	// The setting names an old alloy-lsp file: no `lsp` in front.
	const oldServer = path.join(old.dir, 'alloy-lsp')
	assert.deepEqual(await findServer(oldServer, empty.where), {
		command: oldServer,
		lead: [],
		version: 'alloy-lsp 0.2.1 (alloy 0.2.1)',
	})

	// The setting names alloy.
	const alloy = path.join(fresh.dir, 'alloy')
	assert.deepEqual(await findServer(alloy, empty.where), {
		command: alloy,
		lead: ['lsp'],
		version: 'alloy lsp 0.3.0',
	})

	// The setting names a file that is not there: the start reports it.
	const missing = await findServer(
		path.join(root, 'nowhere', 'alloy'),
		empty.where,
	)
	assert.deepEqual(missing?.lead, ['lsp'])
	assert.match(missing?.version ?? '', /^unknown \(/)
} finally {
	fs.rmSync(root, { recursive: true, force: true })
}

console.log('server: 7 cases, 0 failures')
