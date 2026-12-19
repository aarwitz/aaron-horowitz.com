# aaron-horowitz.com

Aaron Horowitz's site: a robot build log, a few earlier projects, and a resume.
Plain static HTML served by GitHub Pages from the root of `main`. No build step, no backend.

## Add a robot log entry

1. `cp log/_template.html log/YYYY-MM-<slug>.html` and follow the comment at the top.
2. Put media in `log/media/` (already exempted from Git LFS in `.gitattributes`).
3. Add a card at the top of the "Robot log" list in `index.html`.
4. `scripts/check-site.sh`, then commit and push `main`.

## Preview locally

```bash
python3 -m http.server   # http://localhost:8000 (the header is fetched, so file:// won't work)
```

The older essays, blog, notes and the comments/CMS backend were retired in Dec 2026.
They are kept on the local branch `archive/full-site-2026-12` and in git history.
