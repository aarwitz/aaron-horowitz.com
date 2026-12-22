# CLAUDE.md

Static personal site served by Cloudflare Pages, project `aaron-horowitz` (domains aaron-horowitz.com and www; domain, DNS and hosting all in Aaron's Cloudflare account). Pushing `main` to GitHub deploys: `.github/workflows/deploy.yml` runs `check-site.sh` and uploads with wrangler (repo secret `CLOUDFLARE_API_TOKEN`, a copy of RSL's account token, set 2026-12-22; swap in a Pages-only token if it ever needs rotating). So only push `main` with Aaron's approval. `scripts/deploy.sh` is the manual fallback (uploads HEAD from RSL, which holds its own token). Both use `scripts/deploy-files.sh` for the file list. See `README.md` for adding a robot log entry.

## Layout
- `index.html`: intro, Robot log (newest first), Earlier work, About.
- `log/`: one page per robot update; `log/_template.html` is the starting point (never link to it). Media goes in `log/media/`.
- Earlier work pages: `TextBasedPseudolabeling.html`, `QuadcopterPID.html`, `CameraCalibration.html`.
- `header.html`: shared nav. It is baked into every page (no runtime fetch, so no layout jump). After editing it, run `python3 scripts/sync-header.py`; links marked `data-local` get `../` prefixes for pages in subfolders. `check-site.sh` fails if any page is stale.

## Rules
- Every number about the robot must trace to `FACTS.md` in the robot repo. If it doesn't, leave it out.
- Git LFS gotcha: deploys upload the working-tree files, so an LFS pointer would ship as-is. Cloudflare Pages also rejects files over 25 MiB. Any `.webm/.mp4/.pdf/.gif` a page uses needs a `-filter -diff -merge -text` line in `.gitattributes` (everything under `log/media/` already has one). `check-site.sh` catches staged pointers.
- Retired content (essays, blog, notes, comments/CMS Worker) lives in the old private repo `aarwitz/aarwitz.github.io`, branch `archive/full-site-2026-12`. Don't bring it back unless Aaron asks.

See ~/repos/CLAUDE.md for standing rules.
