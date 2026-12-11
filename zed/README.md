# Alloy for Zed

Syntax highlighting and the language server for `.aly` and `.alx`
files. Alloy is a superset of Luau, so the Luau tree-sitter grammar
colors the shared part, and the query colors Alloy's declaration words,
such as `struct`, `impl`, and `remote`, as keywords. The language
server covers the rest: hover, completion, diagnostics, the lints, and
the rewrites.

## Install

1. Put `alloy` on the PATH: `cargo install alloy-luau`,
   `rokit add alloy-luau/alloy`, or `embr tool add alloy`.
2. In Zed, open Extensions, choose Install Dev Extension, and pick
   this folder.

## Settings

```json
{
  "lsp": {
    "alloy-lsp": {
      "binary": { "path": "/home/me/.cargo/bin/alloy" },
      "initialization_options": {
        "luauLspPath": "/home/me/.ember/bin/luau-lsp",
        "definitions": ["types/globalTypes.d.luau"]
      }
    }
  }
}
```

Every key is optional. With none, the server comes from the PATH and
finds `luau-lsp` there too. The settings key stays `alloy-lsp`: it is
the name of the server in Zed, not of a binary.

## The server command

The server is `alloy lsp`. The extension starts the `alloy` of
`binary.path`, else the `alloy` on the PATH, with `lsp` as the first
argument.

Alloy 0.2 and older has the server as a second binary, `alloy-lsp`. The
extension still starts that binary in two cases: `binary.path` names a
file called `alloy-lsp`, or an `alloy-lsp` is on the PATH. The extension
cannot ask an `alloy` for its version, so an `alloy-lsp` on the PATH
wins over `alloy`. Delete the old `alloy-lsp` after you install alloy
0.3, or Zed keeps the old server.
