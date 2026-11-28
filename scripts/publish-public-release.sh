#!/usr/bin/env bash
# Publish vetted Windows build assets from the PRIVATE source repo to the PUBLIC
# binary-only release repository. Run locally using your existing gh login.
set -euo pipefail
repo=XehtherJr/LittleWriter-Releases
version=$(node -p 'require("./package.json").version')
tag="v$version"
artifacts="${1:-dist}"
installer="$artifacts/LittleWriter-Setup-$version.exe"
manifest="$artifacts/latest.yml"
blockmap="$installer.blockmap"
for file in "$installer" "$manifest" "$blockmap"; do
  test -s "$file" || { echo "Missing or empty: $file" >&2; exit 1; }
done
node - "$manifest" "$installer" "$version" <<'JS'
const fs=require('fs'),crypto=require('crypto');const [file,installer,version]=process.argv.slice(2);
const yaml=fs.readFileSync(file,'utf8');
const name=require('path').basename(installer);
const hash=crypto.createHash('sha512').update(fs.readFileSync(installer)).digest('base64');
if(!yaml.includes(`version: ${version}`)||!yaml.includes(name)||!yaml.includes(`sha512: ${hash}`)) {
 console.error('Manifest version, installer name or sha512 does not match this installer');process.exit(1);
}
JS
private=$(gh api "repos/$repo" --jq '.private')
if [[ "$private" != false ]]; then echo "$repo must be public" >&2; exit 1; fi
if gh release view "$tag" --repo "$repo" >/dev/null 2>&1; then
  echo "$tag already exists in $repo; refusing to overwrite a published update" >&2
  exit 1
fi
echo "Publishing $installer, latest.yml and blockmap to public $repo ($tag)."
echo "These files will be accessible to everyone. Press Enter to continue, Ctrl-C to cancel."
read -r _
# --target resolves against the PUBLIC binary repository; it never pushes source.
gh release create "$tag" "$installer" "$manifest" "$blockmap" \
  --repo "$repo" --target main --title "LittleWriter $tag" \
  --notes "Windows installer and automatic update manifest for LittleWriter $tag. Source repository remains private."
echo "Public feed: https://github.com/$repo/releases/tag/$tag"
