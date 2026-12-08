#!/bin/bash
# Builds the landing page into build/site: the files in site/, the app's icon and the README's
# screenshots from docs/, and the version from Support/Info.plist in place of {{VERSION}}.
# The Pages workflow publishes it to GitHub Pages.
#
# To look at it on your Mac:
#   scripts/build-site.sh && open build/site/index.html
set -euo pipefail

cd "$(dirname "$0")/.."

version=$(sed -n '/<key>CFBundleShortVersionString<\/key>/{n;s/.*<string>\(.*\)<\/string>.*/\1/p;}' Support/Info.plist)
if [[ -z "$version" ]]; then
  echo "No CFBundleShortVersionString in Support/Info.plist" >&2
  exit 1
fi

out=build/site
rm -rf "$out"
mkdir -p "$out/screenshots"

cp -R site/. "$out/"
cp docs/icon.png "$out/icon.png"
cp docs/screenshots/*.webp "$out/screenshots/"
# The icon's source, cropped to its rounded square, for the browser tab.
sed 's/viewBox="0 0 1024 1024"/viewBox="96 96 832 832"/' Support/AppIcon.svg > "$out/favicon.svg"

sed -i.bak "s/{{VERSION}}/$version/g" "$out/index.html"
rm "$out/index.html.bak"

echo "Built $out for Wind-down $version"
