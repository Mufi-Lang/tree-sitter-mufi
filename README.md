# Tree-sitter for Mufi-lang

The grammar parses MufiZ 0.12 syntax for editor features. It covers imports,
bindings, functions, classes, loops, switches, collections, ranges and slices,
formatted strings, and nested block comments. The parser is designed to
recover while you edit. MufiZ remains the authority for compiler diagnostics
and semantic checks.

## Install in Zed

1. Download and extract `mufi-zed-0.1.0.zip` from
   [GitHub Releases](https://github.com/Mufi-Lang/tree-sitter-mufi/releases).
2. In Zed, run **zed: install dev extension** and select the extracted
   `mufi-zed-0.1.0` directory containing `extension.toml`. If you cloned
   the repository, select its `zed` directory.
3. Open a `.mufi` file. Zed selects **Mufi** for syntax highlighting,
   bracket matching, indentation, and the symbol outline.

Zed builds the dev extension and checks out the pinned grammar from GitHub.
See [Zed's dev extension prerequisites](https://zed.dev/docs/extensions/developing-extensions#developing-an-extension-locally).

### Enable the language server

Install a MufiZ build that provides `mufiz lsp`. If it is on Zed's PATH, the
extension starts it automatically. If you use a local build or have an older
version on PATH, point Zed at the desired executable in its settings.

```json
{
  "lsp": {
    "mufiz": {
      "binary": {
        "path": "/absolute/path/to/MufiZ/zig-out/bin/mufiz",
        "arguments": ["lsp"]
      }
    }
  }
}
```

The server provides live compiler diagnostics, Go to Definition, and formatting.
Run **editor: format** in a `.mufi` buffer to use the same formatter as
`mufiz fmt`.

### Project compiler and tasks

Open the directory containing `mufi.zon` as the Zed worktree. Put the
compiler version on its own line in the manifest's `.project` section.

```zig
.project = .{
    .entry_point = "src/main.mufi",
    .mufiz_version = "0.13.0",
},
```

The extension starts the language server from
`~/.mufiz/toolchains/<version>/mufiz` (or `mufiz.exe` on Windows).
Install a missing version with `mufizup install-version <version>`.
On macOS and Linux, run that install command with `sudo`.
An explicit `lsp.mufiz.binary.path` takes precedence for the language server.
Without a project pin or override, the extension uses `mufiz` on PATH.
Restart the language server after changing the pin.

In a Mufi buffer, open **task: spawn** for **Run File**, **Run Project**,
**REPL**, **Format Project**, and **Build Docs**. These start in the worktree
root and use the project pin through `mufizup exec`. Rerun the updated
MufiZup installer if your manager predates that command. The file and project
tasks save edited buffers first, and **Build Docs** writes `docs/index.html`.

## Develop the grammar

Use Tree-sitter CLI 0.26.9. From the repository root:

```sh
tree-sitter generate --abi 14
tree-sitter test
tree-sitter parse --stat path/to/script.mufi
tree-sitter build --wasm
```

Commit the regenerated `src/parser.c` and its metadata with changes to
`grammar.js`. Update the revision in the Zed manifest after committing
grammar changes so Zed builds the new parser.

The syntax rules follow the
[Mufi language specifications](https://github.com/Mufi-Lang/mufi-spec)
and MufiZ's scanner, compiler, and test scripts.

## Manifest and documentation editing

The extension highlights `mufi.zon` using the Zig grammar and keeps MufiZ
language-server requests on `.mufi` files. In Mufi files, `///` and `//!`
use the editor's documentation-comment highlighting.

Use `///` directly above a declaration to document it. With an updated
MufiZ language server, those comments appear in hover and completion,
including on public declarations reached through file imports. Markdown
formatting and fenced examples are supported.
