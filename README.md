# Alloy editor extensions

The editor extensions for [Alloy](https://github.com/alloy-luau/alloy), a
strict superset of Luau that compiles to plain Luau.

| Folder   | Editor  | State                                 |
|----------|---------|---------------------------------------|
| `vscode` | VS Code | Syntax, the language server, commands |
| `zed`    | Zed     | Syntax through the Luau grammar, the language server |
| `nvim`   | Neovim  | Syntax, the language server, the settings of VS Code |

Each extension starts the language server with `alloy lsp`. It takes
`alloy` from PATH or from a setting. Install `alloy` with one of these:

```sh
cargo install alloy-luau
rokit add alloy-luau/alloy
embr tool add alloy         # then `embr install`
```

Alloy 0.2 and older has the server as a second binary, `alloy-lsp`. Each
extension still starts that binary on a machine that has it. The README
of each extension gives the rule.

```sh
cd vscode
npm ci
npm run lint
npm run compile
npm run package     # writes the .vsix
```

A release is a tag `vscode-v1.2.3` on a commit whose `package.json`
carries that version; CI builds the `.vsix`, creates the release, and
publishes to the Marketplace when `VSCE_PAT` is set.
