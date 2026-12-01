#!/bin/sh
set -eu

tests_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
test_bundle=$(mktemp)
trap 'rm -f "$test_bundle"' EXIT HUP INT TERM

python3 - "$tests_dir" "$test_bundle" <<'PYTHON'
from pathlib import Path
from sys import argv

tests_dir = Path(argv[1])
page = (tests_dir.parent / "index.html").read_text(encoding="utf-8")
assert page.count("<script>") == page.count("</script>") == 1
script = page.split("<script>", 1)[1].split("</script>", 1)[0]
test_source = (tests_dir / "projektipoyta.js").read_text(encoding="utf-8")
Path(argv[2]).write_text(test_source.replace("/* APP_SCRIPT */", script), encoding="utf-8")
# Kyselymoottori on sama kuin Kyselyt-apissa: varoita, jos kaavakieli on eriytynyt.
surveys_app = tests_dir.parent.parent / "kyselyt" / "appi.html"
if surveys_app.exists():
    engine = page.split("/* ---------- Kyselymoottori", 1)[1].split("var KAAVA", 1)[1].split("})();", 1)[0]
    if engine not in surveys_app.read_text(encoding="utf-8"):
        print("VAROITUS: Projektipöydän kaavakieli (KAAVA) poikkeaa Kyselyt-apin versiosta.")
PYTHON

if command -v node >/dev/null 2>&1; then
  node -e 'globalThis.print = console.log; require("node:vm").runInThisContext(require("node:fs").readFileSync(process.argv[1], "utf8"));' "$test_bundle"
else
  /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc "$test_bundle"
fi
