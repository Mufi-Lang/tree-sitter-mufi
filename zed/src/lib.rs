use zed_extension_api::{
    self as zed, settings::LspSettings, Command, LanguageServerId, Os, Result, Worktree,
};

struct MufiExtension;

fn valid_version(version: &str) -> bool {
    let (core, suffix) = version
        .split_once('-')
        .map_or((version, None), |(core, suffix)| (core, Some(suffix)));
    let mut components = core.split('.');
    let valid_core = (0..3).all(|_| {
        components
            .next()
            .is_some_and(|part| !part.is_empty() && part.bytes().all(|ch| ch.is_ascii_digit()))
    }) && components.next().is_none();
    valid_core
        && suffix.is_none_or(|suffix| {
            !suffix.is_empty()
                && suffix
                    .bytes()
                    .all(|ch| ch.is_ascii_alphanumeric() || ch == b'.' || ch == b'-')
        })
}

fn compiler_pin(manifest: &str) -> Result<Option<&str>> {
    for line in manifest.lines() {
        let Some((field, value)) = line.split_once('=') else {
            continue;
        };
        if field.trim() != ".mufiz_version" {
            continue;
        }
        let version = value
            .trim_start()
            .strip_prefix('"')
            .and_then(|value| value.split_once('"'))
            .map(|(version, _)| version)
            .filter(|version| valid_version(version))
            .ok_or("Set .mufiz_version in mufi.zon to an exact version such as \"0.13.0\".")?;
        return Ok(Some(version));
    }
    Ok(None)
}

fn pinned_compiler(version: &str, env: &[(String, String)]) -> Result<String> {
    let home = ["HOME", "USERPROFILE"]
        .iter()
        .find_map(|name| {
            env.iter()
                .find(|(key, value)| key.eq_ignore_ascii_case(name) && !value.is_empty())
                .map(|(_, value)| value)
        })
        .ok_or("Zed could not find HOME or USERPROFILE for the MufiZup toolchain cache.")?;
    let binary = if zed::current_platform().0 == Os::Windows {
        "mufiz.exe"
    } else {
        "mufiz"
    };
    let path = format!("{home}/.mufiz/toolchains/{version}/{binary}");
    let error = || {
        format!(
        "MufiZ {version} from mufi.zon is unavailable at {path}. Run `mufizup install-version {version}` (with sudo on macOS or Linux), then restart the language server."
    )
    };
    let output = zed::process::Command::new(&path)
        .arg("--version")
        .envs(env.iter().cloned())
        .output()
        .map_err(|_| error())?;
    let expected = format!("MufiZ v{version} ");
    let matched = [output.stdout, output.stderr].iter().any(|bytes| {
        String::from_utf8_lossy(bytes)
            .lines()
            .any(|line| line.starts_with(&expected))
    });
    if output.status != Some(0) || !matched {
        return Err(error());
    }
    Ok(path)
}

impl zed::Extension for MufiExtension {
    fn new() -> Self {
        Self
    }

    fn language_server_command(
        &mut self,
        server: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<Command> {
        let configured = LspSettings::for_worktree(server.as_ref(), worktree)
            .ok()
            .and_then(|settings| settings.binary)
            .and_then(|binary| binary.path);
        let env = worktree.shell_env();
        let command = if let Some(path) = configured {
            path
        } else {
            let manifest = worktree.read_text_file("mufi.zon").unwrap_or_default();
            match compiler_pin(&manifest)? {
                Some(version) => pinned_compiler(version, &env)?,
                None => worktree.which("mufiz").ok_or(
                    "Install a MufiZ build with LSP support or set lsp.mufiz.binary.path in Zed.",
                )?,
            }
        };
        Ok(Command {
            command,
            args: vec!["lsp".into()],
            env,
        })
    }
}

zed::register_extension!(MufiExtension);

#[cfg(test)]
mod tests {
    use super::compiler_pin;

    #[test]
    fn reads_the_compiler_pin_instead_of_the_package_version() {
        let manifest = r#"
    .version = "1.2.3",
    // .mufiz_version = "0.12.0",
    .mufiz_version = "0.13.0-preview.1",
"#;
        assert_eq!(compiler_pin(manifest), Ok(Some("0.13.0-preview.1")));
        assert_eq!(compiler_pin(".version = \"1.2.3\","), Ok(None));
    }

    #[test]
    fn rejects_invalid_versions_and_paths() {
        for manifest in [
            r#".mufiz_version = "../0.13.0","#,
            r#".mufiz_version = "latest","#,
            r#".mufiz_version = "0.13","#,
            r#".mufiz_version = "0.13.0-","#,
            ".mufiz_version = 13,",
        ] {
            assert!(compiler_pin(manifest).is_err(), "{manifest}");
        }
    }
}
