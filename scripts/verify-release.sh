#!/usr/bin/env bash
set -euo pipefail
if [[ ! "$GITHUB_REF_NAME" =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]; then
  echo "tag is not a stable SemVer release: $GITHUB_REF_NAME" >&2
  exit 1
fi
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
if ! git show-ref --verify --quiet refs/remotes/origin/main; then
  echo 'origin/main is missing from the full-history checkout' >&2
  exit 1
fi
git merge-base --is-ancestor "$GITHUB_SHA" origin/main
latest_tag="$(git tag -l 'v*' | grep -E '^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$' | sort -V | tail -1)"
if [[ "$GITHUB_REF_NAME" != "$latest_tag" ]]; then
  echo "refusing to deploy $GITHUB_REF_NAME: latest release tag is $latest_tag" >&2
  exit 1
fi
node --input-type=module -e 'import fs from "node:fs"; const version = process.env.GITHUB_REF_NAME.slice(1); for (const [file, actual] of [["package.json", JSON.parse(fs.readFileSync("package.json")).version], ["package-lock.json", JSON.parse(fs.readFileSync("package-lock.json")).version], [".release-please-manifest.json", JSON.parse(fs.readFileSync(".release-please-manifest.json"))["."]]]) { if (actual !== version) throw new Error(`${file} version does not match release tag`); }'
