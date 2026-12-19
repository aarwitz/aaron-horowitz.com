# CLAUDE.md

Static personal site served by GitHub Pages from the root of `main` (custom domain aaron-horowitz.com, via the `CNAME` file; DNS is on Cloudflare). Deploy = push `main`; run `scripts/check-site.sh` first. See `README.md` for adding a robot log entry.

## Layout
- `index.html`: intro, Robot log (newest first), Earlier work, About.
- `log/`: one page per robot update; `log/_template.html` is the starting point (never link to it). Media goes in `log/media/`.
- Earlier work pages: `TextBasedPseudolabeling.html`, `QuadcopterPID.html`, `CameraCalibration.html`.
- `header.html` + `include_header.js`: shared nav, fetched at runtime. Nav links marked `data-local` are resolved relative to the site root so pages in subfolders work.

## Rules
- Every number about the robot must trace to `FACTS.md` in the robot repo. If it doesn't, leave it out.
- Git LFS gotcha: GitHub Pages serves LFS pointers as-is. Any `.webm/.mp4/.pdf/.gif` a page uses needs a `-filter -diff -merge -text` line in `.gitattributes` (everything under `log/media/` already has one). `check-site.sh` catches staged pointers.
- Retired content (essays, blog, notes, comments/CMS Worker) lives in the old private repo `aarwitz/aarwitz.github.io`, branch `archive/full-site-2026-12`. Don't bring it back unless Aaron asks.

See ~/repos/CLAUDE.md for standing rules.
