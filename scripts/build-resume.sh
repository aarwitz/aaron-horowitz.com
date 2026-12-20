#!/usr/bin/env bash
# Render resume.html to AaronHorowitzResume.pdf with headless Chrome.
# The PDF must stay one page; this fails loudly if an edit pushes it to two.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf=AaronHorowitzResume.pdf "file://$PWD/resume.html" 2>/dev/null
pages=$(pdfinfo AaronHorowitzResume.pdf | awk '/^Pages:/{print $2}')
[ "$pages" = 1 ] || { echo "build-resume: PDF is $pages pages, expected 1"; exit 1; }
echo "build-resume: AaronHorowitzResume.pdf (1 page)"
