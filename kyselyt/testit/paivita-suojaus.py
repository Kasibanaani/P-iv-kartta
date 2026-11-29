"""Update the hashes of the isolated app script in both CSP declarations."""

import base64
import hashlib
from pathlib import Path
import re

folder = Path(__file__).resolve().parent.parent
app = folder / "appi.html"
source = app.read_text(encoding="utf-8")
script = re.search(r"<script>([\s\S]*?)</script>", source).group(1)
digest = base64.b64encode(hashlib.sha256(script.encode("utf-8")).digest()).decode()
for file in (app, folder / "index.html"):
    text = file.read_text(encoding="utf-8")
    updated, count = re.subn(r"'sha256-[A-Za-z0-9+/=]{44}'", "'sha256-" + digest + "'", text)
    if count != 1:
        raise ValueError(f"{file.name}: CSP:stä ei löytynyt täsmälleen yhtä appin tiivistettä.")
    file.write_text(updated, encoding="utf-8")
