#!/bin/sh
set -eu

cd "$(dirname "$0")"
python3 - <<'PY'
from pathlib import Path

manifest = Path("zed/extension.toml")
url = Path.cwd().as_uri()
lines = manifest.read_text(encoding="utf-8").splitlines()
manifest.write_text(
    "\n".join(f'repository = "{url}"' if line.startswith('repository = ') else line for line in lines) + "\n",
    encoding="utf-8",
)
print(f"Install this directory in Zed: {manifest.parent.resolve()}")
PY
