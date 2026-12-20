# Tree-sitter for Mufi-lang

The grammar parses MufiZ 0.12 syntax for editor features. It covers imports,
bindings, functions, classes, loops, switches, collections, ranges and slices,
formatted strings, and nested block comments. The parser is designed to
recover while you edit. MufiZ remains the authority for compiler diagnostics
and semantic checks.

## Use it in Zed

From the extracted folder, run `sh configure-zed.sh` first. This points Zed to the bundled local grammar repository.

1. Open Zed's command palette and choose **zed: install dev extension**.
2. Select the `zed` directory inside this checkout.
3. Open a `.mufi` file. Zed should select **Mufi** and provide highlighting,
   bracket matching, indentation and a symbol outline.

4. Build MufiZ with LSP support using `zig build`. Put the resulting
   `mufiz` on the PATH available to Zed, or add the absolute executable
   path to Zed settings.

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

The extension runs `mufiz lsp` for compile diagnostics, go to definition, and
formatting. Use **editor: format** from the command palette while editing a
`.mufi` file. Zed formats the current buffer with the same formatter as
`mufiz fmt`.
An older MufiZ binary can be replaced by pointing this setting to the
newly built executable.

The extension pins a grammar commit in this checkout with a `file://` URL.
If you move the checkout, update that URL in `zed/extension.toml`. To
distribute the extension, use the published grammar repository's HTTPS URL
and pin a revision available there. See [Zed's extension guide](https://zed.dev/docs/extensions/developing-extensions).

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
