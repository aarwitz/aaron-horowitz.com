#!/usr/bin/env bash
# Render a resume page to PDF with headless Chrome, and fail if it runs long.
#   scripts/build-resume.sh            resume.html -> AaronHorowitzResume.pdf (max 2 pages)
#   scripts/build-resume.sh resume-classic.html AaronHorowitzResume-classic.pdf 1
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
src="${1:-resume.html}"; out="${2:-AaronHorowitzResume.pdf}"; max="${3:-2}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$out" "file://$PWD/$src" 2>/dev/null
pages=$(pdfinfo "$out" | awk '/^Pages:/{print $2}')
[ "$pages" -le "$max" ] || { echo "build-resume: $out is $pages pages, max $max"; exit 1; }
echo "build-resume: $out ($pages page$([ "$pages" = 1 ] || echo s))"
