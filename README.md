# aaron-horowitz.com

Aaron Horowitz's site: a robot build log, a few earlier projects, and a resume.
Plain static HTML served by Cloudflare Pages (project `aaron-horowitz`). No build step, no backend.
Pushing `main` deploys (GitHub Action `.github/workflows/deploy.yml`). `scripts/deploy.sh` is a manual fallback via RSL.

## Add a robot log entry

1. `cp log/_template.html log/YYYY-MM-<slug>.html` and follow the comment at the top.
2. Put media in `log/media/` (already exempted from Git LFS in `.gitattributes`).
3. Add a card at the top of the "Robot log" list in `index.html`.
4. Commit and push `main`. The Deploy action runs `check-site.sh` and uploads; watch it with `gh run watch`.

## Preview locally

```bash
python3 -m http.server   # http://localhost:8000
```

The nav bar is copied into every page. To change it, edit `header.html`, then run `python3 scripts/sync-header.py`.

The older essays, blog, notes and the comments/CMS backend were retired in Dec 2026.
They are kept on the local branch `archive/full-site-2026-12` and in git history.
