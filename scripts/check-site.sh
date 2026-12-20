#!/usr/bin/env bash
# Static checks before pushing main: whitespace, broken local links (case-sensitive,
# like GitHub Pages), and Git LFS pointers committed in place of real media.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
test -f .nojekyll || { echo "missing .nojekyll"; exit 1; }
git diff --check
python3 scripts/sync-header.py --check
python3 - <<'PY'
import os, re, subprocess, sys
files = set(subprocess.run(['git','ls-files','--cached','--others','--exclude-standard'],
                           capture_output=True, text=True, check=True).stdout.split('\n')) - {''}
bad = []
for page in sorted(f for f in files if f.endswith('.html') and not f.endswith('_template.html')):
    html = open(page, encoding='utf-8').read()
    for ref in set(re.findall(r'(?:src|href|poster|data)="([^"]+)"', html)):
        if re.match(r'(https?:|mailto:|#|data:)', ref): continue
        path = os.path.normpath(os.path.join(os.path.dirname(page), re.split(r'[#?]', ref)[0]))
        if path not in files: bad.append(f'{page}: {ref}')
for f in sorted(files):
    if f.endswith(('.webm', '.mp4', '.pdf', '.gif')):
        r = subprocess.run(['git','show',f':{f}'], capture_output=True)
        if r.returncode == 0 and r.stdout[:60].find(b'git-lfs') >= 0:
            bad.append(f'{f}: staged as a Git LFS pointer; add a .gitattributes exemption')
if bad:
    print('check-site: FAILED'); print('\n'.join('  ' + b for b in bad)); sys.exit(1)
print('check-site: OK')
PY
