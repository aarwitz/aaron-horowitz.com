#!/usr/bin/env bash
# Print the committed files a visitor needs, one per line: skips repo docs, tooling,
# CI config, the log template and GitHub Pages leftovers. Shared by deploy.sh and CI.
set -euo pipefail
cd "$(dirname "$0")/.."
git ls-files \
  | grep -vE '^(scripts/.*|\.github/.*|README\.md|AGENTS\.md|CLAUDE\.md|\.gitattributes|\.gitignore|log/_template\.html|CNAME|\.nojekyll)$'
