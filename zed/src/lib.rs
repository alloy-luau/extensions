//! The Zed extension for Alloy. It starts the language server,
//! `alloy lsp`, from the PATH or from the `lsp.alloy-lsp.binary.path`
//! setting, and passes the `--luau-lsp`, `--definitions`, and `--docs`
//! arguments the settings name.
//!
//! In alloy 0.2 and older the server is a binary of its own,
//! `alloy-lsp`, and that `alloy` has no `lsp` command. The extension
//! runs no program before the server, so it cannot ask an `alloy` for
//! its version. An `alloy-lsp` on the PATH therefore means an old
//! install, and it starts as before.

use zed_extension_api::{self as zed, settings::LspSettings, LanguageServerId, Result};

struct AlloyExtension;

/// Whether a path names the server binary of alloy 0.2 and older. Any
/// other file is `alloy`, and takes `lsp` as its first argument.
fn is_old_server(path: &str) -> bool {
    let name = path.rsplit(['/', '\\']).next().unwrap_or(path);

    name.strip_suffix(".exe").unwrap_or(name) == "alloy-lsp"
}

impl zed::Extension for AlloyExtension {
    fn new() -> Self {
        Self
    }

    fn language_server_command(
        &mut self,
        language_server_id: &LanguageServerId,
        worktree: &zed::Worktree,
    ) -> Result<zed::Command> {
        let settings = LspSettings::for_worktree(language_server_id.as_ref(), worktree).ok();
        let (binary, init) = match settings {
            Some(s) => (s.binary, s.initialization_options),

            None => (None, None),
        };
        let (path, arguments) = match binary {
            Some(b) => (b.path, b.arguments),

            None => (None, None),
        };
        let command = match path {
            Some(path) => path,

            None => match worktree.which("alloy-lsp") {
                Some(old) => old,

                None => worktree.which("alloy").ok_or_else(|| {
                    "alloy is not on the PATH; install it with `cargo install alloy-luau`, `rokit add alloy-luau/alloy`, or `embr tool add alloy`, or set lsp.alloy-lsp.binary.path in settings".to_string()
                })?,
            },
        };
        let mut args: Vec<String> = Vec::new();

        if !is_old_server(&command) {
            args.push("lsp".to_string());
        }

        args.extend(arguments.unwrap_or_default());

        // Settings of the shape the VS Code extension takes:
        // `{ "luauLspPath": ..., "definitions": [...], "docs": ... }`.
        if let Some(init) = init {
            if let Some(path) = init.get("luauLspPath").and_then(|v| v.as_str()) {
                args.push("--luau-lsp".to_string());
                args.push(path.to_string());
            }

            for file in init
                .get("definitions")
                .and_then(|v| v.as_array())
                .into_iter()
                .flatten()
                .filter_map(|v| v.as_str())
            {
                args.push("--definitions".to_string());
                args.push(file.to_string());
            }

            if let Some(docs) = init.get("docs").and_then(|v| v.as_str()) {
                args.push("--docs".to_string());
                args.push(docs.to_string());
            }
        }

        Ok(zed::Command {
            command,
            args,
            env: Vec::new(),
        })
    }
}

zed::register_extension!(AlloyExtension);

#[cfg(test)]
mod tests {
    use super::is_old_server;

    #[test]
    fn only_a_file_named_alloy_lsp_is_the_old_server() {
        assert!(is_old_server("alloy-lsp"));
        assert!(is_old_server("/home/me/.alloy/bin/alloy-lsp"));
        assert!(is_old_server("C:\\tools\\alloy-lsp.exe"));
        assert!(!is_old_server("/home/me/.cargo/bin/alloy"));
        assert!(!is_old_server("/opt/alloy-lsp/alloy"));
        assert!(!is_old_server("alloy.exe"));
    }
}
