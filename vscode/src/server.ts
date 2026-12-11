// Finds the language server. No import of `vscode`, so
// `scripts/server.mjs` runs the rule against stand-in binaries.
//
// The server is `alloy lsp` since alloy 0.3. In alloy 0.2 and older it
// is a binary of its own, `alloy-lsp`, and that `alloy` has no `lsp`
// command.
import { execFile } from 'node:child_process'
import { basename } from 'node:path'

/** How the server starts. */
export interface Server {
	command: string
	/** What goes in front of the server options: `lsp`, or nothing. */
	lead: string[]
	/** The `--version` line, for the log. */
	version: string
}

/** Where the probe runs. A tool manager picks the version of `alloy`
 *  from the working directory, so the probe runs where the server will. */
export interface Where {
	cwd?: string
	env: NodeJS.ProcessEnv
}

/** What to say when no server answers. */
export const NO_SERVER =
	'cannot find the language server: no `alloy` on PATH answers `alloy lsp`. ' +
	'Install alloy with `cargo install alloy-luau`, `rokit add alloy-luau/alloy`, ' +
	'or `embr tool add alloy`. Or set alloy-luau.server.path.'

/** Runs `command ...lead --version`. `execFile` finds the command the
 *  way the client's spawn does, so a probe that answers is a server
 *  that starts. */
function ask(
	command: string,
	lead: readonly string[],
	where: Where,
): Promise<{ ok: boolean; text: string }> {
	return new Promise((resolve) => {
		execFile(
			command,
			[...lead, '--version'],
			{ ...where, timeout: 5000 },
			(error, stdout) => {
				resolve(
					error
						? { ok: false, text: error.message }
						: { ok: true, text: stdout.trim() },
				)
			},
		)
	})
}

/**
 * The server to start, or nothing when the machine has none.
 *
 * A path from the setting starts as its file name says: `alloy-lsp` is
 * the old server and takes the options as they are, and any other name
 * is `alloy` and takes `lsp` first.
 *
 * With no setting, `alloy` on PATH is the server when it answers
 * `alloy lsp --version`. An `alloy` of 0.2 or older fails there, and
 * `alloy-lsp` on PATH is the server instead. So a new `alloy` wins over
 * an `alloy-lsp` that an old install left behind.
 */
export async function findServer(
	configured: string,
	where: Where,
): Promise<Server | undefined> {
	if (configured.length > 0) {
		const old = basename(configured).replace(/\.exe$/i, '') === 'alloy-lsp'
		const lead = old ? [] : ['lsp']
		const answer = await ask(configured, lead, where)
		return {
			command: configured,
			lead,
			version: answer.ok ? answer.text : `unknown (${answer.text})`,
		}
	}
	for (const [command, lead] of [
		['alloy', ['lsp']],
		['alloy-lsp', []],
	] as const) {
		const answer = await ask(command, lead, where)
		if (answer.ok) {
			return { command, lead: [...lead], version: answer.text }
		}
	}
	return undefined
}
