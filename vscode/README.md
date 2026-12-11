# Alloy for VS Code

Language support for Alloy (`.aly`) and Alloy JSX (`.alx`).

The extension starts the language server, `alloy lsp`, and speaks the
Language Server Protocol to it. It takes `alloy` from `PATH`. Set
`alloy-luau.server.path` for another location. Install `alloy` with
`cargo install alloy-luau`, `rokit add alloy-luau/alloy`, or
`embr tool add alloy`.

Alloy 0.2 and older has the server as a second binary, `alloy-lsp`. The
extension still starts it in two cases: the `alloy` on `PATH` has no `lsp`
command, or `alloy-luau.server.path` names a file called `alloy-lsp`. An
`alloy` that has the `lsp` command wins over an `alloy-lsp` on `PATH`.

The server runs `luau-lsp` as a child: `alloy-luau.server.luauLspPath` when
set, else the binary of the luau-lsp extension when it is installed, else
the one on `PATH`. The `bin` directories of `~/.alloy`, `~/.ember`,
`~/.rokit`, `~/.aftman`, `~/.foreman`, `~/.cargo`, and `~/.local` join the
server's PATH, because a VS Code started from a desktop launcher does not
read the shell profile.

## Types

The Roblox globals come from the same files the luau-lsp extension
downloads: `globalTypes.<securityLevel>.d.luau` and `api-docs.json`. The
extension uses that download when it exists, else it downloads its own copy
once. `luau-lsp.types.roblox.securityLevel` picks the level and
`luau-lsp.platform.type` set to `standard` turns the globals off.
`luau-lsp.types.definitionFiles` and `alloy-luau.types.definitionFiles` add
more files.

## Flags

The server passes Luau flags to luau-lsp the way the luau-lsp extension
does, under `alloy-luau.fflags`: `enableByDefault` turns every boolean
flag on (default true), `sync` reads the flags Roblox publishes for
Studio (default true), `enableNewSolver` keeps the new type solver on
(default true; Alloy's emitted code needs it), and `override` sets
single flags last. A change restarts the server.

Alloy has feature flags of its own, for a feature that is not the
default yet. The name of each one starts with `Alloy`, and `override`
takes it beside the Luau flags: `{ "AlloyNativeIfLocal": true }`. The
server keeps the `Alloy` names and passes the rest to luau-lsp. The list
goes over `[fflags]` in alloy.toml, in the editor alone: `alloy build`
reads the file.

## Typing helpers

Two settings write the closing half of a pair while you type. Both are on
by default. Neither opens a suggestion popup.

`alloy-luau.autoEnd` writes the `end` of a block after Enter. The line
that opens the block decides the indentation, and the cursor stays on the
line between the two: `function`, `if`, `for`, `while`, `do`, `repeat`,
`struct`, `enum`, `interface`, `trait`, `impl`, `macro`, and `match`. The
server answers the Enter as an on-type format, so it needs
`editor.formatOnType`, which this extension turns on for Alloy files.

`alloy-luau.autoCloseTags` writes the closing tag of a `.alx` element
after the `>` that ends the opening tag, and leaves the cursor between
the two. A self-closing tag, a closing tag, a `>` in a string or a `{ }`
hole, and an element that already closes get nothing. Enter between the
two tags then gives each tag its own line, with the cursor indented
between them.

## Deprecated members

The engine keeps an old name beside the current one, and the completion
row says so: `brickColor` stands beside `BrickColor` with a line through
it, and its text opens with the deprecation note. The rows the server
builds itself, such as the properties of `new Instance("Part") { }`,
carry the same mark as the rows luau-lsp sends.

Two settings leave those rows out. Both are off by default.

`alloy-luau.hideRobloxDeprecated` drops a member the Roblox API marks
deprecated from every list. A method the project declares on a foreign
type keeps its place: `impl BasePart as function destroy(self)` is the
author's own name, whatever the engine calls it.

`alloy-luau.hideAllDeprecated` drops what the source marks
`@deprecated` as well: functions, methods, namespaces, and the members
of a namespace. Hover and go to definition still answer on a name
written by hand, so old code still reads.

## Commands

- `Alloy: Restart Language Server`

## Sourcemap

`alloy-luau.sourcemap.file` is the sourcemap the server reads, relative to
the project root; `sourcemap.json` by default. With
`alloy-luau.sourcemap.autogenerate` on, every save of a script runs
`alloy-luau.sourcemap.generatorCommand` in the root, which defaults to
`rojo sourcemap --output ${sourcemapFile}`, so the file setting decides the
output. `Alloy: Generate Sourcemap` runs it once.

## Studio plugin

`alloy-luau.studioPlugin.enabled` lets the luau-lsp Studio companion plugin
connect to the Alloy server, so the DataModel tree types `game` requires
and instance paths in Alloy files. It is off by default: the luau-lsp
extension's own server may hold the port. `alloy-luau.studioPlugin.port`
picks the port, 3667 by default; use another when both servers listen.

## Logs

The server writes to the `Alloy` output channel. `alloy-luau.server.logLevel`
picks how much: `off`, `error`, `warn` (the default), `info`, `debug`, or
`trace`. `alloy-luau.trace.server` traces the messages between VS Code and
the server from the client side.

## alloy.toml

The project file is plain TOML. Install Even Better TOML
(`tamasfe.even-better-toml`): it completes every table and key of
`alloy.toml` from a JSON Schema, shows the type, the default, and the
text of each one, and marks a key the compiler rejects. The schema ships
with this extension in `schemas/alloy.toml.json` and is registered
through Even Better TOML's `tomlValidation` contribution point, which
takes an absolute URL, so the entry points at the copy on the main
branch of this repository.

`alloy self code` sets the same thing up without a network: it writes
the schema to `~/.alloy/alloy.schema.json` and points VS Code, VSCodium,
Cursor, Windsurf, and Zed at that file through their `settings.json`.
`alloy self schema` prints the schema, which `npm run schema`
regenerates here.
