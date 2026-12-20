#!/usr/bin/env python3
"""Copy header.html into every page's <div id="site-header">.

The nav used to be fetched at runtime, which made the page jump when it arrived.
Baking it into each page means it renders with the first paint.
Edit header.html, then run this script. `--check` exits 1 if any page is stale.
"""
import os, re, subprocess, sys

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
header = open('header.html', encoding='utf-8').read().strip()
GENERATED = re.compile(r'<div id="site-header">.*?</div><!-- /site-header -->', re.S)
EMPTY = re.compile(r'<div id="site-header"></div>')

def render(page):
    prefix = '../' * page.count('/')
    body = re.sub(r'href="([^"]+)" data-local', lambda m: f'href="{prefix}{m.group(1)}"', header)
    return f'<div id="site-header"><!-- generated from header.html by scripts/sync-header.py -->\n{body}\n</div><!-- /site-header -->'

pages = [f for f in subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '*.html'],
                                   capture_output=True, text=True, check=True).stdout.split() if f != 'header.html']
stale = []
for page in pages:
    html = open(page, encoding='utf-8').read()
    if 'id="site-header"' not in html:
        continue
    block = GENERATED if GENERATED.search(html) else EMPTY
    new = block.sub(lambda m: render(page), html, count=1)
    if new != html:
        stale.append(page)
        if '--check' not in sys.argv:
            open(page, 'w', encoding='utf-8').write(new)
if '--check' in sys.argv and stale:
    print('sync-header: stale header in ' + ', '.join(stale) + ' (run scripts/sync-header.py)')
    sys.exit(1)
print(('sync-header: updated ' + ', '.join(stale)) if stale else 'sync-header: all pages current')
