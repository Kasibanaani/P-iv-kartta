#!/bin/sh
set -eu
cd "$(dirname "$0")"
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT HUP INT TERM
node paperipaja.cjs "$temporary"
if command -v pdfinfo >/dev/null && command -v pdftotext >/dev/null; then
  pdfinfo -f 1 -l 2 "$temporary/taitto.pdf" | awk '
    /Page +1 size/ { if ($4 >= 595.2 && $4 <= 595.4 && $6 >= 841.8 && $6 <= 842) a4=1 }
    /Page +2 size/ { if ($4 >= 595.2 && $4 <= 595.4 && $6 >= 419.4 && $6 <= 419.6) a5=1 }
    END { exit !(a4 && a5) }
  '
  pdftotext "$temporary/taitto.pdf" "$temporary/taitto.txt"
  grep -q 'Ääni ja yö' "$temporary/taitto.txt"
  grep -q 'HARJOITUSKORTTI' "$temporary/taitto.txt"
  pdffonts "$temporary/taitto.pdf" | awk '/CID TrueType/ { if ($5 == "yes" && $7 == "yes") embedded++ } END{ exit !(embedded >= 2) }'
  printf '%s\n' 'PDF: A4, A5 vaaka, upotetut fontit ja haettava teksti kunnossa.'
fi
