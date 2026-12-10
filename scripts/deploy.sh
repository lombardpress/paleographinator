#!/usr/bin/env bash
# Build the app and publish dist/ to the gh-pages branch, which GitHub Pages serves at
# lombardpress.org/paleographinator/. Built here, not on GitHub, because lbp-components is linked from
# ../lbp-components/dist (see the README).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or stash your changes first: the deploy is labelled with the commit it was built from." >&2
  exit 1
fi

npm test
npm run build

rev=$(git rev-parse --short HEAD)
git fetch -q origin gh-pages
site=$(mktemp -d)
git worktree add -q --detach "$site" origin/gh-pages
trap 'git worktree remove --force "$site"' EXIT

git -C "$site" rm -rq --ignore-unmatch .
cp -R dist/. "$site"/
touch "$site/.nojekyll"
git -C "$site" add -A
if git -C "$site" diff --cached --quiet; then
  echo "gh-pages already has this build."
  exit 0
fi
git -C "$site" commit -qm "Deploy $rev"
git -C "$site" push -q origin HEAD:gh-pages
echo "Deployed $rev. GitHub Pages serves it at https://lombardpress.org/paleographinator/ in a minute or two."
