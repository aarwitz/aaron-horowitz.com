#!/usr/bin/env bash
# Deploy the committed site (HEAD) to Cloudflare Pages project "aaron-horowitz",
# which serves aaron-horowitz.com and www.aaron-horowitz.com.
#
# The upload runs on RSL, which holds the Cloudflare API token; the token never
# leaves RSL. Requires: Tailscale up, `ssh RSL` working (see the rsl-access skill).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain)" ]; then
  echo "deploy: working tree has uncommitted changes; commit first (deploys HEAD only)." >&2
  exit 1
fi
scripts/check-site.sh

# Only files a visitor needs: skip repo docs, tooling, the log template and GitHub Pages leftovers.
list=$(mktemp)
trap 'rm -f "$list"' EXIT
git ls-files \
  | grep -vE '^(scripts/.*|README\.md|AGENTS\.md|CLAUDE\.md|\.gitattributes|\.gitignore|log/_template\.html|CNAME|\.nojekyll)$' \
  > "$list"

remote_dir=site-deploy/aaron-horowitz.com
ssh -o BatchMode=yes RSL "rm -rf ~/$remote_dir && mkdir -p ~/$remote_dir"
rsync -a --files-from="$list" ./ "RSL:$remote_dir/"

ssh -o BatchMode=yes RSL "/home/aaron/.openclaw/scripts/cloudflare-account-router.sh --mode auto -- \
  npx --yes wrangler@4.176.0 pages deploy ~/$remote_dir --project-name aaron-horowitz \
  --branch main --commit-hash $(git rev-parse HEAD) --commit-message \"$(git log -1 --format=%s | tr -d '\"$`')\"" \
  2>&1 | grep -vE '^npm (warn|notice)'

echo "deploy: done. Live at https://aaron-horowitz.com (may take a few seconds)."
